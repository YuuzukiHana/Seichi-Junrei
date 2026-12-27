import * as React from 'react';
import { ArrowDown, ArrowUp, CopyPlus, Layers, Trash2 } from 'lucide-react';
import {
  editStickerStack,
  initialStickerStack,
  type StickerArtwork,
  type StickerEdit,
  type TransformUpdater,
} from '@/utils/outframeLayers';
import { LibraryOffline } from '@/web/OfflinePanel';
import { savedSticker, usableOffline, useOffline, webPacks } from '@/web/offline';
import type { Season, Spot, WorkCatalogEntry } from '@/types/travel';
import {
  loadStickerManifest,
  rankStickerGroupsForSpot,
  searchStickerItems,
  resolveStickerAssetUrl,
  createStickerImageCache,
  type StickerManifest,
  type StickerAssetItem,
  type StickerWorkGroup,
  type StickerCategory,
} from '@/utils/stickerCatalog';
import {
  OUT_FRAME_COLOR_PRESETS,
  DEFAULT_SIMPLE_COLOR_ADJUST,
  clampColorAdjust,
  isDefaultColorAdjust,
  resetColorAdjust,
  type SimpleColorAdjust,
  type ColorGradePreset,
} from '@/utils/outframeColorPresets';
import {
  createDefaultOutFrameCompositionState,
  renderOutOfFrameComposition,
  exportOutOfFrameImage,
  computeCanvasDimensions,
  computeFrameLayout,
  stickerSourcePoint,
  clampTransform,
  type OutFrameCompositionState,
  type OutFrameStyle,
  type OutFrameAspectRatio,
  type OutFrameExportResult,
} from '@/utils/outframeCompositor';
import {
  hasTransparency,
  removeUniformBackground as removeBackgroundLocally,
} from '@/utils/localBgRemover';
import {
  triggerLightHaptic,
  isAndroidNativeApp,
  registerAndroidBackHandler,
  saveAndroidFile,
} from '@/utils/nativeBridge';

export interface OutFrameStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  season: Season;
  initialSpot?: Spot | null;
  initialWorkIds?: string[];
  worksCatalog: WorkCatalogEntry[];
  allPois?: Spot[];
}

type ColorLayer = 'photo' | 'character';
type ColorGrade = Record<ColorLayer, SimpleColorAdjust>;

type StudioState = OutFrameCompositionState & {
  colorGrade: ColorGrade;
};

type CharacterTransform = OutFrameCompositionState['characterTransform'];
type Raster = HTMLImageElement | HTMLCanvasElement;

interface StudioSticker {
  id: number;
  image: Raster;
  transform: CharacterTransform;
  color: SimpleColorAdjust;
  label: string;
}

interface StudioSources {
  photo: Raster | null;
  stickers: StudioSticker[];
}

interface CoastScene {
  photo: HTMLCanvasElement;
  character: HTMLCanvasElement;
}

type Artwork = StickerArtwork | null;

interface PendingArtwork {
  id: string | null;
  message: string;
}

type Report = (message: string, error?: boolean) => void;
type ExportFormat = 'png' | 'webp';
type ExportQuality = 'standard' | 'hd';
type DownloadFile = Omit<OutFrameExportResult, 'dataUrl'>;
type PanelId = 'library' | 'color' | 'frame';
type CategoryFilter = StickerCategory | 'all';

interface StudioSessionProps extends OutFrameStudioModalProps {
  spotWorkIds: readonly string[];
  fromSpot: boolean;
}

const STICKER_PAGE_SIZE = 36;

const CATEGORIES: readonly CategoryFilter[] = [
  'all',
  '单人',
  '多人',
  '装饰贴图',
  '通用贴图',
];

const PANELS: readonly { id: PanelId; label: string }[] = [
  { id: 'library', label: '贴图库' },
  { id: 'color', label: '简单调色' },
  { id: 'frame', label: '框体与出框' },
];

const ASPECT_RATIOS: readonly OutFrameAspectRatio[] = [
  '4:5',
  '3:4',
  '1:1',
  '9:16',
];

const EXPORT_QUALITIES = {
  standard: 'hd-2x',
  hd: 'ultra-3x',
} as const;

const QUALITY_CHOICES: readonly {
  id: ExportQuality;
  label: string;
}[] = [
  { id: 'standard', label: '标准' },
  { id: 'hd', label: '高清' },
];

const FRAME_CHOICES: readonly {
  id: 'polaroid' | 'film-35mm' | 'postal-stamp' | 'museum-matte';
  style: OutFrameStyle;
  label: string;
  description: string;
  border: number;
  radius: number;
}[] = [
  {
    id: 'polaroid',
    style: 'polaroid',
    label: '拍立得',
    description: '奶白相纸与宽幅题签',
    border: 24,
    radius: 6,
  },
  {
    id: 'film-35mm',
    style: 'film-35mm',
    label: '35mm 胶片',
    description: '深色胶片与两侧齿孔',
    border: 36,
    radius: 4,
  },
  {
    id: 'postal-stamp',
    style: 'washi-ticket',
    label: '和纸邮票',
    description: '和纸纹理、双色细线与票券切口',
    border: 32,
    radius: 5,
  },
  {
    id: 'museum-matte',
    style: 'gallery-mat',
    label: '美术馆卡纸',
    description: '宽幅衬纸与立体斜切边',
    border: 54,
    radius: 2,
  },
];

const EDGE_CHOICES = [
  { id: 'top', label: '上方出框', symbol: '↑' },
  { id: 'left', label: '左侧出框', symbol: '←' },
  { id: 'right', label: '右侧出框', symbol: '→' },
] as const;

const BACKDROP_CHOICES: readonly {
  id: OutFrameCompositionState['outerBackdropMode'];
  label: string;
}[] = [
  { id: 'paper-mat', label: '暖白衬纸' },
  { id: 'blurred-photo', label: '实景虚化' },
  { id: 'dark-cinema', label: '深色影院' },
];

const AMBIENT_CHOICES: readonly {
  id: OutFrameCompositionState['ambientMatch']['preset'];
  label: string;
}[] = [
  { id: 'none', label: '自然' },
  { id: 'warm-sunset', label: '夕阳' },
  { id: 'winter-snow', label: '雪光' },
  { id: 'night-blue', label: '月夜' },
];

const COLOR_CHANNELS: readonly {
  id: keyof SimpleColorAdjust;
  label: string;
  min: number;
  max: number;
}[] = [
  { id: 'brightness', label: '亮度', min: 50, max: 150 },
  { id: 'contrast', label: '对比度', min: 50, max: 150 },
  { id: 'saturation', label: '饱和度', min: 0, max: 200 },
];

const PRESET_PALETTES: Readonly<Record<string, string>> = {
  original: '#93c3d5 0%, #f1e7c8 52%, #648e7d 53%, #385e54 100%',
  'japanese-air': '#b6dcec 0%, #fffdf2 55%, #a8cdb5 56%, #7fae9c 100%',
  'fuji-sea': '#4485ad 0%, #ffedd2 52%, #46b1b1 53%, #145469 100%',
  'warm-sunset': '#dc806a 0%, #ffda8b 56%, #c27b52 57%, #794b57 100%',
  'winter-snow': '#8caec9 0%, #effaff 54%, #c5dce6 55%, #889eb7 100%',
  'night-blue': '#23315c 0%, #6569ac 50%, #df83ab 51%, #182945 100%',
  'showa-retro': '#a7a79b 0%, #eddbb6 53%, #a59575 54%, #6a7463 100%',
  'anime-vivid': '#3988e1 0%, #fff5c8 53%, #4dc58e 54%, #167877 100%',
};

const EMPTY_POIS: readonly Spot[] = [];

function createInitialState(spot: Spot | null, season: Season): StudioState {
  const base = createDefaultOutFrameCompositionState();
  const location = spot
    ? Array.from(new Set([spot.prefecture, spot.city].filter(Boolean))).join(' · ')
    : '湘南海岸 · 江之电';

  return {
    ...base,
    aspectRatio: '4:5',
    caption: {
      ...base.caption,
      show: true,
      title: spot?.nameZh || '沿海慢车',
      subtitle: location,
      workBadge: season === 'winter' ? 'WINTER' : 'SUMMER',
      dateCoords: '',
    },
    colorGrade: {
      photo: { ...DEFAULT_SIMPLE_COLOR_ADJUST },
      character: { ...DEFAULT_SIMPLE_COLOR_ADJUST },
    },
  };
}

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('无法创建本机画布，请检查设备可用内存。');
  return context;
}

function releaseCanvas(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

function useCanvasLifetime(canvas: HTMLCanvasElement | null): void {
  React.useEffect(() => {
    return () => releaseCanvas(canvas);
  }, [canvas]);
}

function errorText(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message && /[\u3400-\u9fff]/.test(error.message)) {
    return error.message;
  }
  return fallback;
}

/**
 * 背景与鲤鱼旗分别绘制在两个离屏画布上。
 * 前景交由合成器执行真实的越框裁切、遮挡和投影。
 */
function createCoastScene(season: Season): CoastScene {
  const photo = makeCanvas(1600, 1800);
  const character = makeCanvas(1600, 2000);
  const winter = season === 'winter';
  let c = context2d(photo);
  c.scale(2, 2);

  type Ink = string | CanvasGradient;

  const fade = (top: number, bottom: number, ...colors: string[]): CanvasGradient => {
    const gradient = c.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, i) => {
      gradient.addColorStop(i / Math.max(1, colors.length - 1), color);
    });
    return gradient;
  };

  const box = (
    ink: Ink,
    x: number,
    y: number,
    width: number,
    height: number,
    radius = 0,
  ): void => {
    c.fillStyle = ink;
    if (radius <= 0) {
      c.fillRect(x, y, width, height);
      return;
    }
    const r = Math.min(radius, width / 2, height / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + width, y, x + width, y + height, r);
    c.arcTo(x + width, y + height, x, y + height, r);
    c.arcTo(x, y + height, x, y, r);
    c.arcTo(x, y, x + width, y, r);
    c.closePath();
    c.fill();
  };

  const oval = (
    ink: Ink,
    x: number,
    y: number,
    rx: number,
    ry = rx,
  ): void => {
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  };

  const path = (ink: Ink, width: number, ...xy: number[]): void => {
    if (xy.length < 4) return;
    c.beginPath();
    c.moveTo(xy[0]!, xy[1]!);
    for (let i = 2; i + 1 < xy.length; i += 2) {
      c.lineTo(xy[i]!, xy[i + 1]!);
    }
    if (width > 0) {
      c.strokeStyle = ink;
      c.lineWidth = width;
      c.stroke();
    } else {
      c.fillStyle = ink;
      c.closePath();
      c.fill();
    }
  };

  let seed = 371;
  const random = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  box(fade(0, 390, winter ? '#527fae' : '#247eb1', '#92d6e5', '#ffebc9'), 0, 0, 800, 400);
  const glow = c.createRadialGradient(182, 215, 15, 182, 215, 230);
  glow.addColorStop(0, '#fff7cfbd');
  glow.addColorStop(1, '#ffedde00');
  box(glow, 0, 0, 800, 400);
  oval('#fff9dc', 182, 215, 35);

  for (let i = 0; i < 12; i++) {
    const x = random() * 800;
    const y = 50 + random() * 290;
    for (let j = 0; j < 11; j++) {
      oval(
        '#fffdf52e',
        x + random() * 125 - 60,
        y - random() * 14,
        8 + random() * 63,
        2 + random() * 11,
      );
    }
  }

  path(
    fade(245, 390, '#7895b1', '#c0d3d8'),
    0,
    30, 395, 194, 331, 276, 293, 335, 246, 369, 244,
    423, 284, 508, 331, 677, 395,
  );
  path(
    '#f7f4e9',
    0,
    252, 305, 335, 246, 369, 244, 441, 294, 394, 273, 411, 294,
    371, 268, 353, winter ? 316 : 283, 342, 270, 302, 302, 322, 270,
  );
  path(
    '#53769850',
    0,
    360, 247, 392, 294, 365, 278, 445, 372, 628, 383, 482, 319,
  );
  path(
    '#748f9d',
    0,
    0, 331, 84, 352, 119, 350, 265, 384, 452, 382, 800, 363, 800, 404, 0, 404,
  );
  path(
    '#476f72',
    0,
    431, 395, 520, 369, 573, 334, 635, 325, 678, 345, 745, 351, 800, 341, 800, 406,
  );

  for (let i = 0; i < 90; i++) {
    const x = 542 + random() * 275;
    oval(
      i % 2 ? '#436765' : '#537d72',
      x,
      334 + Math.abs(x - 622) * 0.24 + random() * 22,
      12,
      8,
    );
  }

  path('#425665', 3, 598, 338, 605, 295, 612, 338);
  box('#f0e5c8', 595, 293, 20, 7, 2);
  path('#425665', 2, 605, 293, 605, 277);

  box(
    fade(395, 760, '#538fa6', '#37a6b0', winter ? '#38627a' : '#166c78'),
    0, 395, 800, 400,
  );

  for (let i = 0; i < 900; i++) {
    const y = 396 + random() * 345;
    const x = random() * 800;
    const shine = Math.abs(x - 182) < random() * (y - 320) * 0.72;
    box(
      shine ? '#ffedbfaa' : i % 2 ? '#d6ffff4d' : '#15507730',
      x, y, 2 + random() * 39, 0.5 + random() * 2,
    );
  }

  path('#fff6dc', 0, 514, 453, 540, 410, 540, 453);
  path('#f4d7aa', 0, 544, 427, 558, 453, 544, 453);
  path('#364f60', 0, 506, 457, 566, 456, 555, 463, 517, 463);

  for (let i = 0; i < 4; i++) {
    const x = 198 + i * 26;
    const y = 314 - Math.sin(i) * 21;
    path('#526675', 2, x - 10, y - 4, x, y, x + 8, y - 6);
  }

  for (const x of [91, 694]) {
    box('#405459', x, 128, 12, 590);
    box('#9db2ac', x, 128, 3, 590);
    path('#364950', 6, x - 86, 191, x + 87, 191);
    path('#364950', 4, x - 55, 191, x, 239, x + 56, 191);
    for (const offset of [-70, 69]) {
      box('#f6e1b7', x + offset, 173, 8, 19, 3);
    }
  }

  c.strokeStyle = '#344a53';
  c.lineWidth = 2;
  for (const y of [160, 181, 420]) {
    c.beginPath();
    c.moveTo(-30, y);
    c.quadraticCurveTo(395, y + 78, 830, y - 27);
    c.stroke();
  }

  path('#33464d', 3, 0, 519, 800, 428);
  path('#33464d', 2, 143, 441, 143, 503, 523, 459, 523, 441);

  c.save();
  c.transform(1, -0.13, 0, 1, 0, 592);
  box('#60675f', -5, 173, 815, 300);

  for (let i = -1; i < 22; i++) {
    path('#524439', 17, i * 42, 179, i * 42 + 72, 258);
  }

  for (const y of [197, 244]) {
    box('#303839', -5, y, 815, 12);
    box('#dbc9ac', -5, y, 815, 4);
  }

  path('#34484a', 5, 157, 0, 275, -38, 214, -73, 169, -73, 250, -73);
  box('#233638', -5, 154, 389, 40);

  for (const x of [45, 82, 290, 328]) {
    oval('#203035', x, 185, 17);
    oval('#647677', x, 185, 8);
  }

  box('#899591', -12, -17, 443, 38, 16);
  box('#d6d2b7', 18, -24, 113, 12, 4);
  box('#16554a', -12, 0, 398, 177);
  box('#f1e4ba', -12, 12, 398, 95);
  box('#e2b15e', -12, 114, 398, 4);

  const glass = fade(21, 95, '#2a4a55', '#527f86', '#a6bab0');

  for (let x = 3; x < 365; x += 53) {
    box('#304e4b', x, 20, 46, 77, 5);
    box(glass, x + 3, 23, 40, 70, 3);
    path('#e5ffff45', 0, x + 3, 30, x + 36, 23, x + 3, 70);
    box('#283f40', x, 60, 46, 3);
  }

  for (const x of [49, 102, 261, 314]) {
    box('#334c48', x, 13, 2, 159);
  }

  c.translate(372, 0);
  c.transform(1, 0.21, 0, 1, 0, 0);
  box('#263c3c', 6, 147, 160, 44, 7);
  box('#144b42', 0, -14, 171, 186, 18);
  box('#f6e9c8', 3, 4, 165, 101, 12);
  box('#cf9342', 1, 111, 169, 4);

  for (const x of [11, 94]) {
    box('#1e3a39', x, 22, 67, 73, 7);
    box(glass, x + 4, 26, 59, 65, 4);
    path('#edfff840', 0, x + 4, 80, x + 39, 26, x + 58, 26, x + 14, 90);
    path('#253838', 2, x + 11, 63, x + 49, 94);
    oval('#263f3e', x + 20, 136, 13);
    oval('#ffdf88', x + 20, 136, 9);
    oval('#fff7da', x + 18, 134, 5);
  }

  box('#243434', 46, -5, 79, 23, 4);
  c.textAlign = 'center';
  c.fillStyle = '#fff0bb';
  c.font = 'bold 12px sans-serif';
  c.fillText('KAMAKURA', 85, 11);
  c.font = 'bold 18px serif';
  c.fillText('305', 85, 143);
  c.restore();

  for (let i = 0; i < 340; i++) {
    const x = random() * 800;
    const y = 925 - random() * 100 - Math.abs(x - 400) * 0.23;
    oval(i % 2 ? '#1d5551' : '#417764', x, y, 13, 17);
    if (i % 4 === 0) {
      oval(winter ? '#f6efe1' : '#f6b957', x, y - 13, 5);
    }
  }

  c = context2d(character);
  c.scale(2, 2);

  path('#614438', 14, 748, 49, 626, 1000);
  path('#c49354', 8, 746, 49, 624, 1000);
  path('#ffda90', 2, 743, 49, 621, 1000);
  oval(fade(28, 72, '#fff7c4', '#e1aa4c', '#8f5436'), 748, 50, 22);
  oval('#fffad4', 741, 42, 6);

  const fish = (
    x: number,
    y: number,
    size: number,
    angle: number,
    light: string,
    dark: string,
  ): void => {
    const poleX = 748 - (y - 49) * 122 / 951;
    path('#815139', 3, x, y - 43 * size, poleX, y - 12, x, y + 43 * size);
    oval('#ffe3a1', poleX, y - 12, 9);

    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(-size, size);
    c.beginPath();
    c.moveTo(0, -46);
    c.bezierCurveTo(128, -94, 216, 19, 333, -28);
    c.quadraticCurveTo(382, -38, 433, -68);
    c.lineTo(393, -13);
    c.lineTo(439, 26);
    c.bezierCurveTo(349, 10, 307, 78, 180, 57);
    c.quadraticCurveTo(77, 39, 0, 46);
    c.closePath();
    c.fillStyle = fade(-69, 68, dark, light, dark);
    c.fill();

    c.save();
    c.clip();
    c.strokeStyle = '#fff0caad';
    c.lineWidth = 3;
    for (let row = 0; row < 6; row++) {
      for (let column = 0; column < 9; column++) {
        c.beginPath();
        c.arc(111 + column * 28 + (row % 2) * 14, row * 24 - 57, 15, -1.35, 1.35);
        c.stroke();
      }
    }

    path('#ffebc1', 7, 340, -39, 359, -12, 337, 46);
    path('#ffebc1', 4, 359, -50, 377, -15, 359, 42);
    c.beginPath();
    c.moveTo(79, -62);
    c.quadraticCurveTo(128, -5, 70, 48);
    c.strokeStyle = '#ffe5b6';
    c.lineWidth = 7;
    c.stroke();
    c.restore();

    oval('#ffe6b3', 0, 0, 10, 47);
    oval(dark, -2, 0, 5, 41);
    oval('#ffefc9', 48, -11, 30);
    oval('#2a3544', 46, -11, 21);
    oval('#fff9e9', 39, -18, 7);
    path('#ffcf81', 0, 115, 7, 195, 47, 154, 53);
    path(dark, 3, 120, 11, 164, 43);
    c.restore();
  };

  fish(642, 140, 1, -0.105, '#fc6950', '#a92135');
  fish(655, 276, 0.62, -0.21, '#4baec7', '#234c83');

  return { photo, character };
}

async function readRaster(
  blob: Blob,
  longEdge: number,
  pixelBudget: number,
): Promise<HTMLCanvasElement> {
  if (blob.size === 0) throw new Error('图片文件为空，请重新选择。');

  const url = URL.createObjectURL(blob);
  const image = new Image();
  let canvas: HTMLCanvasElement | null = null;

  try {
    image.decoding = 'async';
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(
        new Error('当前设备无法解码这张图片，请选择 PNG、WebP 或 JPEG 图片。'),
      );
      image.src = url;
    });

    const width = image.naturalWidth;
    const height = image.naturalHeight;
    if (width < 1 || height < 1) {
      throw new Error('图片没有有效尺寸，请重新选择。');
    }

    const scale = Math.min(
      1,
      longEdge / Math.max(width, height),
      Math.sqrt(pixelBudget / (width * height)),
    );

    canvas = makeCanvas(
      Math.max(1, Math.floor(width * scale)),
      Math.max(1, Math.floor(height * scale)),
    );

    const ctx = context2d(canvas);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  } catch (error) {
    releaseCanvas(canvas);
    throw error;
  } finally {
    image.onload = null;
    image.onerror = null;
    image.removeAttribute('src');
    URL.revokeObjectURL(url);
  }
}

function hasVisiblePixels(pixels: ImageData): boolean {
  const data = pixels.data;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i]! > 0) return true;
  }
  return false;
}

function cutLocalBackground(original: HTMLCanvasElement): HTMLCanvasElement {
  const pixels = context2d(original).getImageData(
    0, 0, original.width, original.height,
  );

  if (hasTransparency(pixels)) {
    throw new Error('这张角色图已有透明背景，可直接使用。');
  }

  const cut = removeBackgroundLocally(pixels, {
    tolerance: 36,
    feather: 1,
    contiguousOnly: true,
  });

  if (cut === pixels || !hasTransparency(cut)) {
    throw new Error('未找到连续的纯色底。可换一张背景颜色更均匀的角色图。');
  }

  if (!hasVisiblePixels(cut)) {
    throw new Error('角色与背景颜色过于接近，已保留原图。');
  }

  const canvas = makeCanvas(original.width, original.height);
  try {
    context2d(canvas).putImageData(cut, 0, 0);
    return canvas;
  } catch (error) {
    releaseCanvas(canvas);
    throw error;
  }
}

async function exportPng(
  state: StudioState,
  sources: StudioSources,
  quality: ExportQuality,
): Promise<DownloadFile> {
  const { blob, width, height, filename } = await exportOutOfFrameImage(
    state, sources, { format: 'png', quality: EXPORT_QUALITIES[quality] },
  );
  if (blob.type !== 'image/png' || !blob.size) {
    throw new Error('PNG 编码失败，请尝试标准清晰度。');
  }
  return { blob, width, height, filename };
}

async function encodeWebP(png: DownloadFile): Promise<DownloadFile> {
  const canvas = await readRaster(
    png.blob,
    Math.max(png.width, png.height),
    png.width * png.height,
  );

  try {
    if (canvas.width !== png.width || canvas.height !== png.height) {
      throw new Error('本机解码后的尺寸发生变化，请选择 PNG 导出。');
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((encoded) => {
        if (!encoded || encoded.size === 0 || encoded.type !== 'image/webp') {
          reject(new Error('当前浏览器无法编码 WebP，请使用 PNG 导出。'));
          return;
        }
        resolve(encoded);
      }, 'image/webp', 0.95);
    });

    return {
      blob,
      width: png.width,
      height: png.height,
      filename: png.filename.replace(/\.png$/i, '.webp'),
    };
  } finally {
    releaseCanvas(canvas);
  }
}

function downloadFile(file: DownloadFile, parent: HTMLElement): void {
  const url = URL.createObjectURL(file.blob);
  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = file.filename;
  anchor.rel = 'noopener noreferrer';
  anchor.hidden = true;
  anchor.tabIndex = -1;

  try {
    parent.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function takeInputFile(event: React.ChangeEvent<HTMLInputElement>): File | null {
  const file = event.currentTarget.files?.item(0) ?? null;
  event.currentTarget.value = '';
  return file;
}

function useStudioMedia(
  season: Season,
  resetPhotoTransform: () => void,
  report: Report,
) {
  const [scene, setScene] = React.useState<CoastScene | null>(null);
  const [photo, setPhoto] = React.useState<HTMLCanvasElement | null>(null);
  const [stack, dispatch] = React.useReducer(editStickerStack, undefined, initialStickerStack);
  const active = stack.layers.find(layer => layer.id === stack.selectedId);
  const artwork = active?.artwork ?? null;
  const [loadingPhoto, setLoadingPhoto] = React.useState(false);
  const [pending, setPending] = React.useState<PendingArtwork | null>(null);
  const [cache] = React.useState(() => createStickerImageCache(12));
  const photoRevision = React.useRef(0);
  const generation = React.useRef(0);
  const queue = React.useRef(Promise.resolve());
  const ownedCanvases = React.useRef(new Set<HTMLCanvasElement>());

  useCanvasLifetime(photo);

  // Selection and z-order changes never dispose another layer's pixels.
  // Duplicates may still refer to the same original or cutout.
  React.useEffect(() => {
    const retained = new Set<HTMLCanvasElement>();
    for (const layer of stack.layers) {
      const art = layer.artwork;
      if (art.kind !== 'local') continue;
      retained.add(art.original);
      if (art.cutout) retained.add(art.cutout);
    }
    for (const canvas of ownedCanvases.current) {
      if (!retained.has(canvas)) releaseCanvas(canvas);
    }
    ownedCanvases.current = retained;
  }, [stack.layers]);

  React.useLayoutEffect(() => {
    let created: CoastScene | null = null;
    try {
      created = createCoastScene(season);
      setScene(created);
    } catch (error) {
      setScene(null);
      report(errorText(error, '海岸底图绘制失败，仍可导入本地照片。'), true);
    }

    return () => {
      if (created) {
        releaseCanvas(created.photo);
        releaseCanvas(created.character);
      }
    };
  }, [season, report]);

  React.useLayoutEffect(() => () => {
    photoRevision.current += 1;
    generation.current += 1;
    for (const canvas of ownedCanvases.current) releaseCanvas(canvas);
    ownedCanvases.current.clear();
    cache.clear();
  }, [cache]);

  // Keep tap order even when a slow network image precedes a cached one.
  // A failed decode affects only that entry. Closing cancels the whole queue.
  const enqueue = React.useCallback((
    status: PendingArtwork,
    run: (current: () => boolean) => Promise<void>,
    fallback: string,
  ): Promise<void> => {
    const epoch = generation.current;
    const current = () => epoch === generation.current;
    setPending(previous => previous ?? status);
    const task = queue.current.then(async () => {
      if (!current()) return;
      setPending(status);
      try {
        await run(current);
      } catch (error) {
        if (current()) report(errorText(error, fallback), true);
      } finally {
        if (current() && task === queue.current) setPending(null);
      }
    });
    queue.current = task;
    return task;
  }, [report]);

  const chooseSticker = React.useCallback((item: StickerAssetItem): void => {
    triggerLightHaptic();
    void enqueue({
      id: item.id,
      message: `正在添加 ${item.character || item.variant || '高清贴图'}…`,
    }, async (current) => {
      const blob = webPacks ? await savedSticker(item, false) : undefined;
      if (!current()) return;
      const url = blob && URL.createObjectURL(blob);
      try {
        const image = url
          ? await cache.load(url)
          : await cache.load(item, import.meta.env.BASE_URL);
        if (current()) dispatch({ type: 'add', artwork: { kind: 'catalog', item, image } });
      } finally {
        if (url) {
          URL.revokeObjectURL(url);
          cache.delete(url);
        }
      }
    }, webPacks && !navigator.onLine
      ? '这张贴图尚未保存。请选用离线贴图，或导入本地图片。'
      : '这张高清贴图暂时无法读取，请重试或选择其他贴图。');
  }, [cache, enqueue]);

  const importImage = React.useCallback(async (
    file: File,
    destination: ColorLayer,
  ): Promise<void> => {
    if (file.type && !file.type.toLowerCase().startsWith('image/')) {
      report('请选择图片文件。', true);
      return;
    }

    if (destination === 'character') {
      return enqueue({ id: null, message: '正在添加本地贴图…' }, async (current) => {
        const image = await readRaster(file, 3840, 9_000_000);
        let attached = false;
        try {
          if (!current()) return;
          const pixels = context2d(image).getImageData(0, 0, image.width, image.height);
          const transparent = hasTransparency(pixels);
          if (transparent && !hasVisiblePixels(pixels)) {
            throw new Error('这张图片完全透明，请选择其他角色图。');
          }
          dispatch({ type: 'add', artwork: {
            kind: 'local', name: file.name || '本地角色图', original: image,
            transparent, cutout: null,
          } });
          attached = true;
          triggerLightHaptic();
        } finally {
          if (!attached) releaseCanvas(image);
        }
      }, '图片读取失败，请尝试其他图片格式。');
    }

    const revision = ++photoRevision.current;
    setLoadingPhoto(true);
    try {
      const image = await readRaster(file, 4096, 14_000_000);
      if (revision !== photoRevision.current) {
        releaseCanvas(image);
        return;
      }
      setPhoto(image);
      dispatch({ type: 'dismiss-sample' });
      resetPhotoTransform();
      triggerLightHaptic();
    } catch (error) {
      if (revision === photoRevision.current) {
        report(errorText(error, '图片读取失败，请尝试其他图片格式。'), true);
      }
    } finally {
      if (revision === photoRevision.current) setLoadingPhoto(false);
    }
  }, [enqueue, report, resetPhotoTransform]);

  const toggleCutout = React.useCallback((): void => {
    if (!active || artwork?.kind !== 'local' || artwork.transparent || pending) return;
    if (artwork.cutout) {
      dispatch({ type: 'cutout', id: active.id, canvas: null });
      triggerLightHaptic();
      return;
    }

    void enqueue({ id: null, message: '正在本机识别纯色背景…' }, async (current) => {
      await new Promise<void>(resolve => window.requestAnimationFrame(() => resolve()));
      if (!current()) return;
      const canvas = cutLocalBackground(artwork.original);
      dispatch({ type: 'cutout', id: active.id, canvas });
      triggerLightHaptic();
    }, '本机抠底失败，已保留原图。');
  }, [active, artwork, pending, enqueue]);

  const restorePhoto = React.useCallback((): void => {
    photoRevision.current += 1;
    setLoadingPhoto(false);
    setPhoto(null);
    resetPhotoTransform();
    triggerLightHaptic();
  }, [resetPhotoTransform]);

  const sources = React.useMemo<StudioSources>(() => {
    const stickers: StudioSticker[] = [];
    for (const layer of stack.layers) {
      const art = layer.artwork;
      const image = art.kind === 'catalog' ? art.image
        : art.kind === 'local' ? art.cutout ?? art.original : scene?.character;
      if (image) stickers.push({
        id: layer.id, image, label: artworkLabel(art),
        transform: layer.transform, color: layer.color,
      });
    }
    return { photo: photo ?? scene?.photo ?? null, stickers };
  }, [photo, scene, stack.layers]);

  return {
    active, artwork, dispatch, sources, pending, loadingPhoto,
    hasImportedPhoto: photo !== null,
    chooseSticker, importImage, toggleCutout, restorePhoto,
  };
}

interface LibraryProps {
  spotWorkIds: readonly string[];
  fromSpot: boolean;
  worksCatalog: WorkCatalogEntry[];
  artwork: Artwork;
  pending: PendingArtwork | null;
  onChoose: (item: StickerAssetItem) => void;
  onImport: (file: File, destination: ColorLayer) => Promise<void>;
  onToggleCutout: () => void;
  onSample: () => void;
}

const StickerLibrary = React.memo(function StickerLibrary(
  props: LibraryProps,
): React.ReactElement {
  const [manifest, setManifest] = React.useState<StickerManifest | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);
  const input = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    let active = true;
    setFailed(false);

    void loadStickerManifest(import.meta.env.BASE_URL).then(
      (data) => {
        if (active) setManifest(data);
      },
      () => {
        if (active) setFailed(true);
      },
    );

    return () => {
      active = false;
    };
  }, [attempt]);

  const { artwork, pending } = props;

  const localTools = (
    <div className="ofs-local-tools">
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        multiple
        aria-label="选择本地角色图片"
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = '';
          for (const file of files) void props.onImport(file, 'character');
        }}
      />
      <div className="ofs-local-actions">
        <button
          type="button"
          className="ofs-upload"
          onClick={() => input.current?.click()}
        >
          <span aria-hidden="true">＋</span>
          添加本地贴图 · 可多选
        </button>
        {(!artwork || artwork.kind === 'coast') && (
          <button type="button" onClick={props.onSample}>
            {artwork ? '移除鲤鱼旗' : '添加鲤鱼旗'}
          </button>
        )}
      </div>
      {artwork?.kind === 'local' ? (
        <div className="ofs-local-detail">
          <span className="ofs-ellipsis" title={artwork.name}>
            {artwork.name}
          </span>
          {artwork.transparent ? (
            <span className="ofs-good">已保留透明通道</span>
          ) : (
            <button
              type="button"
              className="ofs-accent-button"
              disabled={pending !== null}
              onClick={props.onToggleCutout}
            >
              {artwork.cutout ? '撤销抠底' : '本机一键抠底'}
            </button>
          )}
        </div>
      ) : (
        <p className="ofs-note">
          可跨番、重复添加。照片和贴图只在本机处理。
        </p>
      )}
    </div>
  );

  if (failed) {
    return (
      <div className="ofs-library">
        {localTools}
        <div className="ofs-empty" role="alert">
          <strong>暂时无法打开贴图库</strong>
          <p>可先使用本地图片。联网后请重新读取贴图库，并检查离线包状态。</p>
          <button type="button" onClick={() => setAttempt((value) => value + 1)}>
            重新读取贴图库
          </button>
        </div>
      </div>
    );
  }

  if (!manifest) {
    return (
      <div className="ofs-library">
        {localTools}
        <p className="ofs-empty" role="status">正在打开贴图库…</p>
      </div>
    );
  }

  return (
    <StickerBrowser
      manifest={manifest}
      spotWorkIds={props.spotWorkIds}
      fromSpot={props.fromSpot}
      worksCatalog={props.worksCatalog}
      selectedId={artwork?.kind === 'catalog' ? artwork.item.id : null}
      pendingId={pending?.id ?? null}
      onChoose={props.onChoose}
    >
      {localTools}
    </StickerBrowser>
  );
});

function StickerThumbnail({ item }: { item: StickerAssetItem }) {
  const data = useOffline();
  const [source, setSource] = React.useState<string>();
  const local = webPacks && usableOffline(item);
  React.useEffect(() => {
    if (!local) return;
    let active = true;
    let url: string | undefined;
    const fallback = resolveStickerAssetUrl(item.thumbPath, import.meta.env.BASE_URL);
    void savedSticker(item, true).then(blob => {
      if (!active) return;
      if (blob) url = URL.createObjectURL(blob);
      setSource(url ?? fallback);
    }, () => { if (active) setSource(fallback); });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [item, local, data.online]);
  const src = local ? source : resolveStickerAssetUrl(item.thumbPath, import.meta.env.BASE_URL);
  return src ? (
    <img key={src} src={src} alt="" width={120} height={120} loading="lazy" decoding="async"
      draggable={false} onError={event => { event.currentTarget.hidden = true; }} />
  ) : null;
}

interface StickerBrowserProps {
  manifest: StickerManifest;
  spotWorkIds: readonly string[];
  fromSpot: boolean;
  worksCatalog: WorkCatalogEntry[];
  selectedId: string | null;
  pendingId: string | null;
  onChoose: (item: StickerAssetItem) => void;
  children: React.ReactNode;
}

function StickerBrowser({
  manifest,
  spotWorkIds,
  fromSpot,
  worksCatalog,
  selectedId,
  pendingId,
  onChoose,
  children,
}: StickerBrowserProps): React.ReactElement {
  const catalog = React.useMemo(() => {
    const metadata = new Map(worksCatalog.map((work) => [work.id, work] as const));
    const byWork = new Map<string, StickerAssetItem[]>();

    for (const item of manifest.items) {
      const bucket = byWork.get(item.workId);
      if (bucket) bucket.push(item);
      else byWork.set(item.workId, [item]);
    }

    const ranked = rankStickerGroupsForSpot(manifest.groups, spotWorkIds);

    const available = (group: StickerWorkGroup): boolean =>
      group.workId !== 'general' && byWork.has(group.workId);

    const pinned = ranked.pinned.filter(available);
    const pinnedIds = pinned.map((group) => group.workId);
    const pinnedSet = new Set(pinnedIds);
    const works = ranked.ordered.filter(available);
    const others = works.filter((group) => !pinnedSet.has(group.workId));
    const hasGeneral = byWork.has('general');

    const hot = works.slice().sort((a, b) => {
      const first = metadata.get(a.workId);
      const second = metadata.get(b.workId);
      return (first?.tier ?? 6) - (second?.tier ?? 6)
        || (second?.spotIds.length ?? 0) - (first?.spotIds.length ?? 0)
        || b.count - a.count;
    }).slice(0, 8);

    const hotItems: StickerAssetItem[] = [];
    for (let index = 0; ; index++) {
      const previous = hotItems.length;
      for (const group of hot) {
        const item = byWork.get(group.workId)?.[index];
        if (item) hotItems.push(item);
      }
      if (hotItems.length === previous) break;
    }

    const title = (group: StickerWorkGroup): string =>
      group.workTitleZh
      || metadata.get(group.workId)?.titleZh
      || group.workTitleJa
      || group.folderName
      || group.workId;

    return {
      pinned,
      pinnedIds,
      works,
      others,
      hasGeneral,
      hot,
      hotItems,
      title,
    };
  }, [manifest, spotWorkIds, worksCatalog]);

  const initialWork = fromSpot
    ? catalog.pinned[0]?.workId ?? (catalog.hasGeneral ? 'general' : 'all')
    : 'all';

  const [workId, setWorkId] = React.useState(initialWork);
  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState<CategoryFilter>('all');
  const [page, setPage] = React.useState(0);
  const [expanded, setExpanded] = React.useState(false);
  const resultsTop = React.useRef<HTMLDivElement>(null);
  const searchInput = React.useRef<HTMLInputElement>(null);
  const groupStrip = React.useRef<HTMLDivElement>(null);

  const keyword = query.trim();
  const searching = keyword.length > 0;
  const popular = workId === '' && !searching;
  const offline = useOffline();
  const localOnly = webPacks && !offline.online;

  const results = React.useMemo(() => {
    const matches = searchStickerItems(
      popular ? catalog.hotItems : manifest.items,
      {
        query: keyword,
        workId: searching || popular ? 'all' : workId,
        category,
        pinnedWorkIds: popular ? [] : catalog.pinnedIds,
      },
    );
    return localOnly ? matches.filter(usableOffline) : matches;
  }, [catalog, manifest, popular, searching, workId, keyword, category, localOnly, offline]);

  const pageCount = Math.max(1, Math.ceil(results.length / STICKER_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const start = currentPage * STICKER_PAGE_SIZE;
  const visible = results.slice(start, start + STICKER_PAGE_SIZE);

  const changeQuery = (value: string): void => {
    setQuery(value);
    setCategory('all');
    setPage(0);
  };

  const chooseWork = (id: string): void => {
    setWorkId(id);
    setQuery('');
    setCategory('all');
    setPage(0);
    if (id === '' || id === 'all' || id === 'general') {
      if (groupStrip.current) groupStrip.current.scrollTop = 0;
    }
  };

  const chooseCategory = (value: CategoryFilter): void => {
    if (!searching && value !== 'all') {
      if (value === '通用贴图') {
        setWorkId(catalog.hasGeneral ? 'general' : 'all');
      } else if (workId === 'general') {
        setWorkId('all');
      }
    }
    setCategory(value);
    setPage(0);
  };

  const movePage = (value: number): void => {
    setPage(Math.max(0, Math.min(value, pageCount - 1)));
    resultsTop.current?.scrollIntoView?.({ block: 'nearest' });
  };

  const workButton = (
    group: StickerWorkGroup,
    pinned: boolean,
  ): React.ReactElement => {
    const title = catalog.title(group);
    return (
      <button
        type="button"
        key={group.workId}
        className="ofs-chip"
        data-work-id={group.workId}
        aria-pressed={!searching && workId === group.workId}
        title={[title, group.workTitleJa, `${group.count} 张`].filter(Boolean).join(' · ')}
        onClick={() => chooseWork(group.workId)}
      >
        {pinned && <span className="ofs-gold">📍 置顶</span>}
        <span className="ofs-ellipsis">{title}</span>
      </button>
    );
  };

  const pagination = (
    <div className="ofs-pagination" role="group" aria-label="贴图分页">
      <button
        type="button"
        disabled={currentPage === 0}
        onClick={() => movePage(currentPage - 1)}
      >
        上一页
      </button>
      <span aria-live="polite">{currentPage + 1} / {pageCount}</span>
      <button
        type="button"
        disabled={currentPage + 1 >= pageCount}
        onClick={() => movePage(currentPage + 1)}
      >
        下一页
      </button>
    </div>
  );

  const showFallback =
    fromSpot && catalog.pinned.length === 0 && !searching && workId === initialWork;

  const selectedGroup = catalog.works.find((group) => group.workId === workId);
  const resultTitle = searching
    ? '全局搜索'
    : popular
      ? '热门作品'
      : workId === 'general'
        ? '通用贴图'
        : selectedGroup
          ? catalog.title(selectedGroup)
          : '全部贴图';

  return (
    <div className="ofs-library">
      <div className="ofs-search">
        <span className="ofs-search-icon" aria-hidden="true" />
        <input
          ref={searchInput}
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          aria-label="全局搜索番剧、角色或标签"
          placeholder="搜索番剧名、日文原名、角色名或标签（如：花谱、高松灯、久美子、夜鹿、三色团子…）"
          value={query}
          onChange={(event) => changeQuery(event.currentTarget.value)}
        />
        {query.length > 0 && (
          <button
            type="button"
            className="ofs-clear-search"
            aria-label="清空搜索"
            onClick={() => {
              changeQuery('');
              searchInput.current?.focus();
            }}
          >
            ×
          </button>
        )}
      </div>

      {children}
      <LibraryOffline />

      {showFallback && (
        <p className="ofs-notice" role="status">
          {catalog.hasGeneral
            ? `该地点暂无专属番剧贴图，已为你打开通用贴图，也可搜索使用全部 ${catalog.works.length} 部作品贴图`
            : '该地点暂无专属番剧贴图，已为你打开全部作品，可自由搜索角色和贴图。'}
        </p>
      )}

      {catalog.pinned.length > 0 && (
        <section className="ofs-pinned" aria-label="本地点关联番剧">
          <h3>📍 本地点关联番剧</h3>
          <div className="ofs-chips">
            {catalog.pinned.map((group) => workButton(group, true))}
          </div>
        </section>
      )}

      <div className="ofs-quick-works" role="group" aria-label="快速选择作品">
        <button
          type="button"
          aria-pressed={!searching && workId === 'all'}
          onClick={() => chooseWork('all')}
        >
          全部 · {catalog.works.length} 部
        </button>
        <button
          type="button"
          disabled={!catalog.hasGeneral}
          aria-pressed={!searching && workId === 'general'}
          onClick={() => chooseWork('general')}
        >
          通用贴图
        </button>
        <button
          type="button"
          disabled={catalog.hot.length === 0}
          aria-pressed={popular}
          title="根据作品分级、关联地点数与可用贴图数量推荐"
          onClick={() => chooseWork('')}
        >
          热门作品
        </button>
      </div>

      {!searching && catalog.works.length > 0 && (
        <section className="ofs-work-groups">
          <div className="ofs-section-heading">
            <h3>{popular ? '推荐番剧' : '按番剧选择'}</h3>
            <button
              type="button"
              className="ofs-text-button"
              aria-expanded={expanded}
              onClick={() => setExpanded((value) => !value)}
            >
              {expanded ? '收起分类 ↑' : '展开分类 ↓'}
            </button>
          </div>
          <div
            ref={groupStrip}
            className="ofs-work-strip"
            data-expanded={expanded}
            role="group"
            aria-label="番剧分组"
          >
            {(popular ? catalog.hot : catalog.others).map((group) =>
              workButton(group, false),
            )}
            {!popular && catalog.others.length === 0 && (
              <span className="ofs-note">全部作品均已列在关联番剧中。</span>
            )}
          </div>
        </section>
      )}

      {searching && (
        <p className="ofs-search-status">
          已切换至全库搜索，命中结果不受当前番剧限制。
        </p>
      )}

      <div className="ofs-filters" role="group" aria-label="贴图子分类">
        {CATEGORIES.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={category === value}
            onClick={() => chooseCategory(value)}
          >
            {value === 'all' ? '全部' : value}
          </button>
        ))}
      </div>

      <div className="ofs-results" ref={resultsTop}>
        <div className="ofs-results-title" role="status" aria-live="polite">
          <strong className="ofs-ellipsis" title={resultTitle}>{resultTitle}</strong>
          <span>{results.length} 张</span>
        </div>
        {pageCount > 1 && pagination}
      </div>

      {visible.length > 0 ? (
        <div className="ofs-sticker-grid">
          {visible.map((item) => {
            const name = item.character || item.variant || item.category;
            const work = item.workTitleZh || item.workTitleJa || item.category;
            const label = [
              work, item.character, item.variant, `#${item.serial}`,
            ].filter(Boolean).join(' · ');

            return (
              <button
                type="button"
                className="ofs-sticker"
                key={`${item.workId}:${item.id}`}
                aria-label={label}
                title={label}
                aria-pressed={item.id === selectedId}
                aria-busy={item.id === pendingId}
                onClick={() => onChoose(item)}
              >
                <span className="ofs-thumb">
                  <StickerThumbnail item={item} />
                  {item.id === selectedId && (
                    <span className="ofs-selected-mark" aria-hidden="true">✓</span>
                  )}
                </span>
                <span className="ofs-ellipsis ofs-sticker-name">
                  {item.id === pendingId ? '载入中…' : name}
                </span>
                {(searching || popular || workId === 'all') && (
                  <small className="ofs-ellipsis">{work}</small>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="ofs-empty">
          <strong>{localOnly ? '当前条件下没有可用的离线贴图' : '没有找到匹配的贴图'}</strong>
          <p>{localOnly ? '可导入本地图片，或联网后下载完整贴图库。' : '试试番剧简称、日文原名或角色名，也可以清除分类筛选。'}</p>
          <button type="button" onClick={() => chooseWork('all')}>
            查看全部贴图
          </button>
        </div>
      )}

      {pageCount > 1 && (
        <div className="ofs-bottom-pages">{pagination}</div>
      )}
    </div>
  );
}

interface RangeControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
  disabled?: boolean;
}

function RangeControl({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = '%',
  onChange,
  disabled = false,
}: RangeControlProps): React.ReactElement {
  const display = Math.round(value * 10) / 10;

  return (
    <label className="ofs-range" data-disabled={disabled}>
      <span>{label}</span>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={`${display}${suffix}`}
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        disabled={disabled}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      />
      <output>{display}{suffix}</output>
    </label>
  );
}

function ToggleControl({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}): React.ReactElement {
  return (
    <button
      type="button"
      className="ofs-toggle"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      <span>{label}</span>
      <span className="ofs-toggle-track" aria-hidden="true">
        <span />
      </span>
    </button>
  );
}

function matchesPreset(grade: ColorGrade, preset: ColorGradePreset): boolean {
  return COLOR_CHANNELS.every(({ id }) =>
    grade.photo[id] === preset.photo[id]
    && grade.character[id] === preset.character[id],
  );
}

interface ColorPanelProps {
  grade: ColorGrade;
  onChange: (grade: ColorGrade) => void;
}

const ColorPanel = React.memo(function ColorPanel({
  grade,
  onChange,
}: ColorPanelProps): React.ReactElement {
  const [target, setTarget] = React.useState<ColorLayer>('photo');
  const current = grade[target];
  const selected = OUT_FRAME_COLOR_PRESETS.find((preset) => matchesPreset(grade, preset));
  const neutral = isDefaultColorAdjust(grade.photo) && isDefaultColorAdjust(grade.character);

  const applyPreset = (preset: ColorGradePreset): void => {
    onChange({
      photo: clampColorAdjust(preset.photo),
      character: clampColorAdjust(preset.character),
    });
    triggerLightHaptic();
  };

  const resetAll = (): void => {
    onChange({
      photo: resetColorAdjust(),
      character: resetColorAdjust(),
    });
    triggerLightHaptic();
  };

  return (
    <div className="ofs-control-stack">
      <section className="ofs-block">
        <div className="ofs-section-heading">
          <h3>巡礼调色预设</h3>
          <span className="ofs-count">{OUT_FRAME_COLOR_PRESETS.length} 套</span>
        </div>
        <div className="ofs-presets" role="group" aria-label="巡礼调色预设">
          {OUT_FRAME_COLOR_PRESETS.map((preset) => (
            <button
              type="button"
              key={preset.id}
              className="ofs-preset"
              aria-pressed={selected?.id === preset.id}
              title={preset.description}
              onClick={() => applyPreset(preset)}
            >
              <span
                className="ofs-preset-swatch"
                aria-hidden="true"
                style={{
                  background: `linear-gradient(156deg, ${
                    PRESET_PALETTES[preset.id] ?? '#9dc7cd, #f2dfbf, #527c69'
                  })`,
                }}
              />
              <span>{preset.nameZh}</span>
            </button>
          ))}
        </div>
        <p className="ofs-preset-description" aria-live="polite">
          {selected?.description ?? '正在使用自定义调色。可以分别微调实景照片和贴图角色。'}
        </p>
      </section>

      <section className="ofs-block">
        <div className="ofs-section-heading">
          <h3>分层微调</h3>
          <span className="ofs-count">
            {neutral ? '原始色彩' : selected?.nameZh ?? '自定义'}
          </span>
        </div>

        <div className="ofs-segment" role="group" aria-label="调色对象">
          <button
            type="button"
            aria-pressed={target === 'photo'}
            onClick={() => setTarget('photo')}
          >
            实景照片
            {!isDefaultColorAdjust(grade.photo) && <i aria-hidden="true" />}
          </button>
          <button
            type="button"
            aria-pressed={target === 'character'}
            onClick={() => setTarget('character')}
          >
            选中贴图
            {!isDefaultColorAdjust(grade.character) && <i aria-hidden="true" />}
          </button>
        </div>

        <div className="ofs-ranges">
          {COLOR_CHANNELS.map(({ id, label, min, max }) => (
            <RangeControl
              key={id}
              label={label}
              min={min}
              max={max}
              value={current[id]}
              onChange={(value) => {
                onChange({
                  ...grade,
                  [target]: clampColorAdjust({ ...current, [id]: value }),
                });
              }}
            />
          ))}
        </div>

        <div className="ofs-reset-row">
          <button
            type="button"
            disabled={isDefaultColorAdjust(current)}
            onClick={() => {
              onChange({ ...grade, [target]: resetColorAdjust() });
            }}
          >
            恢复本层
          </button>
          <button type="button" className="ofs-primary" onClick={resetAll}>
            ↺ 一键重置调色
          </button>
        </div>
        <p className="ofs-note">
          调色预设和一键重置只影响实景照与当前选中的贴图。
        </p>
      </section>
    </div>
  );
});

interface FramePanelProps {
  state: StudioState;
  onEdit: (patch: Partial<StudioState>) => void;
  onTransform: (update: TransformUpdater) => void;
  onReset: () => void;
  onResetPhoto: () => void;
  onRestorePhoto: () => void;
  hasImportedPhoto: boolean;
  guides: boolean;
  onGuides: (value: boolean) => void;
  pois: readonly Spot[];
}

const LocationOptions = React.memo(function LocationOptions({
  id,
  pois,
}: {
  id: string;
  pois: readonly Spot[];
}): React.ReactElement {
  return (
    <datalist id={id}>
      {pois.map((spot) => (
        <option
          key={spot.id}
          value={spot.nameZh}
          label={`${spot.prefecture} · ${spot.city}`}
        />
      ))}
    </datalist>
  );
});

function FramePanel({
  state,
  onEdit,
  onTransform,
  onReset,
  onResetPhoto,
  onRestorePhoto,
  hasImportedPhoto,
  guides,
  onGuides,
  pois,
}: FramePanelProps): React.ReactElement {
  const locationList = React.useId();
  const pose = state.characterTransform;
  const shadow = state.popoutShadow;
  const ambient = state.ambientMatch;
  const caption = state.caption;
  const photo = state.photoTransform;

  const updatePose = (patch: Partial<CharacterTransform>): void => {
    onTransform((previous) => ({ ...previous, ...patch }));
  };

  const updateCaption = (patch: Partial<StudioState['caption']>): void => {
    onEdit({ caption: { ...caption, ...patch } });
  };

  return (
    <div className="ofs-control-stack">
      <section className="ofs-block">
        <div className="ofs-section-heading">
          <h3>选中贴图的位置</h3>
          <button type="button" className="ofs-text-button" onClick={onReset}>
            ↺ 重置角色位置
          </button>
        </div>
        <div className="ofs-ranges">
          <RangeControl
            label="缩放"
            min={10}
            max={800}
            value={pose.scale * 100}
            onChange={(value) => updatePose({ scale: value / 100 })}
          />
          <RangeControl
            label="旋转"
            min={-180}
            max={180}
            suffix="°"
            value={pose.rotationDeg}
            onChange={(value) => updatePose({ rotationDeg: value })}
          />
          <RangeControl
            label="水平 X"
            min={-80}
            max={80}
            step={0.1}
            value={pose.x * 100}
            onChange={(value) => updatePose({ x: value / 100 })}
          />
          <RangeControl
            label="垂直 Y"
            min={-80}
            max={80}
            step={0.1}
            value={pose.y * 100}
            onChange={(value) => updatePose({ y: value / 100 })}
          />
          <RangeControl
            label="不透明度"
            min={0}
            max={100}
            value={pose.opacity * 100}
            onChange={(value) => updatePose({ opacity: value / 100 })}
          />
        </div>
        <ToggleControl
          label="水平镜像"
          checked={pose.flipX}
          onChange={(flipX) => updatePose({ flipX })}
        />
      </section>

      <section className="ofs-block">
        <h3>出框突破区域</h3>
        <div className="ofs-three" role="group" aria-label="允许越过的相框边缘">
          {EDGE_CHOICES.map(({ id, label, symbol }) => (
            <button
              type="button"
              key={id}
              data-edge={id}
              aria-pressed={state.popoutEdges[id]}
              onClick={() => {
                onEdit({
                  popoutEdges: {
                    ...state.popoutEdges,
                    [id]: !state.popoutEdges[id],
                    bottom: false,
                  },
                });
              }}
            >
              <span aria-hidden="true">{symbol}</span>
              {label}
            </button>
          ))}
        </div>
        <RangeControl
          label="前景分界"
          min={0}
          max={100}
          value={state.occlusionSplitY * 100}
          onChange={(value) => onEdit({ occlusionSplitY: value / 100 })}
        />
        <ToggleControl
          label="显示遮挡参考线"
          checked={guides}
          onChange={onGuides}
        />
        <p className="ofs-note">
          分界线上方可从开启的边缘突破相框，下方由框体遮挡。参考线仅在预览中显示。
        </p>
      </section>

      <section className="ofs-block">
        <h3>相框风格</h3>
        <div className="ofs-frame-options" role="group" aria-label="相框风格">
          {FRAME_CHOICES.map((frame) => (
            <button
              key={frame.id}
              type="button"
              data-frame-style={frame.id}
              aria-pressed={state.frameStyle === frame.style}
              title={frame.description}
              onClick={() => {
                onEdit({
                  frameStyle: frame.style,
                  frameBorderPx: frame.border,
                  frameRadiusPx: frame.radius,
                });
                triggerLightHaptic();
              }}
            >
              <span className="ofs-mini-frame" aria-hidden="true"><i /></span>
              <span>{frame.label}</span>
            </button>
          ))}
        </div>
        <RangeControl
          label="边框宽度"
          min={4}
          max={90}
          suffix=" px"
          value={state.frameBorderPx}
          onChange={(frameBorderPx) => onEdit({ frameBorderPx })}
        />
        <RangeControl
          label="内框圆角"
          min={0}
          max={90}
          suffix=" px"
          value={state.frameRadiusPx}
          onChange={(frameRadiusPx) => onEdit({ frameRadiusPx })}
        />
        <h4>画幅比例</h4>
        <div className="ofs-four" role="group" aria-label="画幅比例">
          {ASPECT_RATIOS.map((ratio) => (
            <button
              key={ratio}
              type="button"
              aria-pressed={state.aspectRatio === ratio}
              onClick={() => onEdit({ aspectRatio: ratio })}
            >
              {ratio}
            </button>
          ))}
        </div>
        <h4>画布外衬</h4>
        <div className="ofs-three" role="group" aria-label="画布外衬">
          {BACKDROP_CHOICES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={state.outerBackdropMode === id}
              onClick={() => onEdit({ outerBackdropMode: id })}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="ofs-block">
        <h3>实景取景</h3>
        <RangeControl
          label="照片缩放"
          min={100}
          max={400}
          value={photo.scale * 100}
          onChange={(value) => {
            onEdit({ photoTransform: { ...photo, scale: value / 100 } });
          }}
        />
        <RangeControl
          label="水平取景"
          min={-80}
          max={80}
          step={0.5}
          value={photo.x * 100}
          onChange={(value) => {
            onEdit({ photoTransform: { ...photo, x: value / 100 } });
          }}
        />
        <RangeControl
          label="垂直取景"
          min={-80}
          max={80}
          step={0.5}
          value={photo.y * 100}
          onChange={(value) => {
            onEdit({ photoTransform: { ...photo, y: value / 100 } });
          }}
        />
        <div className="ofs-two">
          <button type="button" onClick={onResetPhoto}>重置取景</button>
          <button type="button" disabled={!hasImportedPhoto} onClick={onRestorePhoto}>
            恢复海岸底图
          </button>
        </div>
      </section>

      <section className="ofs-block">
        <h3>投影与环境光</h3>
        <ToggleControl
          label="角色投影"
          checked={shadow.enabled}
          onChange={(enabled) => onEdit({ popoutShadow: { ...shadow, enabled } })}
        />
        <RangeControl
          label="投影浓度"
          min={0}
          max={100}
          value={shadow.opacity * 100}
          disabled={!shadow.enabled}
          onChange={(value) => {
            onEdit({ popoutShadow: { ...shadow, opacity: value / 100 } });
          }}
        />
        <RangeControl
          label="投影柔和"
          min={0}
          max={80}
          suffix=" px"
          value={shadow.blur}
          disabled={!shadow.enabled}
          onChange={(blur) => onEdit({ popoutShadow: { ...shadow, blur } })}
        />
        <h4>环境光融合</h4>
        <div className="ofs-four" role="group" aria-label="角色环境光">
          {AMBIENT_CHOICES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === ambient.preset}
              onClick={() => onEdit({ ambientMatch: { ...ambient, preset: id } })}
            >
              {label}
            </button>
          ))}
        </div>
        <RangeControl
          label="融合强度"
          min={0}
          max={100}
          disabled={ambient.preset === 'none'}
          value={ambient.strength * 100}
          onChange={(value) => {
            onEdit({ ambientMatch: { ...ambient, strength: value / 100 } });
          }}
        />
      </section>

      <section className="ofs-block">
        <h3>巡礼题签</h3>
        <ToggleControl
          label="显示文字配文"
          checked={caption.show}
          onChange={(show) => updateCaption({ show })}
        />
        {caption.show && (
          <div className="ofs-caption-fields">
            <label>
              <span>自定义地点水印</span>
              <input
                type="text"
                maxLength={60}
                list={locationList}
                value={caption.title}
                onChange={(event) => updateCaption({ title: event.currentTarget.value })}
              />
            </label>
            <LocationOptions id={locationList} pois={pois} />
            <label>
              <span>配文</span>
              <input
                type="text"
                maxLength={100}
                value={caption.subtitle}
                onChange={(event) => updateCaption({ subtitle: event.currentTarget.value })}
              />
            </label>
            <label>
              <span>作品徽章</span>
              <input
                type="text"
                maxLength={40}
                value={caption.workBadge}
                onChange={(event) => updateCaption({ workBadge: event.currentTarget.value })}
              />
            </label>
            <label>
              <span>日期或坐标</span>
              <input
                type="text"
                maxLength={60}
                value={caption.dateCoords}
                onChange={(event) => updateCaption({ dateCoords: event.currentTarget.value })}
              />
            </label>
          </div>
        )}
      </section>
    </div>
  );
}

interface PointerPoint {
  x: number;
  y: number;
}

interface GesturePosition extends PointerPoint {
  distance: number;
}

function gesturePosition(
  pointers: ReadonlyMap<number, PointerPoint>,
  bounds: DOMRect,
): GesturePosition | null {
  if (bounds.width <= 0 || bounds.height <= 0) return null;

  const [first, second] = Array.from(pointers.values());
  if (!first) return null;

  const other = second ?? first;

  return {
    x: ((first.x + other.x) / 2 - bounds.left) / bounds.width - 0.5,
    y: ((first.y + other.y) / 2 - bounds.top) / bounds.height - 0.5,
    distance: second ? Math.hypot(second.x - first.x, second.y - first.y) : 0,
  };
}

function transformAroundPoint(
  previous: CharacterTransform,
  before: PointerPoint,
  after: PointerPoint,
  factor: number,
): CharacterTransform {
  const adjusted = clampTransform({
    ...previous,
    scale: previous.scale * factor,
  });

  const ratio = adjusted.scale / Math.max(previous.scale, 0.1);

  return clampTransform({
    ...adjusted,
    x: after.x + (previous.x - before.x) * ratio,
    y: after.y + (previous.y - before.y) * ratio,
  });
}

function drawFrameGuides(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: StudioState,
): void {
  const layout = computeFrameLayout(width, height, state);
  const inner = layout.innerRect;
  const unit = layout.unit;

  ctx.save();
  try {
    ctx.lineWidth = 2 * unit;
    ctx.setLineDash([9 * unit, 7 * unit]);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.shadowColor = 'rgba(13,40,47,0.8)';
    ctx.shadowBlur = 3 * unit;
    ctx.strokeRect(inner.x, inner.y, inner.width, inner.height);

    ctx.beginPath();
    ctx.moveTo(layout.popoutClipRect.x, layout.splitY);
    ctx.lineTo(
      layout.popoutClipRect.x + layout.popoutClipRect.width,
      layout.splitY,
    );
    ctx.strokeStyle = '#ffd45c';
    ctx.lineWidth = 3 * unit;
    ctx.stroke();
  } finally {
    ctx.restore();
  }
}

const StickerMiniature = React.memo(function StickerMiniature({ image }: { image: Raster }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = context2d(canvas);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const width = 'naturalWidth' in image ? image.naturalWidth : image.width;
    const height = 'naturalHeight' in image ? image.naturalHeight : image.height;
    if (!width || !height) return;
    const scale = Math.min(canvas.width / width, canvas.height / height);
    const w = width * scale;
    const h = height * scale;
    ctx.drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  }, [image]);
  return <canvas ref={ref} width={80} height={80} aria-hidden="true" />;
});

type LayerDispatch = React.Dispatch<StickerEdit>;

function StickerStrip({ layers, selectedId, dispatch, busy }: {
  layers: StudioSticker[];
  selectedId: number | null;
  dispatch: LayerDispatch;
  busy: boolean;
}) {
  const rail = React.useRef<HTMLDivElement>(null);
  const index = layers.findIndex(layer => layer.id === selectedId);
  React.useLayoutEffect(() => {
    const list = rail.current;
    const button = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!list || !button) return;
    const bounds = list.getBoundingClientRect();
    const item = button.getBoundingClientRect();
    if (item.right > bounds.right) list.scrollLeft += item.right - bounds.right + 3;
    else if (item.left < bounds.left) list.scrollLeft -= bounds.left - item.left + 3;
  }, [selectedId, index, layers.length]);

  if (selectedId === 0 || index === -1) {
    return (
      <p className="ofs-layer-hint">
        <Layers size={16} aria-hidden="true" />
        {selectedId === 0 ? '示例画面 · 选择贴图开始创作' : '点选贴图可连续添加，也可以多选本地图片'}
      </p>
    );
  }

  const action = (edit: StickerEdit) => {
    dispatch(edit);
    triggerLightHaptic();
  };

  return (
    <div className="ofs-layers" role="group" aria-label="照片上的贴图" data-count={layers.length}>
      <div className="ofs-layer-total" aria-live="polite" title="从左到右依次叠放，右侧贴图在上面">
        <Layers size={16} aria-hidden="true" /><span>{layers.length} 张</span>
      </div>
      <div className="ofs-layer-rail" ref={rail} role="group" aria-label="按从后到前的顺序选择贴图">
        {layers.map((layer, i) => (
          <button
            type="button"
            key={layer.id}
            className="ofs-layer"
            data-layer={layer.id}
            aria-label={`选中第 ${i + 1} 张贴图，${layer.label}`}
            title={layer.label}
            aria-pressed={layer.id === selectedId}
            onClick={() => action({ type: 'select', id: layer.id })}
          >
            <StickerMiniature image={layer.image} />
            <span aria-hidden="true">{i + 1}</span>
          </button>
        ))}
      </div>
      <div className="ofs-layer-actions">
        <button type="button" title="向后移动一层" aria-label="向后移动一层"
          disabled={index === 0} onClick={() => action({ type: 'move', step: -1 })}>
          <ArrowDown size={16} aria-hidden="true" />后移
        </button>
        <button type="button" title="向前移动一层" aria-label="向前移动一层"
          disabled={index === layers.length - 1} onClick={() => action({ type: 'move', step: 1 })}>
          <ArrowUp size={16} aria-hidden="true" />前移
        </button>
        <button type="button" title="复制选中贴图" aria-label="复制选中贴图"
          onClick={() => action({ type: 'duplicate' })}>
          <CopyPlus size={16} aria-hidden="true" />复制
        </button>
        <button type="button" className="ofs-delete-layer" title="删除选中贴图" aria-label="删除选中贴图"
          disabled={busy} onClick={() => action({ type: 'remove' })}>
          <Trash2 size={16} aria-hidden="true" />删除
        </button>
      </div>
    </div>
  );
}

// Test only one source pixel per candidate at pointer-down. Transparent gaps in
// a front sticker should allow direct manipulation of the sticker behind it.
function pickSticker(
  canvas: HTMLCanvasElement,
  stickers: StudioSticker[],
  state: StudioState,
  pointer: PointerPoint,
): number | null {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const point = {
    x: (pointer.x - rect.left) * canvas.width / rect.width,
    y: (pointer.y - rect.top) * canvas.height / rect.height,
  };
  const layout = computeFrameLayout(canvas.width, canvas.height, state);
  const inside = (r: typeof layout.innerRect) =>
    point.x >= r.x && point.x < r.x + r.width && point.y >= r.y && point.y < r.y + r.height;
  if (!inside(layout.innerRect) && !(point.y <= layout.splitY && inside(layout.popoutClipRect))) return null;
  const probe = makeCanvas(1, 1);
  const ctx = probe.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  try {
    ctx.imageSmoothingEnabled = false;
    for (let i = stickers.length - 1; i >= 0; i--) {
      const layer = stickers[i];
      const pixel = stickerSourcePoint(layer, canvas.width, canvas.height, point);
      if (!pixel) continue;
      ctx.clearRect(0, 0, 1, 1);
      ctx.drawImage(layer.image, pixel.x, pixel.y, 1, 1, 0, 0, 1, 1);
      if (ctx.getImageData(0, 0, 1, 1).data[3] > 12) return layer.id;
    }
    return null;
  } finally {
    releaseCanvas(probe);
  }
}

interface StudioCanvasProps {
  selectedId: number | null;
  dispatch: LayerDispatch;
  state: StudioState;
  sources: StudioSources;
  guides: boolean;
  onTransform: (update: TransformUpdater) => void;
  onReset: () => void;
}

function StudioCanvas({
  selectedId,
  dispatch,
  state,
  sources,
  guides,
  onTransform,
  onReset,
}: StudioCanvasProps): React.ReactElement {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const pointers = React.useRef(new Map<number, PointerPoint>());
  const scheduled = React.useRef<number | null>(null);
  const latest = React.useRef({ state, sources, guides });
  const [renderError, setRenderError] = React.useState('');
  const [retry, setRetry] = React.useState(0);
  const dimensions = computeCanvasDimensions(state.aspectRatio, 'preview');
  const interactive = sources.stickers.length > 0;

  React.useLayoutEffect(() => {
    latest.current = { state, sources, guides };
    if (scheduled.current !== null) return;

    scheduled.current = window.requestAnimationFrame(() => {
      scheduled.current = null;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const snapshot = latest.current;

      try {
        const ctx = context2d(canvas);
        renderOutOfFrameComposition(
          ctx,
          canvas.width,
          canvas.height,
          snapshot.state,
          snapshot.sources,
        );

        if (snapshot.guides) {
          drawFrameGuides(ctx, canvas.width, canvas.height, snapshot.state);
        }

        setRenderError('');
      } catch (error) {
        setRenderError(errorText(error, '画布绘制失败，请重试或更换图片。'));
      }
    });
  }, [state, sources, guides, retry]);

  React.useLayoutEffect(() => {
    const activePointers = pointers.current;

    return () => {
      if (scheduled.current !== null) {
        window.cancelAnimationFrame(scheduled.current);
        scheduled.current = null;
      }
      activePointers.clear();
    };
  }, []);

  React.useEffect(() => {
    pointers.current.clear();
  }, [sources.stickers.length, state.aspectRatio]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !interactive) return;

    const wheel = (event: WheelEvent): void => {
      if (event.deltaY === 0) return;

      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      event.preventDefault();
      event.stopPropagation();

      const point = {
        x: (event.clientX - rect.left) / rect.width - 0.5,
        y: (event.clientY - rect.top) / rect.height - 0.5,
      };

      const multiplier = event.deltaMode === 1
        ? 16
        : event.deltaMode === 2
          ? rect.height
          : 1;

      const delta = Math.min(300, Math.max(-300, event.deltaY * multiplier));
      const factor = Math.exp(-delta * 0.0018);

      onTransform((previous) => transformAroundPoint(previous, point, point, factor));
    };

    canvas.addEventListener('wheel', wheel, { passive: false });
    return () => canvas.removeEventListener('wheel', wheel);
  }, [interactive, onTransform]);

  const pointerDown = (event: React.PointerEvent<HTMLCanvasElement>): void => {
    if (!interactive || event.button !== 0) return;
    const active = pointers.current;

    if (active.size >= 2 && !active.has(event.pointerId)) return;

    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });

    const point = { x: event.clientX, y: event.clientY };
    if (active.size === 0 && sources.stickers.length > 1) {
      const hit = pickSticker(event.currentTarget, sources.stickers, state, point);
      if (hit !== null && hit !== selectedId) dispatch({ type: 'select', id: hit });
    }
    active.set(event.pointerId, point);

    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      if (!event.currentTarget.isConnected) active.delete(event.pointerId);
    }
  };

  const pointerMove = (event: React.PointerEvent<HTMLCanvasElement>): void => {
    const active = pointers.current;
    if (!interactive || !active.has(event.pointerId)) return;

    event.preventDefault();

    const bounds = event.currentTarget.getBoundingClientRect();
    const before = gesturePosition(active, bounds);

    active.set(event.pointerId, { x: event.clientX, y: event.clientY });

    const after = gesturePosition(active, bounds);
    if (!before || !after) return;

    const factor = before.distance > 4 && after.distance > 0
      ? after.distance / before.distance
      : 1;

    onTransform((previous) => transformAroundPoint(previous, before, after, factor));
  };

  const finishPointer = (event: React.PointerEvent<HTMLCanvasElement>): void => {
    pointers.current.delete(event.pointerId);
    const canvas = event.currentTarget;
    if (canvas.hasPointerCapture?.(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
  };

  const handleKey = (event: React.KeyboardEvent<HTMLCanvasElement>): void => {
    if (!interactive || event.altKey || event.ctrlKey || event.metaKey) return;

    const step = event.shiftKey ? 0.025 : 0.005;
    let dx = 0;
    let dy = 0;
    let scale = 1;

    switch (event.key) {
      case 'ArrowLeft': dx = -step; break;
      case 'ArrowRight': dx = step; break;
      case 'ArrowUp': dy = -step; break;
      case 'ArrowDown': dy = step; break;
      case '+':
      case '=': scale = 1.05; break;
      case '-': scale = 1 / 1.05; break;
      case 'Home':
        event.preventDefault();
        onReset();
        return;
      default:
        return;
    }

    event.preventDefault();
    onTransform((previous) => ({
      ...previous,
      x: previous.x + dx,
      y: previous.y + dy,
      scale: previous.scale * scale,
    }));
  };

  return (
    <div className="ofs-stage">
      <canvas
        ref={canvasRef}
        className="ofs-canvas"
        width={dimensions.width}
        height={dimensions.height}
        data-interactive={interactive}
        tabIndex={interactive ? 0 : -1}
        aria-label={
          interactive
            ? '出框画实时预览。点选贴图后拖动，双指或滚轮缩放，也可用方向键移动、加减键缩放、Home 键重置。'
            : '出框画实时预览。请选择一张贴图。'
        }
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        onLostPointerCapture={(event) => {
          pointers.current.delete(event.pointerId);
        }}
        onPointerLeave={(event) => {
          if (!event.currentTarget.hasPointerCapture?.(event.pointerId)) {
            pointers.current.delete(event.pointerId);
          }
        }}
        onKeyDown={handleKey}
        onContextMenu={(event) => event.preventDefault()}
      >
        当前浏览器无法显示画布。
      </canvas>
      {renderError && (
        <div className="ofs-render-error" role="alert">
          <p>{renderError}</p>
          <button type="button" onClick={() => setRetry((value) => value + 1)}>
            重新绘制
          </button>
        </div>
      )}
    </div>
  );
}

function useStudioDialog(onClose: () => void) {
  const dialog = React.useRef<HTMLDialogElement>(null);
  const dismiss = React.useRef(onClose);

  React.useLayoutEffect(() => {
    dismiss.current = onClose;
  }, [onClose]);

  React.useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;

    const previousFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (typeof element.showModal === 'function') {
      try {
        if (!element.open) element.showModal();
      } catch {
        element.setAttribute('open', '');
      }
    } else {
      element.setAttribute('open', '');
    }

    element.querySelector<HTMLButtonElement>('.ofs-close')?.focus({
      preventScroll: true,
    });

    const handleKeys = (event: KeyboardEvent): void => {
      if (!element.open || event.isComposing) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        dismiss.current();
        return;
      }

      if (event.key !== 'Tab') return;

      const focusable = Array.from(
        element.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), ' +
          'textarea:not(:disabled), [tabindex="0"], a[href], summary',
        ),
      ).filter((node) =>
        node.tabIndex >= 0
        && !node.closest('[hidden]')
        && node.getClientRects().length > 0,
      );

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;

      const current = document.activeElement;
      if (event.shiftKey && (current === first || !element.contains(current))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (current === last || !element.contains(current))) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeys, true);

    const unsubscribe = isAndroidNativeApp()
      ? registerAndroidBackHandler(() => {
          dismiss.current();
          return true;
        })
      : undefined;

    return () => {
      window.removeEventListener('keydown', handleKeys, true);
      unsubscribe?.();

      if (element.open && typeof element.close === 'function') {
        element.close();
      } else {
        element.removeAttribute('open');
      }

      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  return dialog;
}

function artworkLabel(artwork: Artwork): string {
  if (!artwork) return '尚未选择贴图';
  if (artwork.kind === 'coast') return '海风鲤鱼旗';
  if (artwork.kind === 'local') return artwork.name;

  const { item } = artwork;
  return [
    item.workTitleZh || item.workTitleJa,
    item.character || item.variant || item.category,
  ].filter(Boolean).join(' · ');
}

function StudioSession({
  onClose,
  season,
  initialSpot = null,
  worksCatalog,
  allPois,
  spotWorkIds,
  fromSpot,
}: StudioSessionProps): React.ReactElement {
  const dialog = useStudioDialog(onClose);
  const id = React.useId();
  const cameraInput = React.useRef<HTMLInputElement>(null);
  const albumInput = React.useRef<HTMLInputElement>(null);

  const [composition, setState] = React.useState<StudioState>(
    () => createInitialState(initialSpot, season),
  );

  const [panel, setPanel] = React.useState<PanelId>('library');
  const [expandedDrawer, setExpandedDrawer] = React.useState(false);
  const [guides, setGuides] = React.useState(false);
  const [quality, setQuality] = React.useState<ExportQuality>('standard');
  const [saving, setSaving] = React.useState<ExportFormat | null>(null);
  const [notice, setNotice] = React.useState<{
    message: string;
    error: boolean;
  } | null>(null);

  const exportLock = React.useRef(false);
  const exportRevision = React.useRef(0);

  const report = React.useCallback<Report>((message, error = false) => {
    setNotice({ message, error });
  }, []);

  React.useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(
      () => setNotice(null),
      notice.error ? 8500 : 5200,
    );
    return () => window.clearTimeout(timeout);
  }, [notice]);

  React.useLayoutEffect(() => {
    return () => {
      exportRevision.current += 1;
      exportLock.current = false;
    };
  }, []);

  const edit = React.useCallback((patch: Partial<StudioState>): void => {
    setState((previous) => ({ ...previous, ...patch }));
  }, []);

  const resetPhotoTransform = React.useCallback((): void => {
    setState((previous) => ({
      ...previous,
      photoTransform: createDefaultOutFrameCompositionState().photoTransform,
    }));
  }, []);

  const media = useStudioMedia(season, resetPhotoTransform, report);
  const { dispatch, active } = media;
  const state = React.useMemo<StudioState>(() => ({
    ...composition,
    characterTransform: active?.transform ?? composition.characterTransform,
    colorGrade: { photo: composition.colorGrade.photo, character: active?.color ?? composition.colorGrade.character },
  }), [composition, active]);

  const changeGrade = React.useCallback((colorGrade: ColorGrade): void => {
    setState(previous => ({
      ...previous, colorGrade: { ...previous.colorGrade, photo: colorGrade.photo },
    }));
    dispatch({ type: 'color', color: colorGrade.character });
  }, [dispatch]);

  const transform = React.useCallback((update: TransformUpdater): void => {
    dispatch({ type: 'transform', update });
  }, [dispatch]);

  const resetTransform = React.useCallback((): void => {
    transform(() => createDefaultOutFrameCompositionState().characterTransform);
    triggerLightHaptic();
  }, [transform]);

  const progress = saving
    ? `正在生成 ${saving === 'png' ? 'PNG' : 'WebP'} 高清图片…`
    : media.loadingPhoto
      ? '正在读取实景照片…'
      : media.pending?.message ?? '';

  const busy = saving !== null || media.loadingPhoto || media.pending !== null;

  const openPanel = (next: PanelId): void => {
    if (next !== panel) {
      setPanel(next);
      triggerLightHaptic();
    }
  };

  const panelKeys = (event: React.KeyboardEvent<HTMLButtonElement>, index: number): void => {
    let nextIndex: number;
    switch (event.key) {
      case 'ArrowLeft':
        nextIndex = (index + PANELS.length - 1) % PANELS.length;
        break;
      case 'ArrowRight':
        nextIndex = (index + 1) % PANELS.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = PANELS.length - 1;
        break;
      default:
        return;
    }

    const next = PANELS[nextIndex];
    if (!next) return;
    event.preventDefault();
    openPanel(next.id);
    document.getElementById(`${id}-tab-${next.id}`)?.focus();
  };

  const handlePhoto = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const file = takeInputFile(event);
    if (file) void media.importImage(file, 'photo');
  };

  const save = async (format: ExportFormat): Promise<void> => {
    if (busy || exportLock.current) return;

    const revision = ++exportRevision.current;
    exportLock.current = true;
    setNotice(null);
    setSaving(format);
    triggerLightHaptic();

    try {
      const png = await exportPng(state, media.sources, quality);

      if (revision !== exportRevision.current || !dialog.current) return;

      const file = format === 'webp' ? await encodeWebP(png) : png;
      const parent = dialog.current;

      if (revision !== exportRevision.current || !parent?.open) return;

      if (isAndroidNativeApp()) {
        const message = await saveAndroidFile(file.filename, file.blob);
        if (revision === exportRevision.current && parent.open) report(message);
        return;
      }

      downloadFile(file, parent);

      report(
        `已发起 ${format === 'png' ? 'PNG' : 'WebP'} 下载 · ` +
        `${file.width} × ${file.height} · ${fileSize(file.blob.size)}`,
      );
    } catch (error) {
      if (revision === exportRevision.current) {
        report(errorText(error, '图片导出失败，请尝试标准清晰度或 PNG 格式。'), true);
      }
    } finally {
      if (revision === exportRevision.current) {
        exportLock.current = false;
        setSaving(null);
      }
    }
  };

  return (
    <dialog
      ref={dialog}
      className="ofs-modal"
      data-season={season}
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <style>{STUDIO_CSS}</style>

      <div className="ofs-window">
        <header className="ofs-header">
          <div className="ofs-brand">
            <span className="ofs-emblem" aria-hidden="true"><i /></span>
            <div className="ofs-brand-copy">
              <h2 id={`${id}-title`}>圣地巡礼 · 出框画工坊</h2>
              <p className="ofs-ellipsis">
                {initialSpot
                  ? `📍 ${initialSpot.nameZh} · ${initialSpot.prefecture}`
                  : '点选可叠加 · 拖动移位 · 双指或滚轮缩放'}
              </p>
            </div>
          </div>

          <div className="ofs-header-actions">
            <span className="ofs-offline">
              <i aria-hidden="true" />
              本机创作 · 无需上传
            </span>
            <button
              type="button"
              className="ofs-close"
              aria-label="关闭出框画工坊"
              title="关闭（Esc）"
              onClick={onClose}
            >
              ×
            </button>
          </div>
        </header>

        <div className="ofs-layout" data-expanded={expandedDrawer}>
          <section className="ofs-preview" aria-label="出框画预览与照片导入">
            <div className="ofs-photo-toolbar">
              <input
                ref={cameraInput}
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                aria-label="使用后置摄像头现场拍照"
                onChange={handlePhoto}
              />
              <input
                ref={albumInput}
                type="file"
                accept="image/*"
                hidden
                aria-label="从相册选择实景照片"
                onChange={handlePhoto}
              />
              <button
                type="button"
                onClick={() => cameraInput.current?.click()}
              >
                📷 现场拍照
              </button>
              <button
                type="button"
                onClick={() => albumInput.current?.click()}
              >
                🖼️ 从相册选实景照
              </button>
              <button
                type="button"
                className="ofs-position-reset"
                disabled={!active}
                onClick={resetTransform}
              >
                <span aria-hidden="true">↺</span>
                重置位置
              </button>
            </div>

            <StudioCanvas
              state={state}
              sources={media.sources}
              selectedId={active?.id ?? null}
              dispatch={dispatch}
              guides={guides}
              onTransform={transform}
              onReset={resetTransform}
            />

            <StickerStrip
              layers={media.sources.stickers}
              selectedId={active?.id ?? null}
              dispatch={dispatch}
              busy={busy}
            />
          </section>

          <section className="ofs-drawer" aria-label="出框画编辑面板">
            <div className="ofs-tabs-bar">
              <div className="ofs-tabs" role="tablist" aria-label="编辑工具">
                {PANELS.map(({ id: panelId, label }, index) => (
                  <button
                    key={panelId}
                    type="button"
                    id={`${id}-tab-${panelId}`}
                    role="tab"
                    aria-selected={panel === panelId}
                    aria-controls={`${id}-panel-${panelId}`}
                    tabIndex={panel === panelId ? 0 : -1}
                    onClick={() => openPanel(panelId)}
                    onKeyDown={(event) => panelKeys(event, index)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="ofs-expand"
                aria-label={expandedDrawer ? '收起编辑抽屉' : '展开编辑抽屉'}
                aria-expanded={expandedDrawer}
                onClick={() => setExpandedDrawer((value) => !value)}
              >
                {expandedDrawer ? '⌄' : '⌃'}
              </button>
            </div>

            <div
              id={`${id}-panel-library`}
              className="ofs-panel"
              role="tabpanel"
              aria-labelledby={`${id}-tab-library`}
              hidden={panel !== 'library'}
            >
              <StickerLibrary
                spotWorkIds={spotWorkIds}
                fromSpot={fromSpot}
                worksCatalog={worksCatalog}
                artwork={media.artwork}
                pending={media.pending}
                onChoose={media.chooseSticker}
                onImport={media.importImage}
                onToggleCutout={media.toggleCutout}
                onSample={() => dispatch(active ? { type: 'remove' } : { type: 'add', artwork: { kind: 'coast' } })}
              />
            </div>

            <div
              id={`${id}-panel-color`}
              className="ofs-panel"
              role="tabpanel"
              aria-labelledby={`${id}-tab-color`}
              hidden={panel !== 'color'}
            >
              <ColorPanel grade={state.colorGrade} onChange={changeGrade} />
            </div>

            <div
              id={`${id}-panel-frame`}
              className="ofs-panel"
              role="tabpanel"
              aria-labelledby={`${id}-tab-frame`}
              hidden={panel !== 'frame'}
            >
              {panel === 'frame' && (
                <FramePanel
                  state={state}
                  onEdit={edit}
                  onTransform={transform}
                  onReset={resetTransform}
                  onResetPhoto={resetPhotoTransform}
                  onRestorePhoto={media.restorePhoto}
                  hasImportedPhoto={media.hasImportedPhoto}
                  guides={guides}
                  onGuides={setGuides}
                  pois={allPois ?? EMPTY_POIS}
                />
              )}
            </div>
          </section>

          <footer className="ofs-export" aria-label="离线导出">
            <div className="ofs-quality" role="group" aria-label="导出清晰度">
              {QUALITY_CHOICES.map((choice) => {
                const dimensions = computeCanvasDimensions(
                  state.aspectRatio,
                  EXPORT_QUALITIES[choice.id],
                );

                return (
                  <button
                    type="button"
                    key={choice.id}
                    data-quality={choice.id}
                    title={`${choice.label} · ${dimensions.width} × ${dimensions.height}`}
                    aria-pressed={quality === choice.id}
                    disabled={saving !== null}
                    onClick={() => setQuality(choice.id)}
                  >
                    <strong>{choice.label}</strong>
                    <small>{dimensions.width}×{dimensions.height}</small>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="ofs-primary ofs-save"
              disabled={busy}
              aria-busy={saving === 'png'}
              onClick={() => { void save('png'); }}
            >
              {saving === 'png' ? '生成中…' : '导出 PNG'}
            </button>
            <button
              type="button"
              className="ofs-accent-button ofs-save"
              disabled={busy}
              aria-busy={saving === 'webp'}
              onClick={() => { void save('webp'); }}
            >
              {saving === 'webp' ? '生成中…' : '导出 WebP'}
            </button>
          </footer>
        </div>

        <div className="ofs-live" aria-live="polite" aria-atomic="true">
          {(progress || notice) && (
            <div
              className="ofs-toast"
              data-error={!progress && Boolean(notice?.error)}
              role={!progress && notice?.error ? 'alert' : 'status'}
            >
              {progress && <span className="ofs-spinner" aria-hidden="true" />}
              <span>{progress || notice?.message}</span>
              {!progress && (
                <button
                  type="button"
                  aria-label="关闭提示"
                  onClick={() => setNotice(null)}
                >
                  ×
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}

export function OutFrameStudioModal(
  props: OutFrameStudioModalProps,
): React.ReactElement | null {
  if (!props.isOpen || typeof document === 'undefined') return null;

  const spotWorkIds = Array.from(
    new Set(
      [
        ...(props.initialWorkIds ?? []),
        ...(props.initialSpot?.works.map((work) => work.workId) ?? []),
      ]
        .map((workId) => workId.trim())
        .filter((workId) => workId && workId !== 'general' && workId !== 'all'),
    ),
  );

  const fromSpot = props.initialSpot != null || props.initialWorkIds !== undefined;

  const sessionKey = JSON.stringify([
    props.initialSpot?.id ?? null,
    fromSpot,
    spotWorkIds,
  ]);

  return (
    <StudioSession
      key={sessionKey}
      {...props}
      spotWorkIds={spotWorkIds}
      fromSpot={fromSpot}
    />
  );
}

const DAY_COLORS = `
  color-scheme: light;
  --ofs-paper: #fffefa;
  --ofs-panel: #f7f8f5;
  --ofs-raised: #ffffff;
  --ofs-ink: #243b3d;
  --ofs-muted: #607474;
  --ofs-line: #dce5e1;
  --ofs-stage: #e5ece8;
  --ofs-dot: rgba(59,94,83,.12);
  --ofs-accent: var(--ofs-day-accent);
  --ofs-soft: var(--ofs-day-soft);
  --ofs-on-accent: #ffffff;
  --ofs-gold-bg: #fff0cd;
  --ofs-gold-text: #82560b;
  --ofs-gold-line: #ead49e;
  --ofs-danger: #a33135;
  --ofs-danger-bg: #fff0ee;
  --ofs-grid-a: #f8faf9;
  --ofs-grid-b: #e9efec;
  --ofs-shadow: rgba(30,59,50,.13);
`;

const NIGHT_COLORS = `
  color-scheme: dark;
  --ofs-paper: #111e2a;
  --ofs-panel: #0f1a25;
  --ofs-raised: #192937;
  --ofs-ink: #e5eff0;
  --ofs-muted: #a4b9c4;
  --ofs-line: #2d4352;
  --ofs-stage: #111d29;
  --ofs-dot: rgba(181,212,225,.12);
  --ofs-accent: var(--ofs-night-accent);
  --ofs-soft: var(--ofs-night-soft);
  --ofs-on-accent: #0c2931;
  --ofs-gold-bg: #43351f;
  --ofs-gold-text: #ffda8e;
  --ofs-gold-line: #705831;
  --ofs-danger: #ffb7b9;
  --ofs-danger-bg: #49252f;
  --ofs-grid-a: #202f3b;
  --ofs-grid-b: #283b49;
  --ofs-shadow: rgba(0,0,0,.34);
`;

const STUDIO_CSS = `
dialog.ofs-modal {
  --ofs-day-accent: #166a60;
  --ofs-day-soft: #e3f2ec;
  --ofs-night-accent: #87dbc9;
  --ofs-night-soft: #1c3b3d;
  ${DAY_COLORS}
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  width: 100%;
  height: 100%;
  height: 100dvh;
  max-width: none;
  max-height: none;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: clamp(12px, 2.2vw, 32px);
  border: 0;
  background: rgba(8,24,34,.60);
  color: var(--ofs-ink);
  overflow: hidden;
  overscroll-behavior: contain;
  font: 14px/1.5 system-ui, -apple-system, BlinkMacSystemFont, "PingFang SC",
    "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
  font-synthesis: none;
  text-align: left;
  letter-spacing: normal;
  isolation: isolate;
  box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
}

dialog.ofs-modal[data-season="winter"] {
  --ofs-day-accent: #306a94;
  --ofs-day-soft: #e4f0f9;
  --ofs-night-accent: #9acff5;
  --ofs-night-soft: #213a50;
}

dialog.ofs-modal[open] {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  place-items: center;
}

dialog.ofs-modal:not([open]) {
  display: none;
}

dialog.ofs-modal::backdrop {
  background: rgba(8,20,30,.18);
  backdrop-filter: blur(5px);
}

@media (prefers-color-scheme: dark) {
  dialog.ofs-modal {
    ${NIGHT_COLORS}
  }
}

:is([data-theme$="-day"],[data-theme="light"],[data-mode="light"],.light)
dialog.ofs-modal {
  ${DAY_COLORS}
}

:is([data-theme$="-night"],[data-theme="dark"],[data-mode="dark"],.dark)
dialog.ofs-modal {
  ${NIGHT_COLORS}
}

.ofs-modal *,
.ofs-modal *::before,
.ofs-modal *::after {
  box-sizing: border-box;
}

.ofs-modal [hidden] {
  display: none !important;
}

.ofs-modal h2,
.ofs-modal h3,
.ofs-modal h4,
.ofs-modal p {
  margin: 0;
  color: inherit;
  padding: 0;
}

.ofs-modal h2 {
  font-size: clamp(17px, 1.5vw, 22px);
  line-height: 1.3;
  font-weight: 750;
  letter-spacing: .025em;
}

.ofs-modal h3 {
  font-size: 15px;
  font-weight: 720;
  line-height: 1.45;
}

.ofs-modal h4 {
  font-size: 13px;
  font-weight: 650;
  margin: 12px 0 8px;
}

.ofs-modal button,
.ofs-modal input,
.ofs-modal select {
  color: inherit;
  font: inherit;
  margin: 0;
  min-width: 0;
  max-width: 100%;
  letter-spacing: normal;
}

.ofs-modal button {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-width: 40px;
  min-height: 42px;
  padding: 8px 13px;
  border-radius: 11px;
  border: 1px solid var(--ofs-line);
  background: var(--ofs-raised);
  color: var(--ofs-ink);
  font-size: 13px;
  line-height: 1.35;
  font-weight: 600;
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color .16s ease, border-color .16s ease,
    color .16s ease, box-shadow .16s ease, transform .16s ease;
}

.ofs-modal button:disabled {
  cursor: not-allowed;
  opacity: .48;
}

.ofs-modal button:not(:disabled):active {
  transform: translateY(1px);
}

.ofs-modal :is(button,input,select,canvas):focus-visible {
  outline: 3px solid var(--ofs-accent);
  outline-offset: 2px;
}

.ofs-modal button[aria-pressed="true"] {
  background: var(--ofs-soft);
  border-color: var(--ofs-accent);
  color: var(--ofs-accent);
}

.ofs-modal button.ofs-primary {
  color: var(--ofs-on-accent);
  background: var(--ofs-accent);
  border-color: var(--ofs-accent);
  font-weight: 700;
}

.ofs-modal button.ofs-accent-button {
  background: var(--ofs-soft);
  border-color: var(--ofs-accent);
  color: var(--ofs-accent);
  font-weight: 700;
}

.ofs-modal button.ofs-text-button {
  background: transparent;
  border-color: transparent;
  color: var(--ofs-accent);
  padding: 5px 3px;
  font-size: 12px;
}

.ofs-modal input[type="text"],
.ofs-modal input[type="search"] {
  display: block;
  width: 100%;
  min-height: 44px;
  border: 1px solid var(--ofs-line);
  border-radius: 11px;
  background: var(--ofs-raised);
  color: var(--ofs-ink);
  padding: 10px 12px;
  outline: none;
  line-height: 1.4;
  font-size: 14px;
}

.ofs-modal input[type="text"]:focus,
.ofs-modal input[type="search"]:focus {
  border-color: var(--ofs-accent);
  box-shadow: 0 0 0 3px var(--ofs-soft);
}

.ofs-modal .ofs-window {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr);
  position: relative;
  width: min(1460px, 100%);
  height: min(1060px, 100%);
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--ofs-line);
  border-radius: 26px;
  background: var(--ofs-paper);
  box-shadow: 0 28px 100px rgba(5,24,32,.32);
}

.ofs-modal .ofs-header,
.ofs-modal .ofs-brand,
.ofs-modal .ofs-header-actions,
.ofs-modal .ofs-offline,
.ofs-modal .ofs-section-heading,
.ofs-modal .ofs-local-detail,
.ofs-modal .ofs-results,
.ofs-modal .ofs-results-title {
  display: flex;
  align-items: center;
  min-width: 0;
}

.ofs-modal .ofs-header {
  justify-content: space-between;
  gap: 16px;
  padding: 15px 23px;
  background: var(--ofs-paper);
  border-bottom: 1px solid var(--ofs-line);
}

.ofs-modal .ofs-brand {
  gap: 13px;
}

.ofs-modal .ofs-brand-copy {
  min-width: 0;
}

.ofs-modal .ofs-brand-copy p {
  margin-top: 3px;
  color: var(--ofs-muted);
  font-size: 12px;
}

.ofs-modal .ofs-emblem {
  position: relative;
  flex: 0 0 41px;
  width: 41px;
  height: 45px;
  border-radius: 5px;
  border: 4px solid #fffef7;
  border-bottom-width: 9px;
  background:
    radial-gradient(circle at 26% 25%, #ffe5aa 0 11%, transparent 12%),
    linear-gradient(155deg, #9bcfdc 0 50%, #6ca69b 51% 68%, #29665f 69%);
  box-shadow: 0 2px 8px var(--ofs-shadow), 0 0 0 1px var(--ofs-line);
  transform: rotate(-7deg);
}

.ofs-modal .ofs-emblem i {
  position: absolute;
  top: -7px;
  right: -5px;
  width: 16px;
  height: 14px;
  border-radius: 85% 15% 85% 15%;
  transform: rotate(22deg);
  background: #ed9c69;
  box-shadow: 0 2px 3px rgba(0,0,0,.14);
}

.ofs-modal .ofs-header-actions {
  gap: 18px;
  flex: none;
}

.ofs-modal .ofs-offline {
  gap: 7px;
  color: var(--ofs-muted);
  font-size: 12px;
  white-space: nowrap;
}

.ofs-modal .ofs-offline i,
.ofs-modal .ofs-segment i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--ofs-accent);
}

.ofs-modal button.ofs-close {
  height: 44px;
  width: 44px;
  border-radius: 50%;
  padding: 0;
  font: 300 28px/1 system-ui, sans-serif;
  background: var(--ofs-panel);
}

.ofs-modal .ofs-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(410px, 1fr);
  grid-template-rows: minmax(0, 1fr) auto;
  grid-template-areas:
    "preview drawer"
    "export drawer";
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.ofs-modal .ofs-preview {
  grid-area: preview;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  padding: 17px 20px 12px;
  background: var(--ofs-stage);
  background-image: radial-gradient(var(--ofs-dot) .8px, transparent .8px);
  background-size: 17px 17px;
}

.ofs-modal .ofs-photo-toolbar {
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 0;
  flex-wrap: wrap;
}

.ofs-modal .ofs-photo-toolbar button {
  box-shadow: 0 2px 5px var(--ofs-shadow);
}

.ofs-modal .ofs-position-reset {
  margin-left: auto;
}

.ofs-modal .ofs-stage {
  position: relative;
  min-width: 0;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  place-items: center;
  padding: 20px 10px;
  overflow: hidden;
  isolation: isolate;
}

.ofs-modal .ofs-canvas {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
  min-width: 0;
  min-height: 0;
  border: 0;
  padding: 0;
  border-radius: 3px;
  box-shadow: 0 15px 34px var(--ofs-shadow), 0 2px 7px var(--ofs-shadow);
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.ofs-modal .ofs-canvas[data-interactive="true"] {
  touch-action: none;
  cursor: grab;
}

.ofs-modal .ofs-canvas[data-interactive="true"]:active {
  cursor: grabbing;
}

.ofs-modal .ofs-render-error {
  position: absolute;
  inset: 50% auto auto 50%;
  width: min(92%, 340px);
  padding: 18px;
  transform: translate(-50%, -50%);
  text-align: center;
  border: 1px solid var(--ofs-line);
  border-radius: 15px;
  background: var(--ofs-raised);
  box-shadow: 0 10px 28px var(--ofs-shadow);
}

.ofs-modal .ofs-render-error p {
  margin-bottom: 12px;
  color: var(--ofs-danger);
}

.ofs-modal .ofs-layer-hint,
.ofs-modal .ofs-layers {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  color: var(--ofs-muted);
  min-height: 54px;
  margin: 0;
}

.ofs-modal .ofs-layer-hint {
  justify-content: center;
  font-size: 13px;
  text-align: center;
}

.ofs-modal .ofs-layers {
  padding: 5px 7px 5px 11px;
  border-radius: 15px;
  background-color: var(--ofs-paper);
  border: 1px solid var(--ofs-line);
  box-shadow: 0 2px 7px var(--ofs-shadow);
}

.ofs-modal .ofs-layer-total {
  flex: none;
  display: grid;
  justify-items: center;
  gap: 2px;
  font-size: 11px;
  color: var(--ofs-accent);
  font-weight: 650;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.ofs-modal .ofs-layer-rail {
  display: flex;
  min-width: 0;
  flex: 1;
  gap: 5px;
  padding: 1px;
  overflow-x: auto;
  overscroll-behavior-inline: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--ofs-line) transparent;
}

.ofs-modal button.ofs-layer {
  position: relative;
  flex: 0 0 42px;
  width: 42px;
  height: 42px;
  background: var(--ofs-stage);
  border: 2px solid transparent;
  border-radius: 10px;
  padding: 2px;
  touch-action: pan-x;
}

.ofs-modal .ofs-layer canvas {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.ofs-modal .ofs-layer > span {
  position: absolute;
  bottom: 0;
  right: 0;
  border-radius: 6px 1px 7px 1px;
  font-size: 10px;
  background: var(--ofs-raised);
  color: var(--ofs-muted);
  min-width: 14px;
  font-variant-numeric: tabular-nums;
}

.ofs-modal .ofs-layer[aria-pressed="true"] {
  border-color: var(--ofs-accent);
  box-shadow: inset 0 0 0 1px var(--ofs-paper);
}

.ofs-modal .ofs-layer[aria-pressed="true"] > span {
  color: var(--ofs-on-accent);
  background: var(--ofs-accent);
}

.ofs-modal .ofs-layer-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 2px;
  padding-left: 6px;
  border-left: 1px solid var(--ofs-line);
}

.ofs-modal .ofs-layer-actions button {
  gap: 4px;
  background: transparent;
  border: 0;
  padding: 5px 8px;
  color: var(--ofs-ink);
  font-size: 12px;
}

.ofs-modal .ofs-layer-actions .ofs-delete-layer {
  color: var(--ofs-danger);
}

@media (max-width: 1130px) {
  .ofs-modal .ofs-layer-actions button {
    flex-direction: column;
    gap: 2px;
    padding: 3px;
    min-width: 38px;
    font-size: 11px;
    line-height: 1.15;
    border-radius: 8px;
  }
}

.ofs-modal .ofs-drawer {
  grid-area: drawer;
  min-width: 0;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr);
  overflow: hidden;
  border-left: 1px solid var(--ofs-line);
  background: var(--ofs-panel);
}

.ofs-modal .ofs-tabs-bar {
  display: flex;
  align-items: center;
  min-width: 0;
  padding: 10px 15px 0;
  gap: 6px;
  background: var(--ofs-paper);
  border-bottom: 1px solid var(--ofs-line);
}

.ofs-modal .ofs-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  flex: 1 1 auto;
  min-width: 0;
  gap: 3px;
}

.ofs-modal .ofs-tabs button {
  position: relative;
  min-height: 48px;
  border: 0;
  border-radius: 10px 10px 0 0;
  white-space: nowrap;
  padding: 9px 4px 12px;
  background: transparent;
  font-size: 14px;
  color: var(--ofs-muted);
}

.ofs-modal .ofs-tabs button[aria-selected="true"] {
  color: var(--ofs-accent);
  font-weight: 750;
  background: var(--ofs-soft);
}

.ofs-modal .ofs-tabs button[aria-selected="true"]::after {
  position: absolute;
  content: "";
  height: 3px;
  inset: auto 14% 0;
  border-radius: 3px 3px 0 0;
  background: var(--ofs-accent);
}

.ofs-modal button.ofs-expand {
  display: none;
}

.ofs-modal .ofs-panel {
  grid-row: 2;
  grid-column: 1;
  overflow-y: auto;
  overflow-x: hidden;
  min-width: 0;
  min-height: 0;
  padding: 16px 17px 22px;
  overscroll-behavior: contain;
  scroll-padding-block: 12px;
  scrollbar-width: thin;
  scrollbar-color: var(--ofs-line) transparent;
  -webkit-overflow-scrolling: touch;
}

.ofs-modal .ofs-library,
.ofs-modal .ofs-control-stack {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 13px;
  min-width: 0;
}

.ofs-modal .ofs-library > *,
.ofs-modal .ofs-control-stack > * {
  min-width: 0;
  flex-shrink: 0;
}

.ofs-modal .ofs-search {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
}

.ofs-modal .ofs-search input {
  min-height: 49px;
  padding: 11px 42px 11px 40px;
  border-radius: 14px;
  border-color: var(--ofs-accent);
  box-shadow: 0 3px 8px var(--ofs-shadow);
  appearance: none;
}

.ofs-modal .ofs-search input::-webkit-search-cancel-button {
  -webkit-appearance: none;
}

.ofs-modal .ofs-search-icon {
  pointer-events: none;
  position: absolute;
  left: 15px;
  width: 14px;
  height: 14px;
  border: 2px solid var(--ofs-accent);
  border-radius: 50%;
}

.ofs-modal .ofs-search-icon::after {
  content: "";
  position: absolute;
  background: var(--ofs-accent);
  width: 7px;
  height: 2px;
  right: -6px;
  bottom: -3px;
  transform: rotate(45deg);
  border-radius: 2px;
}

.ofs-modal button.ofs-clear-search {
  position: absolute;
  right: 3px;
  padding: 0;
  border: 0;
  color: var(--ofs-muted);
  background: transparent;
  font-size: 23px;
}

.ofs-modal .ofs-ellipsis {
  display: block;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ofs-modal .ofs-local-tools {
  display: grid;
  gap: 6px;
}

.ofs-modal .ofs-local-actions {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 7px;
}

.ofs-modal .ofs-local-actions .ofs-upload:only-child {
  grid-column: 1 / -1;
}

.ofs-modal button.ofs-upload {
  border-style: dashed;
  border-color: var(--ofs-accent);
  background: var(--ofs-soft);
  color: var(--ofs-accent);
}

.ofs-modal .ofs-upload > span {
  font-size: 17px;
  line-height: 1;
}

.ofs-modal .ofs-local-detail {
  gap: 8px;
  justify-content: space-between;
  font-size: 12px;
  color: var(--ofs-muted);
}

.ofs-modal .ofs-local-detail button,
.ofs-modal .ofs-good {
  flex: none;
}

.ofs-modal .ofs-good {
  color: var(--ofs-accent);
  font-weight: 600;
}

.ofs-modal .ofs-note {
  color: var(--ofs-muted);
  font-size: 12px;
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.ofs-modal .ofs-notice {
  padding: 11px 13px;
  color: var(--ofs-accent);
  border-radius: 12px;
  background: var(--ofs-soft);
  font-size: 13px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

.ofs-modal .ofs-pinned {
  border: 1px solid var(--ofs-gold-line);
  border-radius: 14px;
  background: var(--ofs-raised);
  padding: 11px;
}

.ofs-modal .ofs-pinned h3 {
  margin-bottom: 8px;
  font-size: 13px;
}

.ofs-modal .ofs-chips,
.ofs-modal .ofs-work-strip {
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 6px;
  min-width: 0;
}

.ofs-modal .ofs-work-strip {
  max-height: 94px;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 2px 3px 2px 2px;
  scrollbar-width: thin;
  scrollbar-color: var(--ofs-line) transparent;
}

.ofs-modal .ofs-work-strip[data-expanded="true"] {
  max-height: min(43vh, 390px);
}

.ofs-modal button.ofs-chip {
  min-height: 40px;
  padding: 7px 11px;
  max-width: 100%;
  border-radius: 10px;
  font-size: 12px;
  text-align: left;
}

.ofs-modal .ofs-gold {
  flex: none;
  padding: 3px 6px;
  font-size: 11px;
  border-radius: 7px;
  color: var(--ofs-gold-text);
  background: var(--ofs-gold-bg);
  border: 1px solid var(--ofs-gold-line);
}

.ofs-modal .ofs-quick-works,
.ofs-modal .ofs-three,
.ofs-modal .ofs-four,
.ofs-modal .ofs-two,
.ofs-modal .ofs-frame-options,
.ofs-modal .ofs-filters,
.ofs-modal .ofs-presets,
.ofs-modal .ofs-segment,
.ofs-modal .ofs-reset-row {
  display: grid;
  min-width: 0;
  gap: 7px;
}

.ofs-modal .ofs-quick-works,
.ofs-modal .ofs-three {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.ofs-modal .ofs-four {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.ofs-modal .ofs-two,
.ofs-modal .ofs-frame-options,
.ofs-modal .ofs-presets,
.ofs-modal .ofs-segment {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.ofs-modal .ofs-reset-row {
  grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr);
  margin: 10px 0 9px;
}

.ofs-modal .ofs-filters {
  grid-template-columns: .8fr .8fr .8fr 1.2fr 1.2fr;
  gap: 4px;
  padding: 4px;
  background: var(--ofs-raised);
  border: 1px solid var(--ofs-line);
  border-radius: 13px;
}

.ofs-modal .ofs-filters button,
.ofs-modal .ofs-three button,
.ofs-modal .ofs-four button,
.ofs-modal .ofs-quick-works button {
  padding: 7px 4px;
  font-size: 12px;
  overflow-wrap: anywhere;
}

.ofs-modal .ofs-filters button {
  min-height: 40px;
  border-color: transparent;
  background: transparent;
  border-radius: 9px;
  color: var(--ofs-muted);
}

.ofs-modal .ofs-filters button[aria-pressed="true"] {
  background: var(--ofs-soft);
  color: var(--ofs-accent);
  border-color: transparent;
}

.ofs-modal .ofs-quick-works button[aria-pressed="true"] {
  background: var(--ofs-accent);
  color: var(--ofs-on-accent);
}

.ofs-modal .ofs-section-heading {
  justify-content: space-between;
  gap: 10px;
}

.ofs-modal .ofs-section-heading h3 {
  min-width: 0;
}

.ofs-modal .ofs-section-heading > button {
  flex: none;
}

.ofs-modal .ofs-work-groups .ofs-section-heading {
  min-height: 40px;
  margin-top: -6px;
}

.ofs-modal .ofs-search-status {
  font-size: 12px;
  color: var(--ofs-accent);
}

.ofs-modal .ofs-results {
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  scroll-margin-top: 12px;
}

.ofs-modal .ofs-results-title {
  gap: 7px;
  flex: 1 1 105px;
}

.ofs-modal .ofs-results-title strong {
  font-size: 13px;
}

.ofs-modal .ofs-results-title > span:last-child,
.ofs-modal .ofs-count {
  flex: none;
  border-radius: 8px;
  padding: 3px 8px;
  font-size: 12px;
  color: var(--ofs-accent);
  background: var(--ofs-soft);
  font-weight: 600;
}

.ofs-modal .ofs-pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.ofs-modal .ofs-pagination button {
  min-height: 40px;
  padding: 5px 9px;
  font-size: 12px;
}

.ofs-modal .ofs-pagination > span {
  color: var(--ofs-muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.ofs-modal .ofs-sticker-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 89px), 1fr));
  gap: 9px;
  min-width: 0;
}

.ofs-modal button.ofs-sticker {
  min-width: 0;
  position: relative;
  flex-direction: column;
  justify-content: flex-start;
  width: 100%;
  padding: 5px 5px 8px;
  gap: 5px;
  border-radius: 13px;
  overflow: hidden;
}

.ofs-modal button.ofs-sticker[aria-pressed="true"] {
  box-shadow: inset 0 0 0 1px var(--ofs-accent);
}

.ofs-modal .ofs-thumb {
  display: grid;
  position: relative;
  place-items: center;
  width: 100%;
  aspect-ratio: 1;
  border-radius: 9px;
  overflow: hidden;
  background-color: var(--ofs-grid-a);
  background-image:
    linear-gradient(45deg, var(--ofs-grid-b) 25%, transparent 25%),
    linear-gradient(-45deg, var(--ofs-grid-b) 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, var(--ofs-grid-b) 75%),
    linear-gradient(-45deg, transparent 75%, var(--ofs-grid-b) 75%);
  background-size: 14px 14px;
  background-position: 0 0, 0 7px, 7px -7px, -7px 0;
}

.ofs-modal .ofs-thumb img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 4px;
  user-select: none;
  pointer-events: none;
}

.ofs-modal .ofs-selected-mark {
  position: absolute;
  top: 4px;
  right: 4px;
  display: grid;
  place-items: center;
  width: 21px;
  height: 21px;
  border-radius: 50%;
  background: var(--ofs-accent);
  color: var(--ofs-on-accent);
  font-size: 13px;
  box-shadow: 0 1px 5px var(--ofs-shadow);
}

.ofs-modal .ofs-sticker-name {
  width: 100%;
  font-size: 12px;
  text-align: center;
}

.ofs-modal .ofs-sticker small {
  display: block;
  width: 100%;
  font-size: 10px;
  font-weight: 400;
  color: var(--ofs-muted);
}

.ofs-modal .ofs-sticker[aria-busy="true"] .ofs-thumb {
  opacity: .6;
}

.ofs-modal .ofs-bottom-pages {
  padding: 4px 0 12px;
}

.ofs-modal .ofs-empty {
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 10px;
  justify-content: center;
  align-items: center;
  min-height: 150px;
  border: 1px dashed var(--ofs-line);
  padding: 22px 14px;
  border-radius: 15px;
  color: var(--ofs-muted);
  background: var(--ofs-raised);
  font-size: 13px;
}

.ofs-modal .ofs-empty strong {
  color: var(--ofs-ink);
}

.ofs-modal .ofs-block {
  padding: 15px;
  border: 1px solid var(--ofs-line);
  border-radius: 17px;
  background: var(--ofs-raised);
  min-width: 0;
}

.ofs-modal .ofs-block > h3:first-child,
.ofs-modal .ofs-block > .ofs-section-heading:first-child {
  margin-bottom: 12px;
}

.ofs-modal .ofs-block .ofs-note {
  margin-top: 7px;
}

.ofs-modal .ofs-presets {
  gap: 8px;
}

.ofs-modal button.ofs-preset,
.ofs-modal .ofs-frame-options button {
  justify-content: flex-start;
  text-align: left;
  border-radius: 12px;
  gap: 9px;
  min-height: 57px;
  padding: 8px;
  font-size: 12px;
  overflow-wrap: anywhere;
}

.ofs-modal .ofs-preset-swatch {
  flex: 0 0 36px;
  height: 36px;
  width: 36px;
  border-radius: 9px;
  box-shadow: inset 0 0 0 1px rgba(40,45,50,.08);
}

.ofs-modal .ofs-preset-description {
  padding: 11px 12px;
  margin-top: 12px;
  background: var(--ofs-panel);
  font-size: 12px;
  line-height: 1.7;
  color: var(--ofs-muted);
  border-radius: 10px;
}

.ofs-modal .ofs-segment {
  padding: 4px;
  border-radius: 12px;
  background: var(--ofs-panel);
  border: 1px solid var(--ofs-line);
  gap: 4px;
}

.ofs-modal .ofs-segment button {
  border-color: transparent;
  background: transparent;
  min-height: 42px;
}

.ofs-modal .ofs-segment button[aria-pressed="true"] {
  box-shadow: 0 2px 5px var(--ofs-shadow);
  color: var(--ofs-accent);
  background: var(--ofs-raised);
}

.ofs-modal .ofs-ranges {
  margin-top: 8px;
}

.ofs-modal .ofs-range {
  display: grid;
  grid-template-columns: minmax(60px, auto) minmax(0, 1fr) 58px;
  align-items: center;
  gap: 11px;
  min-height: 46px;
  min-width: 0;
  color: var(--ofs-ink);
  font-size: 13px;
}

.ofs-modal .ofs-range[data-disabled="true"] {
  opacity: .48;
}

.ofs-modal .ofs-range input[type="range"] {
  display: block;
  padding: 0;
  width: 100%;
  height: 42px;
  min-height: 42px;
  margin: 0;
  border: 0;
  background: transparent;
  accent-color: var(--ofs-accent);
  cursor: pointer;
  touch-action: pan-y;
}

.ofs-modal .ofs-range input[type="range"]:disabled {
  cursor: not-allowed;
}

.ofs-modal .ofs-range output {
  text-align: right;
  color: var(--ofs-accent);
  font-weight: 650;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.ofs-modal button.ofs-toggle {
  justify-content: space-between;
  width: 100%;
  padding: 7px 0;
  min-height: 46px;
  border: 0;
  background: transparent;
  color: var(--ofs-ink);
  text-align: left;
}

.ofs-modal .ofs-toggle-track {
  flex: 0 0 41px;
  display: flex;
  align-items: center;
  height: 24px;
  border-radius: 20px;
  padding: 3px;
  background: var(--ofs-line);
  transition: background-color .18s ease;
}

.ofs-modal .ofs-toggle-track > span {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--ofs-raised);
  box-shadow: 0 1px 4px rgba(0,0,0,.2);
  transition: transform .18s ease;
}

.ofs-modal .ofs-toggle[aria-checked="true"] .ofs-toggle-track {
  background: var(--ofs-accent);
}

.ofs-modal .ofs-toggle[aria-checked="true"] .ofs-toggle-track > span {
  transform: translateX(17px);
  background: var(--ofs-on-accent);
}

.ofs-modal .ofs-mini-frame {
  display: block;
  padding: 4px 4px 9px;
  flex: 0 0 33px;
  height: 40px;
  border-radius: 2px;
  background: #fffef7;
  box-shadow: 0 1px 4px rgba(0,0,0,.21);
}

.ofs-modal .ofs-mini-frame i {
  display: block;
  height: 100%;
  width: 100%;
  background: linear-gradient(155deg, #8dc8df 0 50%, #f2e2ba 51% 60%, #508d7c 61%);
}

.ofs-modal [data-frame-style="film-35mm"] .ofs-mini-frame {
  background: #24292e;
  border-inline: 3px dotted #baa882;
  padding: 4px 2px;
}

.ofs-modal [data-frame-style="postal-stamp"] .ofs-mini-frame {
  background: #f4e3c3;
  border: 2px dashed #b68d58;
  padding: 3px 3px 6px;
}

.ofs-modal [data-frame-style="museum-matte"] .ofs-mini-frame {
  background: #e7dfcf;
  padding: 7px;
}

.ofs-modal [data-frame-style="museum-matte"] .ofs-mini-frame i {
  box-shadow: inset 2px 2px 2px rgba(57,50,38,.33);
}

.ofs-modal .ofs-caption-fields {
  display: grid;
  gap: 12px;
  margin-top: 8px;
}

.ofs-modal .ofs-caption-fields label {
  display: grid;
  gap: 6px;
  font-size: 12px;
  color: var(--ofs-muted);
}

.ofs-modal .ofs-caption-fields input {
  color: var(--ofs-ink);
}

.ofs-modal .ofs-export {
  grid-area: export;
  display: grid;
  grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr) minmax(0, 1fr);
  align-items: stretch;
  gap: 10px;
  padding: 14px 20px;
  background: var(--ofs-paper);
  border-top: 1px solid var(--ofs-line);
  min-width: 0;
}

.ofs-modal .ofs-quality {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 3px;
  padding: 3px;
  border: 1px solid var(--ofs-line);
  border-radius: 14px;
  background: var(--ofs-panel);
  min-width: 0;
}

.ofs-modal .ofs-quality button {
  flex-direction: column;
  min-width: 0;
  min-height: 46px;
  padding: 5px 2px;
  gap: 2px;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 10px;
}

.ofs-modal .ofs-quality button[aria-pressed="true"] {
  background: var(--ofs-raised);
  color: var(--ofs-accent);
  border-color: var(--ofs-line);
  box-shadow: 0 2px 5px var(--ofs-shadow);
}

.ofs-modal .ofs-quality strong {
  font-size: 13px;
}

.ofs-modal .ofs-quality small {
  font-size: 10px;
  font-weight: 500;
  line-height: 1.3;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.ofs-modal button.ofs-save {
  min-width: 0;
  padding: 10px 7px;
  border-radius: 13px;
  font-size: 14px;
  white-space: nowrap;
}

.ofs-modal .ofs-live {
  position: absolute;
  z-index: 10;
  pointer-events: none;
  left: 50%;
  bottom: 92px;
  width: min(540px, calc(100% - 30px));
  transform: translateX(-50%);
  display: grid;
  place-items: center;
}

.ofs-modal .ofs-toast {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  max-width: 100%;
  min-height: 48px;
  padding: 5px 8px 5px 16px;
  border: 1px solid var(--ofs-line);
  color: var(--ofs-ink);
  background: var(--ofs-raised);
  box-shadow: 0 8px 30px rgba(10,28,38,.2);
  border-radius: 16px;
  font-size: 13px;
  font-weight: 550;
  overflow-wrap: anywhere;
}

.ofs-modal .ofs-toast[data-error="true"] {
  color: var(--ofs-danger);
  background: var(--ofs-danger-bg);
}

.ofs-modal .ofs-toast > span:last-child {
  padding-right: 8px;
}

.ofs-modal .ofs-toast button {
  pointer-events: auto;
  flex: none;
  min-width: 40px;
  min-height: 40px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 22px;
}

.ofs-modal .ofs-spinner {
  flex: none;
  display: inline-block;
  width: 17px;
  height: 17px;
  border-radius: 50%;
  border: 2px solid var(--ofs-line);
  border-top-color: var(--ofs-accent);
  animation: ofs-studio-spin .8s linear infinite;
}

@keyframes ofs-studio-spin {
  to { transform: rotate(360deg); }
}

@media (hover: hover) {
  .ofs-modal button:not(:disabled):not(.ofs-toggle):hover {
    border-color: var(--ofs-accent);
    box-shadow: 0 3px 9px var(--ofs-shadow);
  }

  .ofs-modal button.ofs-sticker:not(:disabled):hover {
    transform: translateY(-2px);
  }

  .ofs-modal button.ofs-toggle:hover,
  .ofs-modal button.ofs-text-button:hover {
    color: var(--ofs-accent);
  }

  .ofs-modal button.ofs-primary:not(:disabled):hover {
    filter: brightness(1.06);
  }
}

@media (min-width: 960px) and (max-width: 1130px) {
  dialog.ofs-modal {
    padding: 12px;
  }

  .ofs-modal .ofs-preview {
    padding: 13px 12px 9px;
  }

  .ofs-modal .ofs-photo-toolbar {
    gap: 5px;
  }

  .ofs-modal .ofs-photo-toolbar button {
    padding-inline: 8px;
    font-size: 12px;
  }

  .ofs-modal .ofs-export {
    padding: 12px;
    gap: 7px;
  }

  .ofs-modal .ofs-panel {
    padding-inline: 12px;
  }

  .ofs-modal .ofs-sticker-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 959px) {
  dialog.ofs-modal {
    padding: 0;
    background: var(--ofs-paper);
  }

  .ofs-modal .ofs-window {
    width: 100%;
    height: 100%;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }

  .ofs-modal .ofs-header {
    padding: calc(8px + env(safe-area-inset-top, 0px))
      max(12px, env(safe-area-inset-right, 0px))
      8px max(14px, env(safe-area-inset-left, 0px));
    gap: 10px;
  }

  .ofs-modal .ofs-brand {
    gap: 10px;
  }

  .ofs-modal .ofs-brand-copy p {
    margin-top: 2px;
    font-size: 11px;
  }

  .ofs-modal .ofs-emblem {
    width: 31px;
    flex-basis: 31px;
    height: 34px;
    border-width: 3px;
    border-bottom-width: 7px;
  }

  .ofs-modal .ofs-emblem i {
    width: 12px;
    height: 12px;
  }

  .ofs-modal .ofs-offline {
    display: none;
  }

  .ofs-modal button.ofs-close {
    width: 42px;
    height: 42px;
  }

  .ofs-modal .ofs-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 50%) minmax(0, 1fr) auto;
    grid-template-areas:
      "preview"
      "drawer"
      "export";
  }

  .ofs-modal .ofs-layout[data-expanded="true"] {
    grid-template-rows: minmax(168px, 31%) minmax(0, 1fr) auto;
  }

  .ofs-modal .ofs-preview {
    grid-template-rows: auto minmax(0, 1fr) auto;
    padding: 8px max(9px, env(safe-area-inset-right, 0px))
      0 max(9px, env(safe-area-inset-left, 0px));
  }

  .ofs-modal .ofs-photo-toolbar {
    display: grid;
    grid-template-columns: minmax(0, .95fr) minmax(0, 1.42fr) minmax(0, 1.15fr);
    gap: 6px;
    width: min(640px, 100%);
    margin-inline: auto;
  }

  .ofs-modal .ofs-photo-toolbar button {
    width: 100%;
    min-height: 42px;
    font-size: 13px;
    padding: 7px 4px;
    border-radius: 11px;
    white-space: nowrap;
    gap: 3px;
    margin: 0;
  }

  .ofs-modal .ofs-stage {
    padding: 10px 4px 13px;
  }

  .ofs-modal .ofs-layer-hint,
  .ofs-modal .ofs-layers {
    width: min(640px, 100%);
    margin: 0 auto 7px;
    min-height: 47px;
    gap: 6px;
    padding: 2px 4px 2px 7px;
    font-size: 12px;
  }

  .ofs-modal .ofs-layer-hint {
    min-height: 25px;
    margin-top: -4px;
  }

  .ofs-modal .ofs-layer-rail {
    scrollbar-width: none;
  }

  .ofs-modal .ofs-layer-actions {
    gap: 0;
    padding-left: 3px;
  }

  .ofs-modal .ofs-layer-rail::-webkit-scrollbar {
    display: none;
  }

  .ofs-modal .ofs-layout[data-expanded="true"] .ofs-stage {
    padding-block: 5px;
  }

  .ofs-modal .ofs-drawer {
    position: relative;
    z-index: 1;
    border-left: 0;
    border-top: 1px solid var(--ofs-line);
    border-radius: 19px 19px 0 0;
    box-shadow: 0 -5px 20px var(--ofs-shadow);
  }

  .ofs-modal .ofs-tabs-bar {
    padding: 5px max(8px, env(safe-area-inset-right, 0px))
      0 max(8px, env(safe-area-inset-left, 0px));
    gap: 5px;
  }

  .ofs-modal .ofs-tabs button {
    min-height: 44px;
    padding: 8px 3px 10px;
    font-size: 13px;
  }

  .ofs-modal button.ofs-expand {
    display: inline-flex;
    width: 42px;
    min-height: 42px;
    padding: 0;
    font-size: 21px;
    color: var(--ofs-accent);
    border: 0;
    background: transparent;
  }

  .ofs-modal .ofs-panel {
    padding: 12px max(12px, env(safe-area-inset-right, 0px))
      18px max(12px, env(safe-area-inset-left, 0px));
  }

  .ofs-modal .ofs-library,
  .ofs-modal .ofs-control-stack {
    gap: 11px;
  }

  .ofs-modal input[type="text"],
  .ofs-modal input[type="search"] {
    font-size: 16px;
  }

  .ofs-modal .ofs-search input {
    min-height: 46px;
  }

  .ofs-modal .ofs-work-strip {
    max-height: 92px;
  }

  .ofs-modal .ofs-work-strip[data-expanded="true"] {
    max-height: min(36vh, 320px);
  }

  .ofs-modal .ofs-sticker-grid {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 82px), 1fr));
    gap: 8px;
  }

  .ofs-modal .ofs-block {
    padding: 13px;
    border-radius: 15px;
  }

  .ofs-modal .ofs-export {
    padding: 8px max(10px, env(safe-area-inset-right, 0px))
      calc(8px + env(safe-area-inset-bottom, 0px))
      max(10px, env(safe-area-inset-left, 0px));
    gap: 7px;
    grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr) minmax(0, 1.12fr);
    box-shadow: 0 -2px 12px var(--ofs-shadow);
    z-index: 2;
  }

  .ofs-modal .ofs-quality button {
    min-height: 42px;
    padding: 3px 1px;
  }

  .ofs-modal .ofs-quality small {
    font-size: 10px;
  }

  .ofs-modal button.ofs-save {
    padding: 8px 3px;
    font-size: 13px;
    border-radius: 12px;
  }

  .ofs-modal .ofs-live {
    bottom: calc(78px + env(safe-area-inset-bottom, 0px));
  }
}

@media (max-width: 480px) {
  .ofs-modal .ofs-sticker-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .ofs-modal .ofs-preset-swatch {
    width: 30px;
    height: 33px;
    flex-basis: 30px;
  }

  .ofs-modal .ofs-range {
    grid-template-columns: 60px minmax(0, 1fr) 53px;
    gap: 8px;
  }
}

@media (max-width: 380px) {
  .ofs-modal .ofs-layer-actions button {
    min-width: 35px;
  }

  .ofs-modal .ofs-layers {
    gap: 4px;
    padding-inline: 5px 2px;
  }

  .ofs-modal h2 {
    font-size: 16px;
  }

  .ofs-modal .ofs-brand-copy p {
    font-size: 10px;
  }

  .ofs-modal .ofs-photo-toolbar {
    gap: 4px;
    grid-template-columns: minmax(0, .9fr) minmax(0, 1.4fr) minmax(0, 1.08fr);
  }

  .ofs-modal .ofs-photo-toolbar button {
    font-size: 11px;
    padding-inline: 2px;
  }

  .ofs-modal .ofs-position-reset > span {
    display: none;
  }

  .ofs-modal .ofs-tabs button {
    font-size: 12px;
  }

  .ofs-modal .ofs-filters {
    gap: 2px;
    padding: 3px;
  }

  .ofs-modal .ofs-filters button,
  .ofs-modal .ofs-three button,
  .ofs-modal .ofs-quick-works button {
    font-size: 11px;
    padding-inline: 2px;
  }

  .ofs-modal .ofs-three button {
    gap: 2px;
  }

  .ofs-modal .ofs-sticker-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .ofs-modal .ofs-local-actions button {
    font-size: 12px;
    padding-inline: 6px;
  }

  .ofs-modal .ofs-quality small {
    font-size: 9px;
  }

  .ofs-modal button.ofs-save {
    font-size: 11px;
  }

  .ofs-modal .ofs-export {
    gap: 5px;
    padding-left: max(7px, env(safe-area-inset-left, 0px));
    padding-right: max(7px, env(safe-area-inset-right, 0px));
  }

  .ofs-modal .ofs-preset-swatch {
    width: 24px;
    flex-basis: 24px;
    height: 29px;
  }

  .ofs-modal button.ofs-preset,
  .ofs-modal .ofs-frame-options button {
    gap: 6px;
    padding: 6px;
    font-size: 11px;
  }
}

@media (max-width: 350px) {
  .ofs-modal .ofs-emblem {
    display: none;
  }

  .ofs-modal h2 {
    font-size: 14px;
  }

  .ofs-modal .ofs-layer-rail {
    gap: 3px;
  }

  .ofs-modal .ofs-layer-hint {
    font-size: 11px;
  }

}

@media (max-width: 304px) {
  .ofs-modal .ofs-quality small {
    display: none;
  }
}

@media (max-width: 959px) and (max-height: 520px) {
  .ofs-modal .ofs-header {
    padding-block: 4px;
    padding-top: calc(4px + env(safe-area-inset-top, 0px));
  }

  .ofs-modal .ofs-header .ofs-brand-copy p,
  .ofs-modal .ofs-header .ofs-emblem {
    display: none;
  }

  .ofs-modal .ofs-layout {
    overflow-y: auto;
    grid-template-rows: minmax(180px, 47vh) minmax(210px, 1fr) auto;
    overscroll-behavior: contain;
  }

  .ofs-modal .ofs-layout[data-expanded="true"] {
    grid-template-rows: 168px minmax(250px, 1fr) auto;
  }

  .ofs-modal .ofs-export {
    position: sticky;
    bottom: 0;
  }

  .ofs-modal .ofs-stage {
    padding-block: 6px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ofs-modal *,
  .ofs-modal *::before,
  .ofs-modal *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
