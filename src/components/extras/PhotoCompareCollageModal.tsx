import * as React from 'react';
import { isAndroidNativeApp, saveAndroidFile } from '../../utils/nativeBridge';
import { createPortal } from 'react-dom';
import { REGION_META, REGION_ORDER } from '../../types/travel';
import type { Spot } from '../../types/travel';

export interface PhotoCompareCollageModalProps {
  open: boolean;
  initialPoiId?: string | null;
  allPois: Spot[];
  onClose: () => void;
}

const STORAGE_KEY = 'seichi-junrei-collage-v1';
const CANVAS_WIDTH = 1280;
const CANVAS_HEIGHT = 1080;
const EXPORT_SCALE = 2;
const NOTE_LIMIT = 120;
const CAPTION_LIMIT = 64;

const LAYOUTS = [
  {
    id: 'side-by-side',
    name: '双栏对比',
    subtitle: '分镜 × 实拍',
    icon: 'split',
  },
  {
    id: 'cinema-letterbox',
    name: '剧场宽银幕',
    subtitle: '2.39 : 1',
    icon: 'cinema',
  },
  {
    id: 'polaroid-journal',
    name: '拍立得手账',
    subtitle: '复古双卡',
    icon: 'journal',
  },
] as const;

type Layout = (typeof LAYOUTS)[number]['id'];
type Page = 'editor' | 'picker' | 'album';
type Context = CanvasRenderingContext2D;
type Alignment = 'left' | 'center' | 'right';

interface LocalPhoto {
  dataUrl: string;
  width: number;
  height: number;
  camera: string;
  file?: File;
}

interface CollageDraft {
  photo: LocalPhoto | null;
  date: string;
  note: string;
  caption: string;
  layout: Layout;
}

interface AlbumEntry extends CollageDraft {
  poiId: string;
  nameZh: string;
  savedAt: number;
}

interface Library {
  entries: AlbumEntry[];
  error: string;
}

interface Feedback {
  text: string;
  error: boolean;
}

interface PictureState {
  photo: LocalPhoto;
  image: HTMLImageElement | null;
  original: boolean;
}

interface CaptureMetadata {
  date: string;
  camera: string;
}

interface Palette {
  ink: string;
  deep: string;
  middle: string;
  light: string;
  sky: string;
  accent: string;
}

interface Caption {
  label: string;
  text: string;
}

interface Plate {
  spot: Spot;
  draft: CollageDraft;
  image: HTMLImageElement | null;
  palette: Palette;
  seed: number;
  area: string;
  latitude: string;
  longitude: string;
  date: string;
  works: string[];
  scene: string;
  voice: Caption;
  note: Caption;
  camera: string;
}

type Confirmation =
  | { kind: 'close' }
  | { kind: 'delete'; id: string; name: string }
  | { kind: 'restore'; id: string; name: string };

const ICON_PATHS = {
  film: 'M3 3h18v18H3z M7 3v18 M17 3v18 M3 8h4 M3 16h4 M17 8h4 M17 16h4 M7 12h10',
  close: 'M6 6l12 12 M18 6L6 18',
  back: 'M20 12H4 M11 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  search: 'M10.5 3a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15 M16 16l5 5',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3z M12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7',
  photo: 'M3 4h18v16H3z M3 17l5-5 4 4 3-3 6 6 M15.5 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3',
  album: 'M5 3h15v18H5z M8 3v18 M3 7h4 M3 12h4 M3 17h4 M11 7h6v6h-6z M11 17h6',
  save: 'M4 3h13l4 4v14H3V3z M7 3v6h10V3 M7 21v-8h10v8',
  download: 'M12 3v12 M7 10l5 5 5-5 M3 15v6h18v-6',
  trash: 'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
  pin: 'M12 22s-7-7-7-13a7 7 0 1 1 14 0c0 6-7 13-7 13z M12 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  check: 'M4 12l5 5L20 6',
  split: 'M3 4h18v16H3z M12 4v16 M6 8h3 M6 12h3 M15 16l2-3 2 3',
  cinema: 'M3 3h18v18H3z M3 11h18 M3 13h18 M7 7h10 M7 17h10',
  journal: 'M3 5l10-2 2 15-10 2z M13 6l8 2-3 13-4-1 M5 15l8-2 M7 8l3-1',
  expand: 'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',
  collapse: 'M9 3v6H3 M21 9h-6V3 M15 21v-6h6 M3 15h6v6',
  reset: 'M3 12a9 9 0 1 1 3 6.7 M3 5v7h7',
  up: 'M12 20V4 M5 11l7-7 7 7',
  calendar: 'M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4 M8 14h2 M14 14h2 M8 17h2',
} as const;

function Icon({
  name,
  size = 18,
}: {
  name: keyof typeof ICON_PATHS;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

function localDate(): string {
  const now = new Date();
  return [
    String(now.getFullYear()).padStart(4, '0'),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}

function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function newDraft(): CollageDraft {
  return {
    photo: null,
    date: localDate(),
    note: '',
    caption: '',
    layout: 'side-by-side',
  };
}

function equalDraft(a: CollageDraft, b: CollageDraft): boolean {
  return (
    a.photo === b.photo &&
    a.date === b.date &&
    a.note === b.note &&
    a.caption === b.caption &&
    a.layout === b.layout
  );
}

function locationName(spot: Spot): string {
  const parts = [spot.prefecture, spot.city]
    .map((part) => part.trim())
    .filter(Boolean);
  return Array.from(new Set(parts)).join(' · ') || REGION_META[spot.region].nameZh;
}

function coordinate(value: number, latitude: boolean): string {
  const direction = latitude
    ? value < 0
      ? 'S'
      : 'N'
    : value < 0
      ? 'W'
      : 'E';
  return `${Math.abs(value).toFixed(5)}° ${direction}`;
}

function workNames(spot: Spot): string[] {
  return Array.from(
    new Set(
      spot.works
        .map((work) => work.titleZh.trim() || work.titleJa?.trim() || work.workId)
        .filter(Boolean),
    ),
  );
}

function layoutName(layout: Layout): string {
  return LAYOUTS.find((item) => item.id === layout)?.name ?? '双栏对比';
}

function automaticCaption(spot: Spot, hasPhoto: boolean): Caption {
  const excerpt = spot.suzuranMeta?.excerptQuote.trim();
  if (excerpt) {
    return { label: '原作摘句', text: excerpt };
  }

  const match = /[「“『]([^」”』\r\n]{2,96})[」”』]/u.exec(spot.animeScene);
  const quoted = match?.[1]?.trim();

  if (
    quoted &&
    !spot.works.some(
      (work) => work.titleZh === quoted || work.titleJa === quoted,
    )
  ) {
    return { label: '场景摘句', text: quoted };
  }

  return {
    label: '巡礼旁白',
    text: hasPhoto
      ? '原来，站在这里就能看见这一幕。'
      : `下一站，去${spot.nameZh}找找这个机位。`,
  };
}

function validPhoto(value: unknown): value is LocalPhoto {
  if (!value || typeof value !== 'object') return false;
  const picture = value as Partial<LocalPhoto>;
  return (
    typeof picture.dataUrl === 'string' &&
    /^data:image\/(?:jpeg|webp|png);base64,/i.test(picture.dataUrl) &&
    typeof picture.width === 'number' &&
    Number.isFinite(picture.width) &&
    picture.width > 0 &&
    typeof picture.height === 'number' &&
    Number.isFinite(picture.height) &&
    picture.height > 0 &&
    typeof picture.camera === 'string' &&
    picture.file === undefined
  );
}

function validEntry(value: unknown): value is AlbumEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<AlbumEntry>;
  return (
    typeof entry.poiId === 'string' &&
    entry.poiId.length > 0 &&
    typeof entry.nameZh === 'string' &&
    typeof entry.savedAt === 'number' &&
    Number.isFinite(entry.savedAt) &&
    validDate(entry.date) &&
    typeof entry.note === 'string' &&
    typeof entry.caption === 'string' &&
    LAYOUTS.some((layout) => layout.id === entry.layout) &&
    (entry.photo === null || validPhoto(entry.photo))
  );
}

function readAlbum(): AlbumEntry[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === null) return [];

  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || !parsed.every(validEntry)) {
    throw new Error('Invalid collage album');
  }

  const entries: AlbumEntry[] = parsed;
  if (new Set(entries.map((entry) => entry.poiId)).size !== entries.length) {
    throw new Error('Duplicate collage records');
  }

  return entries.sort((a, b) => b.savedAt - a.savedAt);
}

function openLibrary(): Library {
  try {
    return { entries: readAlbum(), error: '' };
  } catch {
    return {
      entries: [],
      error: '本地相册暂时无法读取。原有数据会保留，仍可制作并导出拼图。',
    };
  }
}

function isStorageFull(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const exception = error as { name?: string; code?: number };
  return (
    exception.name === 'QuotaExceededError' ||
    exception.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    exception.code === 22 ||
    exception.code === 1014
  );
}

function writeAlbum(entries: AlbumEntry[]): void {
  const serialized = JSON.stringify(
    entries,
    (key: string, value: unknown) => (key === 'file' ? undefined : value),
  );
  window.localStorage.setItem(STORAGE_KEY, serialized);
}

function retainOriginals(
  incoming: AlbumEntry[],
  previous: AlbumEntry[],
): AlbumEntry[] {
  const cache = new Map(previous.map((entry) => [entry.poiId, entry] as const));
  return incoming.map((entry) => {
    const old = cache.get(entry.poiId);
    if (
      entry.photo &&
      !entry.photo.file &&
      old?.photo?.file &&
      old.photo.dataUrl === entry.photo.dataUrl &&
      old.photo.width === entry.photo.width &&
      old.photo.height === entry.photo.height
    ) {
      return { ...entry, photo: old.photo };
    }
    return entry;
  });
}

function decodeImage(
  input: File | string,
  signal: AbortSignal,
): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error('Image read cancelled'));
      return;
    }

    const url = typeof input === 'string' ? input : URL.createObjectURL(input);
    const image = new Image();
    image.decoding = 'async';

    function release(): void {
      image.onload = null;
      image.onerror = null;
      signal.removeEventListener('abort', cancel);
      if (typeof input !== 'string') URL.revokeObjectURL(url);
    }

    function cancel(): void {
      release();
      image.removeAttribute('src');
      reject(new Error('Image read cancelled'));
    }

    function fail(): void {
      release();
      reject(new Error('Unable to decode image'));
    }

    image.onload = () => {
      if (!image.naturalWidth || !image.naturalHeight) {
        fail();
        return;
      }
      release();
      resolve(image);
    };

    image.onerror = fail;
    signal.addEventListener('abort', cancel, { once: true });

    try {
      image.src = url;
    } catch {
      fail();
    }
  });
}

function compressedPhoto(
  image: HTMLImageElement,
  maxSide = 900,
  quality = 0.8,
): string {
  const ratio = Math.min(
    1,
    maxSide / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));

  try {
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Canvas unavailable');

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.fillStyle = '#fffaf0';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    let result = canvas.toDataURL('image/webp', quality);
    if (!result.startsWith('data:image/webp')) {
      result = canvas.toDataURL('image/jpeg', quality);
    }
    if (!/^data:image\/(?:webp|jpeg);base64,/i.test(result)) {
      throw new Error('Image compression failed');
    }
    return result;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

const EMPTY_METADATA: CaptureMetadata = { date: '', camera: '' };

function readTiffMetadata(view: DataView): CaptureMetadata {
  if (view.byteLength < 8) return EMPTY_METADATA;

  const byteOrder = view.getUint16(0, false);
  if (byteOrder !== 0x4949 && byteOrder !== 0x4d4d) return EMPTY_METADATA;

  const little = byteOrder === 0x4949;
  const u16 = (offset: number) => view.getUint16(offset, little);
  const u32 = (offset: number) => view.getUint32(offset, little);

  if (u16(2) !== 42) return EMPTY_METADATA;

  function directory(offset: number): Map<number, number> {
    const result = new Map<number, number>();
    if (offset < 8 || offset + 2 > view.byteLength) return result;

    const count = Math.min(u16(offset), 512);
    for (let i = 0; i < count; i += 1) {
      const address = offset + 2 + i * 12;
      if (address + 12 > view.byteLength) break;
      result.set(u16(address), address);
    }
    return result;
  }

  function numeric(
    entries: Map<number, number>,
    tag: number,
  ): number | null {
    const address = entries.get(tag);
    if (address === undefined) return null;

    const type = u16(address + 2);
    const count = u32(address + 4);
    if (count === 0) return null;

    if (type === 3 && count <= 2) return u16(address + 8);
    if (type === 4 && count === 1) return u32(address + 8);

    if (type === 5) {
      const offset = u32(address + 8);
      if (offset + 8 > view.byteLength) return null;
      const denominator = u32(offset + 4);
      return denominator ? u32(offset) / denominator : null;
    }
    return null;
  }

  function dateField(entries: Map<number, number>, tag: number): string {
    const address = entries.get(tag);
    if (address === undefined || u16(address + 2) !== 2) return '';

    const count = u32(address + 4);
    const offset = u32(address + 8);
    if (count < 10 || offset + 10 > view.byteLength) return '';

    let text = '';
    for (let i = 0; i < 10; i += 1) {
      text += String.fromCharCode(view.getUint8(offset + i));
    }

    const day = text.replace(/:/g, '-');
    return validDate(day) ? day : '';
  }

  const primary = directory(u32(4));
  const exifOffset = numeric(primary, 0x8769);
  const exif = exifOffset ? directory(exifOffset) : primary;
  const date = dateField(exif, 0x9003) || dateField(exif, 0x9004);

  const focalLength = numeric(exif, 0x920a);
  const aperture = numeric(exif, 0x829d);
  const exposure = numeric(exif, 0x829a);
  const iso = numeric(exif, 0x8827);
  const values: string[] = [];

  const decimal = (value: number) => String(Math.round(value * 100) / 100);

  if (focalLength && focalLength > 0 && focalLength < 10000) {
    values.push(`${decimal(focalLength)} mm`);
  }
  if (aperture && aperture > 0 && aperture < 256) {
    values.push(`f/${decimal(aperture)}`);
  }
  if (exposure && exposure > 0 && exposure <= 86400) {
    values.push(
      exposure <= 0.5
        ? `1/${Math.round(1 / exposure)} s`
        : `${decimal(exposure)} s`,
    );
  }
  if (iso && iso > 0 && iso < 10000000) {
    values.push(`ISO ${Math.round(iso)}`);
  }

  return { date, camera: values.join('   ·   ') };
}

async function readCaptureMetadata(file: File): Promise<CaptureMetadata> {
  try {
    const buffer = await file.slice(0, 524288).arrayBuffer();
    const view = new DataView(buffer);
    if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) {
      return EMPTY_METADATA;
    }

    let position = 2;
    while (position + 4 <= view.byteLength) {
      if (view.getUint8(position) !== 0xff) break;
      while (
        position < view.byteLength &&
        view.getUint8(position) === 0xff
      ) {
        position += 1;
      }

      if (position + 3 > view.byteLength) break;
      const marker = view.getUint8(position);
      position += 1;

      if (marker === 0xda || marker === 0xd9) break;
      if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) continue;

      const length = view.getUint16(position);
      if (length < 2 || position + length > view.byteLength) break;

      if (
        marker === 0xe1 &&
        length >= 16 &&
        view.getUint32(position + 2) === 0x45786966 &&
        view.getUint16(position + 6) === 0
      ) {
        return readTiffMetadata(
          new DataView(buffer, position + 8, length - 8),
        );
      }

      position += length;
    }
  } catch {
    return EMPTY_METADATA;
  }

  return EMPTY_METADATA;
}

const BASE_PALETTE: Palette = {
  ink: '#183f43',
  deep: '#245c60',
  middle: '#5c9995',
  light: '#b9d6c9',
  sky: '#d9e9df',
  accent: '#c95e37',
};

const PALETTES: readonly Palette[] = [
  BASE_PALETTE,
  {
    ink: '#1c354b',
    deep: '#315878',
    middle: '#719cb4',
    light: '#bdd4df',
    sky: '#e0edf1',
    accent: '#c85f42',
  },
  {
    ink: '#493447',
    deep: '#805064',
    middle: '#b6838a',
    light: '#e2c0bd',
    sky: '#f4e4db',
    accent: '#b64c36',
  },
  {
    ink: '#293f35',
    deep: '#40664e',
    middle: '#7fa17f',
    light: '#c4d5af',
    sky: '#e8edda',
    accent: '#b55a2e',
  },
  {
    ink: '#373550',
    deep: '#555782',
    middle: '#8d91ba',
    light: '#cbd0e6',
    sky: '#e9e9f3',
    accent: '#bd553c',
  },
  {
    ink: '#483829',
    deep: '#7c5537',
    middle: '#b69268',
    light: '#e1cba8',
    sky: '#f2e7d4',
    accent: '#ae4934',
  },
];

const SANS =
  '"PingFang SC","Microsoft YaHei","Hiragino Sans","Noto Sans CJK SC","Yu Gothic",sans-serif';
const SERIF =
  '"Songti SC","Noto Serif CJK SC","Hiragino Mincho ProN","Yu Mincho","SimSun",serif';
const MONO = '"SFMono-Regular",Consolas,"Liberation Mono",monospace';
const PAPER = '#fff9ed';
const SEAL = '#b84b36';

function hashString(value: string): number {
  let result = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    result = Math.imul(result ^ value.charCodeAt(i), 16777619);
  }
  return result >>> 0;
}

function randomSource(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makePlate(
  spot: Spot,
  draft: CollageDraft,
  image: HTMLImageElement | null,
): Plate {
  const paletteIndex =
    hashString(spot.works[0]?.workId ?? spot.region) % PALETTES.length;
  const area = locationName(spot);
  const noteText = draft.note.trim();
  const date = validDate(draft.date)
    ? draft.date.replace(/-/g, '.')
    : '日期未记';
  const voice = draft.caption.trim()
    ? { label: '自定字幕', text: draft.caption.trim() }
    : automaticCaption(spot, Boolean(image));
  const note = noteText
    ? { label: '巡礼手记', text: noteText }
    : spot.bestTime.trim()
      ? { label: '推荐时段', text: spot.bestTime.trim() }
      : { label: '拍摄地点', text: area };

  return {
    spot,
    draft,
    image,
    palette: PALETTES[paletteIndex] ?? BASE_PALETTE,
    seed: hashString(spot.id),
    area,
    date,
    latitude: coordinate(spot.lat, true),
    longitude: coordinate(spot.lng, false),
    works: workNames(spot),
    scene: spot.animeScene.trim() || spot.tips.trim() || spot.access.trim() || area,
    voice,
    note,
    camera: draft.photo
      ? draft.photo.camera ||
        `${draft.photo.width} × ${draft.photo.height} PX`
      : 'NEXT FRAME   /   LOCATION SCOUT',
  };
}

function rectangle(
  context: Context,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string | CanvasGradient,
): void {
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
}

function outline(
  context: Context,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
  thickness = 1,
): void {
  context.strokeStyle = color;
  context.lineWidth = thickness;
  context.strokeRect(x, y, width, height);
}

function rule(
  context: Context,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  thickness = 1,
): void {
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.strokeStyle = color;
  context.lineWidth = thickness;
  context.stroke();
}

function circle(
  context: Context,
  x: number,
  y: number,
  radius: number,
  color: string,
  stroke = false,
  thickness = 1,
): void {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  if (stroke) {
    context.lineWidth = thickness;
    context.strokeStyle = color;
    context.stroke();
  } else {
    context.fillStyle = color;
    context.fill();
  }
}

function cleanText(text: string): string {
  return text.replace(/\s+/gu, ' ').trim();
}

function fontString(size: number, family: string, weight: number): string {
  return `${weight} ${size}px ${family}`;
}

function lineText(
  context: Context,
  value: string,
  x: number,
  centerY: number,
  width: number,
  size: number,
  color: string,
  family = SANS,
  alignment: Alignment = 'left',
  weight = 600,
): void {
  const content = cleanText(value);
  if (!content || width <= 0) return;

  context.save();
  context.fillStyle = color;
  context.textBaseline = 'middle';
  context.textAlign = alignment;
  context.font = fontString(size, family, weight);

  const measured = context.measureText(content).width;
  if (measured > width) {
    const fitted = Math.max(size * 0.68, (size * width) / measured);
    context.font = fontString(fitted, family, weight);
  }

  const anchor =
    alignment === 'center'
      ? x + width / 2
      : alignment === 'right'
        ? x + width
        : x;

  context.fillText(content, anchor, centerY, width);
  context.restore();
}

function wrappedLines(
  context: Context,
  characters: string[],
  width: number,
  maximumLines: number,
): string[] {
  const result: string[] = [];
  let start = 0;

  while (start < characters.length && result.length <= maximumLines) {
    while (characters[start] === ' ') start += 1;
    if (start >= characters.length) break;

    let low = start + 1;
    let high = characters.length;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      const test = characters.slice(start, middle).join('');
      if (context.measureText(test).width <= width) low = middle;
      else high = middle - 1;
    }

    let end = low;
    if (end < characters.length && end - start > 1) {
      const next = characters[end] ?? '';
      const last = characters[end - 1] ?? '';

      if (/[，。！？、；：）】》」』”’…,.!?:;]/u.test(next)) {
        end -= 1;
      } else if (/[（【《「『“‘]/u.test(last)) {
        end -= 1;
      } else if (/[A-Za-z0-9]/.test(last) && /[A-Za-z0-9]/.test(next)) {
        const candidate = characters.slice(start, end).join('');
        const space = candidate.lastIndexOf(' ');
        if (space > candidate.length * 0.6) {
          end = start + Array.from(candidate.slice(0, space)).length;
        }
      }
    }

    end = Math.max(start + 1, end);
    result.push(characters.slice(start, end).join('').trim());
    start = end;
  }

  return result;
}

function textBlock(
  context: Context,
  value: string,
  x: number,
  y: number,
  width: number,
  height: number,
  maxSize: number,
  minSize: number,
  color: string,
  family = SERIF,
  alignment: Alignment = 'left',
  weight = 500,
): void {
  const content = cleanText(value);
  if (!content || width <= 0 || height <= 0) return;

  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  context.fillStyle = color;
  context.textBaseline = 'middle';
  context.textAlign = alignment;

  const characters = Array.from(content);
  let size = maxSize;
  let lineHeight = 0;
  let maxRows = 1;
  let rows: string[] = [];

  for (;;) {
    context.font = fontString(size, family, weight);
    lineHeight = Math.round(size * 1.32);
    maxRows = Math.max(1, Math.floor(height / lineHeight));
    rows = wrappedLines(context, characters, width, maxRows);
    if (rows.length <= maxRows || size <= minSize) break;
    size -= 1;
  }

  if (rows.length > maxRows) {
    rows = rows.slice(0, maxRows);
    const tail = Array.from(rows[maxRows - 1] ?? '');
    while (tail.length && context.measureText(`${tail.join('')}…`).width > width) {
      tail.pop();
    }
    rows[maxRows - 1] = `${tail.join('')}…`;
  }

  const startY = y + (height - rows.length * lineHeight) / 2 + lineHeight / 2;
  const anchor =
    alignment === 'center'
      ? x + width / 2
      : alignment === 'right'
        ? x + width
        : x;

  rows.forEach((row, index) => {
    context.fillText(row, anchor, startY + index * lineHeight, width);
  });
  context.restore();
}

function paperTexture(
  context: Context,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
  seed: number,
): void {
  rectangle(context, x, y, width, height, color);
  const random = randomSource(seed);
  const count = Math.min(2400, Math.ceil((width * height) / 520));

  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  context.beginPath();

  for (let index = 0; index < count; index += 1) {
    const px = x + random() * width;
    const py = y + random() * height;
    context.moveTo(px, py);
    context.lineTo(px + 1 + random() * 6, py + random() * 2 - 1);
  }

  context.strokeStyle = 'rgba(95,71,46,.105)';
  context.lineWidth = 0.7;
  context.stroke();
  context.restore();
}

function filmHoles(context: Context, color: string): void {
  for (let index = 0; index < 32; index += 1) {
    const x = index * 40 + 10;
    rectangle(context, x, 10, 20, 11, color);
    rectangle(context, x, CANVAS_HEIGHT - 21, 20, 11, color);
  }
}

function viewfinder(
  context: Context,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
): void {
  const inset = 17;
  const length = Math.min(28, width / 8, height / 8);

  context.save();
  context.strokeStyle = color;
  context.lineWidth = 2.4;
  context.beginPath();

  for (const directionX of [-1, 1]) {
    for (const directionY of [-1, 1]) {
      const px = directionX < 0 ? x + inset : x + width - inset;
      const py = directionY < 0 ? y + inset : y + height - inset;
      context.moveTo(px - directionX * length, py);
      context.lineTo(px, py);
      context.lineTo(px, py - directionY * length);
    }
  }

  context.stroke();
  context.restore();
}

function drawWheel(
  context: Context,
  x: number,
  y: number,
  radius: number,
  palette: Palette,
  night: boolean,
): void {
  const frame = night ? '#fae2ad' : palette.ink;
  rule(context, x, y, x - radius * 0.52, y + radius * 1.23, frame, 7);
  rule(context, x, y, x + radius * 0.52, y + radius * 1.23, frame, 7);
  circle(context, x, y, radius, frame, true, 4);
  circle(context, x, y, radius * 0.91, frame, true, 1.6);

  for (let i = 0; i < 24; i += 1) {
    const angle = (i * Math.PI * 2) / 24;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    rule(context, x, y, px, py, frame, 1.2);
    rule(context, px, py, px, py + 7, frame, 1.6);
    rectangle(
      context,
      px - 7,
      py + 6,
      14,
      12,
      i % 3 === 0 ? palette.accent : night ? '#f5d495' : palette.deep,
    );
  }

  circle(context, x, y, 13, frame);
  circle(context, x, y, 7, palette.accent);
}

function drawTrain(
  context: Context,
  width: number,
  palette: Palette,
  night: boolean,
  random: () => number,
): void {
  const ink = night ? '#132c38' : palette.ink;
  const carriageWidth = Math.min(250, width * 0.39);
  const trainWidth = carriageWidth * 3;
  const origin = width * 0.53 - trainWidth * 0.5;

  context.save();
  context.translate(0, 348);
  context.rotate(-0.022);

  rectangle(context, -20, 66, width + 50, 16, ink);
  rule(context, -20, 63, width + 30, 63, '#f7e7c1', 3);

  for (let x = -30; x < width + 100; x += 112) {
    rectangle(context, x, 78, 13, 108, ink);
    rule(context, x + 7, 82, x + 111, 144, ink, 3);
  }

  for (let car = 0; car < 3; car += 1) {
    const left = origin + car * carriageWidth;
    const bodyWidth = carriageWidth - 4;
    rectangle(context, left, 3, bodyWidth, 53, '#f6ebce');
    rectangle(context, left + 3, 0, bodyWidth - 6, 6, palette.deep);
    rectangle(context, left, 37, bodyWidth, 9, palette.accent);
    rectangle(context, left, 48, bodyWidth, 5, palette.deep);
    outline(context, left, 3, bodyWidth, 53, ink, 2);

    const windowWidth = (bodyWidth - 24) / 7;
    for (let index = 0; index < 7; index += 1) {
      const wx = left + 6 + index * (windowWidth + 2);
      rectangle(
        context,
        wx,
        11,
        windowWidth - 2,
        19,
        night && random() > 0.3 ? '#f4cc75' : palette.deep,
      );
      rule(context, wx, 14, wx + windowWidth - 2, 14, '#c9ddd8', 1);
    }

    circle(context, left + 22, 58, 6, ink);
    circle(context, left + bodyWidth - 22, 58, 6, ink);
  }

  const poleDistance = Math.max(190, width / 3.5);
  for (let x = 39; x < width + poleDistance; x += poleDistance) {
    rule(context, x, -150, x, 69, ink, 5);
    rule(context, x - 25, -130, x + 33, -130, ink, 4);
    rule(context, x, -112, x + 25, -130, ink, 2);
    context.beginPath();
    context.moveTo(x - poleDistance, -130);
    context.quadraticCurveTo(x - poleDistance / 2, -112, x, -130);
    context.strokeStyle = ink;
    context.lineWidth = 1.6;
    context.stroke();
  }

  context.restore();
}

function drawDessert(
  context: Context,
  x: number,
  palette: Palette,
): void {
  context.save();
  context.translate(x, 0);
  rectangle(context, -500, 413, 1000, 87, '#d7b998');
  rule(context, -500, 414, 500, 414, palette.ink, 3);

  context.beginPath();
  context.ellipse(0, 445, 119, 23, 0, 0, Math.PI * 2);
  context.fillStyle = '#fff5dd';
  context.fill();
  context.strokeStyle = palette.deep;
  context.lineWidth = 3;
  context.stroke();

  rule(context, 0, 342, 0, 429, palette.deep, 10);
  rule(context, -43, 431, 43, 431, palette.deep, 5);

  context.beginPath();
  context.moveTo(-86, 196);
  context.bezierCurveTo(-78, 299, -32, 356, 0, 356);
  context.bezierCurveTo(32, 356, 78, 299, 86, 196);
  context.closePath();
  context.fillStyle = '#edf0d6';
  context.fill();
  context.strokeStyle = palette.deep;
  context.lineWidth = 4;
  context.stroke();

  context.save();
  context.clip();
  rectangle(context, -90, 293, 180, 65, '#b67c57');
  rectangle(context, -90, 263, 180, 30, '#f9e6b9');
  rectangle(context, -90, 222, 180, 41, palette.accent);
  context.restore();

  circle(context, -43, 183, 46, '#f5e1b8');
  circle(context, 38, 178, 46, '#ecb9ac');
  circle(context, -3, 139, 49, '#fff2d4');
  circle(context, 7, 89, 22, '#ba4738');
  rule(context, 7, 70, 20, 43, palette.deep, 4);
  rule(context, 48, 163, 91, 72, '#bd8559', 14);
  rule(context, 52, 151, 84, 84, '#f1d49b', 3);
  context.restore();
}

function illustratedScene(
  context: Context,
  plate: Plate,
  x: number,
  y: number,
  width: number,
  height: number,
  fullColor: boolean,
): void {
  const { spot, palette } = plate;
  const random = randomSource(plate.seed + (fullColor ? 93 : 17));
  const night =
    spot.category === 'night-view' ||
    Boolean(spot.nightViewMeta) ||
    (Boolean(spot.ferrisWheelMeta) && fullColor);
  const wheel = spot.category === 'ferris-wheel' || Boolean(spot.ferrisWheelMeta);
  const dessert = spot.category === 'sweets' || Boolean(spot.sweetsMeta);
  const scale = height / 500;
  const w = width / scale;

  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  context.translate(x, y);
  context.scale(scale, scale);

  const sky = context.createLinearGradient(0, 0, 0, 370);
  sky.addColorStop(0, night ? '#14293f' : fullColor ? '#85b6c6' : palette.sky);
  sky.addColorStop(0.65, night ? '#495372' : fullColor ? '#f7d9b4' : '#f8ecce');
  sky.addColorStop(1, night ? '#ba887f' : '#fff0ce');
  rectangle(context, 0, 0, w, 500, sky);

  const sunX = w * (0.62 + random() * 0.15);
  const sunY = 82 + random() * 55;
  circle(context, sunX, sunY, night ? 35 : 46, night ? '#f6e8ba' : '#efab70');

  if (night) {
    circle(context, sunX + 15, sunY - 9, 33, '#263b55');
    for (let i = 0; i < Math.ceil(w / 17); i += 1) {
      circle(context, random() * w, random() * 230, random() * 1.7 + 0.5, '#ffedbf');
    }
  } else {
    context.save();
    context.globalAlpha = 0.55;
    for (let i = 0; i < 12; i += 1) {
      const cx = random() * w;
      const cy = 37 + random() * 154;
      const length = 55 + random() * 150;
      rule(context, cx, cy, cx + length, cy, '#fff9e8', 2 + random() * 4);
      rule(context, cx + 22, cy + 7, cx + length * 0.85, cy + 7, '#fff9e8', 1.5);
    }
    context.restore();
  }

  for (let layer = 0; layer < 3; layer += 1) {
    const base = 206 + layer * 49;
    const amplitude = 42 - layer * 7;
    const phase = random() * Math.PI * 2;
    const fill =
      layer === 0
        ? night ? '#68728a' : palette.light
        : layer === 1
          ? night ? '#3f536b' : palette.middle
          : night ? '#263f52' : palette.deep;

    context.beginPath();
    context.moveTo(-10, 450);

    for (let px = -10; px <= w + 18; px += 14) {
      const py =
        base +
        Math.sin(px * 0.009 + phase) * amplitude +
        Math.sin(px * 0.022 + phase * 1.5) * 15 +
        random() * 8;

      context.lineTo(px, py);
    }

    context.lineTo(w + 18, 450);
    context.closePath();
    context.fillStyle = fill;
    context.fill();
    context.strokeStyle = night ? '#293d52' : palette.deep;
    context.lineWidth = 1.3;
    context.stroke();
  }

  const urban =
    night ||
    wheel ||
    spot.region === 'kanto' ||
    spot.category === 'transit';

  if (urban) {
    let px = -12;
    while (px < w + 15) {
      const buildingWidth = 14 + random() * 40;
      const buildingHeight = 14 + random() * (night ? 130 : 73);
      const py = 344 - buildingHeight;
      rectangle(context, px, py, buildingWidth, buildingHeight, night ? '#1a3447' : palette.ink);

      if (random() > 0.6) {
        rule(context, px + 8, py, px + 8, py - 15, palette.ink, 1.2);
      }

      for (let wy = py + 7; wy < 338; wy += 11) {
        for (let wx = px + 4; wx < px + buildingWidth - 4; wx += 9) {
          if (random() > 0.48) {
            rectangle(context, wx, wy, 4, 4, night ? '#f8d493' : palette.light);
          }
        }
      }
      px += buildingWidth + 2;
    }
  }

  const water = context.createLinearGradient(0, 337, 0, 500);
  water.addColorStop(0, night ? '#466379' : palette.middle);
  water.addColorStop(1, night ? '#18374a' : palette.deep);
  rectangle(context, 0, 337, w, 163, water);

  for (let i = 0; i < Math.ceil(w / 4); i += 1) {
    const px = random() * w;
    const py = 339 + random() * 161;
    const reflection = Math.abs(px - sunX) < 45 + random() * 35;
    rule(
      context,
      px,
      py,
      px + 4 + random() * 34,
      py,
      reflection ? 'rgba(255,219,155,.65)' : 'rgba(246,245,215,.28)',
      random() * 1.5 + 0.5,
    );
  }

  if (dessert) {
    drawDessert(context, w * 0.52, palette);
  } else if (wheel) {
    drawWheel(context, w * 0.54, 212, Math.min(145, w * 0.31), palette, night);
    rectangle(context, 0, 371, w, 14, palette.ink);
  } else if (spot.category === 'nature' || spot.category === 'private-onsen') {
    const foreground = night ? '#102f36' : palette.ink;
    for (let i = 0; i < 17; i += 1) {
      const px = random() * w;
      const treeHeight = 45 + random() * 110;
      const base = 465 + random() * 55;

      context.beginPath();
      context.moveTo(px, base - treeHeight);
      context.lineTo(px - treeHeight * 0.25, base);
      context.lineTo(px + treeHeight * 0.25, base);
      context.closePath();
      context.fillStyle = foreground;
      context.fill();
    }
    rule(context, 0, 455, w, 455, foreground, 5);
  } else {
    drawTrain(context, w, palette, night, random);
  }

  if (!night && !dessert) {
    for (let i = 0; i < 5; i += 1) {
      const bx = w * 0.1 + random() * w * 0.29;
      const by = 70 + random() * 86;
      context.beginPath();
      context.moveTo(bx - 10, by - 2);
      context.quadraticCurveTo(bx - 3, by - 8, bx, by);
      context.quadraticCurveTo(bx + 4, by - 8, bx + 11, by - 4);
      context.strokeStyle = palette.ink;
      context.lineWidth = 1.8;
      context.stroke();
    }
  }

  if (!fullColor) {
    rectangle(context, 0, 0, w, 500, 'rgba(255,245,220,.12)');
    context.save();
    context.globalAlpha = 0.14;
    context.beginPath();

    for (let i = 0; i < 580; i += 1) {
      const px = random() * w;
      const py = random() * 500;
      context.moveTo(px, py);
      context.lineTo(px + 2 + random() * 8, py + random() * 2);
    }

    context.strokeStyle = palette.ink;
    context.lineWidth = 0.7;
    context.stroke();
    context.restore();
  }

  context.restore();
  viewfinder(context, x, y, width, height, 'rgba(255,250,232,.83)');
}

function drawPhoto(
  context: Context,
  plate: Plate,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const image = plate.image;

  if (image && image.naturalWidth > 0 && image.naturalHeight > 0) {
    context.save();
    context.beginPath();
    context.rect(x, y, width, height);
    context.clip();
    rectangle(context, x, y, width, height, PAPER);

    const ratio = Math.max(
      width / image.naturalWidth,
      height / image.naturalHeight,
    );
    const sourceWidth = width / ratio;
    const sourceHeight = height / ratio;
    const sourceX = Math.max(0, (image.naturalWidth - sourceWidth) / 2);
    const sourceY = Math.max(0, (image.naturalHeight - sourceHeight) / 2);

    context.drawImage(
      image,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      x,
      y,
      width,
      height,
    );

    context.restore();
    return;
  }

  illustratedScene(context, plate, x, y, width, height, true);
  rectangle(context, x, y, width, height, 'rgba(10,29,35,.13)');

  const labelWidth = Math.min(515, width * 0.84);
  const labelHeight = Math.min(126, height * 0.38);
  const left = x + (width - labelWidth) / 2;
  const top = y + (height - labelHeight) / 2 - 8;

  rectangle(context, left, top, labelWidth, labelHeight, 'rgba(19,43,46,.84)');
  outline(context, left + 7, top + 7, labelWidth - 14, labelHeight - 14, '#e8dbb7', 1.3);
  lineText(
    context,
    'NEXT FRAME   /   旅の予告',
    left + 18,
    top + labelHeight * 0.31,
    labelWidth - 36,
    17,
    '#edcf9d',
    MONO,
    'center',
    500,
  );
  lineText(
    context,
    '待打卡分镜预告卡',
    left + 20,
    top + labelHeight * 0.66,
    labelWidth - 40,
    34,
    PAPER,
    SERIF,
    'center',
    700,
  );
}

function workRibbon(
  context: Context,
  plate: Plate,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const { palette, works } = plate;
  rectangle(context, x, y, width, height, palette.deep);
  rectangle(context, x, y, 8, height, palette.accent);
  rectangle(context, x + 11, y, 4, height, palette.light);

  const tagWidth = Math.min(108, width * 0.2);

  lineText(
    context,
    works.length ? 'WORKS' : 'AREA',
    x + 22,
    y + height / 2,
    tagWidth - 24,
    16,
    '#e4e3cc',
    MONO,
    'center',
    600,
  );

  rule(
    context,
    x + tagWidth + 5,
    y + 14,
    x + tagWidth + 5,
    y + height - 14,
    'rgba(255,255,255,.42)',
    1,
  );

  const titles = works.length
    ? works
        .map((title) => title.startsWith('《') ? title : `《${title}》`)
        .join('  ·  ')
    : `${REGION_META[plate.spot.region].nameZh} · ${plate.area}`;

  textBlock(
    context,
    titles,
    x + tagWidth + 18,
    y + 4,
    width - tagWidth - 31,
    height - 8,
    24,
    12,
    PAPER,
    SANS,
    'left',
    600,
  );
}

function journalNote(
  context: Context,
  plate: Plate,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const { palette, note } = plate;
  const labelWidth = Math.min(170, width * 0.19);

  lineText(
    context,
    note.label,
    x,
    y + height * 0.4,
    labelWidth - 15,
    24,
    palette.accent,
    SERIF,
    'left',
    700,
  );
  lineText(
    context,
    note.label === '巡礼手记' ? 'MY JOURNAL' : 'FIELD NOTES',
    x,
    y + height * 0.72,
    labelWidth - 15,
    14,
    palette.deep,
    MONO,
    'left',
    500,
  );

  rule(
    context,
    x + labelWidth,
    y + 8,
    x + labelWidth,
    y + height - 8,
    palette.middle,
    1.5,
  );

  textBlock(
    context,
    note.text,
    x + labelWidth + 23,
    y,
    width - labelWidth - 23,
    height,
    29,
    14,
    palette.ink,
    SERIF,
    'left',
    500,
  );
}

function drawPostmark(
  context: Context,
  plate: Plate,
  x: number,
  y: number,
  radius: number,
): void {
  context.save();
  context.translate(x, y);
  context.rotate(-0.13);
  context.globalAlpha = 0.9;

  circle(context, 0, 0, radius, SEAL, true, 3.5);
  circle(context, 0, 0, radius - 8, SEAL, true, 1.5);

  const contentWidth = radius * 1.65;
  const left = -contentWidth / 2;

  lineText(context, '聖 地 巡 礼', left, -66, contentWidth, 24, SEAL, SERIF, 'center', 700);
  rule(context, -83, -43, 83, -43, SEAL, 1.6);
  lineText(context, plate.date, left, -23, contentWidth, 23, SEAL, MONO, 'center', 700);
  lineText(context, plate.latitude, left, 8, contentWidth, 17, SEAL, MONO, 'center', 600);
  lineText(context, plate.longitude, left, 32, contentWidth, 17, SEAL, MONO, 'center', 600);
  rule(context, -74, 49, 74, 49, SEAL, 1.6);

  lineText(
    context,
    plate.image ? '撮影済' : '下見',
    left,
    72,
    contentWidth,
    19,
    SEAL,
    SERIF,
    'center',
    700,
  );

  context.restore();
}

function verticalJapanese(
  context: Context,
  name: string,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
): void {
  const characters = Array.from(name.replace(/\s+/gu, ''));
  if (!characters.length) return;

  const columns = Math.min(3, Math.max(1, Math.ceil(characters.length / 15)));
  const rows = Math.ceil(characters.length / columns);
  const columnWidth = width / columns;
  const size = Math.min(37, columnWidth * 0.83, height / (rows * 1.13));
  const step = size * 1.13;

  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();

  characters.forEach((character, index) => {
    const column = Math.floor(index / rows);
    const row = index % rows;
    const columnCount = Math.min(rows, characters.length - column * rows);
    const cx = x + width - columnWidth * (column + 0.5);
    const cy = y + (height - columnCount * step) / 2 + (row + 0.5) * step;

    context.save();
    context.translate(cx, cy);
    if (/[ー─〜～（）()「」『』【】]/u.test(character)) {
      context.rotate(Math.PI / 2);
    }
    lineText(
      context,
      character,
      -columnWidth / 2,
      0,
      columnWidth,
      size,
      color,
      SERIF,
      'center',
      600,
    );
    context.restore();
  });

  context.restore();
}

function drawSideBySide(context: Context, plate: Plate): void {
  const { palette, spot } = plate;

  rectangle(context, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT, palette.ink);
  filmHoles(context, '#d9ccb0');
  paperTexture(context, 30, 38, 1220, 1004, PAPER, plate.seed);

  rectangle(context, 64, 68, 12, 24, palette.accent);
  lineText(
    context,
    '聖地巡礼    /    SCENE & LOCATION',
    88,
    81,
    665,
    20,
    palette.deep,
    MONO,
    'left',
    600,
  );
  lineText(
    context,
    plate.image ? '实拍对比  ·  ON LOCATION' : '待打卡分镜预告卡',
    776,
    81,
    440,
    21,
    palette.accent,
    SANS,
    'right',
    600,
  );

  textBlock(context, spot.nameZh, 64, 103, 680, 78, 55, 22, palette.ink, SERIF, 'left', 700);
  textBlock(
    context,
    spot.nameJa || spot.nameZh,
    760,
    110,
    456,
    65,
    31,
    16,
    palette.deep,
    SERIF,
    'right',
    500,
  );

  rule(context, 64, 196, 1216, 196, palette.ink, 2);

  rectangle(context, 64, 216, 560, 50, palette.ink);
  rectangle(context, 656, 216, 560, 50, palette.ink);

  lineText(context, '01   原作分镜', 82, 241, 273, 23, PAPER, SANS);
  lineText(context, 'STORYBOARD', 361, 241, 244, 16, palette.light, MONO, 'right');
  lineText(
    context,
    plate.image ? '02   现场实拍' : '02   机位预告',
    674,
    241,
    290,
    23,
    PAPER,
    SANS,
  );
  lineText(context, 'LOCATION', 968, 241, 229, 16, palette.light, MONO, 'right');

  illustratedScene(context, plate, 64, 266, 560, 250, false);
  workRibbon(context, plate, 64, 516, 560, 66);

  rectangle(context, 64, 582, 560, 278, '#f3ecdc');
  lineText(context, '机位回溯', 82, 605, 524, 17, palette.deep, SANS, 'left', 700);
  textBlock(context, plate.scene, 82, 621, 524, 115, 25, 12, palette.ink);

  rule(context, 82, 748, 606, 748, palette.middle, 1.2);
  lineText(context, plate.voice.label, 82, 768, 524, 17, palette.accent, SANS);
  textBlock(
    context,
    plate.voice.text,
    82,
    783,
    524,
    66,
    25,
    12,
    palette.ink,
    SERIF,
    'left',
    600,
  );

  drawPhoto(context, plate, 656, 266, 560, 472);
  outline(context, 656.5, 266.5, 559, 471, 'rgba(20,43,40,.28)', 1);

  rectangle(context, 656, 738, 560, 122, palette.deep);
  lineText(context, plate.date, 676, 774, 227, 30, PAPER, MONO, 'left', 600);
  lineText(context, plate.area, 912, 774, 282, 21, PAPER, SANS, 'right', 500);
  rule(context, 676, 799, 1196, 799, 'rgba(255,255,255,.32)', 1);
  lineText(
    context,
    `${plate.latitude}   /   ${plate.longitude}`,
    676,
    829,
    520,
    22,
    '#f0e2c5',
    MONO,
    'center',
    500,
  );

  rule(context, 64, 888, 1216, 888, palette.ink, 1.5);
  journalNote(context, plate, 72, 903, 1136, 105);
  rule(context, 64, 1022, 1216, 1022, palette.middle, 1);
}

function drawCinema(context: Context, plate: Plate): void {
  const { palette, spot } = plate;
  const x = 42.5;
  const frameWidth = 1195;
  const frameHeight = 500;

  rectangle(context, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT, '#151b20');
  filmHoles(context, '#a89d84');

  drawPhoto(context, plate, x, 30, frameWidth, frameHeight);

  const topShade = context.createLinearGradient(0, 30, 0, 151);
  topShade.addColorStop(0, 'rgba(8,18,25,.68)');
  topShade.addColorStop(1, 'rgba(8,18,25,0)');
  rectangle(context, x, 30, frameWidth, 121, topShade);

  lineText(context, '01   /   CINEMASCOPE   2.39 : 1', 74, 72, 650, 20, PAPER, MONO);
  lineText(
    context,
    plate.image ? `ON LOCATION    ${plate.date}` : '待打卡分镜预告卡',
    728,
    72,
    476,
    21,
    PAPER,
    SANS,
    'right',
  );

  rectangle(context, x, 408, frameWidth, 122, 'rgba(9,18,23,.76)');
  lineText(
    context,
    `—  ${plate.voice.label}  —`,
    83,
    433,
    1114,
    17,
    '#e5cda4',
    SANS,
    'center',
    500,
  );
  textBlock(
    context,
    plate.voice.text,
    94,
    449,
    1092,
    69,
    35,
    16,
    '#fffbee',
    SERIF,
    'center',
    600,
  );

  paperTexture(context, x, 550, frameWidth, frameHeight, '#faf2de', plate.seed + 44);

  rectangle(context, 79, 576, 6, 28, palette.accent);
  lineText(context, '02   /   原作档案', 98, 591, 326, 20, palette.deep, SANS);
  lineText(context, plate.area, 426, 591, 505, 22, palette.deep, SANS, 'right', 500);

  textBlock(context, spot.nameZh, 79, 613, 850, 73, 54, 21, palette.ink, SERIF, 'left', 700);
  textBlock(
    context,
    spot.nameJa || spot.nameZh,
    80,
    687,
    850,
    48,
    30,
    15,
    palette.deep,
    SERIF,
    'left',
    500,
  );

  workRibbon(context, plate, 80, 747, 850, 64);
  drawPostmark(context, plate, 1083, 688, 115);

  textBlock(context, plate.scene, 80, 823, 1120, 100, 26, 13, palette.ink);
  rule(context, 80, 934, 1200, 934, palette.middle, 1.5);
  journalNote(context, plate, 80, 945, 1120, 89);

  for (const px of [21, 1259]) {
    for (let index = 0; index < 10; index += 1) {
      const py = 65 + index * 104;
      rule(context, px - 5, py, px + 5, py, '#928876', 1.5);
    }
  }
}

function drawTape(
  context: Context,
  x: number,
  y: number,
  width: number,
  height: number,
  angle: number,
  seed: number,
): void {
  const random = randomSource(seed);

  context.save();
  context.translate(x, y);
  context.rotate(angle);

  context.beginPath();
  context.moveTo(-width / 2, -height / 2);
  context.lineTo(width / 2, -height / 2);

  for (let index = 1; index <= 8; index += 1) {
    context.lineTo(
      width / 2 - random() * 5,
      -height / 2 + (index * height) / 8,
    );
  }

  context.lineTo(-width / 2, height / 2);
  for (let index = 7; index >= 0; index -= 1) {
    context.lineTo(
      -width / 2 + random() * 5,
      -height / 2 + (index * height) / 8,
    );
  }

  context.closePath();
  context.fillStyle = 'rgba(224,199,144,.76)';
  context.fill();
  context.clip();

  for (let px = -width / 2; px < width / 2; px += 9) {
    rule(context, px, -height / 2, px + 3, height / 2, 'rgba(132,105,60,.13)', 0.8);
  }

  context.restore();
}

function cardPaper(context: Context, seed: number): void {
  context.save();
  context.shadowColor = 'rgba(31,40,33,.27)';
  context.shadowBlur = 23;
  context.shadowOffsetX = 4;
  context.shadowOffsetY = 12;
  rectangle(context, 0, 0, 560, 692, '#fffaf0');
  context.restore();

  paperTexture(context, 0, 0, 560, 692, '#fffaf0', seed);
  outline(context, 0.5, 0.5, 559, 691, 'rgba(91,77,48,.20)', 1);
}

function drawJournal(context: Context, plate: Plate): void {
  const { palette, spot } = plate;

  paperTexture(context, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT, '#e4e3d2', plate.seed);

  for (let x = 0; x <= CANVAS_WIDTH; x += 32) {
    rule(context, x, 0, x, CANVAS_HEIGHT, 'rgba(70,106,97,.105)', 1);
  }
  for (let y = 0; y <= CANVAS_HEIGHT; y += 32) {
    rule(context, 0, y, CANVAS_WIDTH, y, 'rgba(70,106,97,.105)', 1);
  }

  lineText(context, '旅の記録   /   FIELD JOURNAL', 60, 46, 602, 24, palette.ink, MONO);
  lineText(context, plate.area, 670, 46, 550, 24, palette.deep, SANS, 'right', 600);

  context.save();
  context.translate(337, 454);
  context.rotate(-0.052);
  context.translate(-280, -346);
  cardPaper(context, plate.seed + 3);

  illustratedScene(context, plate, 26, 32, 508, 253, false);
  workRibbon(context, plate, 26, 285, 508, 65);
  textBlock(context, spot.nameZh, 27, 360, 506, 70, 39, 19, palette.ink, SERIF, 'left', 700);

  lineText(context, '原作分镜   /   机位回溯', 28, 448, 504, 16, palette.deep, SANS);
  textBlock(context, plate.scene, 28, 460, 504, 112, 23, 12, palette.ink);
  rule(context, 28, 580, 532, 580, palette.middle, 1.3);

  lineText(context, plate.voice.label, 28, 600, 504, 17, palette.accent, SANS);
  textBlock(
    context,
    plate.voice.text,
    28,
    614,
    504,
    62,
    24,
    12,
    palette.ink,
    SERIF,
    'left',
    600,
  );

  drawTape(context, 279, 8, 186, 48, -0.03, plate.seed + 117);
  context.restore();

  context.save();
  context.translate(943, 458);
  context.rotate(0.049);
  context.translate(-280, -346);
  cardPaper(context, plate.seed + 9);

  drawPhoto(context, plate, 26, 32, 424, 497);
  outline(context, 26.5, 32.5, 423, 496, 'rgba(22,43,41,.28)', 1);

  verticalJapanese(
    context,
    spot.nameJa || spot.nameZh,
    462,
    34,
    77,
    493,
    palette.ink,
  );

  rule(context, 27, 547, 533, 547, palette.middle, 1.3);
  lineText(context, plate.date, 28, 574, 280, 31, SEAL, MONO, 'left', 700);
  lineText(
    context,
    plate.image ? '撮影済' : '待打卡',
    320,
    574,
    211,
    22,
    SEAL,
    SERIF,
    'right',
    700,
  );

  lineText(
    context,
    `${plate.latitude}   /   ${plate.longitude}`,
    28,
    611,
    504,
    20,
    palette.ink,
    MONO,
    'left',
    600,
  );

  outline(context, 27, 634, 506, 37, palette.deep, 1.3);
  lineText(context, plate.camera, 37, 653, 486, 17, palette.deep, MONO, 'center', 600);
  drawTape(context, 280, 7, 171, 48, 0.024, plate.seed + 207);

  context.restore();

  context.save();
  context.shadowBlur = 14;
  context.shadowColor = 'rgba(46,54,46,.17)';
  context.shadowOffsetY = 6;
  rectangle(context, 61, 851, 1158, 176, '#fdf6df');
  context.restore();

  paperTexture(context, 61, 851, 1158, 176, '#fdf6df', plate.seed + 13);
  for (let index = 0; index < 4; index += 1) {
    rule(
      context,
      260,
      882 + index * 38,
      1193,
      882 + index * 38,
      'rgba(79,128,132,.20)',
      1,
    );
  }

  journalNote(context, plate, 88, 872, 1101, 133);
  drawTape(context, 126, 857, 111, 31, -0.14, plate.seed + 73);
  drawTape(context, 1151, 1020, 109, 31, -0.16, plate.seed + 77);

  lineText(context, 'SEICHI JUNREI   /   JAPAN', 64, 1054, 630, 15, palette.deep, MONO);
  lineText(
    context,
    plate.image ? 'PHOTO JOURNAL' : '待打卡分镜预告卡',
    720,
    1054,
    496,
    17,
    palette.deep,
    SANS,
    'right',
  );
}

function renderCollage(
  canvas: HTMLCanvasElement,
  plate: Plate,
  scale: number,
): void {
  const width = CANVAS_WIDTH * scale;
  const height = CANVAS_HEIGHT * scale;

  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('Canvas 2D unavailable');

  context.save();
  try {
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';

    switch (plate.draft.layout) {
      case 'side-by-side':
        drawSideBySide(context, plate);
        break;
      case 'cinema-letterbox':
        drawCinema(context, plate);
        break;
      case 'polaroid-journal':
        drawJournal(context, plate);
        break;
    }
  } finally {
    context.restore();
  }
}

async function downloadCollage(plate: Plate): Promise<string> {
  const canvas = document.createElement('canvas');
  let objectUrl: string | null = null;

  try {
    renderCollage(canvas, plate, EXPORT_SCALE);

    const filename = `seichi-compare-${plate.spot.id}.png`;
    const native = isAndroidNativeApp();
    let href: string;
    if (typeof canvas.toBlob === 'function' && (native || typeof URL.createObjectURL === 'function')) {
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, 'image/png');
      });
      if (blob && blob.size > 0) {
        if (native) return saveAndroidFile(filename, blob);
        objectUrl = URL.createObjectURL(blob);
        href = objectUrl;
      } else {
        if (native) throw new Error('未能生成拼图，请检查设备可用内存。');
        href = canvas.toDataURL('image/png');
      }
    } else {
      if (native) throw new Error('请更新 Android 系统 WebView 后重试。');
      href = canvas.toDataURL('image/png');
    }

    if (!href || href === 'data:,') throw new Error('PNG encoding failed');

    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.download = filename;
    anchor.rel = 'noopener';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);

    try {
      anchor.click();
    } finally {
      anchor.remove();
    }
    return 'PNG 已生成，已请求浏览器下载。';
  } finally {
    canvas.width = 0;
    canvas.height = 0;

    if (objectUrl) {
      const url = objectUrl;
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
  }
}

function normalizeSearch(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/[\s·・\-_]/gu, '');
}

function searchContent(spot: Spot): string {
  const region = REGION_META[spot.region];
  return normalizeSearch(
    [
      spot.id,
      spot.nameZh,
      spot.nameJa,
      spot.region,
      region.nameZh,
      region.nameJa,
      spot.prefecture,
      spot.city,
      spot.animeScene,
      ...spot.works.flatMap((work) => [
        work.workId,
        work.titleZh,
        work.titleJa ?? '',
        ...work.tags,
      ]),
    ].join(' '),
  );
}

interface BrowseRow {
  id: string;
  spot: Spot | undefined;
  entry: AlbumEntry | undefined;
  search: string;
}

interface BrowserPageProps {
  mode: 'picker' | 'album';
  allPois: Spot[];
  entries: AlbumEntry[];
  currentId: string | null;
  edits: ReadonlyMap<string, CollageDraft>;
  onChoose: (id: string, saved: boolean) => void;
  onDelete: (entry: AlbumEntry) => void;
  onPick: () => void;
}

function BrowserPage({
  mode,
  allPois,
  entries,
  currentId,
  edits,
  onChoose,
  onDelete,
  onPick,
}: BrowserPageProps) {
  const [query, setQuery] = React.useState('');
  const [region, setRegion] = React.useState('');
  const isAlbum = mode === 'album';
  const resultsRef = React.useRef<HTMLDivElement>(null);

  const rows = React.useMemo<BrowseRow[]>(() => {
    const locations = new Map(allPois.map((spot) => [spot.id, spot] as const));
    const saved = new Map(entries.map((entry) => [entry.poiId, entry] as const));

    if (isAlbum) {
      return entries.map((entry) => {
        const spot = locations.get(entry.poiId);
        return {
          id: entry.poiId,
          spot,
          entry,
          search: [
            spot ? searchContent(spot) : '',
            normalizeSearch(`${entry.nameZh} ${entry.note} ${entry.caption} ${entry.date}`),
          ].join(''),
        };
      });
    }

    return allPois.map((spot) => ({
      id: spot.id,
      spot,
      entry: saved.get(spot.id),
      search: searchContent(spot),
    }));
  }, [allPois, entries, isAlbum]);

  const filtered = React.useMemo(() => {
    const words = query
      .normalize('NFKC')
      .trim()
      .split(/\s+/u)
      .map(normalizeSearch)
      .filter(Boolean);

    return rows.filter(
      (row) =>
        (!region || row.spot?.region === region) &&
        words.every((word) => row.search.includes(word)),
    );
  }, [rows, query, region]);

  React.useEffect(() => {
    if (resultsRef.current) resultsRef.current.scrollTop = 0;
  }, [query, region]);

  return (
    <div className="pcc-browser">
      <div className="pcc-search-panel">
        <div className="pcc-search-fields">
          <label className="pcc-search-label">
            <span>{isAlbum ? '搜索地点、作品或手记' : '搜索地名、作品或地区'}</span>
            <span className="pcc-search-input">
              <Icon name="search" size={19} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-label={isAlbum ? '搜索相册' : '搜索圣地'}
              />
              {query && (
                <button
                  type="button"
                  className="pcc-clear-search"
                  onClick={() => setQuery('')}
                  aria-label="清空关键词"
                >
                  <Icon name="close" size={16} />
                </button>
              )}
            </span>
          </label>

          <label className="pcc-search-label">
            <span>区域</span>
            <select
              value={region}
              onChange={(event) => setRegion(event.currentTarget.value)}
              aria-label="按区域筛选"
            >
              <option value="">全部区域</option>
              {REGION_ORDER.map((id) => (
                <option key={id} value={id}>{REGION_META[id].nameZh}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="pcc-result-count">
          <span aria-live="polite">
            {isAlbum
              ? `${filtered.length} / ${rows.length} 条巡礼记录`
              : `${filtered.length} / ${rows.length} 处圣地`}
          </span>
          {(query || region) && (
            <button
              type="button"
              className="pcc-text-button"
              onClick={() => {
                setQuery('');
                setRegion('');
              }}
            >
              清除筛选
            </button>
          )}
        </div>
      </div>

      <div className="pcc-results" ref={resultsRef}>
        {filtered.length > 0 ? (
          <div className={`pcc-result-grid${isAlbum ? ' pcc-album-grid' : ''}`}>
            {filtered.map(({ id, spot, entry }) => {
              const title = spot?.nameZh ?? entry?.nameZh ?? id;
              const isCurrent = currentId === id;
              const titles = spot ? workNames(spot) : [];

              return (
                <article
                  key={id}
                  className={`pcc-result-card${isCurrent ? ' is-selected' : ''}`}
                >
                  <button
                    type="button"
                    className="pcc-result-main"
                    onClick={() => onChoose(id, isAlbum)}
                    disabled={!spot}
                    aria-label={isAlbum ? `查看${title}的巡礼记录` : `选择${title}`}
                  >
                    {isAlbum && entry && (
                      <div className="pcc-album-photo">
                        {entry.photo ? (
                          <img
                            src={entry.photo.dataUrl}
                            alt={`${title}的实拍照片`}
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <div className="pcc-album-pending">
                            <Icon name="film" size={32} />
                            <span>待打卡分镜预告卡</span>
                          </div>
                        )}
                        <span className="pcc-image-label">{layoutName(entry.layout)}</span>
                      </div>
                    )}

                    <div className="pcc-result-info">
                      <div className="pcc-result-title">
                        <strong>{title}</strong>
                        {isCurrent && <Icon name="check" size={19} />}
                      </div>

                      {spot && (
                        <>
                          <span className="pcc-japanese" lang="ja">{spot.nameJa}</span>
                          <span className="pcc-location">
                            <Icon name="pin" size={14} />
                            {locationName(spot)}
                          </span>
                        </>
                      )}

                      {!spot && <span className="pcc-muted">当前地点列表中未找到此记录</span>}

                      {!isAlbum && titles.length > 0 && (
                        <span className="pcc-result-works">{titles.join(' · ')}</span>
                      )}

                      {isAlbum && entry && (
                        <>
                          <span className="pcc-record-date">{entry.date}</span>
                          {entry.note.trim() && (
                            <span className="pcc-record-note">{entry.note}</span>
                          )}
                        </>
                      )}

                      <div className="pcc-result-tags">
                        {!isAlbum && entry && (
                          <span className="pcc-tag">{entry.photo ? '已打卡' : '已收藏'}</span>
                        )}
                        {edits.has(id) && <span className="pcc-tag is-draft">有未保存的编辑</span>}
                      </div>
                    </div>
                  </button>

                  {isAlbum && entry && (
                    <div className="pcc-record-actions">
                      <button
                        type="button"
                        className="pcc-text-button"
                        disabled={!spot}
                        onClick={() => onChoose(id, true)}
                      >
                        查看拼图
                        <Icon name="next" size={15} />
                      </button>
                      <button
                        type="button"
                        className="pcc-text-button is-danger"
                        onClick={() => onDelete(entry)}
                        aria-label={`删除${title}的巡礼记录`}
                      >
                        <Icon name="trash" size={16} />
                        删除
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="pcc-empty">
            <span className="pcc-empty-icon">
              <Icon name={isAlbum ? 'album' : 'search'} size={34} />
            </span>
            <h3>
              {isAlbum && !rows.length
                ? '还没有巡礼记录'
                : '没有找到匹配的地点'}
            </h3>
            <p>
              {isAlbum && !rows.length
                ? '选一个圣地，留下照片和当天的心情。'
                : '换个关键词，或切换到全部区域。'}
            </p>
            {isAlbum && !rows.length ? (
              <button type="button" className="pcc-button pcc-primary" onClick={onPick}>
                <Icon name="pin" />
                选择圣地
              </button>
            ) : (
              <button
                type="button"
                className="pcc-button pcc-secondary"
                onClick={() => {
                  setQuery('');
                  setRegion('');
                }}
              >
                清除筛选
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface EditorProps {
  spot: Spot;
  value: CollageDraft;
  dirty: boolean;
  saved: boolean;
  total: number;
  onChange: (patch: Partial<CollageDraft>) => void;
  onFind: () => void;
  onRestore: () => void;
  onSave: (image: HTMLImageElement | null) => Feedback;
}

function CollageEditor({
  spot,
  value,
  dirty,
  saved,
  total,
  onChange,
  onFind,
  onRestore,
  onSave,
}: EditorProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const pickerRef = React.useRef<HTMLInputElement>(null);
  const cameraRef = React.useRef<HTMLInputElement>(null);
  const workbenchRef = React.useRef<HTMLDivElement>(null);
  const uploader = React.useRef<AbortController | null>(null);
  const downloadLock = React.useRef(false);
  const mounted = React.useRef(true);

  const [picture, setPicture] = React.useState<PictureState | null>(null);
  const [importing, setImporting] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const [previewError, setPreviewError] = React.useState(false);
  const [feedback, setFeedback] = React.useState<Feedback | null>(null);

  const photo = value.photo;
  const selectedPicture = picture && picture.photo === photo ? picture : null;
  const image = selectedPicture?.image ?? null;
  const decoding = Boolean(photo && !selectedPicture);
  const broken = Boolean(photo && selectedPicture && !image);
  const busy = importing || decoding;
  const caption = automaticCaption(spot, Boolean(photo));

  const plate = React.useMemo(
    () => makePlate(spot, value, image),
    [spot, value, image],
  );

  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      uploader.current?.abort();
    };
  }, []);

  React.useEffect(() => {
    if (!photo) {
      if (picture) setPicture(null);
      return;
    }
    if (picture?.photo === photo) return;

    const controller = new AbortController();
    const { signal } = controller;

    async function restorePicture(source: LocalPhoto): Promise<void> {
      if (source.file) {
        try {
          const original = await decodeImage(source.file, signal);
          if (!signal.aborted) {
            setPicture({ photo: source, image: original, original: true });
          }
          return;
        } catch {
          if (signal.aborted) return;
        }
      }

      try {
        const compressed = await decodeImage(source.dataUrl, signal);
        if (!signal.aborted) {
          setPicture({ photo: source, image: compressed, original: false });
        }
      } catch {
        if (!signal.aborted) {
          setPicture({ photo: source, image: null, original: false });
        }
      }
    }

    void restorePicture(photo);
    return () => controller.abort();
  }, [photo, picture]);

  React.useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    function draw(): void {
      if (!canvas) return;
      try {
        renderCollage(canvas, plate, 1);
        setPreviewError(false);
      } catch {
        setPreviewError(true);
      }
    }

    if (typeof window.requestAnimationFrame !== 'function') {
      draw();
      return;
    }

    const frame = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(frame);
  }, [plate]);

  function change(patch: Partial<CollageDraft>): void {
    setFeedback(null);
    onChange(patch);
  }

  async function importPhoto(event: React.ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;

    if (!file.size || (file.type && !file.type.startsWith('image/'))) {
      setFeedback({ text: '请选择一张有效的图片。', error: true });
      return;
    }

    uploader.current?.abort();
    const controller = new AbortController();
    uploader.current = controller;

    setImporting(true);
    setFeedback(null);

    try {
      const [original, metadata] = await Promise.all([
        decodeImage(file, controller.signal),
        readCaptureMetadata(file),
      ]);
      if (controller.signal.aborted) return;

      const dataUrl = compressedPhoto(original);
      const nextPhoto: LocalPhoto = {
        dataUrl,
        width: original.naturalWidth,
        height: original.naturalHeight,
        camera: metadata.camera,
        file,
      };

      if (controller.signal.aborted) return;

      setPicture({ photo: nextPhoto, image: original, original: true });

      onChange({
        photo: nextPhoto,
        ...(metadata.date ? { date: metadata.date } : {}),
      });

      setFeedback({
        text: metadata.date
          ? `已读取照片与拍摄日期 ${metadata.date}`
          : '已载入原图，请确认拍摄日期。',
        error: false,
      });
    } catch {
      if (!controller.signal.aborted) {
        setFeedback({
          text: '无法读取这张照片，请换用设备支持的 JPEG、PNG 或 WebP 图片。',
          error: true,
        });
      }
    } finally {
      if (uploader.current === controller) {
        uploader.current = null;
        if (mounted.current) setImporting(false);
      }
    }
  }

  function removePhoto(): void {
    uploader.current?.abort();
    uploader.current = null;
    setImporting(false);
    setPicture(null);
    change({ photo: null });
  }

  function save(): void {
    if (busy || broken) return;
    setFeedback(onSave(image));
  }

  async function exportPng(): Promise<void> {
    if (busy || broken || downloadLock.current) return;
    downloadLock.current = true;
    setExporting(true);
    setFeedback(null);

    try {
      const message = await downloadCollage(plate);
      if (mounted.current) {
        setFeedback({
          text: message,
          error: false,
        });
      }
    } catch (error) {
      if (mounted.current) {
        setFeedback({
          text: isAndroidNativeApp() && error instanceof Error
            ? error.message : '高清拼图生成失败。请确认浏览器允许下载，并检查设备可用内存。',
          error: true,
        });
      }
    } finally {
      downloadLock.current = false;
      if (mounted.current) setExporting(false);
    }
  }

  function scrollToPreview(): void {
    const workbench = workbenchRef.current;
    if (!workbench) return;

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (typeof workbench.scrollTo === 'function') {
      workbench.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    } else {
      workbench.scrollTop = 0;
    }
  }

  const status = busy
    ? importing ? '正在处理照片…' : '正在读取照片…'
    : broken
      ? '照片无法读取，请更换或移除照片。'
      : previewError
        ? '当前浏览器无法绘制预览。'
        : feedback?.text ||
          (dirty
            ? '有尚未保存的编辑'
            : saved
              ? '已保存至本机相册'
              : '每个地点可保存一条记录');

  return (
    <>
      <div
        className={`pcc-workbench${expanded ? ' is-expanded' : ''}`}
        ref={workbenchRef}
      >
        <aside className="pcc-sidebar">
          <button
            type="button"
            className="pcc-spot-selector"
            onClick={onFind}
            disabled={importing}
            aria-label={`当前圣地为${spot.nameZh}，点击更换圣地`}
          >
            <span className="pcc-spot-kicker">
              <span><Icon name="pin" size={15} /> 巡礼地点</span>
              <span>更换圣地 · {total} <Icon name="next" size={14} /></span>
            </span>
            <strong className="pcc-spot-name">{spot.nameZh}</strong>
            <span className="pcc-spot-ja" lang="ja">{spot.nameJa}</span>
            <span className="pcc-spot-area">
              {REGION_META[spot.region].nameZh}　{locationName(spot)}
            </span>
          </button>

          <div className="pcc-form">
            <section className="pcc-form-section">
              <div className="pcc-section-heading">
                <h3>实拍照片</h3>
                {photo && (
                  <button
                    type="button"
                    className="pcc-text-button is-danger"
                    onClick={removePhoto}
                    disabled={importing}
                  >
                    <Icon name="trash" size={15} />
                    移除
                  </button>
                )}
              </div>

              <input
                ref={pickerRef}
                type="file"
                accept="image/*"
                hidden
                aria-label="从本地选择实拍照片"
                onChange={importPhoto}
              />
              <input
                ref={cameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                aria-label="使用相机拍摄照片"
                onChange={importPhoto}
              />

              <div className="pcc-photo-buttons">
                <button
                  type="button"
                  className="pcc-button pcc-secondary"
                  disabled={importing}
                  onClick={() => pickerRef.current?.click()}
                >
                  <Icon name="photo" />
                  {photo ? '更换照片' : '相册选图'}
                </button>
                <button
                  type="button"
                  className="pcc-button pcc-secondary"
                  disabled={importing}
                  onClick={() => cameraRef.current?.click()}
                >
                  <Icon name="camera" />
                  拍照
                </button>
              </div>

              {photo && (
                <div className="pcc-photo-meta">
                  <span>{photo.width} × {photo.height} PX</span>
                  <span>{selectedPicture?.original ? '原图已载入' : '本地压缩图'}</span>
                  {photo.camera && <span className="pcc-camera-data">{photo.camera}</span>}
                </div>
              )}

              <p className="pcc-help">
                照片仅在本机处理。相册保存压缩图，本次打开期间优先用原图导出。
              </p>
            </section>

            <section className="pcc-form-section">
              <label className="pcc-field">
                <span className="pcc-field-title">
                  <span><Icon name="calendar" size={16} /> 拍摄日期</span>
                </span>
                <input
                  type="date"
                  min="0001-01-01"
                  max="9999-12-31"
                  value={value.date}
                  disabled={importing}
                  onChange={(event) => change({ date: event.currentTarget.value })}
                />
              </label>

              <label className="pcc-field">
                <span className="pcc-field-title">
                  <span>心得与寄语</span>
                  <small>{value.note.length} / {NOTE_LIMIT}</small>
                </span>
                <textarea
                  value={value.note}
                  rows={3}
                  maxLength={NOTE_LIMIT}
                  onChange={(event) => change({ note: event.currentTarget.value })}
                  aria-label="巡礼心得与自定寄语"
                />
              </label>

              <label className="pcc-field">
                <span className="pcc-field-title">
                  <span>画面字幕</span>
                  <small>{value.caption.length} / {CAPTION_LIMIT}</small>
                </span>
                <input
                  type="text"
                  value={value.caption}
                  maxLength={CAPTION_LIMIT}
                  onChange={(event) => change({ caption: event.currentTarget.value })}
                  aria-label="自定画面字幕"
                />
              </label>

              <div className="pcc-caption-source">
                <span>留空采用{caption.label}</span>
                <p>{caption.text}</p>
              </div>

              {saved && dirty && (
                <button
                  type="button"
                  className="pcc-text-button"
                  onClick={onRestore}
                  disabled={importing}
                >
                  <Icon name="reset" size={16} />
                  恢复已存记录
                </button>
              )}
            </section>

            <section className="pcc-form-section pcc-archive">
              <div className="pcc-section-heading">
                <h3>原作机位档案</h3>
                <span className="pcc-archive-number">SCENE 01</span>
              </div>

              <div className="pcc-coordinates">
                <span>{coordinate(spot.lat, true)}</span>
                <span>{coordinate(spot.lng, false)}</span>
              </div>

              {spot.works.length > 0 && (
                <div className="pcc-work-tags">
                  {spot.works.map((work, index) => (
                    <span
                      key={`${work.workId}-${index}`}
                      className="pcc-work-tag"
                      title={[work.titleJa, ...work.tags].filter(Boolean).join(' · ')}
                    >
                      {work.titleZh || work.titleJa || work.workId}
                    </span>
                  ))}
                </div>
              )}

              <p className="pcc-scene-text">{plate.scene}</p>

              {spot.bestTime.trim() && (
                <div className="pcc-best-time">
                  <strong>推荐时段</strong>
                  <span>{spot.bestTime}</span>
                </div>
              )}
            </section>

            <button
              type="button"
              className="pcc-button pcc-secondary pcc-back-preview"
              onClick={scrollToPreview}
            >
              <Icon name="up" size={17} />
              回到拼图预览
            </button>
          </div>
        </aside>

        <section className="pcc-stage" aria-label="实时拼图预览">
          <div className="pcc-stage-heading">
            <span className="pcc-stage-state">
              <span className={`pcc-dot${image ? ' has-photo' : ''}`} />
              {busy ? '照片处理中' : image ? '实拍对比' : '待打卡分镜预告卡'}
            </span>
            <span className="pcc-dimensions">2× PNG · 2560 × 2160</span>
            <button
              type="button"
              className="pcc-expand"
              onClick={() => setExpanded((current) => !current)}
              aria-pressed={expanded}
              aria-label={expanded ? '恢复编辑面板' : '放大预览'}
              title={expanded ? '恢复编辑面板' : '放大预览'}
            >
              <Icon name={expanded ? 'collapse' : 'expand'} size={17} />
            </button>
          </div>

          <div className="pcc-canvas-area" aria-busy={busy}>
            <canvas
              ref={canvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              role="img"
              aria-label={`${spot.nameZh} · ${layoutName(value.layout)} · ${image ? '实拍对比拼图' : '待打卡分镜预告卡'}`}
            />
            {busy && (
              <div className="pcc-canvas-loading">
                <span className="pcc-spinner" />
                正在处理照片
              </div>
            )}
            {previewError && !busy && (
              <div className="pcc-canvas-loading">
                无法启用 Canvas 2D 预览
              </div>
            )}
          </div>

          <div className="pcc-layouts" role="group" aria-label="拼图版式">
            {LAYOUTS.map((layout) => (
              <button
                key={layout.id}
                type="button"
                className="pcc-layout"
                data-layout={layout.id}
                aria-pressed={value.layout === layout.id}
                onClick={() => change({ layout: layout.id })}
              >
                <Icon name={layout.icon} size={24} />
                <span>
                  <strong>{layout.name}</strong>
                  <small>{layout.subtitle}</small>
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>

      <footer className="pcc-footer">
        <div
          className={`pcc-feedback${broken || previewError || feedback?.error ? ' is-error' : ''}`}
          role={broken || previewError || feedback?.error ? 'alert' : 'status'}
          aria-live="polite"
        >
          {!busy && !broken && !previewError && !feedback?.error && (
            <Icon name={dirty ? 'film' : 'check'} size={16} />
          )}
          <span>{status}</span>
        </div>

        <div className="pcc-footer-actions">
          <button
            type="button"
            className="pcc-button pcc-secondary pcc-save"
            disabled={busy || broken || exporting}
            onClick={save}
          >
            <Icon name="save" size={18} />
            {saved ? '更新记录' : '保存到相册'}
          </button>
          <button
            type="button"
            className="pcc-button pcc-primary pcc-export"
            disabled={busy || broken || exporting}
            onClick={exportPng}
          >
            {exporting ? <span className="pcc-spinner" /> : <Icon name="download" size={19} />}
            {exporting ? '正在合成 PNG…' : '导出高清对比拼图 PNG'}
          </button>
        </div>
      </footer>
    </>
  );
}

function CollageDialog({
  initialPoiId,
  allPois,
  onClose,
}: PhotoCompareCollageModalProps) {
  const modalRef = React.useRef<HTMLDialogElement>(null);
  const backdropDown = React.useRef(false);
  const [page, setPage] = React.useState<Page>('editor');
  const [selectedId, setSelectedId] = React.useState<string | null>(initialPoiId ?? null);
  const [library, setLibrary] = React.useState<Library>(openLibrary);
  const [blank] = React.useState<CollageDraft>(newDraft);
  const [edits, setEdits] = React.useState<Map<string, CollageDraft>>(
    () => new Map<string, CollageDraft>(),
  );
  const [confirmation, setConfirmation] = React.useState<Confirmation | null>(null);

  const locations = React.useMemo(
    () => new Map(allPois.map((spot) => [spot.id, spot] as const)),
    [allPois],
  );

  const spot = (selectedId ? locations.get(selectedId) : undefined) ?? allPois[0];
  const activeId = spot?.id ?? null;
  const saved = library.entries.find((entry) => entry.poiId === activeId);
  const value = (activeId ? edits.get(activeId) : undefined) ?? saved ?? blank;

  React.useEffect(() => {
    setSelectedId(initialPoiId ?? null);
    setPage('editor');
    setConfirmation(null);
  }, [initialPoiId]);

  React.useLayoutEffect(() => {
    const dialog = modalRef.current;
    if (!dialog) return;

    const previous = document.activeElement;
    const previousBodyOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') {
        try {
          dialog.showModal();
        } catch {
          dialog.setAttribute('open', '');
        }
      } else {
        dialog.setAttribute('open', '');
      }
    }

    return () => {
      if (dialog.open && typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }

      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousRootOverflow;

      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus({ preventScroll: true });
      }
    };
  }, []);

  React.useLayoutEffect(() => {
    const dialog = modalRef.current;
    if (!dialog) return;

    const target = dialog.querySelector<HTMLElement>(
      confirmation ? '[data-pcc-cancel]' : '[data-pcc-heading]',
    );
    target?.focus({ preventScroll: true });
  }, [page, confirmation, activeId]);

  React.useEffect(() => {
    function synchronize(event: StorageEvent): void {
      if (event.key !== STORAGE_KEY && event.key !== null) return;

      const next = openLibrary();
      setLibrary((current) =>
        next.error
          ? { ...current, error: next.error }
          : {
              error: '',
              entries: retainOriginals(next.entries, current.entries),
            },
      );
    }

    window.addEventListener('storage', synchronize);
    return () => window.removeEventListener('storage', synchronize);
  }, []);

  function forgetDraft(id: string): void {
    setEdits((current) => {
      if (!current.has(id)) return current;
      const next = new Map(current);
      next.delete(id);
      return next;
    });
  }

  function edit(patch: Partial<CollageDraft>): void {
    if (!activeId) return;
    const id = activeId;
    const baseline = saved ?? blank;

    setEdits((current) => {
      const nextValue = { ...(current.get(id) ?? baseline), ...patch };
      const next = new Map(current);

      if (equalDraft(nextValue, baseline)) next.delete(id);
      else next.set(id, nextValue);

      return next;
    });
  }

  function commit(entries: AlbumEntry[]): void {
    writeAlbum(entries);
    setLibrary((current) => ({
      error: '',
      entries: retainOriginals(entries, current.entries),
    }));
  }

  function saveCurrent(image: HTMLImageElement | null): Feedback {
    if (!spot) return { text: '请先选择圣地。', error: true };
    if (!validDate(value.date)) {
      return { text: '请填写有效的拍摄日期。', error: true };
    }

    try {
      const otherEntries = readAlbum().filter((entry) => entry.poiId !== spot.id);
      let photo = value.photo;
      let attempt = 0;

      for (;;) {
        const entry: AlbumEntry = {
          poiId: spot.id,
          nameZh: spot.nameZh,
          savedAt: Date.now(),
          photo,
          date: value.date,
          note: value.note,
          caption: value.caption,
          layout: value.layout,
        };

        try {
          commit([entry, ...otherEntries]);
          forgetDraft(spot.id);

          return {
            text: attempt
              ? '相册空间有限，本条记录已用更小的压缩图保存。'
              : `已保存「${spot.nameZh}」的巡礼记录`,
            error: false,
          };
        } catch (error) {
          if (!isStorageFull(error) || !photo || !image || attempt >= 2) {
            throw error;
          }

          const smaller = compressedPhoto(
            image,
            attempt === 0 ? 560 : 320,
            attempt === 0 ? 0.68 : 0.58,
          );
          attempt += 1;

          if (smaller.length < photo.dataUrl.length) {
            photo = { ...photo, dataUrl: smaller };
          }
        }
      }
    } catch (error) {
      return {
        text: isStorageFull(error)
          ? '本机相册空间已满，原记录未变。可先导出 PNG，再清理不需要的记录。'
          : '无法写入本地相册，请检查浏览器的站点存储权限。原记录未变。',
        error: true,
      };
    }
  }

  function selectSpot(id: string, loadSaved: boolean): void {
    const next = locations.get(id);
    if (!next) return;

    if (loadSaved && edits.has(id)) {
      setConfirmation({ kind: 'restore', id, name: next.nameZh });
      return;
    }

    setSelectedId(id);
    setPage('editor');
  }

  function requestClose(): void {
    if (edits.size > 0) setConfirmation({ kind: 'close' });
    else onClose();
  }

  function back(): void {
    if (confirmation) {
      setConfirmation(null);
    } else if (page !== 'editor') {
      setPage('editor');
    } else {
      requestClose();
    }
  }

  function approve(): void {
    if (!confirmation) return;

    if (confirmation.kind === 'close') {
      onClose();
      return;
    }

    const id = confirmation.id;

    if (confirmation.kind === 'restore') {
      forgetDraft(id);
      setSelectedId(id);
      setPage('editor');
      setConfirmation(null);
      return;
    }

    try {
      const remaining = readAlbum().filter((entry) => entry.poiId !== id);
      commit(remaining);
      forgetDraft(id);
    } catch {
      setLibrary((current) => ({
        ...current,
        error: '记录未能删除，请检查本地相册的读取与写入权限。',
      }));
    }

    setConfirmation(null);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDialogElement>): void {
    event.stopPropagation();
    if (event.nativeEvent.isComposing) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      back();
      return;
    }

    if (event.key !== 'Tab') return;

    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        'button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex="0"]',
      ),
    ).filter((element) => !element.closest('[hidden]') && element.getClientRects().length > 0);

    const first = items[0];
    const last = items[items.length - 1];

    if (!first || !last) {
      event.preventDefault();
      return;
    }

    const focused = document.activeElement;
    if (event.shiftKey && (focused === first || !items.some((item) => item === focused))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && focused === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const heading =
    page === 'editor'
      ? '实拍对比拼图'
      : page === 'album'
        ? '我的巡礼相册'
        : '选择巡礼圣地';

  const confirmationHeading =
    confirmation?.kind === 'close'
      ? '还有未保存的编辑'
      : confirmation?.kind === 'delete'
        ? '删除巡礼记录？'
        : '恢复已存记录？';

  return (
    <dialog
      ref={modalRef}
      className="pcc-dialog"
      aria-label={confirmation ? confirmationHeading : heading}
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        back();
      }}
      onKeyDown={handleKeyDown}
      onPointerDown={(event) => {
        event.stopPropagation();
        backdropDown.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget && backdropDown.current) {
          if (confirmation) setConfirmation(null);
          else requestClose();
        }
        backdropDown.current = false;
      }}
    >
      <style>{COLLAGE_STYLES}</style>

      <div className="pcc-shell" hidden={Boolean(confirmation)}>
        <header className="pcc-header">
          <div className="pcc-brand">
            {page === 'editor' ? (
              <span className="pcc-brand-icon"><Icon name="film" size={23} /></span>
            ) : (
              <button
                type="button"
                className="pcc-icon-button"
                onClick={back}
                aria-label="返回拼图编辑"
              >
                <Icon name="back" size={21} />
              </button>
            )}
            <div className="pcc-title">
              <span>聖地巡礼　/　PHOTO JOURNAL</span>
              <h2 tabIndex={-1} data-pcc-heading>{heading}</h2>
            </div>
          </div>

          <div className="pcc-header-actions">
            {page !== 'album' && (
              <button
                type="button"
                className="pcc-album-button"
                onClick={() => setPage('album')}
                aria-label={`打开巡礼相册，共${library.entries.length}条记录`}
              >
                <Icon name="album" size={18} />
                <span>相册</span>
                <b>{library.entries.length}</b>
              </button>
            )}

            <button
              type="button"
              className="pcc-icon-button"
              onClick={requestClose}
              aria-label="关闭实拍对比拼图"
            >
              <Icon name="close" size={22} />
            </button>
          </div>
        </header>

        {library.error && (
          <div className="pcc-storage-warning" role="alert">
            {library.error}
          </div>
        )}

        {page === 'editor' && spot && (
          <CollageEditor
            key={spot.id}
            spot={spot}
            value={value}
            dirty={edits.has(spot.id)}
            saved={Boolean(saved)}
            total={allPois.length}
            onChange={edit}
            onFind={() => setPage('picker')}
            onRestore={() =>
              setConfirmation({ kind: 'restore', id: spot.id, name: spot.nameZh })
            }
            onSave={saveCurrent}
          />
        )}

        {page === 'editor' && !spot && (
          <div className="pcc-empty">
            <span className="pcc-empty-icon"><Icon name="pin" size={34} /></span>
            <h3>当前没有可选择的圣地</h3>
            <p>地点数据加载后即可开始制作拼图。</p>
            <button
              type="button"
              className="pcc-button pcc-secondary"
              onClick={() => setPage('album')}
            >
              查看本地相册
            </button>
          </div>
        )}

        {page !== 'editor' && (
          <BrowserPage
            key={page}
            mode={page}
            allPois={allPois}
            entries={library.entries}
            currentId={activeId}
            edits={edits}
            onChoose={selectSpot}
            onPick={() => setPage('picker')}
            onDelete={(entry) =>
              setConfirmation({
                kind: 'delete',
                id: entry.poiId,
                name: entry.nameZh,
              })
            }
          />
        )}
      </div>

      {confirmation && (
        <section className="pcc-confirm">
          <span className="pcc-confirm-icon">
            <Icon
              name={
                confirmation.kind === 'delete'
                  ? 'trash'
                  : confirmation.kind === 'restore'
                    ? 'reset'
                    : 'film'
              }
              size={26}
            />
          </span>

          <h2>{confirmationHeading}</h2>
          <p>
            {confirmation.kind === 'close'
              ? `有 ${edits.size} 个地点的编辑尚未保存。关闭后，这些编辑和本次载入的原图将被释放，已保存的相册记录会保留。`
              : confirmation.kind === 'delete'
                ? `将从本机相册删除「${confirmation.name}」的照片、日期和手记，同时清除该地点未保存的编辑。`
                : `「${confirmation.name}」当前未保存的编辑将被相册里的记录替换。`}
          </p>

          <div className="pcc-confirm-actions">
            <button
              type="button"
              className="pcc-button pcc-secondary"
              data-pcc-cancel
              onClick={() => setConfirmation(null)}
            >
              {confirmation.kind === 'close' ? '继续编辑' : '取消'}
            </button>
            <button
              type="button"
              className={`pcc-button ${
                confirmation.kind === 'restore' ? 'pcc-primary' : 'pcc-destructive'
              }`}
              onClick={approve}
            >
              {confirmation.kind === 'close'
                ? '放弃编辑并关闭'
                : confirmation.kind === 'delete'
                  ? '确认删除'
                  : '恢复记录'}
            </button>
          </div>
        </section>
      )}
    </dialog>
  );
}

export function PhotoCompareCollageModal(props: PhotoCompareCollageModalProps) {
  if (!props.open || typeof document === 'undefined' || !document.body) {
    return null;
  }

  return createPortal(<CollageDialog {...props} />, document.body);
}

const COLLAGE_STYLES = `
dialog.pcc-dialog {
  --pcc-paper: #fffcf5;
  --pcc-surface: #f5f3e9;
  --pcc-ink: #203e3c;
  --pcc-deep: #22594f;
  --pcc-muted: #647772;
  --pcc-border: #d8ded3;
  --pcc-accent: #ad4c31;
  --pcc-soft: #e5eee6;
  --pcc-serif: "Songti SC", "Noto Serif CJK SC", "Yu Mincho", "SimSun", serif;
  --pcc-mono: "SFMono-Regular", Consolas, "Liberation Mono", monospace;
  box-sizing: border-box;
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  width: 100%;
  max-width: none;
  min-width: 0;
  height: 100%;
  height: 100dvh;
  max-height: none;
  min-height: 0;
  margin: 0;
  padding: clamp(14px, 2.4vw, 36px);
  overflow: hidden;
  border: 0;
  color: var(--pcc-ink);
  background: rgba(12, 29, 29, .65);
  font-family: "PingFang SC", "Microsoft YaHei", "Hiragino Sans", "Noto Sans CJK SC", system-ui, sans-serif;
  font-size: 14px;
  line-height: 1.55;
  text-align: left;
  color-scheme: light;
  overscroll-behavior: contain;
  -webkit-font-smoothing: antialiased;
}
dialog.pcc-dialog[open] {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  place-items: center;
}
dialog.pcc-dialog:not([open]) {
  display: none;
}
dialog.pcc-dialog::backdrop {
  background: transparent;
  backdrop-filter: blur(5px);
}
.pcc-dialog *,
.pcc-dialog *::before,
.pcc-dialog *::after {
  box-sizing: border-box;
  min-width: 0;
}
.pcc-dialog [hidden] {
  display: none !important;
}
.pcc-dialog h2,
.pcc-dialog h3,
.pcc-dialog p {
  margin: 0;
  padding: 0;
  color: inherit;
  overflow-wrap: anywhere;
}
.pcc-dialog button,
.pcc-dialog input,
.pcc-dialog select,
.pcc-dialog textarea {
  font: inherit;
  color: inherit;
  letter-spacing: normal;
  text-transform: none;
  box-shadow: none;
}
.pcc-dialog button {
  appearance: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  line-height: 1.4;
  white-space: normal;
  overflow-wrap: anywhere;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.pcc-dialog button:disabled {
  cursor: default;
  opacity: .55;
}
.pcc-dialog button:focus-visible,
.pcc-dialog input:focus-visible,
.pcc-dialog select:focus-visible,
.pcc-dialog textarea:focus-visible {
  outline: 3px solid #c68c56;
  outline-offset: 3px;
}
.pcc-dialog svg {
  display: block;
  flex-shrink: 0;
}
.pcc-dialog .pcc-shell {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(1260px, 100%);
  height: 100%;
  max-height: 940px;
  min-height: 0;
  overflow: hidden;
  background: var(--pcc-paper);
  border: 1px solid rgba(255, 255, 255, .6);
  border-radius: 23px;
  box-shadow: 0 28px 100px rgba(3, 23, 23, .32);
}
.pcc-dialog .pcc-header {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 17px 23px;
  border-bottom: 1px solid var(--pcc-border);
  background: var(--pcc-paper);
}
.pcc-dialog .pcc-brand,
.pcc-dialog .pcc-header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}
.pcc-dialog .pcc-header-actions {
  flex: none;
  gap: 10px;
}
.pcc-dialog .pcc-brand-icon,
.pcc-dialog .pcc-icon-button,
.pcc-dialog .pcc-expand {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
}
.pcc-dialog .pcc-brand-icon {
  background: var(--pcc-deep);
  color: #fff8e6;
}
.pcc-dialog .pcc-icon-button {
  color: var(--pcc-ink);
  background: #f1f2e9;
}
.pcc-dialog .pcc-title > span {
  display: block;
  margin-bottom: 2px;
  color: var(--pcc-muted);
  font-family: var(--pcc-mono);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 1.2px;
}
.pcc-dialog .pcc-title h2 {
  font-size: 22px;
  font-weight: 750;
  line-height: 1.25;
  outline: none;
}
.pcc-dialog .pcc-album-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 42px;
  padding: 8px 12px;
  border: 1px solid var(--pcc-border);
  border-radius: 12px;
  color: var(--pcc-deep);
  font-weight: 650;
}
.pcc-dialog .pcc-album-button b {
  min-width: 23px;
  padding: 3px 6px;
  border-radius: 8px;
  background: var(--pcc-soft);
  font-family: var(--pcc-mono);
  font-size: 12px;
  text-align: center;
}
.pcc-dialog .pcc-storage-warning {
  flex: none;
  padding: 10px 22px;
  background: #fbecd9;
  border-bottom: 1px solid #e7d5b6;
  color: #895025;
  font-size: 13px;
  overflow-wrap: anywhere;
}
.pcc-dialog .pcc-workbench {
  display: grid;
  flex: 1 1 0;
  min-height: 0;
  grid-template-columns: minmax(316px, 34%) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  overflow: hidden;
}
.pcc-dialog .pcc-sidebar {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-height: 0;
  padding: 22px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #b5c3b6 transparent;
  border-right: 1px solid var(--pcc-border);
  background: var(--pcc-paper);
}
.pcc-dialog .pcc-sidebar > * {
  flex: none;
}
.pcc-dialog .pcc-spot-selector {
  display: flex;
  width: 100%;
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  padding: 15px 16px;
  border: 1px solid #c6d7cb;
  border-radius: 15px;
  background: linear-gradient(125deg, #e7f0e7 0%, #f1f3e9 100%);
  text-align: left;
}
.pcc-dialog .pcc-spot-kicker {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 5px;
  color: var(--pcc-deep);
  font-size: 12px;
  font-weight: 650;
}
.pcc-dialog .pcc-spot-kicker > span,
.pcc-dialog .pcc-field-title > span,
.pcc-dialog .pcc-stage-state,
.pcc-dialog .pcc-location {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.pcc-dialog .pcc-spot-name {
  display: block;
  font-family: var(--pcc-serif);
  font-size: 25px;
  font-weight: 700;
  line-height: 1.34;
  overflow-wrap: anywhere;
}
.pcc-dialog .pcc-spot-ja {
  color: #47635b;
  font-size: 14px;
  overflow-wrap: anywhere;
}
.pcc-dialog .pcc-spot-area {
  margin-top: 5px;
  color: #526c62;
  font-size: 12px;
  overflow-wrap: anywhere;
}
.pcc-dialog .pcc-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.pcc-dialog .pcc-form-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.pcc-dialog .pcc-form-section + .pcc-form-section {
  padding-top: 18px;
  border-top: 1px solid var(--pcc-border);
}
.pcc-dialog .pcc-section-heading,
.pcc-dialog .pcc-field-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.pcc-dialog .pcc-section-heading h3,
.pcc-dialog .pcc-field-title {
  font-size: 14px;
  font-weight: 700;
  line-height: 1.5;
}
.pcc-dialog .pcc-field-title small {
  flex: none;
  color: var(--pcc-muted);
  font-family: var(--pcc-mono);
  font-size: 11px;
  font-weight: 400;
}
.pcc-dialog .pcc-field {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.pcc-dialog .pcc-field input,
.pcc-dialog .pcc-field textarea,
.pcc-dialog .pcc-search-label select {
  display: block;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  min-height: 44px;
  padding: 10px 12px;
  border: 1px solid #d1d9cc;
  border-radius: 10px;
  background: #fffef9;
  color: var(--pcc-ink);
  font-size: 15px;
  line-height: 1.5;
}
.pcc-dialog .pcc-field input[type="date"] {
  min-inline-size: 0;
  font-variant-numeric: tabular-nums;
}
.pcc-dialog .pcc-field input[type="date"]::-webkit-date-and-time-value {
  text-align: left;
}
.pcc-dialog .pcc-field textarea {
  min-height: 89px;
  max-height: 220px;
  resize: vertical;
  overflow-wrap: anywhere;
}
.pcc-dialog .pcc-field input:focus,
.pcc-dialog .pcc-field textarea:focus,
.pcc-dialog .pcc-search-label select:focus {
  border-color: #639180;
}
.pcc-dialog .pcc-photo-buttons {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 10px;
}
.pcc-dialog .pcc-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 46px;
  padding: 10px 17px;
  border: 1px solid transparent;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 650;
  text-align: center;
  transition: background-color .16s ease, border-color .16s ease, box-shadow .16s ease;
}
.pcc-dialog .pcc-primary {
  background: var(--pcc-deep);
  border-color: var(--pcc-deep);
  color: #fffaf0;
}
.pcc-dialog .pcc-secondary {
  background: #fffef9;
  border-color: #cbd7ca;
  color: var(--pcc-deep);
}
.pcc-dialog .pcc-destructive {
  background: #a54331;
  border-color: #a54331;
  color: #fffaf0;
}
.pcc-dialog .pcc-text-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  align-self: flex-start;
  min-height: 32px;
  color: var(--pcc-deep);
  font-size: 13px;
  font-weight: 650;
}
.pcc-dialog .pcc-text-button.is-danger {
  color: var(--pcc-accent);
}
.pcc-dialog .pcc-help,
.pcc-dialog .pcc-muted {
  color: var(--pcc-muted);
  font-size: 12px;
  line-height: 1.65;
}
.pcc-dialog .pcc-photo-meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 5px 10px;
  padding: 9px 11px;
  border-radius: 9px;
  background: var(--pcc-surface);
  color: #496358;
  font-family: var(--pcc-mono);
  font-size: 11px;
  overflow-wrap: anywhere;
}
.pcc-dialog .pcc-camera-data {
  width: 100%;
}
.pcc-dialog .pcc-caption-source {
  padding: 10px 12px;
  border-left: 2px solid #d1ad7e;
  background: #f8f2e7;
  border-radius: 0 8px 8px 0;
}
.pcc-dialog .pcc-caption-source > span {
  color: #856142;
  font-size: 11px;
  font-weight: 600;
}
.pcc-dialog .pcc-caption-source p {
  margin-top: 4px;
  font-family: var(--pcc-serif);
  font-size: 14px;
  line-height: 1.65;
}
.pcc-dialog .pcc-archive-number {
  color: var(--pcc-muted);
  font-family: var(--pcc-mono);
  font-size: 11px;
  letter-spacing: 1px;
}
.pcc-dialog .pcc-coordinates {
  display: flex;
  flex-wrap: wrap;
  gap: 5px 14px;
  color: var(--pcc-deep);
  font-family: var(--pcc-mono);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.pcc-dialog .pcc-work-tags,
.pcc-dialog .pcc-result-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.pcc-dialog .pcc-work-tag,
.pcc-dialog .pcc-tag {
  display: inline-block;
  max-width: 100%;
  padding: 4px 8px;
  border-radius: 7px;
  background: var(--pcc-soft);
  color: #335e50;
  font-size: 12px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.pcc-dialog .pcc-tag.is-draft {
  background: #f5e7d3;
  color: #87572d;
}
.pcc-dialog .pcc-scene-text {
  color: #3c514b;
  font-size: 14px;
  line-height: 1.85;
  white-space: pre-wrap;
}
.pcc-dialog .pcc-best-time {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 10px;
  color: var(--pcc-muted);
  font-size: 13px;
  overflow-wrap: anywhere;
}
.pcc-dialog .pcc-best-time strong {
  color: var(--pcc-deep);
  font-weight: 650;
}
.pcc-dialog .pcc-back-preview {
  display: none;
}
.pcc-dialog .pcc-stage {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
  padding: 19px 24px 23px;
  background-color: #e8ebe1;
  background-image: radial-gradient(rgba(62, 91, 77, .12) .8px, transparent .9px);
  background-size: 15px 15px;
  overflow: hidden;
}
.pcc-dialog .pcc-stage-heading {
  display: flex;
  flex: none;
  align-items: center;
  gap: 14px;
  min-height: 31px;
}
.pcc-dialog .pcc-stage-state {
  margin-right: auto;
  color: #39594d;
  font-size: 13px;
  font-weight: 650;
}
.pcc-dialog .pcc-dot {
  display: inline-block;
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #be8050;
}
.pcc-dialog .pcc-dot.has-photo {
  background: #377963;
}
.pcc-dialog .pcc-dimensions {
  flex: none;
  color: #587166;
  font-family: var(--pcc-mono);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.pcc-dialog .pcc-expand {
  width: 32px;
  height: 32px;
  background: rgba(255, 255, 250, .67);
  border: 1px solid #ced9cc;
  border-radius: 9px;
}
.pcc-dialog .pcc-canvas-area {
  position: relative;
  display: grid;
  flex: 1 1 0;
  min-height: 0;
  place-items: center;
  isolation: isolate;
}
.pcc-dialog .pcc-canvas-area canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  max-width: 100%;
  height: 100%;
  max-height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 8px 14px rgba(27, 47, 36, .17));
}
.pcc-dialog .pcc-canvas-loading {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  max-width: 90%;
  padding: 12px 17px;
  border-radius: 12px;
  background: rgba(21, 53, 49, .91);
  color: #fffaf0;
  font-size: 14px;
  text-align: center;
}
.pcc-dialog .pcc-spinner {
  display: inline-block;
  flex: none;
  width: 17px;
  height: 17px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: pcc-photo-spin .85s linear infinite;
}
@keyframes pcc-photo-spin {
  to { transform: rotate(360deg); }
}
.pcc-dialog .pcc-layouts {
  display: grid;
  flex: none;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.pcc-dialog .pcc-layout {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 66px;
  padding: 10px 8px;
  border: 1px solid #d0d9cc;
  border-radius: 13px;
  background: rgba(255, 253, 246, .87);
  color: #496259;
  text-align: left;
  transition: background-color .16s ease, border-color .16s ease;
}
.pcc-dialog .pcc-layout[aria-pressed="true"] {
  border-color: var(--pcc-deep);
  background: var(--pcc-deep);
  color: #fffaf0;
  box-shadow: 0 4px 10px rgba(31, 82, 66, .14);
}
.pcc-dialog .pcc-layout strong,
.pcc-dialog .pcc-layout small {
  display: block;
}
.pcc-dialog .pcc-layout strong {
  font-size: 14px;
  font-weight: 700;
}
.pcc-dialog .pcc-layout small {
  margin-top: 3px;
  font-family: var(--pcc-mono);
  font-size: 11px;
  opacity: .8;
}
.pcc-dialog .pcc-footer {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 23px;
  border-top: 1px solid var(--pcc-border);
  background: var(--pcc-paper);
}
.pcc-dialog .pcc-feedback {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #547064;
  font-size: 12px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.pcc-dialog .pcc-feedback.is-error {
  color: #a3422d;
}
.pcc-dialog .pcc-footer-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 11px;
}
.pcc-dialog .pcc-export {
  min-height: 48px;
  padding-inline: 23px;
  font-size: 15px;
}
.pcc-dialog .pcc-save {
  min-height: 48px;
}
.pcc-dialog .pcc-browser {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-height: 0;
}
.pcc-dialog .pcc-search-panel {
  flex: none;
  padding: 19px 24px 12px;
  border-bottom: 1px solid var(--pcc-border);
}
.pcc-dialog .pcc-search-fields {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(175px, 25%);
  gap: 14px;
}
.pcc-dialog .pcc-search-label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  font-weight: 650;
}
.pcc-dialog .pcc-search-input {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 46px;
  padding: 0 12px;
  border: 1px solid #d1d9cc;
  border-radius: 10px;
  background: #fffef9;
  color: var(--pcc-muted);
}
.pcc-dialog .pcc-search-input:focus-within {
  outline: 3px solid #c68c56;
  outline-offset: 2px;
}
.pcc-dialog .pcc-search-input input {
  flex: 1 1 0;
  width: 100%;
  height: 44px;
  min-width: 0;
  padding: 0;
  border: 0;
  outline: none;
  appearance: none;
  background: transparent;
  color: var(--pcc-ink);
  font-size: 16px;
  font-weight: 400;
}
.pcc-dialog .pcc-search-input input:focus-visible {
  outline: none;
}
.pcc-dialog .pcc-search-input input::-webkit-search-cancel-button {
  display: none;
}
.pcc-dialog .pcc-search-label select {
  height: 46px;
  font-weight: 400;
}
.pcc-dialog .pcc-clear-search {
  display: inline-grid;
  flex: none;
  width: 28px;
  height: 28px;
  place-items: center;
  border-radius: 50%;
  background: var(--pcc-soft);
}
.pcc-dialog .pcc-result-count {
  display: flex;
  min-height: 32px;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 8px;
  color: var(--pcc-muted);
  font-size: 13px;
}
.pcc-dialog .pcc-results {
  flex: 1 1 0;
  min-height: 0;
  padding: 20px 24px 28px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: #f4f4eb;
  scrollbar-width: thin;
  scrollbar-color: #b5c3b6 transparent;
}
.pcc-dialog .pcc-result-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 255px), 1fr));
  align-items: stretch;
  gap: 13px;
}
.pcc-dialog .pcc-album-grid {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 270px), 1fr));
}
.pcc-dialog .pcc-result-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #d8ded2;
  border-radius: 15px;
  background: var(--pcc-paper);
}
.pcc-dialog .pcc-result-card.is-selected {
  border-color: #487c68;
  box-shadow: inset 0 0 0 1px #487c68;
}
.pcc-dialog .pcc-result-main {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  width: 100%;
  text-align: left;
}
.pcc-dialog .pcc-result-main:focus-visible {
  outline-offset: -4px;
}
.pcc-dialog .pcc-result-info {
  display: flex;
  flex-direction: column;
  width: 100%;
  gap: 6px;
  padding: 16px;
}
.pcc-dialog .pcc-result-title {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 7px;
}
.pcc-dialog .pcc-result-title strong {
  font-family: var(--pcc-serif);
  font-size: 19px;
  font-weight: 700;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.pcc-dialog .pcc-result-title svg {
  margin-top: 3px;
  color: #35725b;
}
.pcc-dialog .pcc-japanese {
  color: #536b61;
  font-size: 13px;
  overflow-wrap: anywhere;
}
.pcc-dialog .pcc-location {
  color: var(--pcc-muted);
  font-size: 12px;
  overflow-wrap: anywhere;
}
.pcc-dialog .pcc-result-works {
  display: -webkit-box;
  margin-top: 3px;
  overflow: hidden;
  color: #4b6d60;
  font-size: 12px;
  line-height: 1.6;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.pcc-dialog .pcc-result-tags:empty {
  display: none;
}
.pcc-dialog .pcc-album-photo {
  position: relative;
  display: grid;
  width: 100%;
  aspect-ratio: 16 / 10;
  place-items: center;
  overflow: hidden;
  background: #dce7da;
}
.pcc-dialog .pcc-album-photo img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  max-width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}
.pcc-dialog .pcc-album-pending {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 9px;
  width: 100%;
  height: 100%;
  background:
    linear-gradient(160deg, transparent 56%, rgba(55, 105, 91, .22) 56%),
    linear-gradient(25deg, #a9c4b4 30%, #dce6d2 30%, #f3e8cb 85%);
  color: var(--pcc-deep);
  font-family: var(--pcc-serif);
  font-size: 17px;
  font-weight: 700;
}
.pcc-dialog .pcc-image-label {
  position: absolute;
  right: 10px;
  bottom: 10px;
  padding: 5px 8px;
  border-radius: 7px;
  background: rgba(19, 47, 43, .78);
  color: #fffaf0;
  font-size: 11px;
}
.pcc-dialog .pcc-record-date {
  color: var(--pcc-accent);
  font-family: var(--pcc-mono);
  font-size: 12px;
}
.pcc-dialog .pcc-record-note {
  display: -webkit-box;
  overflow: hidden;
  color: #53685e;
  font-size: 13px;
  line-height: 1.65;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}
.pcc-dialog .pcc-record-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 5px 15px;
  border-top: 1px solid var(--pcc-border);
}
.pcc-dialog .pcc-record-actions .pcc-text-button {
  min-height: 40px;
}
.pcc-dialog .pcc-empty {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  width: 100%;
  min-height: min(100%, 300px);
  padding: 28px 20px;
  overflow-y: auto;
  text-align: center;
}
.pcc-dialog .pcc-empty-icon,
.pcc-dialog .pcc-confirm-icon {
  display: inline-grid;
  flex: none;
  width: 64px;
  height: 64px;
  place-items: center;
  border-radius: 20px;
  background: var(--pcc-soft);
  color: var(--pcc-deep);
}
.pcc-dialog .pcc-empty h3 {
  font-size: 20px;
  font-weight: 700;
}
.pcc-dialog .pcc-empty p {
  max-width: 360px;
  color: var(--pcc-muted);
  font-size: 14px;
}
.pcc-dialog .pcc-confirm {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  width: min(430px, 100%);
  max-height: 100%;
  padding: 27px;
  overflow-y: auto;
  border-radius: 21px;
  background: var(--pcc-paper);
  box-shadow: 0 24px 80px rgba(3, 23, 23, .32);
}
.pcc-dialog .pcc-confirm-icon {
  width: 50px;
  height: 50px;
  border-radius: 15px;
  background: #f3e5d5;
  color: var(--pcc-accent);
}
.pcc-dialog .pcc-confirm h2 {
  font-size: 21px;
  font-weight: 750;
}
.pcc-dialog .pcc-confirm p {
  color: #50645b;
  font-size: 14px;
  line-height: 1.8;
}
.pcc-dialog .pcc-confirm-actions {
  display: grid;
  width: 100%;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
  gap: 11px;
  padding-top: 5px;
}
@media (hover: hover) {
  .pcc-dialog .pcc-primary:hover:not(:disabled) {
    background: #17483f;
    border-color: #17483f;
  }
  .pcc-dialog .pcc-secondary:hover:not(:disabled),
  .pcc-dialog .pcc-album-button:hover:not(:disabled),
  .pcc-dialog .pcc-icon-button:hover:not(:disabled),
  .pcc-dialog .pcc-expand:hover:not(:disabled) {
    background: #e6eee4;
    border-color: #a6bcae;
  }
  .pcc-dialog .pcc-destructive:hover:not(:disabled) {
    background: #8f3525;
  }
  .pcc-dialog .pcc-text-button:hover:not(:disabled) {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .pcc-dialog .pcc-layout[aria-pressed="false"]:hover,
  .pcc-dialog .pcc-spot-selector:hover:not(:disabled),
  .pcc-dialog .pcc-result-card:hover {
    border-color: #75a18c;
  }
  .pcc-dialog .pcc-result-main:hover:not(:disabled) {
    background: rgba(218, 235, 219, .29);
  }
}
@media (min-width: 801px) {
  .pcc-dialog .pcc-workbench.is-expanded {
    grid-template-columns: minmax(0, 1fr);
  }
  .pcc-dialog .pcc-workbench.is-expanded .pcc-sidebar {
    display: none;
  }
  .pcc-dialog .pcc-workbench.is-expanded .pcc-layouts {
    width: min(720px, 100%);
    align-self: center;
  }
}
@media (min-width: 801px) and (max-width: 1030px) {
  .pcc-dialog .pcc-header {
    padding: 14px 18px;
  }
  .pcc-dialog .pcc-sidebar {
    padding: 17px;
  }
  .pcc-dialog .pcc-stage {
    gap: 12px;
    padding: 15px 16px 18px;
  }
  .pcc-dialog .pcc-layout {
    gap: 7px;
    padding: 8px 5px;
  }
  .pcc-dialog .pcc-layout strong {
    font-size: 13px;
  }
  .pcc-dialog .pcc-layout svg {
    width: 20px;
    height: 20px;
  }
  .pcc-dialog .pcc-footer {
    padding: 14px 18px;
  }
  .pcc-dialog .pcc-export {
    padding-inline: 16px;
    font-size: 14px;
  }
}
@media (max-width: 800px) {
  dialog.pcc-dialog {
    padding: 0;
  }
  .pcc-dialog .pcc-shell {
    width: 100%;
    height: 100%;
    max-height: none;
    border: 0;
    border-radius: 0;
  }
  .pcc-dialog .pcc-header {
    gap: 8px;
    padding: max(10px, env(safe-area-inset-top, 0px)) max(13px, env(safe-area-inset-right, 0px)) 10px max(13px, env(safe-area-inset-left, 0px));
  }
  .pcc-dialog .pcc-brand {
    gap: 9px;
  }
  .pcc-dialog .pcc-header-actions {
    gap: 7px;
  }
  .pcc-dialog .pcc-brand-icon,
  .pcc-dialog .pcc-icon-button {
    width: 40px;
    height: 40px;
    border-radius: 11px;
  }
  .pcc-dialog .pcc-title h2 {
    font-size: 19px;
  }
  .pcc-dialog .pcc-title > span {
    font-size: 9px;
    letter-spacing: .6px;
  }
  .pcc-dialog .pcc-album-button {
    min-height: 40px;
    gap: 5px;
    padding: 7px 9px;
    font-size: 13px;
  }
  .pcc-dialog .pcc-storage-warning {
    padding: 8px 14px;
    font-size: 12px;
  }
  .pcc-dialog .pcc-workbench {
    display: flex;
    flex-direction: column;
    gap: 13px;
    padding: 13px max(14px, env(safe-area-inset-right, 0px)) 22px max(14px, env(safe-area-inset-left, 0px));
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
    scroll-padding: 14px;
    background: var(--pcc-paper);
    -webkit-overflow-scrolling: touch;
  }
  .pcc-dialog .pcc-sidebar {
    display: contents;
  }
  .pcc-dialog .pcc-spot-selector {
    order: 0;
    flex: none;
    gap: 2px;
    padding: 12px 14px;
  }
  .pcc-dialog .pcc-spot-kicker {
    margin-bottom: 4px;
  }
  .pcc-dialog .pcc-spot-name {
    font-size: 22px;
  }
  .pcc-dialog .pcc-spot-ja {
    font-size: 13px;
  }
  .pcc-dialog .pcc-spot-area {
    margin-top: 3px;
  }
  .pcc-dialog .pcc-form {
    order: 2;
    flex: none;
    gap: 18px;
    padding: 3px 2px 0;
  }
  .pcc-dialog .pcc-stage {
    order: 1;
    flex: none;
    gap: 12px;
    width: 100%;
    padding: 12px;
    border: 1px solid #d7dfd1;
    border-radius: 16px;
  }
  .pcc-dialog .pcc-stage-heading {
    gap: 7px;
    min-height: 21px;
  }
  .pcc-dialog .pcc-stage-state {
    font-size: 12px;
  }
  .pcc-dialog .pcc-dimensions {
    font-size: 11px;
  }
  .pcc-dialog .pcc-expand {
    display: none;
  }
  .pcc-dialog .pcc-canvas-area {
    flex: none;
    width: 100%;
    aspect-ratio: 1280 / 1080;
  }
  .pcc-dialog .pcc-canvas-area canvas {
    filter: drop-shadow(0 4px 7px rgba(27, 47, 36, .15));
  }
  .pcc-dialog .pcc-layouts {
    gap: 7px;
  }
  .pcc-dialog .pcc-layout {
    gap: 6px;
    min-height: 57px;
    padding: 8px 5px;
    border-radius: 10px;
  }
  .pcc-dialog .pcc-layout strong {
    font-size: 13px;
  }
  .pcc-dialog .pcc-layout small {
    margin-top: 2px;
    font-size: 10px;
  }
  .pcc-dialog .pcc-layout svg {
    width: 21px;
    height: 21px;
  }
  .pcc-dialog .pcc-field input,
  .pcc-dialog .pcc-field textarea,
  .pcc-dialog .pcc-search-label select {
    font-size: 16px;
  }
  .pcc-dialog .pcc-field input,
  .pcc-dialog .pcc-search-label select {
    min-height: 46px;
  }
  .pcc-dialog .pcc-back-preview {
    display: inline-flex;
    width: 100%;
  }
  .pcc-dialog .pcc-footer {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    padding: 9px max(14px, env(safe-area-inset-right, 0px)) max(12px, env(safe-area-inset-bottom, 0px)) max(14px, env(safe-area-inset-left, 0px));
    box-shadow: 0 -5px 18px rgba(36, 62, 49, .055);
  }
  .pcc-dialog .pcc-feedback {
    min-height: 17px;
    font-size: 12px;
  }
  .pcc-dialog .pcc-footer-actions {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.76fr);
    gap: 9px;
  }
  .pcc-dialog .pcc-footer-actions .pcc-button {
    width: 100%;
    min-height: 49px;
    gap: 6px;
    padding: 10px 8px;
    font-size: 14px;
  }
  .pcc-dialog .pcc-search-panel {
    padding: 14px max(14px, env(safe-area-inset-right, 0px)) 7px max(14px, env(safe-area-inset-left, 0px));
  }
  .pcc-dialog .pcc-search-fields {
    grid-template-columns: minmax(0, 1fr) minmax(112px, 33%);
    gap: 10px;
  }
  .pcc-dialog .pcc-search-label {
    font-size: 12px;
  }
  .pcc-dialog .pcc-search-input {
    gap: 7px;
    padding: 0 9px;
  }
  .pcc-dialog .pcc-search-label select {
    padding-inline: 8px;
  }
  .pcc-dialog .pcc-results {
    padding: 13px max(14px, env(safe-area-inset-right, 0px)) max(22px, env(safe-area-inset-bottom, 0px)) max(14px, env(safe-area-inset-left, 0px));
    -webkit-overflow-scrolling: touch;
  }
  .pcc-dialog .pcc-result-grid {
    gap: 10px;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 230px), 1fr));
  }
  .pcc-dialog .pcc-album-grid {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 245px), 1fr));
  }
  .pcc-dialog .pcc-result-info {
    padding: 14px;
  }
  .pcc-dialog .pcc-confirm {
    width: min(430px, calc(100% - 30px));
    max-height: calc(100% - 32px);
    padding: 23px;
  }
}
@media (max-width: 480px) {
  .pcc-dialog .pcc-title > span {
    display: none;
  }
  .pcc-dialog .pcc-title h2 {
    font-size: 18px;
  }
  .pcc-dialog .pcc-brand-icon {
    width: 36px;
    height: 36px;
  }
  .pcc-dialog .pcc-brand-icon svg {
    width: 20px;
    height: 20px;
  }
  .pcc-dialog .pcc-layout {
    flex-direction: column;
    gap: 3px;
    min-height: 72px;
    padding: 7px 3px;
    text-align: center;
  }
  .pcc-dialog .pcc-layout strong {
    font-size: 12px;
  }
  .pcc-dialog .pcc-layout small {
    font-size: 10px;
  }
  .pcc-dialog .pcc-stage {
    gap: 10px;
    padding: 10px;
  }
  .pcc-dialog .pcc-stage-state {
    font-size: 11px;
  }
  .pcc-dialog .pcc-dimensions {
    font-size: 10px;
  }
  .pcc-dialog .pcc-footer-actions .pcc-button {
    font-size: 13px;
  }
  .pcc-dialog .pcc-footer-actions .pcc-save svg {
    display: none;
  }
  .pcc-dialog .pcc-result-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .pcc-dialog .pcc-album-photo {
    aspect-ratio: 16 / 9;
  }
}
@media (max-width: 365px) {
  .pcc-dialog .pcc-brand-icon {
    display: none;
  }
  .pcc-dialog .pcc-brand {
    gap: 5px;
  }
  .pcc-dialog .pcc-header-actions {
    gap: 5px;
  }
  .pcc-dialog .pcc-title h2 {
    font-size: 17px;
  }
  .pcc-dialog .pcc-album-button {
    padding-inline: 8px;
  }
  .pcc-dialog .pcc-album-button svg {
    display: none;
  }
  .pcc-dialog .pcc-footer-actions {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.8fr);
    gap: 7px;
  }
  .pcc-dialog .pcc-footer-actions .pcc-button {
    padding-inline: 5px;
    font-size: 12px;
  }
  .pcc-dialog .pcc-export svg {
    display: none;
  }
  .pcc-dialog .pcc-search-fields {
    grid-template-columns: minmax(0, 1fr) minmax(99px, 34%);
    gap: 7px;
  }
  .pcc-dialog .pcc-search-label select {
    font-size: 14px;
  }
  .pcc-dialog .pcc-stage-heading {
    flex-wrap: wrap;
  }
  .pcc-dialog .pcc-layouts {
    gap: 5px;
  }
  .pcc-dialog .pcc-layout strong {
    font-size: 11px;
  }
  .pcc-dialog .pcc-confirm-actions .pcc-button {
    padding-inline: 7px;
    font-size: 13px;
  }
}
@media (max-height: 560px) and (min-width: 801px) {
  dialog.pcc-dialog {
    padding: 8px;
  }
  .pcc-dialog .pcc-header {
    padding-block: 8px;
  }
  .pcc-dialog .pcc-footer {
    padding-block: 9px;
  }
  .pcc-dialog .pcc-stage {
    gap: 8px;
    padding-block: 9px;
  }
  .pcc-dialog .pcc-stage-heading {
    min-height: 26px;
  }
  .pcc-dialog .pcc-layout {
    min-height: 49px;
    padding-block: 5px;
  }
  .pcc-dialog .pcc-layout small {
    display: none;
  }
}
@media (max-height: 480px) and (max-width: 800px) {
  .pcc-dialog .pcc-header {
    padding-block: 6px;
  }
  .pcc-dialog .pcc-title > span {
    display: none;
  }
  .pcc-dialog .pcc-footer {
    gap: 5px;
    padding-top: 6px;
    padding-bottom: max(6px, env(safe-area-inset-bottom, 0px));
  }
  .pcc-dialog .pcc-footer-actions .pcc-button {
    min-height: 42px;
  }
  .pcc-dialog .pcc-search-panel {
    padding-block: 7px 3px;
  }
  .pcc-dialog .pcc-result-count {
    margin-top: 3px;
    min-height: 25px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .pcc-dialog *,
  .pcc-dialog *::before,
  .pcc-dialog *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
