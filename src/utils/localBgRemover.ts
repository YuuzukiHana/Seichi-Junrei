export interface BackgroundColor {
  r: number;
  g: number;
  b: number;
}

export interface BackgroundSeedPoint {
  x: number;
  y: number;
}

export interface RemoveUniformBackgroundOptions {
  /** RGB 欧氏距离，默认 36。 */
  tolerance?: number;
  /** 羽化半径，单位为原图像素，取值范围为 0–2。 */
  feather?: number;
  /** 原图像素坐标。指定后只从有效取色点开始泛洪。 */
  seedPoints?: BackgroundSeedPoint[];
  /** 优先于点击取色和边缘自动取色。 */
  targetColor?: BackgroundColor;
  /** 默认只删除与种子连通的背景。 */
  contiguousOnly?: boolean;
}

const FOREGROUND = 0;
const CANDIDATE = 1;
const REMOVED = 2;
const FIRST_RIM = 3;
const SECOND_RIM = 4;
const MAX_RGB_DISTANCE = Math.sqrt(3 * 255 * 255);

function finiteOr(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : fallback;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function normalizedByte(value: number): number {
  return Math.round(clamp(finiteOr(value, 255), 0, 255));
}

function validateImageData(imageData: ImageData): number {
  const { width, height, data } = imageData;
  const count = width * height;

  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width < 0 ||
    height < 0 ||
    !Number.isSafeInteger(count) ||
    count > 0xffffffff ||
    data.length !== count * 4
  ) {
    throw new RangeError('图像尺寸与 RGBA 像素数据不一致');
  }

  return count;
}

function rgbaBytes(imageData: ImageData): Uint8ClampedArray {
  const data = imageData.data;

  if (data.BYTES_PER_ELEMENT === 1) {
    return data as Uint8ClampedArray;
  }

  const bytes = new Uint8ClampedArray(data.length);

  for (let i = 0; i < data.length; i++) {
    bytes[i] = data[i]! * 255;
  }

  return bytes;
}

/**
 * 检测任意非完全不透明像素。
 * 已有透明度的图片可以直接交给合成引擎，保留原有发丝和半透明材质。
 */
export function hasTransparency(imageData: ImageData): boolean {
  const data = imageData.data;
  const opaque = data.BYTES_PER_ELEMENT === 1 ? 255 : 1;

  for (let i = 3; i < data.length; i += 4) {
    if (data[i]! < opaque) {
      return true;
    }
  }

  return false;
}

function visitBorder(
  width: number,
  height: number,
  visit: (index: number) => void,
): void {
  if (width === 0 || height === 0) {
    return;
  }

  const lastRow = (height - 1) * width;

  for (let x = 0; x < width; x++) {
    visit(x);

    if (height > 1) {
      visit(lastRow + x);
    }
  }

  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    visit(row);

    if (width > 1) {
      visit(row + width - 1);
    }
  }
}

function histogramMedian(
  histogram: Uint32Array,
  offset: number,
  count: number,
): number {
  if (count === 0) {
    return 255;
  }

  const lowerRank = Math.floor((count - 1) / 2);
  const upperRank = Math.floor(count / 2);
  let accumulated = 0;
  let lower = -1;

  for (let value = 0; value < 256; value++) {
    accumulated += histogram[offset + value]!;

    if (lower < 0 && accumulated > lowerRank) {
      lower = value;
    }

    if (accumulated > upperRank) {
      return Math.round((lower + value) / 2);
    }
  }

  return 255;
}

/**
 * 使用四条边的 RGB 分通道直方图计算中位色。
 * 四角各采样一次，完全透明的像素不参与统计。
 */
export function detectBorderBackgroundColor(
  imageData: ImageData,
): BackgroundColor {
  validateImageData(imageData);

  const { width, height } = imageData;
  const data = rgbaBytes(imageData);
  const histogram = new Uint32Array(256 * 3);
  let count = 0;

  visitBorder(width, height, (index) => {
    const offset = index * 4;

    if (data[offset + 3] === 0) {
      return;
    }

    const r = data[offset]!;
    const g = 256 + data[offset + 1]!;
    const b = 512 + data[offset + 2]!;

    histogram[r] = histogram[r]! + 1;
    histogram[g] = histogram[g]! + 1;
    histogram[b] = histogram[b]! + 1;
    count++;
  });

  return {
    r: histogramMedian(histogram, 0, count),
    g: histogramMedian(histogram, 256, count),
    b: histogramMedian(histogram, 512, count),
  };
}

function seedIndex(
  point: BackgroundSeedPoint,
  width: number,
  height: number,
): number {
  if (
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    point.x < 0 ||
    point.y < 0 ||
    point.x >= width ||
    point.y >= height
  ) {
    return -1;
  }

  return Math.floor(point.y) * width + Math.floor(point.x);
}

/**
 * 四邻域 FIFO 泛洪。入队时立即标记，每个像素至多入队一次。
 * 队列回收已消费的前缀，内存随当前搜索前沿增长。
 */
function floodConnectedBackground(
  labels: Uint8Array,
  width: number,
  height: number,
  seeds: readonly BackgroundSeedPoint[] | undefined,
): number {
  let queue = new Uint32Array(Math.min(labels.length, 4096));
  let head = 0;
  let tail = 0;
  let removedCount = 0;

  const enqueue = (index: number): void => {
    if (labels[index] !== CANDIDATE) {
      return;
    }

    if (tail === queue.length) {
      const remaining = tail - head;

      if (head >= queue.length / 2) {
        queue.copyWithin(0, head, tail);
      } else {
        const capacity = Math.min(labels.length, queue.length * 2);
        const next = new Uint32Array(capacity);
        next.set(queue.subarray(head, tail));
        queue = next;
      }

      head = 0;
      tail = remaining;
    }

    labels[index] = REMOVED;
    queue[tail++] = index;
    removedCount++;
  };

  if (seeds && seeds.length > 0) {
    for (const point of seeds) {
      const index = seedIndex(point, width, height);

      if (index >= 0) {
        enqueue(index);
      }
    }
  } else {
    visitBorder(width, height, enqueue);
  }

  while (head < tail) {
    const index = queue[head++]!;
    const x = index % width;

    if (x > 0) {
      enqueue(index - 1);
    }

    if (x + 1 < width) {
      enqueue(index + 1);
    }

    if (index >= width) {
      enqueue(index - width);
    }

    if (index + width < labels.length) {
      enqueue(index + width);
    }
  }

  return removedCount;
}

/**
 * 根据通道可表示的前景色范围计算最小物理覆盖率。
 * 用于避免去除底色污染时把 RGB 推到可表示范围之外。
 */
function channelCoverage(value: number, background: number): number {
  if (value === background) {
    return 0;
  }

  return value < background
    ? (background - value) / background
    : (value - background) / (255 - background);
}

function smoothUnit(value: number): number {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * 只处理真实背景外沿的两圈像素。
 * 未与种子连通的同色区域保持原有像素和透明度。
 */
function featherBoundary(
  source: Uint8ClampedArray,
  output: Uint8ClampedArray,
  labels: Uint8Array,
  width: number,
  height: number,
  background: BackgroundColor,
  tolerance: number,
  radius: number,
): void {
  if (radius <= 0) {
    return;
  }

  const br = background.r;
  const bg = background.g;
  const bb = background.b;
  const bands = Math.ceil(radius);

  for (let band = 1; band <= bands; band++) {
    const previous = band === 1 ? REMOVED : FIRST_RIM;
    const current = band === 1 ? FIRST_RIM : SECOND_RIM;
    const strength =
      band === 1
        ? smoothUnit(Math.min(1, radius))
        : 0.55 * smoothUnit(radius - 1);

    for (let y = 0; y < height; y++) {
      const row = y * width;

      for (let x = 0; x < width; x++) {
        const index = row + x;

        if (labels[index] !== FOREGROUND) {
          continue;
        }

        let contacts = 0;

        if (x > 0 && labels[index - 1] === previous) {
          contacts++;
        }

        if (x + 1 < width && labels[index + 1] === previous) {
          contacts++;
        }

        if (y > 0 && labels[index - width] === previous) {
          contacts++;
        }

        if (y + 1 < height && labels[index + width] === previous) {
          contacts++;
        }

        if (contacts === 0) {
          continue;
        }

        labels[index] = current;

        const offset = index * 4;
        const r = source[offset]!;
        const g = source[offset + 1]!;
        const b = source[offset + 2]!;

        const dr = r - br;
        const dg = g - bg;
        const db = b - bb;
        const distanceSquared = dr * dr + dg * dg + db * db;

        const lowerBound = Math.max(
          channelCoverage(r, br),
          channelCoverage(g, bg),
          channelCoverage(b, bb),
        );

        let coverage = 1;

        if (lowerBound < 1 && distanceSquared > 0) {
          let strongestDistance = distanceSquared;
          let projectedCoverage = -1;

          const x0 = Math.max(0, x - 2);
          const x1 = Math.min(width - 1, x + 2);
          const y0 = Math.max(0, y - 2);
          const y1 = Math.min(height - 1, y + 2);

          for (let ny = y0; ny <= y1; ny++) {
            const neighborRow = ny * width;

            for (let nx = x0; nx <= x1; nx++) {
              const neighbor = neighborRow + nx;
              const label = labels[neighbor];

              if (
                neighbor === index ||
                label === REMOVED ||
                label === CANDIDATE
              ) {
                continue;
              }

              const neighborOffset = neighbor * 4;
              const nr = source[neighborOffset]! - br;
              const ng = source[neighborOffset + 1]! - bg;
              const nb = source[neighborOffset + 2]! - bb;

              const neighborDistance = nr * nr + ng * ng + nb * nb;

              if (neighborDistance <= strongestDistance) {
                continue;
              }

              const projection = dr * nr + dg * ng + db * nb;

              if (
                projection > 0 &&
                projection * projection >=
                  0.94 * distanceSquared * neighborDistance
              ) {
                strongestDistance = neighborDistance;
                projectedCoverage = projection / neighborDistance;
              }
            }
          }

          const estimated =
            projectedCoverage >= 0
              ? projectedCoverage
              : smoothUnit(
                  (Math.sqrt(distanceSquared) - tolerance) / 128,
                );

          coverage = clamp(Math.max(lowerBound, estimated), 0, 1);
        }

        const matteAlpha = 1 - strength * (1 - coverage);

        if (matteAlpha > 0 && matteAlpha < 1) {
          output[offset] = br + dr / matteAlpha;
          output[offset + 1] = bg + dg / matteAlpha;
          output[offset + 2] = bb + db / matteAlpha;
        }

        const availableNeighbors =
          Number(x > 0) +
          Number(x + 1 < width) +
          Number(y > 0) +
          Number(y + 1 < height);

        const silhouetteSoftening =
          contacts === availableNeighbors
            ? 0
            : strength * contacts * (band === 1 ? 0.038 : 0.018);

        output[offset + 3] =
          255 * matteAlpha * (1 - silhouetteSoftening);
      }
    }
  }
}

/**
 * 纯本机去纯色底。
 *
 * 输入始终保持不变。已有透明像素时返回原对象。
 * 默认取整圈边缘的中位色，并从匹配该颜色的四边像素进行泛洪。
 * 指定多个种子且未指定目标色时，第一个有效种子决定目标色。
 */
export function removeUniformBackground(
  imageData: ImageData,
  options: RemoveUniformBackgroundOptions = {},
): ImageData {
  const count = validateImageData(imageData);

  if (count === 0 || hasTransparency(imageData)) {
    return imageData;
  }

  const { width, height } = imageData;
  const source = rgbaBytes(imageData);
  const seeds = options.seedPoints;
  const contiguous = options.contiguousOnly !== false;

  let firstSeed = -1;

  if (seeds && seeds.length > 0) {
    for (const point of seeds) {
      const index = seedIndex(point, width, height);

      if (index >= 0) {
        firstSeed = index;
        break;
      }
    }

    if (firstSeed < 0 && (contiguous || !options.targetColor)) {
      return imageData;
    }
  }

  let sampled: BackgroundColor;

  if (options.targetColor) {
    sampled = options.targetColor;
  } else if (firstSeed >= 0) {
    const offset = firstSeed * 4;

    sampled = {
      r: source[offset]!,
      g: source[offset + 1]!,
      b: source[offset + 2]!,
    };
  } else {
    sampled = detectBorderBackgroundColor(imageData);
  }

  const background: BackgroundColor = {
    r: normalizedByte(sampled.r),
    g: normalizedByte(sampled.g),
    b: normalizedByte(sampled.b),
  };

  const tolerance = clamp(
    finiteOr(options.tolerance, 36),
    0,
    MAX_RGB_DISTANCE,
  );

  const feather = clamp(finiteOr(options.feather, 1), 0, 2);
  const toleranceSquared = tolerance * tolerance;
  const labels = new Uint8Array(count);
  let matchingCount = 0;

  for (let index = 0, offset = 0; index < count; index++, offset += 4) {
    const dr = source[offset]! - background.r;
    const dg = source[offset + 1]! - background.g;
    const db = source[offset + 2]! - background.b;

    if (dr * dr + dg * dg + db * db <= toleranceSquared) {
      labels[index] = contiguous ? CANDIDATE : REMOVED;
      matchingCount++;
    }
  }

  if (matchingCount === 0) {
    return imageData;
  }

  const removedCount = contiguous
    ? floodConnectedBackground(labels, width, height, seeds)
    : matchingCount;

  if (removedCount === 0) {
    return imageData;
  }

  const output = new Uint8ClampedArray(source.length);
  output.set(source);

  for (let index = 0; index < count; index++) {
    if (labels[index] === REMOVED) {
      const offset = index * 4;

      output[offset] = 0;
      output[offset + 1] = 0;
      output[offset + 2] = 0;
      output[offset + 3] = 0;
    }
  }

  if (removedCount < count && feather > 0) {
    featherBoundary(
      source,
      output,
      labels,
      width,
      height,
      background,
      tolerance,
      feather,
    );
  }

  const colorSpace = imageData.colorSpace ?? 'srgb';

  if (typeof ImageData === 'function') {
    return new ImageData(output, width, height, { colorSpace });
  }

  return {
    ...imageData,
    width,
    height,
    colorSpace,
    data: output,
  };
}

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

const SVG_ELEMENTS = new Set<string>([
  'svg',
  'g',
  'defs',
  'title',
  'desc',
  'symbol',
  'use',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'lineargradient',
  'radialgradient',
  'stop',
  'clippath',
  'mask',
  'pattern',
  'marker',
  'text',
  'tspan',
  'textpath',
  'style',
  'filter',
  'feblend',
  'fecolormatrix',
  'fecomponenttransfer',
  'fecomposite',
  'feconvolvematrix',
  'fediffuselighting',
  'fedisplacementmap',
  'fedistantlight',
  'fedropshadow',
  'feflood',
  'fefunca',
  'fefuncb',
  'fefuncg',
  'fefuncr',
  'fegaussianblur',
  'femerge',
  'femergenode',
  'femorphology',
  'feoffset',
  'fepointlight',
  'fespecularlighting',
  'fespotlight',
  'fetile',
  'feturbulence',
]);

function assertLocalSvgStyle(value: string): void {
  const remainder = value.replace(
    /url\s*\(\s*(["']?)#[a-zA-Z0-9_.:-]+\1\s*\)/gi,
    '',
  );

  if (
    /url\s*\(|@|\\|\/\*|(?:image-set|image|cross-fade|element|paint|expression)\s*\(/i.test(
      remainder,
    )
  ) {
    throw new Error('SVG 样式包含不允许的外部资源或动态表达式');
  }
}

function parseLocalSvg(markup: string): Element {
  const xml = markup
    .trim()
    .replace(/^<\?xml\s[^?]*\?>\s*/i, '');

  if (!xml || /<\?|<!\s*(?:DOCTYPE|ENTITY)\b/i.test(xml)) {
    throw new Error('SVG 文档包含不允许的 XML 指令');
  }

  const parser = new DOMParser();
  let documentNode = parser.parseFromString(xml, 'image/svg+xml');
  let root = documentNode.documentElement;

  if (
    root.localName !== 'svg' ||
    documentNode.getElementsByTagName('parsererror').length > 0
  ) {
    throw new Error('SVG 文档格式无效');
  }

  if (root.namespaceURI === null && !root.hasAttribute('xmlns')) {
    const serialized = new XMLSerializer().serializeToString(root);
    const normalized = serialized.replace(
      /^<svg(?=[\s/>])/,
      `<svg xmlns="${SVG_NAMESPACE}"`,
    );

    documentNode = parser.parseFromString(normalized, 'image/svg+xml');
    root = documentNode.documentElement;
  }

  if (
    root.namespaceURI !== SVG_NAMESPACE ||
    documentNode.getElementsByTagName('parsererror').length > 0
  ) {
    throw new Error('SVG 命名空间无效');
  }

  const elements = documentNode.getElementsByTagName('*');

  for (let i = 0; i < elements.length; i++) {
    const element = elements.item(i)!;
    const name = element.localName.toLowerCase();

    if (
      element.namespaceURI !== SVG_NAMESPACE ||
      !SVG_ELEMENTS.has(name)
    ) {
      throw new Error(`SVG 包含不允许的元素 ${element.localName}`);
    }

    if (name === 'style') {
      assertLocalSvgStyle(element.textContent ?? '');
    }

    for (let j = 0; j < element.attributes.length; j++) {
      const attribute = element.attributes.item(j)!;
      const key = attribute.localName.toLowerCase();
      const value = attribute.value.trim();

      if (
        key.startsWith('on') ||
        key === 'base' ||
        key === 'src' ||
        key === 'srcset'
      ) {
        throw new Error(`SVG 包含不允许的属性 ${attribute.name}`);
      }

      if (
        key === 'href' &&
        !/^#[a-zA-Z0-9_.:-]+$/.test(value)
      ) {
        throw new Error('SVG 仅允许引用文档内部的图形资源');
      }

      if (
        key === 'style' ||
        /url\s*\(|@|\\|\/\*|expression\s*\(/i.test(value)
      ) {
        assertLocalSvgStyle(value);
      }
    }
  }

  return root;
}

function svgPixelLength(value: string | null): number {
  if (!value) {
    return 0;
  }

  const text = value.trim();

  if (!/^(?:\d+\.?\d*|\.\d+)(?:px)?$/i.test(text)) {
    return 0;
  }

  const number = Number.parseFloat(text);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

function configureSvgSize(
  root: Element,
  width: number | undefined,
  height: number | undefined,
): void {
  const originalWidth = svgPixelLength(root.getAttribute('width'));
  const originalHeight = svgPixelLength(root.getAttribute('height'));

  const viewBox = (root.getAttribute('viewBox') ?? '')
    .trim()
    .split(/[\s,]+/)
    .map(Number);

  const validBox =
    viewBox.length === 4 &&
    viewBox.every(Number.isFinite) &&
    viewBox[2]! > 0 &&
    viewBox[3]! > 0;

  const boxWidth = validBox ? viewBox[2]! : 0;
  const boxHeight = validBox ? viewBox[3]! : 0;

  if (!validBox && originalWidth > 0 && originalHeight > 0) {
    root.setAttribute(
      'viewBox',
      `0 0 ${originalWidth} ${originalHeight}`,
    );
  }

  const ratio =
    originalWidth > 0 && originalHeight > 0
      ? originalWidth / originalHeight
      : validBox
        ? boxWidth / boxHeight
        : 0;

  const resolvedWidth =
    width ??
    (height !== undefined && ratio > 0
      ? height * ratio
      : originalWidth || boxWidth || 300);

  const resolvedHeight =
    height ??
    (width !== undefined && ratio > 0
      ? width / ratio
      : originalHeight || boxHeight || 150);

  if (
    !Number.isFinite(resolvedWidth) ||
    !Number.isFinite(resolvedHeight) ||
    resolvedWidth <= 0 ||
    resolvedHeight <= 0
  ) {
    throw new RangeError('SVG 渲染尺寸必须是正数');
  }

  const pixelWidth = Math.max(1, Math.round(resolvedWidth));
  const pixelHeight = Math.max(1, Math.round(resolvedHeight));

  if (
    pixelWidth > 8192 ||
    pixelHeight > 8192 ||
    pixelWidth * pixelHeight > 16_777_216
  ) {
    throw new RangeError('SVG 渲染尺寸超出本机安全像素预算');
  }

  root.setAttribute('width', String(pixelWidth));
  root.setAttribute('height', String(pixelHeight));
}

/**
 * 将自包含的本地 SVG 渲染为可重复绘制的 HTMLImageElement。
 * 仅此函数依赖浏览器图像和 XML 接口。
 */
export async function svgMarkupToImage(
  svgMarkup: string,
  width?: number,
  height?: number,
): Promise<HTMLImageElement> {
  if (
    typeof Image === 'undefined' ||
    typeof DOMParser === 'undefined' ||
    typeof XMLSerializer === 'undefined' ||
    typeof Blob === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    throw new Error('当前环境缺少 SVG 图像解码接口');
  }

  const root = parseLocalSvg(svgMarkup);
  configureSvgSize(root, width, height);

  const serialized = new XMLSerializer().serializeToString(root);
  const blob = new Blob([serialized], {
    type: 'image/svg+xml;charset=utf-8',
  });

  const image = new Image();
  image.decoding = 'async';

  const objectUrl = URL.createObjectURL(blob);

  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('本地 SVG 图像解码失败'));
      image.src = objectUrl;
    });

    if (image.naturalWidth <= 0 || image.naturalHeight <= 0) {
      throw new Error('SVG 图像没有有效的绘制尺寸');
    }

    return image;
  } finally {
    image.onload = null;
    image.onerror = null;
    URL.revokeObjectURL(objectUrl);
  }
}
