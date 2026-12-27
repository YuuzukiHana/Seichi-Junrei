/**
 * 本机四层出框画合成引擎。
 *
 * 所有带 Px 的参数以及阴影参数使用长边 1280 的预览像素坐标。
 * 高清输出按画布长边等比换算，保持预览与导出的视觉比例一致。
 * 角色坐标以画布中心为原点，横纵偏移分别按画布宽高归一化。
 * 实景照坐标表示在 cover 裁切余量中的平移位置。
 *
 * 几何函数可独立在无 DOM 环境中调用。
 */

import type { SimpleColorAdjust } from './outframeColorPresets';

import {
  DEFAULT_SIMPLE_COLOR_ADJUST,
  clampColorAdjust,
  isDefaultColorAdjust,
  buildCanvasFilterString,
  applyColorAdjustToImageData,
  resetColorAdjust,
} from './outframeColorPresets';

export type OutFrameAspectRatio =
  | '3:4'
  | '4:5'
  | '1:1'
  | '9:16'
  | '16:9';

export type OutFrameStyle =
  | 'polaroid'
  | 'film-35mm'
  | 'gallery-mat'
  | 'washi-ticket'
  | 'minimal-line';

export type OutFrameBackdropMode =
  | 'paper-mat'
  | 'blurred-photo'
  | 'dark-cinema';

export type OutFrameQuality =
  | 'preview'
  | 'hd-2x'
  | 'ultra-3x';

export type OutFrameExportQuality = Exclude<
  OutFrameQuality,
  'preview'
>;

export type OutFrameAmbientPreset =
  | 'none'
  | 'warm-sunset'
  | 'winter-snow'
  | 'night-blue';

export type OutFrameColorAdjust = SimpleColorAdjust;

export interface OutFrameColorGrade {
  photo: OutFrameColorAdjust;
  character: OutFrameColorAdjust;
}

export const DEFAULT_OUTFRAME_COLOR_ADJUST: Readonly<OutFrameColorAdjust> =
  DEFAULT_SIMPLE_COLOR_ADJUST;

/** 照片和角色分别持有独立的可编辑调色参数。 */
export function createDefaultOutFrameColorGrade(): OutFrameColorGrade {
  return {
    photo: resetColorAdjust(),
    character: resetColorAdjust(),
  };
}

export interface OutFramePoint {
  x: number;
  y: number;
}

export interface OutFrameDimensions {
  width: number;
  height: number;
}

export interface OutFrameRect extends OutFramePoint, OutFrameDimensions {}

export interface OutFrameInset {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface OutFramePhotoTransform extends OutFramePoint {
  scale: number;
}

export interface OutFrameCharacterTransform
  extends OutFramePhotoTransform {
  rotationDeg: number;
  flipX: boolean;
  opacity: number;
}

export interface OutFramePopoutEdges {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
}

export interface OutFrameShadow {
  enabled: boolean;
  blur: number;
  offsetX: number;
  offsetY: number;
  opacity: number;
}

export interface OutFrameAmbientMatch {
  preset: OutFrameAmbientPreset;
  strength: number;
}

export interface OutFrameCaption {
  show: boolean;
  title: string;
  subtitle: string;
  workBadge: string;
  dateCoords: string;
}

export interface OutFrameBrushMask {
  mode: 'keep-front' | 'tuck-behind';

  /**
   * 默认使用左上角为原点的 0–1 画布坐标。
   * 任一点的坐标绝对值超过 1 时，整条笔迹使用预览像素坐标。
   */
  points: OutFramePoint[];

  /**
   * 小于 1 的正数表示画布短边比例。
   * 大于或等于 1 时表示预览像素半径。
   */
  radius: number;
}

export interface OutFrameCompositionState {
  aspectRatio: OutFrameAspectRatio;
  frameStyle: OutFrameStyle;
  outerBackdropMode: OutFrameBackdropMode;
  frameInset: OutFrameInset;
  frameBorderPx: number;
  frameRadiusPx: number;
  photoTransform: OutFramePhotoTransform;
  characterTransform: OutFrameCharacterTransform;
  popoutEdges: OutFramePopoutEdges;

  /**
   * 相对内框高度的前景分界线。
   * 0 对应内框顶边，1 对应内框底边。
   * 底边开关独立控制向下出框。
   */
  occlusionSplitY: number;

  popoutShadow: OutFrameShadow;
  ambientMatch: OutFrameAmbientMatch;

  /**
   * 实景照与角色贴图的独立调色参数。
   * 旧版构图状态缺少此字段时使用中性调色。
   */
  colorGrade?: OutFrameColorGrade;

  caption: OutFrameCaption;
  brushMasks?: OutFrameBrushMask[];
}

export interface OutFrameSticker {
  image: CanvasImageSource;
  transform: OutFrameCharacterTransform;
  color?: OutFrameColorAdjust;
}

export interface OutFrameSources {
  photo: CanvasImageSource | null;
  /** 兼容原有单张构图。提供 stickers 时以从后到前的图层列表为准。 */
  character?: CanvasImageSource | null;
  stickers?: readonly OutFrameSticker[];
}

export interface OutFrameLayout {
  innerRect: OutFrameRect;
  outerFrameRect: OutFrameRect;

  /**
   * 自动前景区域的包围矩形。
   * 底边单独开启时，实际遮罩还会限制分界线下方的侧向越框。
   */
  popoutClipRect: OutFrameRect;

  footerRect: OutFrameRect;
  innerRadius: number;
  outerRadius: number;
  borderPx: number;
  splitY: number;
  unit: number;
  popoutEdges: OutFramePopoutEdges;
}

export interface OutFrameExportOptions {
  format: 'png' | 'jpeg';
  quality: OutFrameExportQuality;
  jpegQuality?: number;
}

export interface OutFrameExportResult extends OutFrameDimensions {
  blob: Blob;
  dataUrl: string;
  filename: string;
}

export type OutFrameRenderingContext =
  | CanvasRenderingContext2D
  | OffscreenCanvasRenderingContext2D;

type SurfaceCanvas = HTMLCanvasElement | OffscreenCanvas;

interface RenderSurface {
  canvas: SurfaceCanvas;
  ctx: OutFrameRenderingContext;
}

interface RasterSource extends OutFrameDimensions {
  image: CanvasImageSource;
}

interface CharacterPlacement extends OutFrameDimensions {
  image: CanvasImageSource;
  centerX: number;
  centerY: number;
  rotation: number;
  flipX: boolean;
  opacity: number;
  bounds: OutFrameRect;
}

interface PreparedBrush {
  mode: OutFrameBrushMask['mode'];
  points: OutFramePoint[];
  radius: number;
}

interface RenderScene extends OutFrameDimensions {
  state: OutFrameCompositionState;
  colorGrade: OutFrameColorGrade;
  layout: OutFrameLayout;
  photo: RasterSource | null;
  characters: Array<{ placement: CharacterPlacement; color: OutFrameColorAdjust }>;
  brushes: PreparedBrush[];
}

interface TileAxis {
  step: number;
  span: number;
  before: number;
}

interface ResolvedShadow {
  blur: number;
  offsetX: number;
  offsetY: number;
  opacity: number;
}

export const OUTFRAME_PREVIEW_LONG_EDGE = 1280;
export const OUTFRAME_DEFAULT_MAX_PIXELS = 14_000_000;

const RATIOS: Record<
  OutFrameAspectRatio,
  readonly [number, number]
> = {
  '3:4': [3, 4],
  '4:5': [4, 5],
  '1:1': [1, 1],
  '9:16': [9, 16],
  '16:9': [16, 9],
};

const QUALITY_MULTIPLIERS: Record<OutFrameQuality, number> = {
  preview: 1,
  'hd-2x': 2,
  'ultra-3x': 3,
};

const DEFAULT_EDGES: Readonly<OutFramePopoutEdges> = {
  top: true,
  right: true,
  bottom: false,
  left: true,
};

const TAU = Math.PI * 2;
const MAX_TILE_SIDE = 2048;

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function unitInterval(value: number, fallback = 0): number {
  return clamp(finiteOr(value, fallback), 0, 1);
}

function rectRight(rect: OutFrameRect): number {
  return rect.x + rect.width;
}

function rectBottom(rect: OutFrameRect): number {
  return rect.y + rect.height;
}

function expandRect(
  rect: OutFrameRect,
  amount: number,
): OutFrameRect {
  return {
    x: rect.x - amount,
    y: rect.y - amount,
    width: Math.max(0, rect.width + amount * 2),
    height: Math.max(0, rect.height + amount * 2),
  };
}

function intersects(a: OutFrameRect, b: OutFrameRect): boolean {
  return (
    a.x < rectRight(b) &&
    rectRight(a) > b.x &&
    a.y < rectBottom(b) &&
    rectBottom(a) > b.y
  );
}

/**
 * 为每次渲染创建独立的调色快照。
 * 缺失通道和非有限数值由预设模块统一恢复为中性值。
 */
function normalizeColorGrade(
  colorGrade: OutFrameColorGrade | undefined,
): OutFrameColorGrade {
  if (!colorGrade) {
    return createDefaultOutFrameColorGrade();
  }

  return {
    photo: clampColorAdjust(colorGrade.photo),
    character: clampColorAdjust(colorGrade.character),
  };
}

/** 每次调用均返回独立的可编辑状态。 */
export function createDefaultOutFrameCompositionState(): OutFrameCompositionState {
  return {
    aspectRatio: '3:4',
    frameStyle: 'polaroid',
    outerBackdropMode: 'paper-mat',
    frameInset: {
      top: 0.14,
      right: 0.12,
      bottom: 0.1,
      left: 0.12,
    },
    frameBorderPx: 24,
    frameRadiusPx: 6,
    photoTransform: {
      x: 0,
      y: 0,
      scale: 1,
    },
    characterTransform: {
      x: 0,
      y: 0,
      scale: 0.96,
      rotationDeg: 0,
      flipX: false,
      opacity: 1,
    },
    popoutEdges: { ...DEFAULT_EDGES },
    occlusionSplitY: 0.72,
    popoutShadow: {
      enabled: true,
      blur: 15,
      offsetX: 3,
      offsetY: 7,
      opacity: 0.28,
    },
    ambientMatch: {
      preset: 'none',
      strength: 0.45,
    },
    colorGrade: createDefaultOutFrameColorGrade(),
    caption: {
      show: false,
      title: '',
      subtitle: '',
      workBadge: '',
      dateCoords: '',
    },
    brushMasks: [],
  };
}

/**
 * 优先采用整数比例构造画布，避免高清导出时出现比例漂移。
 * 默认预览长边 1280，高清长边 2560，超高清长边 3840。
 * 像素预算不足时自动缩小，最终面积不会超过有效预算。
 */
export function computeCanvasDimensions(
  aspectRatio: OutFrameAspectRatio,
  quality: OutFrameQuality,
  maxPixels = OUTFRAME_DEFAULT_MAX_PIXELS,
): OutFrameDimensions {
  const [ratioWidth, ratioHeight] = RATIOS[aspectRatio];
  const multiplier = QUALITY_MULTIPLIERS[quality];
  const requestedLongEdge =
    OUTFRAME_PREVIEW_LONG_EDGE * multiplier;

  const budget = Math.max(
    1,
    Math.floor(finiteOr(maxPixels, OUTFRAME_DEFAULT_MAX_PIXELS)),
  );

  const requestedUnits = Math.floor(
    requestedLongEdge / Math.max(ratioWidth, ratioHeight),
  );

  const permittedUnits = Math.floor(
    Math.sqrt(budget / (ratioWidth * ratioHeight)),
  );

  const units = Math.min(requestedUnits, permittedUnits);

  if (units >= 1) {
    return {
      width: ratioWidth * units,
      height: ratioHeight * units,
    };
  }

  const scale = Math.sqrt(budget / (ratioWidth * ratioHeight));
  const width = Math.max(1, Math.floor(ratioWidth * scale));
  const height = Math.max(
    1,
    Math.min(
      Math.floor(ratioHeight * scale),
      Math.floor(budget / width),
    ),
  );

  return { width, height };
}

/**
 * 保留调用方附加字段，返回新的变换对象。
 * 横纵偏移范围为 -0.8–0.8，缩放范围为 0.1–8。
 */
export function clampTransform<T extends OutFramePhotoTransform>(
  transform: T,
): T {
  const result = {
    ...transform,
    x: clamp(finiteOr(transform.x, 0), -0.8, 0.8),
    y: clamp(finiteOr(transform.y, 0), -0.8, 0.8),
    scale: clamp(finiteOr(transform.scale, 1), 0.1, 8),
  };

  const character: Partial<OutFrameCharacterTransform> = result;

  if (character.rotationDeg !== undefined) {
    const angle = finiteOr(character.rotationDeg, 0) % 360;

    character.rotationDeg =
      angle > 180
        ? angle - 360
        : angle < -180
          ? angle + 360
          : angle;
  }

  if (character.opacity !== undefined) {
    character.opacity = unitInterval(character.opacity, 1);
  }

  if (character.flipX !== undefined) {
    character.flipX = Boolean(character.flipX);
  }

  return result;
}

/**
 * frameInset 计算外框与画布之间的留白。
 * 边框、底栏和圆角使用同一预览像素比例。
 * 开启的上、左、右边延伸到画布边缘，关闭的边锁定在内框。
 */
export function computeFrameLayout(
  canvasWidth: number,
  canvasHeight: number,
  state: OutFrameCompositionState,
): OutFrameLayout {
  if (
    !Number.isFinite(canvasWidth) ||
    !Number.isFinite(canvasHeight) ||
    canvasWidth <= 0 ||
    canvasHeight <= 0
  ) {
    throw new RangeError('画布宽高必须是正数');
  }

  const width = canvasWidth;
  const height = canvasHeight;
  const unit = Math.max(width, height) / OUTFRAME_PREVIEW_LONG_EDGE;

  const inset = state.frameInset;
  const top = clamp(finiteOr(inset.top, 0.14), 0.06, 0.28);
  const right = clamp(finiteOr(inset.right, 0.12), 0.06, 0.28);
  const bottom = clamp(finiteOr(inset.bottom, 0.1), 0.06, 0.28);
  const left = clamp(finiteOr(inset.left, 0.12), 0.06, 0.28);

  const outerFrameRect: OutFrameRect = {
    x: width * left,
    y: height * top,
    width: width * (1 - left - right),
    height: height * (1 - top - bottom),
  };

  const outer = outerFrameRect;
  const shorterEdge = Math.min(outer.width, outer.height);
  const borderPx = clamp(
    finiteOr(state.frameBorderPx, 24) * unit,
    0,
    shorterEdge * 0.22,
  );

  let footerHeight = borderPx;

  if (state.frameStyle === 'polaroid') {
    footerHeight = Math.max(
      footerHeight,
      borderPx * 2.15,
      Math.min(outer.width * 0.162, outer.height * 0.205),
    );
  }

  if (state.frameStyle === 'washi-ticket') {
    footerHeight = Math.max(
      footerHeight,
      Math.min(outer.width * 0.12, outer.height * 0.18),
    );
  }

  if (state.caption.show) {
    const captionRatio =
      state.frameStyle === 'washi-ticket' ? 0.185 : 0.153;

    footerHeight = Math.max(
      footerHeight,
      Math.min(outer.width * captionRatio, outer.height * 0.235),
    );
  }

  footerHeight = clamp(
    footerHeight,
    borderPx,
    outer.height * 0.3,
  );

  const innerRect: OutFrameRect = {
    x: outer.x + borderPx,
    y: outer.y + borderPx,
    width: outer.width - borderPx * 2,
    height: outer.height - borderPx - footerHeight,
  };

  const innerRadius = clamp(
    finiteOr(state.frameRadiusPx, 6) * unit,
    0,
    Math.min(innerRect.width, innerRect.height) / 2,
  );

  let outerRadius: number;

  switch (state.frameStyle) {
    case 'washi-ticket':
      outerRadius = Math.min(
        13 * unit,
        borderPx * 0.65,
        shorterEdge * 0.08,
      );
      break;

    case 'film-35mm':
      outerRadius = Math.min(4 * unit, borderPx * 0.3);
      break;

    case 'minimal-line':
      outerRadius = Math.min(
        innerRadius + borderPx,
        shorterEdge / 2,
      );
      break;

    case 'gallery-mat':
      outerRadius = Math.min(2 * unit, borderPx * 0.15);
      break;

    default:
      outerRadius = Math.min(5 * unit, borderPx * 0.22);
  }

  const footerRect: OutFrameRect = {
    x: innerRect.x,
    y: rectBottom(innerRect),
    width: innerRect.width,
    height: footerHeight,
  };

  const edges: OutFramePopoutEdges = {
    top: state.popoutEdges?.top ?? DEFAULT_EDGES.top,
    right: state.popoutEdges?.right ?? DEFAULT_EDGES.right,
    bottom: state.popoutEdges?.bottom ?? DEFAULT_EDGES.bottom,
    left: state.popoutEdges?.left ?? DEFAULT_EDGES.left,
  };

  const splitY =
    innerRect.y +
    innerRect.height * unitInterval(state.occlusionSplitY, 0.72);

  const clipLeft = edges.left ? 0 : innerRect.x;
  const clipRight = edges.right ? width : rectRight(innerRect);
  const clipTop = edges.top ? 0 : innerRect.y;
  const clipBottom = edges.bottom ? height : splitY;

  const popoutClipRect: OutFrameRect = {
    x: clipLeft,
    y: clipTop,
    width: Math.max(0, clipRight - clipLeft),
    height: Math.max(0, clipBottom - clipTop),
  };

  return {
    innerRect,
    outerFrameRect,
    popoutClipRect,
    footerRect,
    innerRadius,
    outerRadius,
    borderPx,
    splitY,
    unit,
    popoutEdges: edges,
  };
}

function withSavedContext(
  ctx: OutFrameRenderingContext,
  draw: () => void,
): void {
  ctx.save();

  try {
    draw();
  } finally {
    ctx.restore();
  }
}

function releaseCanvas(canvas: SurfaceCanvas): void {
  canvas.width = 0;
  canvas.height = 0;
}

function createSurface(
  width: number,
  height: number,
): RenderSurface {
  const w = Math.max(1, Math.ceil(width));
  const h = Math.max(1, Math.ceil(height));

  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext('2d');

    if (ctx) {
      return { canvas, ctx };
    }

    releaseCanvas(canvas);
  }

  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext('2d');

    if (ctx) {
      return { canvas, ctx };
    }

    releaseCanvas(canvas);
  }

  throw new Error('无法创建本机 2D 画布，请检查设备可用内存');
}

function withSurface(
  width: number,
  height: number,
  draw: (surface: RenderSurface) => void,
  onUnavailable?: () => void,
): void {
  let surface: RenderSurface;

  try {
    surface = createSurface(width, height);
  } catch (error) {
    if (onUnavailable) {
      onUnavailable();
      return;
    }

    throw error;
  }

  try {
    draw(surface);
  } finally {
    releaseCanvas(surface.canvas);
  }
}

/**
 * 部分旧版 WebView 暴露了不可写的 filter 属性。
 * 原生滤镜作用域仍由 save 和 restore 完整隔离。
 */
function resetCanvasFilter(ctx: OutFrameRenderingContext): void {
  if ('filter' in ctx) {
    try {
      ctx.filter = 'none';
    } catch {
      // 不可写的滤镜属性由上下文状态恢复机制处理。
    }
  }
}

function resetDrawingState(ctx: OutFrameRenderingContext): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowColor = 'rgba(0,0,0,0)';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1;
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;

  resetCanvasFilter(ctx);
  ctx.beginPath();
}

/**
 * 仅在原生滤镜成功启用时执行绘制。
 * 返回 false 表示尚未绘制，调用方可以安全进入像素回退路径。
 * 绘制本身的异常继续交给调用方处理，避免重复叠加半透明图像。
 */
function tryDrawWithColorFilter(
  ctx: OutFrameRenderingContext,
  grade: OutFrameColorAdjust,
  draw: () => void,
): boolean {
  if (!('filter' in ctx)) {
    return false;
  }

  ctx.save();

  try {
    try {
      ctx.filter = buildCanvasFilterString(grade);

      if (!ctx.filter || ctx.filter === 'none') {
        return false;
      }
    } catch {
      return false;
    }

    draw();
    return true;
  } finally {
    resetCanvasFilter(ctx);
    ctx.restore();
  }
}

/**
 * 读取独立离屏画布的本地像素。
 * 跨域图像或受限 WebView 禁止读取时保留已绘制的位图。
 */
function readSurfacePixels(
  ctx: OutFrameRenderingContext,
  width: number,
  height: number,
): ImageData | null {
  try {
    return ctx.getImageData(0, 0, width, height);
  } catch {
    return null;
  }
}

/**
 * 仅处理独立图层的 RGB。
 * 调色函数保留每个像素的 Alpha，像素写回使用瓦片本地坐标。
 */
function gradeSurfacePixels(
  ctx: OutFrameRenderingContext,
  width: number,
  height: number,
  grade: OutFrameColorAdjust,
): void {
  const pixels = readSurfacePixels(ctx, width, height);

  if (!pixels) {
    return;
  }

  try {
    applyColorAdjustToImageData(pixels, grade);
    ctx.putImageData(pixels, 0, 0);
  } catch {
    // 像素处理不可用时继续合成离屏画布中的原始图像。
  }
}

function numericLength(
  value: number | SVGAnimatedLength | undefined,
): number {
  if (typeof value === 'number') {
    return value;
  }

  return value?.baseVal.value ?? 0;
}

function resolveSource(
  source: CanvasImageSource | null,
): RasterSource | null {
  if (!source) {
    return null;
  }

  const dimensions = source as {
    naturalWidth?: number;
    naturalHeight?: number;
    videoWidth?: number;
    videoHeight?: number;
    displayWidth?: number;
    displayHeight?: number;
    width?: number | SVGAnimatedLength;
    height?: number | SVGAnimatedLength;
  };

  const width =
    dimensions.naturalWidth ??
    dimensions.videoWidth ??
    dimensions.displayWidth ??
    numericLength(dimensions.width);

  const height =
    dimensions.naturalHeight ??
    dimensions.videoHeight ??
    dimensions.displayHeight ??
    numericLength(dimensions.height);

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return null;
  }

  return { image: source, width, height };
}

function appendRoundedRect(
  ctx: OutFrameRenderingContext,
  rect: OutFrameRect,
  radius: number,
): void {
  const { x, y, width, height } = rect;

  if (width <= 0 || height <= 0) {
    return;
  }

  const r = clamp(radius, 0, Math.min(width, height) / 2);

  if (r <= 0) {
    ctx.rect(x, y, width, height);
    return;
  }

  const right = x + width;
  const bottom = y + height;

  ctx.moveTo(x + r, y);
  ctx.arcTo(right, y, right, bottom, r);
  ctx.arcTo(right, bottom, x, bottom, r);
  ctx.arcTo(x, bottom, x, y, r);
  ctx.arcTo(x, y, right, y, r);
  ctx.closePath();
}

function clipRect(
  ctx: OutFrameRenderingContext,
  rect: OutFrameRect,
): void {
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.width, rect.height);
  ctx.clip();
}

function clipOutsidePhoto(
  ctx: OutFrameRenderingContext,
  scene: RenderScene,
): void {
  ctx.beginPath();
  ctx.rect(0, 0, scene.width, scene.height);
  appendRoundedRect(
    ctx,
    scene.layout.innerRect,
    scene.layout.innerRadius,
  );
  ctx.clip('evenodd');
}

function strokeRoundedRect(
  ctx: OutFrameRenderingContext,
  rect: OutFrameRect,
  radius: number,
  color: string,
  lineWidth: number,
): void {
  if (lineWidth <= 0 || rect.width <= 0 || rect.height <= 0) {
    return;
  }

  ctx.beginPath();
  appendRoundedRect(ctx, rect, radius);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function drawCover(
  ctx: OutFrameRenderingContext,
  source: RasterSource,
  target: OutFrameRect,
  transform: OutFramePhotoTransform,
  extraZoom = 1,
): void {
  if (target.width <= 0 || target.height <= 0) {
    return;
  }

  const adjustment = clampTransform(transform);

  const scale =
    Math.max(
      target.width / source.width,
      target.height / source.height,
    ) *
    Math.max(1, adjustment.scale) *
    Math.max(1, extraZoom);

  const cropWidth = Math.min(source.width, target.width / scale);
  const cropHeight = Math.min(source.height, target.height / scale);

  const horizontalSpace = Math.max(0, source.width - cropWidth);
  const verticalSpace = Math.max(0, source.height - cropHeight);

  const sourceX = clamp(
    horizontalSpace * (0.5 - adjustment.x / 1.6),
    0,
    horizontalSpace,
  );

  const sourceY = clamp(
    verticalSpace * (0.5 - adjustment.y / 1.6),
    0,
    verticalSpace,
  );

  ctx.drawImage(
    source.image,
    sourceX,
    sourceY,
    cropWidth,
    cropHeight,
    target.x,
    target.y,
    target.width,
    target.height,
  );
}

/**
 * Layer 1 的实景照片独立调色。
 *
 * 原生滤镜只包围照片的 drawImage 调用。
 * 像素回退沿用原有 cover 几何，在透明瓦片上按整数原点采样。
 * 圆角裁剪由最终画布统一执行，避免重复处理抗锯齿边缘。
 */
function paintGradedPhoto(
  ctx: OutFrameRenderingContext,
  photo: RasterSource,
  inner: OutFrameRect,
  transform: OutFramePhotoTransform,
  photoGrade: OutFrameColorAdjust,
): void {
  if (inner.width <= 0 || inner.height <= 0) {
    return;
  }

  const drawPhoto = (target: OutFrameRenderingContext): void => {
    drawCover(target, photo, inner, transform);
  };

  if (isDefaultColorAdjust(photoGrade)) {
    drawPhoto(ctx);
    return;
  }

  if (
    tryDrawWithColorFilter(ctx, photoGrade, () => {
      drawPhoto(ctx);
    })
  ) {
    return;
  }

  const left = Math.floor(inner.x);
  const top = Math.floor(inner.y);
  const right = Math.ceil(rectRight(inner));
  const bottom = Math.ceil(rectBottom(inner));

  const tileWidth = Math.max(
    1,
    Math.min(MAX_TILE_SIDE, right - left),
  );

  const tileHeight = Math.max(
    1,
    Math.min(MAX_TILE_SIDE, bottom - top),
  );

  withSurface(
    tileWidth,
    tileHeight,
    ({ canvas, ctx: tileContext }) => {
      resetDrawingState(tileContext);

      for (let y = top; y < bottom; y += tileHeight) {
        const height = Math.min(tileHeight, bottom - y);

        for (let x = left; x < right; x += tileWidth) {
          const width = Math.min(tileWidth, right - x);

          tileContext.clearRect(0, 0, canvas.width, canvas.height);

          withSavedContext(tileContext, () => {
            tileContext.translate(-x, -y);
            drawPhoto(tileContext);
          });

          gradeSurfacePixels(
            tileContext,
            width,
            height,
            photoGrade,
          );

          ctx.drawImage(
            canvas,
            0,
            0,
            width,
            height,
            x,
            y,
            width,
            height,
          );
        }
      }
    },
    () => {
      drawPhoto(ctx);
    },
  );
}

function placeCharacter(
  source: RasterSource | null,
  width: number,
  height: number,
  transform: OutFrameCharacterTransform,
): CharacterPlacement | null {
  if (!source) {
    return null;
  }

  const adjustment = clampTransform(transform);

  if (adjustment.opacity <= 0) {
    return null;
  }

  const scale =
    Math.min(width / source.width, height / source.height) *
    adjustment.scale;

  const drawWidth = source.width * scale;
  const drawHeight = source.height * scale;
  const centerX = width * (0.5 + adjustment.x);
  const centerY = height * (0.5 + adjustment.y);
  const rotation = (adjustment.rotationDeg * Math.PI) / 180;

  const cosine = Math.abs(Math.cos(rotation));
  const sine = Math.abs(Math.sin(rotation));

  const boundsWidth = drawWidth * cosine + drawHeight * sine;
  const boundsHeight = drawWidth * sine + drawHeight * cosine;

  const bounds: OutFrameRect = {
    x: centerX - boundsWidth / 2 - 2,
    y: centerY - boundsHeight / 2 - 2,
    width: boundsWidth + 4,
    height: boundsHeight + 4,
  };

  if (
    !intersects(bounds, {
      x: 0,
      y: 0,
      width,
      height,
    })
  ) {
    return null;
  }

  return {
    image: source.image,
    width: drawWidth,
    height: drawHeight,
    centerX,
    centerY,
    rotation,
    flipX: adjustment.flipX,
    opacity: adjustment.opacity,
    bounds,
  };
}

/** 将预览上的点逆变换到贴图源像素，供点击选层时检查透明度。 */
export function stickerSourcePoint(
  sticker: OutFrameSticker,
  width: number,
  height: number,
  point: OutFramePoint,
): OutFramePoint | null {
  const source = resolveSource(sticker.image);
  if (!source) return null;
  const placed = placeCharacter(source, width, height, sticker.transform);
  if (!placed) return null;
  const dx = point.x - placed.centerX;
  const dy = point.y - placed.centerY;
  const cos = Math.cos(placed.rotation);
  const sin = Math.sin(placed.rotation);
  const x = 0.5 + (dx * cos + dy * sin) * (placed.flipX ? -1 : 1) / placed.width;
  const y = 0.5 + (dy * cos - dx * sin) / placed.height;
  if (x < 0 || y < 0 || x >= 1 || y >= 1) return null;
  return { x: Math.floor(source.width * x), y: Math.floor(source.height * y) };
}

function stampCharacter(
  ctx: OutFrameRenderingContext,
  character: CharacterPlacement,
): void {
  withSavedContext(ctx, () => {
    ctx.translate(character.centerX, character.centerY);
    ctx.rotate(character.rotation);

    if (character.flipX) {
      ctx.scale(-1, 1);
    }

    ctx.globalAlpha = character.opacity;

    ctx.drawImage(
      character.image,
      -character.width / 2,
      -character.height / 2,
      character.width,
      character.height,
    );
  });
}

function prepareBrushes(
  masks: readonly OutFrameBrushMask[] | undefined,
  width: number,
  height: number,
  unit: number,
): PreparedBrush[] {
  const brushes: PreparedBrush[] = [];

  if (!masks) {
    return brushes;
  }

  for (const mask of masks) {
    if (
      !Number.isFinite(mask.radius) ||
      mask.radius <= 0 ||
      mask.points.length === 0
    ) {
      continue;
    }

    const validPoints = mask.points.filter(
      (point) =>
        Number.isFinite(point.x) && Number.isFinite(point.y),
    );

    if (validPoints.length === 0) {
      continue;
    }

    const pixelCoordinates = validPoints.some(
      (point) => Math.abs(point.x) > 1 || Math.abs(point.y) > 1,
    );

    const scaleX = pixelCoordinates ? unit : width;
    const scaleY = pixelCoordinates ? unit : height;

    const radius = clamp(
      mask.radius < 1
        ? mask.radius * Math.min(width, height)
        : mask.radius * unit,
      0.1,
      Math.max(width, height) * 2,
    );

    const points: OutFramePoint[] = [];

    for (const point of validPoints) {
      const x = point.x * scaleX;
      const y = point.y * scaleY;
      const previous = points[points.length - 1];

      if (
        Number.isFinite(x) &&
        Number.isFinite(y) &&
        (!previous || previous.x !== x || previous.y !== y)
      ) {
        points.push({ x, y });
      }
    }

    if (points.length > 0) {
      brushes.push({
        mode: mask.mode,
        points,
        radius,
      });
    }
  }

  return brushes;
}

/**
 * 小尺寸纹理瓦片使用固定随机种子。
 * 相同构图重复渲染时，衬纸纤维的位置保持稳定。
 */
function paintGrain(
  ctx: OutFrameRenderingContext,
  width: number,
  height: number,
  unit: number,
  opacity: number,
  fibers: boolean,
): void {
  const size = 160;

  withSurface(size, size, ({ canvas, ctx: paper }) => {
    let seed = 0x2d7f4a31;

    const random = (): number => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const pixels = paper.createImageData(size, size);
    const data = pixels.data;

    for (let i = 0; i < data.length; i += 4) {
      const value = random();
      const light = value >= 0.5;

      data[i] = light ? 255 : 84;
      data[i + 1] = light ? 254 : 70;
      data[i + 2] = light ? 246 : 54;
      data[i + 3] = Math.abs(value - 0.5) * 40;
    }

    paper.putImageData(pixels, 0, 0);

    if (fibers) {
      paper.lineCap = 'round';

      for (let i = 0; i < 92; i++) {
        const x = random() * size;
        const y = random() * size;
        const length = 1 + random() * 8;
        const angle = (random() - 0.5) * Math.PI;

        paper.beginPath();
        paper.moveTo(x, y);
        paper.lineTo(
          x + Math.cos(angle) * length,
          y + Math.sin(angle) * length,
        );

        paper.strokeStyle =
          random() > 0.5
            ? 'rgba(112,91,60,0.09)'
            : 'rgba(255,255,251,0.32)';

        paper.lineWidth = 0.25 + random() * 0.55;
        paper.stroke();
      }
    }

    const pattern = ctx.createPattern(canvas, 'repeat');

    if (!pattern) {
      return;
    }

    withSavedContext(ctx, () => {
      ctx.scale(unit, unit);
      ctx.globalAlpha = unitInterval(opacity);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width / unit, height / unit);
    });
  });
}

function boxBlurAxis(
  source: Uint8ClampedArray,
  destination: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
  vertical: boolean,
): void {
  const lines = vertical ? width : height;
  const extent = vertical ? height : width;
  const stride = vertical ? width * 4 : 4;
  const lineStride = vertical ? 4 : width * 4;
  const divisor = radius * 2 + 1;

  for (let line = 0; line < lines; line++) {
    const lineStart = line * lineStride;

    for (let channel = 0; channel < 4; channel++) {
      const start = lineStart + channel;
      let sum = 0;

      for (let offset = -radius; offset <= radius; offset++) {
        const index = clamp(offset, 0, extent - 1);
        sum += source[start + index * stride]!;
      }

      for (let position = 0; position < extent; position++) {
        destination[start + position * stride] = sum / divisor;

        const leaving = Math.max(0, position - radius);
        const entering = Math.min(
          extent - 1,
          position + radius + 1,
        );

        sum +=
          source[start + entering * stride]! -
          source[start + leaving * stride]!;
      }
    }
  }
}

/**
 * 在低分辨率副本上执行可分离模糊。
 * 不依赖 WebView 对 Canvas CSS 滤镜的支持。
 */
function paintBlurredPhoto(
  ctx: OutFrameRenderingContext,
  scene: RenderScene,
  photo: RasterSource,
): void {
  const { width, height, state } = scene;
  const scale = Math.min(1, 224 / Math.max(width, height));
  const sampleWidth = Math.max(1, Math.round(width * scale));
  const sampleHeight = Math.max(1, Math.round(height * scale));

  withSurface(
    sampleWidth,
    sampleHeight,
    ({ canvas, ctx: sample }) => {
      sample.fillStyle = '#d9d7cf';
      sample.fillRect(0, 0, sampleWidth, sampleHeight);
      sample.imageSmoothingEnabled = true;
      sample.imageSmoothingQuality = 'high';

      drawCover(
        sample,
        photo,
        {
          x: 0,
          y: 0,
          width: sampleWidth,
          height: sampleHeight,
        },
        state.photoTransform,
        1.13,
      );

      const pixels = readSurfacePixels(
        sample,
        sampleWidth,
        sampleHeight,
      );

      if (!pixels) {
        ctx.drawImage(canvas, 0, 0, width, height);
        return;
      }

      const data = pixels.data as Uint8ClampedArray;
      const scratch = new Uint8ClampedArray(data.length);

      const radius = Math.max(
        1,
        Math.round(Math.max(sampleWidth, sampleHeight) * 0.028),
      );

      for (let pass = 0; pass < 3; pass++) {
        boxBlurAxis(
          data,
          scratch,
          sampleWidth,
          sampleHeight,
          radius,
          false,
        );

        boxBlurAxis(
          scratch,
          data,
          sampleWidth,
          sampleHeight,
          radius,
          true,
        );
      }

      sample.putImageData(pixels, 0, 0);
      ctx.drawImage(canvas, 0, 0, width, height);
    },
  );

  const veil = ctx.createLinearGradient(0, 0, width, height);
  veil.addColorStop(0, 'rgba(255,249,235,0.25)');
  veil.addColorStop(0.52, 'rgba(244,239,228,0.10)');
  veil.addColorStop(1, 'rgba(23,32,50,0.27)');

  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, width, height);
}

/** Layer 0：外衬舞台。 */
function paintBackdrop(
  ctx: OutFrameRenderingContext,
  scene: RenderScene,
): void {
  const { width, height, state, layout, photo } = scene;

  if (state.outerBackdropMode === 'dark-cinema') {
    const dark = ctx.createRadialGradient(
      width * 0.43,
      height * 0.35,
      0,
      width * 0.48,
      height * 0.47,
      Math.hypot(width, height) * 0.72,
    );

    dark.addColorStop(0, '#344253');
    dark.addColorStop(0.42, '#1a2533');
    dark.addColorStop(0.78, '#0d131e');
    dark.addColorStop(1, '#070b12');

    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, width, height);

    const glow = ctx.createRadialGradient(
      width * 0.18,
      height * 0.14,
      0,
      width * 0.18,
      height * 0.14,
      Math.max(width, height) * 0.72,
    );

    glow.addColorStop(0, 'rgba(139,163,192,0.14)');
    glow.addColorStop(1, 'rgba(70,91,124,0)');

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    paintGrain(ctx, width, height, layout.unit, 0.35, false);
    return;
  }

  const paper = ctx.createLinearGradient(
    0,
    0,
    width * 0.8,
    height,
  );

  paper.addColorStop(0, '#f8f5ec');
  paper.addColorStop(0.47, '#efeade');
  paper.addColorStop(1, '#ded8cb');

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);

  if (state.outerBackdropMode === 'blurred-photo' && photo) {
    paintBlurredPhoto(ctx, scene, photo);
    paintGrain(ctx, width, height, layout.unit, 0.25, false);
    return;
  }

  const bloom = ctx.createRadialGradient(
    width * 0.23,
    height * 0.16,
    0,
    width * 0.32,
    height * 0.28,
    Math.max(width, height) * 0.85,
  );

  bloom.addColorStop(0, 'rgba(255,255,252,0.5)');
  bloom.addColorStop(1, 'rgba(255,255,252,0)');

  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, width, height);

  paintGrain(ctx, width, height, layout.unit, 0.78, true);
}

function applyAmbientMatch(
  ctx: OutFrameRenderingContext,
  scene: RenderScene,
): void {
  const { preset, strength } = scene.state.ambientMatch;
  const amount = unitInterval(strength);

  if (preset === 'none' || amount <= 0) {
    return;
  }

  const gradient = ctx.createLinearGradient(
    scene.width * 0.12,
    0,
    scene.width * 0.84,
    scene.height,
  );

  switch (preset) {
    case 'warm-sunset':
      gradient.addColorStop(0, 'rgba(255,213,141,0.29)');
      gradient.addColorStop(0.52, 'rgba(255,161,103,0.16)');
      gradient.addColorStop(1, 'rgba(145,77,83,0.21)');
      break;

    case 'winter-snow':
      gradient.addColorStop(0, 'rgba(237,249,255,0.32)');
      gradient.addColorStop(0.55, 'rgba(181,222,245,0.17)');
      gradient.addColorStop(1, 'rgba(118,159,202,0.21)');
      break;

    case 'night-blue':
      gradient.addColorStop(0, 'rgba(123,165,239,0.28)');
      gradient.addColorStop(0.5, 'rgba(59,94,164,0.26)');
      gradient.addColorStop(1, 'rgba(21,37,87,0.39)');
      break;
  }

  withSavedContext(ctx, () => {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = amount;
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, scene.width, scene.height);
  });
}

function paintBrushCoverage(
  ctx: OutFrameRenderingContext,
  brush: PreparedBrush,
): void {
  const first = brush.points[0];

  if (!first) {
    return;
  }

  ctx.globalCompositeOperation =
    brush.mode === 'keep-front'
      ? 'source-over'
      : 'destination-out';

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = brush.radius * 2;
  ctx.beginPath();

  if (brush.points.length === 1) {
    ctx.arc(first.x, first.y, brush.radius, 0, TAU);
    ctx.fill();
    return;
  }

  ctx.moveTo(first.x, first.y);

  for (let i = 1; i < brush.points.length; i++) {
    const point = brush.points[i]!;
    ctx.lineTo(point.x, point.y);
  }

  ctx.stroke();
}

/**
 * 生成真正参与前景合成的 Alpha 遮罩。
 * 自动边界先绘制，画笔随后按输入顺序覆盖，最后一笔具有优先权。
 * 框内角色已由第二层绘制，前景只保留边框外侧及抗锯齿接缝。
 */
function paintFrontCoverage(
  ctx: OutFrameRenderingContext,
  scene: RenderScene,
): void {
  const { width, height, layout, brushes } = scene;
  const {
    innerRect,
    innerRadius,
    popoutClipRect,
    popoutEdges,
    splitY,
  } = layout;

  withSavedContext(ctx, () => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ffffff';

    clipRect(ctx, popoutClipRect);

    ctx.beginPath();

    if (
      popoutEdges.top ||
      popoutEdges.left ||
      popoutEdges.right
    ) {
      ctx.rect(0, 0, width, splitY);
    }

    if (popoutEdges.bottom) {
      const lowerStart = rectBottom(innerRect) - innerRadius;
      const fullyOpenSides = splitY >= rectBottom(innerRect);

      if (fullyOpenSides) {
        ctx.rect(0, lowerStart, width, height - lowerStart);
      } else {
        ctx.rect(
          innerRect.x,
          lowerStart,
          innerRect.width,
          height - lowerStart,
        );
      }
    }

    ctx.fill();
  });

  withSavedContext(ctx, () => {
    for (const brush of brushes) {
      paintBrushCoverage(ctx, brush);
    }
  });

  const seam = Math.min(
    1.25,
    innerRect.width * 0.2,
    innerRect.height * 0.2,
  );

  withSavedContext(ctx, () => {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();

    appendRoundedRect(
      ctx,
      expandRect(innerRect, -seam),
      Math.max(0, innerRadius - seam),
    );

    ctx.fill();
  });
}

function resolveShadow(
  state: OutFrameCompositionState,
  unit: number,
  front: boolean,
): ResolvedShadow {
  const shadow = state.popoutShadow;

  if (!front || !shadow.enabled) {
    return {
      blur: 0,
      offsetX: 0,
      offsetY: 0,
      opacity: 0,
    };
  }

  return {
    blur: clamp(
      finiteOr(shadow.blur, 15) * unit,
      0,
      Math.min(80 * unit, 240),
    ),
    offsetX: clamp(
      finiteOr(shadow.offsetX, 3) * unit,
      -Math.min(120 * unit, 360),
      Math.min(120 * unit, 360),
    ),
    offsetY: clamp(
      finiteOr(shadow.offsetY, 7) * unit,
      -Math.min(120 * unit, 360),
      Math.min(120 * unit, 360),
    ),
    opacity: unitInterval(shadow.opacity, 0.28),
  };
}

/**
 * 分块之间保留阴影卷积所需的重叠区域。
 * 每个输出像素仅由一个核心块写入，避免重叠区域重复叠色。
 */
function computeTileAxis(
  extent: number,
  blur: number,
  offset: number,
): TileAxis {
  const halo = Math.ceil(blur * 2.25 + 3);
  const before = halo + Math.ceil(Math.max(0, offset));
  const after = halo + Math.ceil(Math.max(0, -offset));

  const maximumCore = Math.max(
    128,
    MAX_TILE_SIDE - before - after,
  );

  const tileCount =
    extent <= MAX_TILE_SIDE
      ? 1
      : Math.ceil(extent / maximumCore);

  const step = Math.ceil(extent / tileCount);
  const span = Math.min(extent, step + before + after);

  return { step, span, before };
}

function tileInsidePhoto(
  tile: OutFrameRect,
  layout: OutFrameLayout,
): boolean {
  const inner = layout.innerRect;
  const radius = layout.innerRadius + 1;

  const insideVerticalStrip =
    tile.x >= inner.x + radius &&
    rectRight(tile) <= rectRight(inner) - radius &&
    tile.y >= inner.y + 1 &&
    rectBottom(tile) <= rectBottom(inner) - 1;

  const insideHorizontalStrip =
    tile.x >= inner.x + 1 &&
    rectRight(tile) <= rectRight(inner) - 1 &&
    tile.y >= inner.y + radius &&
    rectBottom(tile) <= rectBottom(inner) - radius;

  return insideVerticalStrip || insideHorizontalStrip;
}

/**
 * Layer 2 与 Layer 4 共用角色调色和绘制逻辑。
 *
 * 原生滤镜仅作用于角色贴图。
 * 像素回退复用角色瓦片，保留角色透明度及前景遮罩的 Alpha。
 * 环境光染色和最终阴影合成均在调色完成后独立执行。
 */
function compositeCharacter(
  ctx: OutFrameRenderingContext,
  scene: RenderScene,
  front: boolean,
  character: CharacterPlacement,
  charGrade: OutFrameColorAdjust,
): void {
  const { width, height, state, layout } = scene;
  if (front && tileInsidePhoto(character.bounds, layout)) return;
  const gradeEnabled = !isDefaultColorAdjust(charGrade);

  const tintEnabled =
    state.ambientMatch.preset !== 'none' &&
    unitInterval(state.ambientMatch.strength) > 0;

  const direct = !front && !tintEnabled;

  if (direct) {
    if (!gradeEnabled) {
      stampCharacter(ctx, character);
      return;
    }

    if (
      tryDrawWithColorFilter(ctx, charGrade, () => {
        stampCharacter(ctx, character);
      })
    ) {
      return;
    }
  }

  const useTileFilter =
    gradeEnabled && !direct && 'filter' in ctx;

  const shadow = resolveShadow(state, layout.unit, front);
  const shadowVisible = shadow.opacity > 0;

  const xAxis = computeTileAxis(
    width,
    shadowVisible ? shadow.blur : 0,
    shadowVisible ? shadow.offsetX : 0,
  );

  const yAxis = computeTileAxis(
    height,
    shadowVisible ? shadow.blur : 0,
    shadowVisible ? shadow.offsetY : 0,
  );

  withSurface(
    xAxis.span,
    yAxis.span,
    ({ canvas, ctx: tileContext }) => {
      resetDrawingState(tileContext);

      for (let y = 0; y < height; y += yAxis.step) {
        const coreHeight = Math.min(yAxis.step, height - y);

        const originY = clamp(
          y - yAxis.before,
          0,
          height - yAxis.span,
        );

        for (let x = 0; x < width; x += xAxis.step) {
          const coreWidth = Math.min(xAxis.step, width - x);

          const core: OutFrameRect = {
            x,
            y,
            width: coreWidth,
            height: coreHeight,
          };

          if (front && tileInsidePhoto(core, layout)) {
            continue;
          }

          const originX = clamp(
            x - xAxis.before,
            0,
            width - xAxis.span,
          );

          const sampleRect: OutFrameRect = {
            x: originX,
            y: originY,
            width: xAxis.span,
            height: yAxis.span,
          };

          if (!intersects(sampleRect, character.bounds)) {
            continue;
          }

          tileContext.clearRect(0, 0, canvas.width, canvas.height);

          withSavedContext(tileContext, () => {
            tileContext.translate(-originX, -originY);

            if (front) {
              paintFrontCoverage(tileContext, scene);
              tileContext.globalCompositeOperation = 'source-in';
            }

            const filtered =
              useTileFilter &&
              tryDrawWithColorFilter(
                tileContext,
                charGrade,
                () => {
                  stampCharacter(tileContext, character);
                },
              );

            if (!filtered) {
              stampCharacter(tileContext, character);

              if (gradeEnabled) {
                gradeSurfacePixels(
                  tileContext,
                  canvas.width,
                  canvas.height,
                  charGrade,
                );
              }
            }

            if (tintEnabled) {
              applyAmbientMatch(tileContext, scene);
            }
          });

          withSavedContext(ctx, () => {
            clipRect(ctx, core);

            if (shadowVisible) {
              ctx.shadowColor =
                `rgba(20,22,31,${shadow.opacity})`;
              ctx.shadowBlur = shadow.blur;
              ctx.shadowOffsetX = shadow.offsetX;
              ctx.shadowOffsetY = shadow.offsetY;
            }

            /*
             * Canvas 先合成当前位图的 Alpha 投影，再原位合成位图。
             * 投影源已经过方向、分界线和画笔遮罩处理。
             * 角色透明度已在贴图绘制时应用，贴回时保持全局透明度为 1。
             */
            ctx.drawImage(canvas, originX, originY);
          });
        }
      }
    },
    direct
      ? () => {
          stampCharacter(ctx, character);
        }
      : undefined,
  );
}

/** Layer 1 和 Layer 2：圆角内框中的实景照和角色被遮挡层。 */
function paintInsideFrame(
  ctx: OutFrameRenderingContext,
  scene: RenderScene,
): void {
  const { layout, photo, state } = scene;
  const inner = layout.innerRect;

  withSavedContext(ctx, () => {
    ctx.beginPath();
    appendRoundedRect(ctx, inner, layout.innerRadius);
    ctx.clip();

    const base = ctx.createLinearGradient(
      inner.x,
      inner.y,
      rectRight(inner),
      rectBottom(inner),
    );

    if (state.outerBackdropMode === 'dark-cinema') {
      base.addColorStop(0, '#34465b');
      base.addColorStop(1, '#162230');
    } else {
      base.addColorStop(0, '#dfe8e9');
      base.addColorStop(0.58, '#d9dfd7');
      base.addColorStop(1, '#c7cdbe');
    }

    ctx.fillStyle = base;
    ctx.fillRect(inner.x, inner.y, inner.width, inner.height);

    if (photo) {
      paintGradedPhoto(
        ctx,
        photo,
        inner,
        state.photoTransform,
        scene.colorGrade.photo,
      );
    }

    for (const { placement, color } of scene.characters) {
      compositeCharacter(ctx, scene, false, placement, color);
    }
  });
}

function appendFilmPerforations(
  ctx: OutFrameRenderingContext,
  layout: OutFrameLayout,
): void {
  const { outerFrameRect: outer, innerRect: inner, borderPx } =
    layout;

  if (borderPx <= 0) {
    return;
  }

  const pitchTarget = Math.max(
    borderPx * 1.13,
    inner.height / 30,
  );

  const count = clamp(
    Math.floor(inner.height / pitchTarget),
    2,
    48,
  );

  const pitch = inner.height / count;
  const holeWidth = borderPx * 0.47;
  const holeHeight = Math.min(pitch * 0.54, borderPx * 0.75);
  const radius = Math.min(holeWidth, holeHeight) * 0.19;

  const leftX = outer.x + (borderPx - holeWidth) / 2;
  const rightX =
    rectRight(outer) - (borderPx + holeWidth) / 2;

  for (let i = 0; i < count; i++) {
    const y = inner.y + (i + 0.5) * pitch - holeHeight / 2;

    appendRoundedRect(
      ctx,
      {
        x: leftX,
        y,
        width: holeWidth,
        height: holeHeight,
      },
      radius,
    );

    appendRoundedRect(
      ctx,
      {
        x: rightX,
        y,
        width: holeWidth,
        height: holeHeight,
      },
      radius,
    );
  }
}

function ticketSeamY(layout: OutFrameLayout): number {
  return layout.footerRect.y + layout.footerRect.height * 0.2;
}

function appendTicketNotches(
  ctx: OutFrameRenderingContext,
  layout: OutFrameLayout,
): void {
  const {
    outerFrameRect: outer,
    footerRect,
    borderPx,
    outerRadius,
  } = layout;

  const y = ticketSeamY(layout);

  const radius = Math.min(
    borderPx * 0.53,
    footerRect.height * 0.24,
    y - outer.y - outerRadius,
    rectBottom(outer) - outerRadius - y,
  );

  if (radius <= 0) {
    return;
  }

  ctx.moveTo(outer.x, y - radius);
  ctx.arc(outer.x, y, radius, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();

  const right = rectRight(outer);

  ctx.moveTo(right, y + radius);
  ctx.arc(right, y, radius, Math.PI / 2, Math.PI * 1.5);
  ctx.closePath();
}

function appendFrameSilhouette(
  ctx: OutFrameRenderingContext,
  scene: RenderScene,
): void {
  const { layout, state } = scene;

  ctx.beginPath();

  appendRoundedRect(
    ctx,
    layout.outerFrameRect,
    layout.outerRadius,
  );

  if (state.frameStyle === 'film-35mm') {
    appendFilmPerforations(ctx, layout);
  } else if (state.frameStyle === 'washi-ticket') {
    appendTicketNotches(ctx, layout);
  }
}

function frameMaterial(
  ctx: OutFrameRenderingContext,
  scene: RenderScene,
): CanvasGradient {
  const { outerFrameRect: outer } = scene.layout;

  const gradient = ctx.createLinearGradient(
    outer.x,
    outer.y,
    rectRight(outer) - outer.width * 0.18,
    rectBottom(outer),
  );

  switch (scene.state.frameStyle) {
    case 'film-35mm':
      gradient.addColorStop(0, '#35383c');
      gradient.addColorStop(0.19, '#17191d');
      gradient.addColorStop(0.68, '#0d0f13');
      gradient.addColorStop(1, '#24242a');
      break;

    case 'gallery-mat':
      gradient.addColorStop(0, '#f8f5ec');
      gradient.addColorStop(0.48, '#eee9dd');
      gradient.addColorStop(1, '#d9d1c1');
      break;

    case 'washi-ticket':
      gradient.addColorStop(0, '#fff5dc');
      gradient.addColorStop(0.54, '#f4e9ce');
      gradient.addColorStop(1, '#e5d6b5');
      break;

    case 'minimal-line':
      gradient.addColorStop(0, 'rgba(255,253,246,0.92)');
      gradient.addColorStop(0.45, 'rgba(251,247,237,0.76)');
      gradient.addColorStop(1, 'rgba(225,218,206,0.88)');
      break;

    default:
      gradient.addColorStop(0, '#fffefa');
      gradient.addColorStop(0.5, '#faf9f4');
      gradient.addColorStop(0.9, '#f3f1eb');
      gradient.addColorStop(1, '#e4e1db');
  }

  return gradient;
}

function paintGalleryBevel(
  ctx: OutFrameRenderingContext,
  layout: OutFrameLayout,
): void {
  const { innerRect: inner, innerRadius, borderPx, unit } = layout;
  const depth = Math.min(borderPx * 0.42, 9 * unit);

  if (depth <= 0) {
    return;
  }

  const bevel = expandRect(inner, depth);
  const left = bevel.x;
  const top = bevel.y;
  const right = rectRight(bevel);
  const bottom = rectBottom(bevel);

  const centerX = left + bevel.width / 2;
  const centerY = top + bevel.height / 2;

  const face = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
  ): void => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(centerX, centerY);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  withSavedContext(ctx, () => {
    ctx.beginPath();
    appendRoundedRect(ctx, bevel, innerRadius + depth);
    ctx.clip();

    face(left, top, right, top, '#bcb3a2');
    face(right, top, right, bottom, '#eee8d9');
    face(right, bottom, left, bottom, '#fffdf4');
    face(left, bottom, left, top, '#cfc7b7');
  });

  strokeRoundedRect(
    ctx,
    bevel,
    innerRadius + depth,
    'rgba(145,119,74,0.52)',
    Math.min(unit * 0.95, depth * 0.22),
  );

  const keylineOffset = Math.min(borderPx * 0.76, depth + 5 * unit);

  strokeRoundedRect(
    ctx,
    expandRect(inner, keylineOffset),
    innerRadius + keylineOffset,
    'rgba(255,255,249,0.85)',
    Math.min(unit, depth * 0.28),
  );
}

function paintFilmDetails(
  ctx: OutFrameRenderingContext,
  layout: OutFrameLayout,
): void {
  const {
    innerRect: inner,
    innerRadius,
    outerFrameRect: outer,
    borderPx,
    unit,
  } = layout;

  if (borderPx <= 0) {
    return;
  }

  const distance = Math.min(borderPx * 0.12, 2.2 * unit);
  const line = Math.min(unit * 0.85, borderPx * 0.1);

  strokeRoundedRect(
    ctx,
    expandRect(inner, distance),
    innerRadius + distance,
    'rgba(216,174,108,0.62)',
    line,
  );

  ctx.strokeStyle = 'rgba(233,228,211,0.24)';
  ctx.lineWidth = line;
  ctx.beginPath();

  const rail = borderPx * 0.83;

  ctx.moveTo(outer.x + rail, inner.y);
  ctx.lineTo(outer.x + rail, rectBottom(inner));
  ctx.moveTo(rectRight(outer) - rail, inner.y);
  ctx.lineTo(rectRight(outer) - rail, rectBottom(inner));
  ctx.stroke();

  const markWidth = Math.min(inner.width * 0.085, 42 * unit);
  const markHeight = Math.min(borderPx * 0.105, 2.4 * unit);

  ctx.fillStyle = 'rgba(224,166,80,0.82)';

  ctx.fillRect(
    inner.x + 4 * unit,
    outer.y + borderPx * 0.43,
    markWidth,
    markHeight,
  );

  ctx.fillRect(
    rectRight(inner) - markWidth - 4 * unit,
    outer.y + borderPx * 0.43,
    markWidth,
    markHeight,
  );
}

function paintTicketDetails(
  ctx: OutFrameRenderingContext,
  layout: OutFrameLayout,
): void {
  const {
    innerRect: inner,
    outerFrameRect: outer,
    innerRadius,
    borderPx,
    unit,
  } = layout;

  if (borderPx > 0) {
    const offset = Math.min(borderPx * 0.38, 6 * unit);

    strokeRoundedRect(
      ctx,
      expandRect(inner, offset),
      innerRadius + offset,
      'rgba(50,104,92,0.70)',
      Math.min(1.2 * unit, borderPx * 0.1),
    );

    const second = Math.min(borderPx * 0.63, offset + 2.8 * unit);

    strokeRoundedRect(
      ctx,
      expandRect(inner, second),
      innerRadius + second,
      'rgba(159,84,58,0.40)',
      Math.min(0.75 * unit, borderPx * 0.08),
    );
  }

  withSavedContext(ctx, () => {
    const seamY = ticketSeamY(layout);
    const horizontalInset = Math.max(borderPx * 0.8, 6 * unit);

    ctx.setLineDash([3.8 * unit, 3.2 * unit]);
    ctx.lineWidth = 0.95 * unit;
    ctx.strokeStyle = 'rgba(106,87,58,0.55)';
    ctx.beginPath();
    ctx.moveTo(outer.x + horizontalInset, seamY);
    ctx.lineTo(rectRight(outer) - horizontalInset, seamY);
    ctx.stroke();
  });
}

function paintPolaroidDetails(
  ctx: OutFrameRenderingContext,
  layout: OutFrameLayout,
): void {
  const {
    innerRect: inner,
    innerRadius,
    borderPx,
    outerFrameRect: outer,
    unit,
  } = layout;

  if (borderPx > 0) {
    const offset = Math.min(1.5 * unit, borderPx * 0.18);

    strokeRoundedRect(
      ctx,
      expandRect(inner, offset),
      innerRadius + offset,
      'rgba(50,44,36,0.15)',
      Math.min(1.45 * unit, borderPx * 0.15),
    );

    const highlight = Math.min(borderPx * 0.28, offset + 1.7 * unit);

    strokeRoundedRect(
      ctx,
      expandRect(inner, highlight),
      innerRadius + highlight,
      'rgba(255,255,255,0.9)',
      Math.min(unit, borderPx * 0.1),
    );
  }

  const rimHeight = Math.min(3 * unit, outer.height * 0.01);

  const rim = ctx.createLinearGradient(
    0,
    rectBottom(outer) - rimHeight,
    0,
    rectBottom(outer),
  );

  rim.addColorStop(0, 'rgba(178,165,145,0)');
  rim.addColorStop(1, 'rgba(122,109,92,0.27)');

  ctx.fillStyle = rim;
  ctx.fillRect(
    outer.x,
    rectBottom(outer) - rimHeight,
    outer.width,
    rimHeight,
  );
}

function paintMinimalDetails(
  ctx: OutFrameRenderingContext,
  layout: OutFrameLayout,
): void {
  const {
    innerRect: inner,
    innerRadius,
    outerFrameRect: outer,
    outerRadius,
    borderPx,
    unit,
  } = layout;

  if (borderPx <= 0) {
    return;
  }

  const line = Math.min(
    borderPx * 0.33,
    Math.max(0.8 * unit, borderPx * 0.065),
  );

  const offset = Math.min(borderPx * 0.36, 4.5 * unit);

  strokeRoundedRect(
    ctx,
    expandRect(inner, offset),
    innerRadius + offset,
    'rgba(157,122,66,0.9)',
    line,
  );

  const outsideOffset = Math.min(borderPx * 0.1, 1.2 * unit);

  strokeRoundedRect(
    ctx,
    expandRect(outer, -outsideOffset),
    Math.max(0, outerRadius - outsideOffset),
    'rgba(255,255,252,0.88)',
    Math.min(line, 0.9 * unit),
  );
}

function paintCaption(
  ctx: OutFrameRenderingContext,
  scene: RenderScene,
): void {
  const { state, layout } = scene;
  const caption = state.caption;

  if (!caption.show) {
    return;
  }

  const title = caption.title.trim();
  const subtitle = caption.subtitle.trim();
  const badge = caption.workBadge.trim();
  const dateCoords = caption.dateCoords.trim();

  if (!title && !subtitle && !badge && !dateCoords) {
    return;
  }

  const { footerRect, unit } = layout;

  const ticket = state.frameStyle === 'washi-ticket';
  const dark = state.frameStyle === 'film-35mm';

  const top = ticket
    ? footerRect.y + footerRect.height * 0.25
    : footerRect.y;

  const bottom = rectBottom(footerRect);
  const totalHeight = bottom - top;

  const paddingX = Math.min(
    footerRect.width * 0.032,
    16 * unit,
  );

  const paddingY = totalHeight * 0.105;

  const box: OutFrameRect = {
    x: footerRect.x + paddingX,
    y: top + paddingY,
    width: Math.max(0, footerRect.width - paddingX * 2),
    height: Math.max(0, totalHeight - paddingY * 2),
  };

  if (box.width < 1 || box.height < 1) {
    return;
  }

  const hasLeft = Boolean(title || subtitle);
  const hasRight = Boolean(badge || dateCoords);
  const gap = hasLeft && hasRight ? box.width * 0.035 : 0;

  const rightWidth = !hasRight
    ? 0
    : hasLeft
      ? box.width * 0.385
      : box.width;

  const leftWidth = hasLeft
    ? Math.max(0, box.width - rightWidth - gap)
    : 0;

  const primary = dark
    ? '#f3ead6'
    : ticket
      ? '#284e46'
      : '#303436';

  const secondary = dark
    ? '#b5b2aa'
    : ticket
      ? '#6c6755'
      : '#656866';

  const accent = dark
    ? '#e4b570'
    : ticket
      ? '#a54a36'
      : '#93734c';

  const sans =
    'system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';

  const serif =
    '"Songti SC", "Noto Serif CJK SC", "SimSun", serif';

  const mono =
    'ui-monospace, "SFMono-Regular", Consolas, monospace';

  withSavedContext(ctx, () => {
    clipRect(ctx, box);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    if (title && leftWidth > 0) {
      const size = Math.min(
        box.height * (subtitle ? 0.39 : 0.53),
        30 * unit,
        leftWidth * 0.18,
      );

      ctx.font = `600 ${size}px ${ticket ? sans : serif}`;
      ctx.fillStyle = primary;

      ctx.fillText(
        title,
        box.x,
        box.y + box.height * (subtitle ? 0.285 : 0.5),
        leftWidth,
      );
    }

    if (subtitle && leftWidth > 0) {
      const size = Math.min(
        box.height * (title ? 0.235 : 0.34),
        17.5 * unit,
        leftWidth * 0.14,
      );

      ctx.font = `400 ${size}px ${sans}`;
      ctx.fillStyle = secondary;

      ctx.fillText(
        subtitle,
        box.x,
        box.y + box.height * (title ? 0.755 : 0.5),
        leftWidth,
      );
    }

    if (rightWidth <= 0) {
      return;
    }

    const right = rectRight(box);

    if (badge) {
      const size = Math.min(
        box.height * (dateCoords ? 0.205 : 0.28),
        15 * unit,
        rightWidth * 0.16,
      );

      ctx.font = `600 ${size}px ${sans}`;

      const horizontalPadding = Math.min(
        size * 0.68,
        rightWidth * 0.09,
      );

      const badgeWidth = Math.min(
        rightWidth,
        ctx.measureText(badge).width + horizontalPadding * 2,
      );

      const badgeHeight = Math.min(
        size * 1.62,
        box.height * 0.52,
      );

      const centerY =
        box.y + box.height * (dateCoords ? 0.285 : 0.5);

      const badgeRect: OutFrameRect = {
        x: right - badgeWidth,
        y: centerY - badgeHeight / 2,
        width: badgeWidth,
        height: badgeHeight,
      };

      const badgeRadius = ticket
        ? badgeHeight * 0.12
        : badgeHeight * 0.36;

      ctx.beginPath();
      appendRoundedRect(ctx, badgeRect, badgeRadius);

      ctx.fillStyle = dark
        ? 'rgba(221,174,103,0.10)'
        : ticket
          ? 'rgba(167,72,48,0.055)'
          : 'rgba(161,127,72,0.055)';

      ctx.fill();

      strokeRoundedRect(
        ctx,
        badgeRect,
        badgeRadius,
        accent,
        Math.min(unit, badgeHeight * 0.055),
      );

      ctx.textAlign = 'center';
      ctx.fillStyle = accent;

      ctx.fillText(
        badge,
        right - badgeWidth / 2,
        centerY,
        Math.max(0.1, badgeWidth - horizontalPadding * 2),
      );
    }

    if (dateCoords) {
      const size = Math.min(
        box.height * (badge ? 0.19 : 0.27),
        14 * unit,
        rightWidth * 0.13,
      );

      ctx.font = `400 ${size}px ${mono}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = secondary;

      ctx.fillText(
        dateCoords,
        right,
        box.y + box.height * (badge ? 0.76 : 0.5),
        rightWidth,
      );
    }
  });
}

/**
 * Layer 3：实体相框、穿孔、斜切卡纸和题签。
 * 内框使用偶奇规则挖空，保留实景照与框内角色。
 */
function paintFrame(
  ctx: OutFrameRenderingContext,
  scene: RenderScene,
): void {
  const { state, layout, width, height } = scene;
  const { unit } = layout;

  withSavedContext(ctx, () => {
    clipOutsidePhoto(ctx, scene);

    appendFrameSilhouette(ctx, scene);

    withSavedContext(ctx, () => {
      const dark = state.outerBackdropMode === 'dark-cinema';

      ctx.shadowColor = dark
        ? 'rgba(0,0,0,0.49)'
        : 'rgba(48,39,29,0.25)';

      ctx.shadowBlur = unit * (
        state.frameStyle === 'minimal-line' ? 13 : 21
      );

      ctx.shadowOffsetX = unit * 1.5;
      ctx.shadowOffsetY = unit * 7;
      ctx.fillStyle = frameMaterial(ctx, scene);
      ctx.fill('evenodd');
    });

    ctx.clip('evenodd');

    switch (state.frameStyle) {
      case 'polaroid':
        paintGrain(ctx, width, height, unit, 0.42, false);
        paintPolaroidDetails(ctx, layout);
        break;

      case 'film-35mm':
        paintGrain(ctx, width, height, unit, 0.22, false);
        paintFilmDetails(ctx, layout);
        break;

      case 'gallery-mat':
        paintGrain(ctx, width, height, unit, 0.62, true);
        paintGalleryBevel(ctx, layout);
        break;

      case 'washi-ticket':
        paintGrain(ctx, width, height, unit, 0.92, true);
        paintTicketDetails(ctx, layout);
        break;

      case 'minimal-line':
        paintMinimalDetails(ctx, layout);
        break;
    }

    paintCaption(ctx, scene);
  });
}

/**
 * Layer 4：越框角色及其投影。
 * 第二层已绘制完整的框内角色，本层在最终画布上再次排除内框，
 * 避免半透明角色和抗锯齿边缘因重复绘制而加深。
 */
function paintPopout(
  ctx: OutFrameRenderingContext,
  scene: RenderScene,
): void {
  if (!scene.characters.length) {
    return;
  }

  const { layout, brushes } = scene;
  const edges = layout.popoutEdges;

  const hasAutomaticFront =
    edges.top || edges.right || edges.bottom || edges.left;

  const hasManualFront = brushes.some(
    (brush) => brush.mode === 'keep-front',
  );

  if (!hasAutomaticFront && !hasManualFront) {
    return;
  }

  if (
    !hasManualFront &&
    (layout.popoutClipRect.width <= 0 ||
      layout.popoutClipRect.height <= 0)
  ) {
    return;
  }

  withSavedContext(ctx, () => {
    clipOutsidePhoto(ctx, scene);

    if (!hasManualFront) {
      clipRect(ctx, layout.popoutClipRect);
    }

    for (const { placement, color } of scene.characters) {
      compositeCharacter(ctx, scene, true, placement, color);
    }
  });
}

/**
 * 同步绘制四层构图。
 *
 * 调用方持有传入的照片和角色图像，本函数仅管理自身创建的离屏画布。
 * 调色参数在渲染开始时独立归一化，不修改调用方的构图状态。
 * 所有离屏纹理与分块缓存在使用结束后立即释放。
 */
export function renderOutOfFrameComposition(
  ctx: OutFrameRenderingContext,
  width: number,
  height: number,
  state: OutFrameCompositionState,
  sources: OutFrameSources,
): void {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width < 1 ||
    height < 1
  ) {
    throw new RangeError('合成画布尺寸无效');
  }

  const pixelWidth = Math.floor(width);
  const pixelHeight = Math.floor(height);

  const layout = computeFrameLayout(
    pixelWidth,
    pixelHeight,
    state,
  );

  const colorGrade = normalizeColorGrade(state.colorGrade);
  const layers: readonly OutFrameSticker[] = sources.stickers ?? (sources.character
    ? [{ image: sources.character, transform: state.characterTransform }]
    : []);
  const characters: RenderScene['characters'] = [];
  for (const layer of layers) {
    const placement = placeCharacter(
      resolveSource(layer.image), pixelWidth, pixelHeight, layer.transform,
    );
    if (placement) {
      characters.push({
        placement,
        color: layer.color ? clampColorAdjust(layer.color) : colorGrade.character,
      });
    }
  }

  const scene: RenderScene = {
    width: pixelWidth,
    height: pixelHeight,
    state,
    colorGrade,
    layout,
    photo: resolveSource(sources.photo),
    characters,
    brushes: prepareBrushes(
      state.brushMasks,
      pixelWidth,
      pixelHeight,
      layout.unit,
    ),
  };

  ctx.save();

  try {
    resetDrawingState(ctx);
    ctx.clearRect(0, 0, pixelWidth, pixelHeight);

    clipRect(ctx, {
      x: 0,
      y: 0,
      width: pixelWidth,
      height: pixelHeight,
    });

    paintBackdrop(ctx, scene);
    paintInsideFrame(ctx, scene);
    paintFrame(ctx, scene);
    paintPopout(ctx, scene);
  } finally {
    ctx.beginPath();
    ctx.restore();
  }
}

function encodeCanvas(
  canvas: SurfaceCanvas,
  mimeType: 'image/png' | 'image/jpeg',
  jpegQuality: number,
): Promise<Blob> {
  if ('convertToBlob' in canvas) {
    return mimeType === 'image/jpeg'
      ? canvas.convertToBlob({
          type: mimeType,
          quality: jpegQuality,
        })
      : canvas.convertToBlob({
          type: mimeType,
        });
  }

  return new Promise<Blob>((resolve, reject) => {
    const receive = (blob: Blob | null): void => {
      if (!blob || blob.size === 0) {
        reject(new Error('图像编码失败，请检查设备可用内存'));
        return;
      }

      resolve(blob);
    };

    if (mimeType === 'image/jpeg') {
      canvas.toBlob(receive, mimeType, jpegQuality);
    } else {
      canvas.toBlob(receive, mimeType);
    }
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    const cleanup = (): void => {
      reader.onload = null;
      reader.onerror = null;
      reader.onabort = null;
    };

    reader.onload = () => {
      const result = reader.result;
      cleanup();

      if (typeof result !== 'string' || !result.startsWith('data:')) {
        reject(new Error('本地图像数据转换失败'));
        return;
      }

      resolve(result);
    };

    reader.onerror = () => {
      const error = reader.error;
      cleanup();
      reject(error ?? new Error('读取本地图像数据失败'));
    };

    reader.onabort = () => {
      cleanup();
      reject(new Error('本地图像读取已取消'));
    };

    try {
      reader.readAsDataURL(blob);
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}

function exportFilename(
  width: number,
  height: number,
  format: OutFrameExportOptions['format'],
): string {
  const now = new Date();

  const twoDigits = (value: number): string =>
    String(value).padStart(2, '0');

  const date =
    `${now.getFullYear()}` +
    `${twoDigits(now.getMonth() + 1)}` +
    `${twoDigits(now.getDate())}`;

  const time =
    `${twoDigits(now.getHours())}` +
    `${twoDigits(now.getMinutes())}` +
    `${twoDigits(now.getSeconds())}`;

  const extension = format === 'jpeg' ? 'jpg' : 'png';

  return `outframe-${date}-${time}-${width}x${height}.${extension}`;
}

/**
 * 离屏高清导出。
 *
 * 编码完成后先归零画布，再生成 Data URL，减少两份大图同时驻留的时间。
 * 画布像素预算为 1400 万，实际可用内存仍取决于设备及输入图像尺寸。
 */
export async function exportOutOfFrameImage(
  state: OutFrameCompositionState,
  sources: OutFrameSources,
  options: OutFrameExportOptions,
): Promise<OutFrameExportResult> {
  const { width, height } = computeCanvasDimensions(
    state.aspectRatio,
    options.quality,
    OUTFRAME_DEFAULT_MAX_PIXELS,
  );

  const mimeType: 'image/png' | 'image/jpeg' =
    options.format === 'jpeg' ? 'image/jpeg' : 'image/png';

  const jpegQuality = unitInterval(
    options.jpegQuality ?? 0.94,
    0.94,
  );

  const { canvas, ctx } = createSurface(width, height);
  let blob: Blob;

  try {
    renderOutOfFrameComposition(
      ctx,
      width,
      height,
      state,
      sources,
    );

    blob = await encodeCanvas(canvas, mimeType, jpegQuality);

    if (blob.size === 0 || blob.type !== mimeType) {
      throw new Error('当前浏览器未能生成指定格式的图像');
    }
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }

  const dataUrl = await blobToDataUrl(blob);

  return {
    blob,
    dataUrl,
    width,
    height,
    filename: exportFilename(width, height, options.format),
  };
}
