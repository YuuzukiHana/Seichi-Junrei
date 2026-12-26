/**
 * 出框画实景照与角色贴图的独立调色参数。
 * 三个通道均使用百分比，100 表示保持原值。
 */
export interface SimpleColorAdjust {
  brightness: number;
  contrast: number;
  saturation: number;
}

export interface ColorGradePreset {
  id: string;
  nameZh: string;
  description: string;
  photo: SimpleColorAdjust;
  character: SimpleColorAdjust;
}

export const DEFAULT_SIMPLE_COLOR_ADJUST: Readonly<SimpleColorAdjust> =
  Object.freeze({
    brightness: 100,
    contrast: 100,
    saturation: 100,
  });

/** 返回全新的默认中性调色参数，供一键重置使用。 */
export function resetColorAdjust(): SimpleColorAdjust {
  return {
    brightness: DEFAULT_SIMPLE_COLOR_ADJUST.brightness,
    contrast: DEFAULT_SIMPLE_COLOR_ADJUST.contrast,
    saturation: DEFAULT_SIMPLE_COLOR_ADJUST.saturation,
  };
}

function freezePreset(preset: ColorGradePreset): ColorGradePreset {
  Object.freeze(preset.photo);
  Object.freeze(preset.character);
  return Object.freeze(preset);
}

/**
 * 照片与角色分别调色，避免实景照片的强烈滤镜损伤角色肤色和线稿。
 * 色温与环境光染色由合成引擎的 ambientMatch 独立控制。
 */
export const OUT_FRAME_COLOR_PRESETS: readonly ColorGradePreset[] =
  Object.freeze(
    [
      {
        id: 'original',
        nameZh: '原片直出',
        description: '保留实拍照片和角色贴图原有的明暗、反差与色彩。',
        photo: {
          brightness: 100,
          contrast: 100,
          saturation: 100,
        },
        character: {
          brightness: 100,
          contrast: 100,
          saturation: 100,
        },
      },
      {
        id: 'japanese-air',
        nameZh: '日系清透空气感',
        description: '提亮树荫和站台暗部，柔化明暗交界，适合晴日街道与校园。',
        photo: {
          brightness: 108,
          contrast: 92,
          saturation: 92,
        },
        character: {
          brightness: 104,
          contrast: 96,
          saturation: 96,
        },
      },
      {
        id: 'fuji-sea',
        nameZh: '富士海风胶片',
        description: '加强海面与天空的色彩层次，保留白云和浅色衣装的细节。',
        photo: {
          brightness: 102,
          contrast: 105,
          saturation: 113,
        },
        character: {
          brightness: 101,
          contrast: 102,
          saturation: 105,
        },
      },
      {
        id: 'warm-sunset',
        nameZh: '暖阳黄昏黄金窗',
        description: '收住夕阳高光，突出晚霞、车窗反光与黄昏街道的暖色。',
        photo: {
          brightness: 97,
          contrast: 106,
          saturation: 117,
        },
        character: {
          brightness: 99,
          contrast: 98,
          saturation: 106,
        },
      },
      {
        id: 'winter-snow',
        nameZh: '冬雪冷调通透',
        description: '减少雪景中的杂色，柔化雪面反差，让角色融入冬日散射光。',
        photo: {
          brightness: 103,
          contrast: 97,
          saturation: 82,
        },
        character: {
          brightness: 104,
          contrast: 96,
          saturation: 89,
        },
      },
      {
        id: 'night-blue',
        nameZh: '蓝调夜景霓虹',
        description: '压低夜空与街道亮度，突出招牌和灯光，同时降低角色的发光感。',
        photo: {
          brightness: 94,
          contrast: 110,
          saturation: 124,
        },
        character: {
          brightness: 90,
          contrast: 104,
          saturation: 108,
        },
      },
      {
        id: 'showa-retro',
        nameZh: '昭和复古低饱和',
        description: '抬起暗部，压低鲜艳色彩，适合旧商店街、木造车站与老式喫茶店。',
        photo: {
          brightness: 102,
          contrast: 87,
          saturation: 73,
        },
        character: {
          brightness: 99,
          contrast: 94,
          saturation: 81,
        },
      },
      {
        id: 'anime-vivid',
        nameZh: '浓郁漫感增强',
        description: '加强实景轮廓与大块色彩，让建筑、蓝天和角色形成鲜明层次。',
        photo: {
          brightness: 103,
          contrast: 112,
          saturation: 123,
        },
        character: {
          brightness: 101,
          contrast: 105,
          saturation: 110,
        },
      },
    ].map(freezePreset),
  );

function clampNumber(
  value: number,
  minimum: number,
  maximum: number,
): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function normalizePercentage(
  value: number | undefined,
  minimum: number,
  maximum: number,
  fallback: number,
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  return clampNumber(value, minimum, maximum);
}

/**
 * 缺失字段和非有限数值恢复默认值。
 * 保留合法的小数精度，每次调用都返回独立的可编辑对象。
 */
export function clampColorAdjust(
  input?: Partial<SimpleColorAdjust>,
): SimpleColorAdjust {
  return {
    brightness: normalizePercentage(
      input?.brightness,
      50,
      150,
      DEFAULT_SIMPLE_COLOR_ADJUST.brightness,
    ),
    contrast: normalizePercentage(
      input?.contrast,
      50,
      150,
      DEFAULT_SIMPLE_COLOR_ADJUST.contrast,
    ),
    saturation: normalizePercentage(
      input?.saturation,
      0,
      200,
      DEFAULT_SIMPLE_COLOR_ADJUST.saturation,
    ),
  };
}

function isNeutral(adjust: SimpleColorAdjust): boolean {
  return (
    adjust.brightness === DEFAULT_SIMPLE_COLOR_ADJUST.brightness &&
    adjust.contrast === DEFAULT_SIMPLE_COLOR_ADJUST.contrast &&
    adjust.saturation === DEFAULT_SIMPLE_COLOR_ADJUST.saturation
  );
}

export function isDefaultColorAdjust(
  adjust?: Partial<SimpleColorAdjust>,
): boolean {
  return isNeutral(clampColorAdjust(adjust));
}

/**
 * 可直接赋给 CanvasRenderingContext2D.filter。
 * 运算次序与像素回退函数保持一致。
 */
export function buildCanvasFilterString(
  adjust?: Partial<SimpleColorAdjust>,
): string {
  const normalized = clampColorAdjust(adjust);

  if (isNeutral(normalized)) {
    return 'none';
  }

  return (
    `brightness(${normalized.brightness}%) ` +
    `contrast(${normalized.contrast}%) ` +
    `saturate(${normalized.saturation}%)`
  );
}

/**
 * 亮度和对比度属于逐通道运算。
 * 对于常用的 RGBA8 图像，预计算 256 项浮点查找表，
 * 避免在高清照片的每个像素上重复计算相同的通道变换。
 */
function createChannelTransform(
  brightness: number,
  contrast: number,
  maximum: number,
): (channel: number) => number {
  const midpoint = maximum * 0.5;

  const transform = (channel: number): number => {
    const light = clampNumber(
      channel * brightness,
      0,
      maximum,
    );

    return clampNumber(
      (light - midpoint) * contrast + midpoint,
      0,
      maximum,
    );
  };

  if (maximum !== 255) {
    return transform;
  }

  const lookup = new Float64Array(256);

  for (let channel = 0; channel < lookup.length; channel++) {
    lookup[channel] = transform(channel);
  }

  return (channel: number): number => lookup[channel]!;
}

/**
 * 在原 ImageData 上完成纯数学调色，并返回同一对象。
 *
 * 依次执行 brightness、contrast 和 saturate。
 * 饱和度采用 CSS Filter Effects 的亮度权重。
 *
 * ImageData 中的 RGB 为非预乘颜色，直接对 RGB 运算，
 * 不进行 Alpha 除法或重复预乘。整个过程不写入 Alpha 通道，
 * 全透明像素的隐藏 RGB 也完整保留。
 *
 * RGBA8 使用 0–255 范围，浮点 ImageData 使用 0–1 范围。
 * 除固定大小的通道查找表外，不分配与图像尺寸相关的缓冲区。
 */
export function applyColorAdjustToImageData(
  imageData: ImageData,
  adjust: SimpleColorAdjust,
): ImageData {
  const normalized = clampColorAdjust(adjust);

  if (isNeutral(normalized)) {
    return imageData;
  }

  const data = imageData.data;
  const maximum = data.BYTES_PER_ELEMENT > 1 ? 1 : 255;

  const brightness = normalized.brightness / 100;
  const contrast = normalized.contrast / 100;
  const saturation = normalized.saturation / 100;

  const transform = createChannelTransform(
    brightness,
    contrast,
    maximum,
  );

  if (saturation === 1) {
    for (let index = 0; index + 3 < data.length; index += 4) {
      if (data[index + 3] === 0) {
        continue;
      }

      data[index] = transform(data[index]!);
      data[index + 1] = transform(data[index + 1]!);
      data[index + 2] = transform(data[index + 2]!);
    }

    return imageData;
  }

  for (let index = 0; index + 3 < data.length; index += 4) {
    if (data[index + 3] === 0) {
      continue;
    }

    const red = transform(data[index]!);
    const green = transform(data[index + 1]!);
    const blue = transform(data[index + 2]!);

    const luminance =
      (213 * red + 715 * green + 72 * blue) / 1000;

    data[index] = clampNumber(
      luminance + (red - luminance) * saturation,
      0,
      maximum,
    );

    data[index + 1] = clampNumber(
      luminance + (green - luminance) * saturation,
      0,
      maximum,
    );

    data[index + 2] = clampNumber(
      luminance + (blue - luminance) * saturation,
      0,
      maximum,
    );
  }

  return imageData;
}
