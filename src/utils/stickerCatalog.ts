/**
 * 离线贴图清单、作品排序、跨语言检索与高清图像缓存。
 *
 * 清单中的素材路径相对于应用公共资源根目录。
 * 相同内容的贴图可以共享资源路径，同时保留各自的条目与作品信息。
 */

export type StickerCategory =
  | '单人'
  | '多人'
  | '装饰贴图'
  | '通用贴图';

/**
 * 版本与序号按 JSON 中的整数或字符串原值保留，
 * 避免文本序号在读取时丢失前导零。
 */
export interface StickerAssetItem {
  id: string;
  workId: string;
  workTitleZh: string;
  workTitleJa: string;
  folderName: string;
  category: StickerCategory;
  character: string;
  variant: string;
  serial: number | string;
  hash: string;
  width: number;
  height: number;
  thumbPath: string;
  fullPath: string;
}

/**
 * 分类汇总支持分类名称列表和按分类存储的数量表。
 * 未出现的分类可以不写入数量表。
 */
export type StickerCategorySummary =
  | readonly StickerCategory[]
  | Partial<Record<StickerCategory, number>>;

export interface StickerWorkGroup {
  workId: string;
  workTitleZh: string;
  workTitleJa: string;
  folderName: string;
  count: number;
  categories: StickerCategorySummary;
}

export interface StickerManifest {
  version: number | string;
  generatedAt: string;
  totalEntries: number;
  uniqueAssets: number;
  dedupSavedBytes: number;
  groups: StickerWorkGroup[];
  items: StickerAssetItem[];
}

export interface StickerSearchOptions {
  workId?: string | 'all';
  category?: StickerCategory | 'all';
  query?: string;
  pinnedWorkIds?: readonly string[];
}

export interface RankedStickerGroups {
  pinned: StickerWorkGroup[];
  others: StickerWorkGroup[];
  ordered: StickerWorkGroup[];
}

const MANIFEST_PATH = 'stickers/manifest.json';
const DEFAULT_IMAGE_CACHE_SIZE = 12;
const MAX_CONCURRENT_DECODES = 2;
const URL_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

const manifestCache = new Map<string, Promise<StickerManifest>>();

/**
 * Web 部署在项目子目录时锁定项目根目录，
 * 避免前端路由改变资源相对路径。
 * APK、本地文件和其他相对部署沿用当前文档的资源根目录。
 */
function defaultStickerBaseUrl(): string {
  if (
    typeof document !== 'undefined' &&
    typeof document.querySelector === 'function'
  ) {
    const declaredBase = document
      .querySelector('base[href]')
      ?.getAttribute('href')
      ?.trim();

    if (declaredBase) {
      return declaredBase;
    }
  }

  if (
    typeof location !== 'undefined' &&
    /^https?:$/i.test(location.protocol)
  ) {
    const projectRoot =
      /^\/Seichi-Junrei(?=\/|$)/i.exec(location.pathname);

    if (projectRoot) {
      return projectRoot[0]!;
    }
  }

  return './';
}

/**
 * 仅整理路径部分，保留协议、文件协议所需的斜杠、
 * 查询参数及片段中的原始内容。
 */
function normalizeAssetUrl(input: string): string {
  const value = input.trim();

  if (/^(?:data|blob):/i.test(value)) {
    return value;
  }

  const suffixIndex = value.search(/[?#]/);
  const suffix =
    suffixIndex < 0 ? '' : value.slice(suffixIndex);

  const path = (
    suffixIndex < 0
      ? value
      : value.slice(0, suffixIndex)
  ).replace(/\\/g, '/');

  const origin =
    /^[a-z][a-z0-9+.-]*:\/\/[^/]*/i.exec(path)?.[0] ?? '';

  const localPath = path.slice(origin.length);

  const prefix = localPath.startsWith('/')
    ? '/'
    : localPath.startsWith('./') || localPath === '.'
      ? './'
      : '';

  const segments: string[] = [];

  for (const segment of localPath.split('/')) {
    if (segment === '' || segment === '.') {
      continue;
    }

    if (segment === '..') {
      const previous = segments[segments.length - 1];

      if (previous !== undefined && previous !== '..') {
        segments.pop();
        continue;
      }

      if (prefix === '/') {
        continue;
      }
    }

    segments.push(segment);
  }

  const normalizedPrefix =
    prefix === './' && segments[0] === '..'
      ? ''
      : prefix;

  return (
    origin +
    normalizedPrefix +
    segments.join('/') +
    suffix
  );
}

/**
 * 将公共资源相对路径解析为可直接交给 fetch 或 Image.src 的地址。
 * 显式传入的 baseUrl 优先于页面自动检测结果。
 */
export function resolveStickerAssetUrl(
  relativePath: string,
  baseUrl?: string,
): string {
  const path = relativePath.trim();

  if (URL_SCHEME.test(path)) {
    return normalizeAssetUrl(path);
  }

  const base =
    (baseUrl ?? defaultStickerBaseUrl())
      .trim()
      .replace(/[?#].*$/, '')
      .replace(/\\/g, '/') || './';

  return normalizeAssetUrl(`${base}/${path}`);
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isNonEmptyText(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0
  );
}

function isCount(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

function isIdentifierValue(
  value: unknown,
): value is string | number {
  return isNonEmptyText(value) || isCount(value);
}

function isStickerCategory(
  value: unknown,
): value is StickerCategory {
  return (
    value === '单人' ||
    value === '多人' ||
    value === '装饰贴图' ||
    value === '通用贴图'
  );
}

function isCategorySummary(
  value: unknown,
): value is StickerCategorySummary {
  if (Array.isArray(value)) {
    return value.every(isStickerCategory);
  }

  if (!isRecord(value)) {
    return false;
  }

  return Object.keys(value).every(
    (key) =>
      isStickerCategory(key) &&
      isCount(value[key]),
  );
}

function hasWorkMetadata(
  value: Record<string, unknown>,
): boolean {
  return (
    isNonEmptyText(value['workId']) &&
    typeof value['workTitleZh'] === 'string' &&
    typeof value['workTitleJa'] === 'string' &&
    typeof value['folderName'] === 'string'
  );
}

/**
 * 清单中的资源必须位于应用资源目录内。
 * 禁止清单条目跳转到外部协议或越过公共资源根目录。
 */
function isBundledAssetPath(value: unknown): value is string {
  if (!isNonEmptyText(value)) {
    return false;
  }

  const path = value
    .trim()
    .replace(/[?#].*$/, '')
    .replace(/\\/g, '/')
    .replace(/%2e/gi, '.')
    .replace(/%2f/gi, '/')
    .replace(/%5c/gi, '/');

  const segments = path
    .split('/')
    .filter((segment) => segment !== '' && segment !== '.');

  if (segments.length === 0) {
    return false;
  }

  if (URL_SCHEME.test(segments[0]!)) {
    return false;
  }

  return !segments.includes('..');
}

function isStickerWorkGroup(
  value: unknown,
): value is StickerWorkGroup {
  if (!isRecord(value) || !hasWorkMetadata(value)) {
    return false;
  }

  return (
    isCount(value['count']) &&
    isCategorySummary(value['categories'])
  );
}

function isStickerAssetItem(
  value: unknown,
): value is StickerAssetItem {
  if (!isRecord(value) || !hasWorkMetadata(value)) {
    return false;
  }

  const width = value['width'];
  const height = value['height'];

  return (
    isNonEmptyText(value['id']) &&
    isStickerCategory(value['category']) &&
    typeof value['character'] === 'string' &&
    typeof value['variant'] === 'string' &&
    isIdentifierValue(value['serial']) &&
    isNonEmptyText(value['hash']) &&
    isCount(width) &&
    width > 0 &&
    isCount(height) &&
    height > 0 &&
    isBundledAssetPath(value['thumbPath']) &&
    isBundledAssetPath(value['fullPath'])
  );
}

/**
 * 仅在清单首次读取时进行结构校验。
 * 不重新排序、不重建条目，也不按内容哈希删除作品归属信息。
 */
function assertStickerManifest(
  value: unknown,
): asserts value is StickerManifest {
  if (!isRecord(value)) {
    throw new TypeError('贴图清单根节点必须是对象');
  }

  const version = value['version'];
  const generatedAt = value['generatedAt'];
  const totalEntries = value['totalEntries'];
  const uniqueAssets = value['uniqueAssets'];
  const dedupSavedBytes = value['dedupSavedBytes'];
  const groups = value['groups'];
  const items = value['items'];

  if (
    !isIdentifierValue(version) ||
    !isNonEmptyText(generatedAt) ||
    !isCount(totalEntries) ||
    !isCount(uniqueAssets) ||
    !isCount(dedupSavedBytes) ||
    !Array.isArray(groups) ||
    !Array.isArray(items)
  ) {
    throw new TypeError('贴图清单的版本、统计字段或条目结构无效');
  }

  if (totalEntries !== items.length) {
    throw new TypeError(
      `贴图清单声明了 ${totalEntries} 个条目，实际读取到 ${items.length} 个`,
    );
  }

  if (uniqueAssets > totalEntries) {
    throw new TypeError('贴图清单的独立素材数超过了条目总数');
  }

  for (let index = 0; index < groups.length; index++) {
    if (!isStickerWorkGroup(groups[index])) {
      throw new TypeError(
        `贴图清单第 ${index + 1} 个作品分组的字段无效`,
      );
    }
  }

  for (let index = 0; index < items.length; index++) {
    if (!isStickerAssetItem(items[index])) {
      throw new TypeError(
        `贴图清单第 ${index + 1} 个贴图条目的字段或资源路径无效`,
      );
    }
  }
}

function usesLocalFileProtocol(url: string): boolean {
  if (URL_SCHEME.test(url)) {
    return /^file:/i.test(url);
  }

  if (
    typeof document !== 'undefined' &&
    typeof document.baseURI === 'string'
  ) {
    return /^file:/i.test(document.baseURI);
  }

  return (
    typeof location !== 'undefined' &&
    location.protocol === 'file:'
  );
}

/**
 * 部分 Android WebView 无法通过 fetch 读取 file 协议资源。
 * 本地文件读取成功时，XMLHttpRequest 的状态码可以为 0。
 */
function readJsonWithXmlHttpRequest(
  url: string,
  localFile: boolean,
): Promise<unknown> {
  return new Promise<unknown>((resolve, reject) => {
    const request = new XMLHttpRequest();

    request.open('GET', url, true);
    request.timeout = 30_000;

    request.onload = () => {
      const status = request.status;

      const succeeded =
        (status >= 200 && status < 300) ||
        (localFile && status === 0);

      if (!succeeded) {
        reject(
          new Error(
            `贴图清单读取失败，状态码 ${status}，资源地址 ${url}`,
          ),
        );
        return;
      }

      try {
        const text = request.responseText
          .replace(/^\uFEFF/, '')
          .trim();

        if (text.length === 0) {
          reject(new Error(`贴图清单内容为空，资源地址 ${url}`));
          return;
        }

        const parsed: unknown = JSON.parse(text);
        resolve(parsed);
      } catch (error) {
        reject(error);
      }
    };

    request.onerror = () => {
      reject(new Error(`无法读取贴图清单，资源地址 ${url}`));
    };

    request.onabort = () => {
      reject(new Error('贴图清单读取已取消'));
    };

    request.ontimeout = () => {
      reject(new Error(`贴图清单读取超时，资源地址 ${url}`));
    };

    request.send();
  });
}

async function readStickerManifest(
  url: string,
): Promise<StickerManifest> {
  const localFile = usesLocalFileProtocol(url);
  let payload: unknown;

  if (
    typeof XMLHttpRequest !== 'undefined' &&
    (localFile || typeof fetch !== 'function')
  ) {
    payload = await readJsonWithXmlHttpRequest(url, localFile);
  } else {
    if (typeof fetch !== 'function') {
      throw new Error('当前运行环境无法读取贴图清单');
    }

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        `贴图清单读取失败，状态码 ${response.status}，资源地址 ${url}`,
      );
    }

    payload = await response.json();
  }

  assertStickerManifest(payload);

  return payload;
}

/**
 * 同一规范化地址共享一个 Promise。
 * 成功后保留清单，失败后释放对应缓存，允许后续重新读取。
 */
export function loadStickerManifest(
  baseUrl?: string,
): Promise<StickerManifest> {
  const url = resolveStickerAssetUrl(MANIFEST_PATH, baseUrl);
  const cached = manifestCache.get(url);

  if (cached !== undefined) {
    return cached;
  }

  const request = readStickerManifest(url);

  manifestCache.set(url, request);

  void request.catch(() => {
    if (manifestCache.get(url) === request) {
      manifestCache.delete(url);
    }
  });

  return request;
}

/**
 * 清除清单引用。
 * 已经发出的请求仍向原调用方返回结果，不会覆盖清除后的新请求。
 */
export function clearStickerManifestCache(): void {
  manifestCache.clear();
}

interface RankedWorkItems<T> {
  pinned: T[];
  others: T[];
  ordered: T[];
}

/**
 * 置顶作品遵循点位关联 ID 的首次出现顺序。
 * 同一作品内部及未置顶条目均保持清单原序。
 */
function rankByWorkId<T extends { workId: string }>(
  entries: readonly T[],
  pinnedWorkIds: readonly string[],
): RankedWorkItems<T> {
  const buckets = new Map<string, T[]>();

  for (const rawId of pinnedWorkIds) {
    const workId = rawId.trim();

    if (workId.length > 0 && !buckets.has(workId)) {
      buckets.set(workId, []);
    }
  }

  const pinned: T[] = [];
  const others: T[] = [];

  for (const entry of entries) {
    const bucket = buckets.get(entry.workId);

    if (bucket !== undefined) {
      bucket.push(entry);
    } else {
      others.push(entry);
    }
  }

  buckets.forEach((bucket) => {
    for (const entry of bucket) {
      pinned.push(entry);
    }
  });

  return {
    pinned,
    others,
    ordered: pinned.concat(others),
  };
}

/**
 * 作品置顶只改变展示顺序。
 * 通用贴图、未关联作品以及清单中的其他分组全部保留。
 */
export function rankStickerGroupsForSpot(
  groups: readonly StickerWorkGroup[],
  pinnedWorkIds: readonly string[],
): RankedStickerGroups {
  return rankByWorkId(groups, pinnedWorkIds);
}

/**
 * 检索使用的常见简繁字、日文汉字异体字对应关系。
 * 原始清单和展示名称始终保持原值。
 */
const SEARCH_CHARACTER_FOLDS: Readonly<Record<string, string>> =
  Object.freeze({
    譜: '谱',
    獨: '独',
    搖: '摇',
    滾: '滚',
    響: '响',
    號: '号',
    輕: '轻',
    營: '营',
    茲: '兹',
    與: '与',
    鳥: '鸟',
    氷: '冰',
    燈: '灯',
    後: '后',
    黃: '黄',
    團: '团',
    愛: '爱',
    戀: '恋',
    語: '语',
    問: '问',
    題: '题',
    設: '设',
    飾: '饰',
    裝: '装',
    單: '单',
    貼: '贴',
    圖: '图',
    樂: '乐',
    楽: '乐',
    葉: '叶',
    澤: '泽',
    沢: '泽',
    櫻: '樱',
    桜: '樱',
    優: '优',
    亞: '亚',
    亜: '亚',
    織: '织',
    結: '结',
    緒: '绪',
    綾: '绫',
    線: '线',
    劇: '剧',
    會: '会',
    學: '学',
    國: '国',
    廣: '广',
    広: '广',
    風: '风',
    夢: '梦',
    貝: '贝',
    鈴: '铃',
    霧: '雾',
    藍: '蓝',
    聲: '声',
    攝: '摄',
    動: '动',
    畫: '画',
    顏: '颜',
    體: '体',
    貓: '猫',
    長: '长',
    髮: '发',
    雙: '双',
    間: '间',
    藝: '艺',
    園: '园',
    遙: '遥',
    眞: '真',
  });

function normalizeSearchText(value: string): string {
  const normalized =
    typeof value.normalize === 'function'
      ? value.normalize('NFKC')
      : value;

  return normalized
    .toLowerCase()
    .replace(
      /[\u30a1-\u30f6]/g,
      (character) =>
        String.fromCharCode(character.charCodeAt(0) - 0x60),
    )
    .replace(
      /[\u3400-\u9fff]/g,
      (character) =>
        SEARCH_CHARACTER_FOLDS[character] ?? character,
    )
    .replace(
      /[\s\u0021-\u002f\u003a-\u0040\u005b-\u0060\u007b-\u007e\u00b7\u2000-\u206f\u25a0-\u25ff\u2605\u2606\u3000-\u3003\u3008-\u301f\u30fb\ufe0f]+/g,
      '',
    );
}

/**
 * 同一行的名称互为检索入口。
 * 匹配作品名称、日文原名、目录名、作品 ID 和角色字段，
 * 不依赖某一批资源生成时采用的固定作品 ID。
 */
const STICKER_ALIAS_GROUPS: readonly (readonly string[])[] = [
  [
    'MyGO',
    'MyGO!!!!!',
    "It's MyGO!!!!!",
    "BanG Dream! It's MyGO!!!!!",
    '迷子乐队',
    '买狗乐队',
    '买够',
  ],
  [
    '孤独摇滚',
    '孤獨搖滾',
    '波奇摇滚',
    'ぼっち・ざ・ろっく！',
    'ぼざろ',
    'Bocchi the Rock',
    'Bocchi',
    'BTR',
  ],
  [
    '京吹',
    '吹响吧上低音号',
    '吹响上低音号',
    '吹响悠风号',
    '吹响吧悠风号',
    '上低音号',
    '響け！ユーフォニアム',
    '響けユーフォ',
    'ユーフォニアム',
    'Hibike Euphonium',
    'Sound Euphonium',
    'Hibike',
    'Euphonium',
    'Eupho',
  ],
  [
    '利兹',
    '莉兹',
    '利兹与青鸟',
    '莉兹与青鸟',
    '莉茲與青鳥',
    'リズと青い鳥',
    'Liz and the Blue Bird',
    'Liz Blue Bird',
    'Liz to Aoi Tori',
    'Liz Aoi Tori',
    'Liz',
  ],
  [
    '神椿',
    '神椿市建设中',
    '神椿市建設中。',
    '神椿工作室',
    'Kamitsubaki',
    'Kamitsubaki Studio',
    'Kamitsubaki City Under Construction',
  ],
  [
    '花谱',
    '花譜',
    'KAF',
  ],
  [
    '夜鹿',
    'ヨルシカ',
    'よるしか',
    'Yorushika',
  ],
  [
    '可惜夜',
    'あたらよ',
    'アタラヨ',
    'Atarayo',
  ],
  [
    '摇曳露营',
    '摇曳露营△',
    '搖曳露營',
    'ゆるキャン△',
    'ゆるきゃん',
    'Yuru Camp',
    'Yurucamp',
    'Laid Back Camp',
  ],
  [
    '春物',
    '我的青春恋爱物语果然有问题',
    '我的青春恋爱喜剧果然有问题',
    '果然我的青春恋爱喜剧搞错了',
    '青春恋爱物语',
    'やはり俺の青春ラブコメはまちがっている',
    'やはり俺の青春',
    '俺ガイル',
    'Oregairu',
    'Yahari Ore no Seishun',
    'My Teen Romantic Comedy SNAFU',
    'SNAFU',
  ],
  [
    '冰菓',
    '氷菓',
    '冰果',
    'ひょうか',
    'Hyouka',
    'Hyoka',
  ],
  [
    '轻音',
    '轻音少女',
    '轻音部',
    '輕音少女',
    'けいおん！',
    'K-ON!',
    'Keion',
    'Keionbu',
  ],
];

function createAliasIndex(): ReadonlyMap<
  string,
  readonly string[]
> {
  const index = new Map<string, readonly string[]>();

  for (const group of STICKER_ALIAS_GROUPS) {
    const forms: string[] = [];
    const seen = new Set<string>();

    for (const alias of group) {
      const normalized = normalizeSearchText(alias);

      if (normalized.length > 0 && !seen.has(normalized)) {
        seen.add(normalized);
        forms.push(normalized);
      }
    }

    /*
     * 短拉丁字母简称需要完整字段边界。
     * 例如 K-ON 的归一化结果不能命中以 kon 开头的其他作品。
     */
    const needles = forms.map((form) =>
      /^[a-z0-9]{1,3}$/.test(form)
        ? ` ${form} `
        : form,
    );

    for (const form of forms) {
      index.set(form, needles);
    }
  }

  return index;
}

const ALIAS_INDEX = createAliasIndex();

interface StickerSearchIndexEntry {
  source: string;
  text: string;
}

/**
 * 弱引用索引不会阻止旧清单被垃圾回收。
 * 字段发生变化时重新计算对应条目的检索文本。
 */
const searchIndex = new WeakMap<
  StickerAssetItem,
  StickerSearchIndexEntry
>();

function getStickerSearchText(
  item: StickerAssetItem,
): string {
  const fields = [
    item.workId,
    item.workTitleZh,
    item.workTitleJa,
    item.folderName,
    item.character,
    item.variant,
    item.category,
  ];

  const source = fields.join('\u001f');
  const cached = searchIndex.get(item);

  if (cached !== undefined && cached.source === source) {
    return cached.text;
  }

  const text = ` ${fields.map(normalizeSearchText).join(' ')} `;

  searchIndex.set(item, {
    source,
    text,
  });

  return text;
}

/**
 * 同一检索词的别名之间采用任意命中。
 * 多个空格分隔的检索词需要分别命中，可跨作品、角色与造型字段组合。
 */
function createSearchTerms(
  query: string,
): readonly (readonly string[])[] {
  const compact = normalizeSearchText(query);

  if (compact.length === 0) {
    return [];
  }

  const wholeAlias = ALIAS_INDEX.get(compact);

  if (wholeAlias !== undefined) {
    return [wholeAlias];
  }

  const terms: Array<readonly string[]> = [];
  const seen = new Set<string>();

  for (const word of query.trim().split(/\s+/)) {
    const term = normalizeSearchText(word);

    if (term.length === 0 || seen.has(term)) {
      continue;
    }

    seen.add(term);
    terms.push(ALIAS_INDEX.get(term) ?? [term]);
  }

  return terms;
}

function matchesSearchTerms(
  item: StickerAssetItem,
  terms: readonly (readonly string[])[],
): boolean {
  if (terms.length === 0) {
    return true;
  }

  const text = getStickerSearchText(item);

  for (const alternatives of terms) {
    let matched = false;

    for (const needle of alternatives) {
      if (text.includes(needle)) {
        matched = true;
        break;
      }
    }

    if (!matched) {
      return false;
    }
  }

  return true;
}

/**
 * 所有筛选条件独立生效。
 * 全局检索时关联作品优先展示，其他命中项保持清单原序。
 * 指定作品时只在该作品内检索。
 */
export function searchStickerItems(
  items: readonly StickerAssetItem[],
  optionsOrQuery: StickerSearchOptions | string = {},
): StickerAssetItem[] {
  const options: StickerSearchOptions =
    typeof optionsOrQuery === 'string'
      ? { query: optionsOrQuery }
      : optionsOrQuery;
  const workId = options.workId?.trim();
  const category = options.category;
  const globalSearch = !workId || workId === 'all';
  const terms = createSearchTerms(options.query ?? '');

  const results: StickerAssetItem[] = [];

  for (const item of items) {
    if (!globalSearch && item.workId !== workId) {
      continue;
    }

    if (
      category !== undefined &&
      category !== 'all' &&
      item.category !== category
    ) {
      continue;
    }

    if (!matchesSearchTerms(item, terms)) {
      continue;
    }

    results.push(item);
  }

  const pinnedWorkIds = options.pinnedWorkIds;

  if (
    globalSearch &&
    pinnedWorkIds !== undefined &&
    pinnedWorkIds.length > 0
  ) {
    return rankByWorkId(results, pinnedWorkIds).ordered;
  }

  return results;
}

export type StickerImageSource =
  | string
  | Pick<StickerAssetItem, 'fullPath'>;

export interface StickerImageCache {
  /** 当前 LRU 中的条目数量，包含已占位的解码请求。 */
  readonly size: number;

  /** 当前缓存允许保留的最大条目数量。 */
  readonly maxEntries: number;

  /** 加载高清原图，同一地址的并发调用共享解码请求。 */
  load(
    source: StickerImageSource,
    baseUrl?: string,
  ): Promise<HTMLImageElement>;

  /** 与 load 共享相同的加载与 LRU 更新行为。 */
  get(
    source: StickerImageSource,
    baseUrl?: string,
  ): Promise<HTMLImageElement>;

  /** 读取已经完成解码的图像，不触发加载或改变使用顺序。 */
  peek(
    source: StickerImageSource,
    baseUrl?: string,
  ): HTMLImageElement | undefined;

  /** 检查地址是否仍在有界缓存内。 */
  has(
    source: StickerImageSource,
    baseUrl?: string,
  ): boolean;

  /** 释放指定地址的缓存引用。 */
  delete(
    source: StickerImageSource,
    baseUrl?: string,
  ): boolean;

  /** 释放全部缓存引用，已交给合成引擎的图像仍可继续使用。 */
  clear(): void;
}

interface StickerImageEntry {
  promise: Promise<HTMLImageElement>;
  image?: HTMLImageElement;
}

function resolveImageSource(
  source: StickerImageSource,
  baseUrl?: string,
): string {
  const path = (
    typeof source === 'string'
      ? source
      : source.fullPath
  ).trim();

  if (path.length === 0) {
    return '';
  }

  /*
   * 直接传入已经解析过的 URL 时保留其路径根目录。
   * 传入清单对象时始终以 fullPath 作为公共资源相对路径。
   */
  if (
    typeof source === 'string' &&
    baseUrl === undefined &&
    (
      URL_SCHEME.test(path) ||
      /^(?:\/|\.\/|\.\.\/)/.test(path)
    )
  ) {
    return normalizeAssetUrl(path);
  }

  return resolveStickerAssetUrl(path, baseUrl);
}

/**
 * 在浏览器支持时等待显式解码完成。
 * 较旧的 WebView 使用图像加载事件确认资源可绘制。
 */
function decodeStickerImage(
  url: string,
): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    if (typeof Image === 'undefined') {
      reject(new Error('当前运行环境不支持图像解码'));
      return;
    }

    const image = new Image();
    const supportsDecode = typeof image.decode === 'function';

    let settled = false;

    const cleanup = (): void => {
      image.onload = null;
      image.onerror = null;
    };

    const succeed = (): void => {
      if (settled) {
        return;
      }

      settled = true;
      cleanup();

      if (
        image.naturalWidth === 0 ||
        image.naturalHeight === 0
      ) {
        reject(
          new Error(`贴图解码后的尺寸无效，资源地址 ${url}`),
        );
        return;
      }

      resolve(image);
    };

    const fail = (): void => {
      if (settled) {
        return;
      }

      settled = true;
      cleanup();

      reject(
        new Error(`高清贴图加载或解码失败，资源地址 ${url}`),
      );
    };

    image.onload = () => {
      if (!supportsDecode) {
        succeed();
      }
    };

    image.onerror = fail;

    try {
      if ('decoding' in image) {
        image.decoding = 'async';
      }

      image.src = url;

      if (supportsDecode) {
        void image.decode().then(succeed, fail);
      } else if (
        image.complete &&
        image.naturalWidth > 0 &&
        image.naturalHeight > 0
      ) {
        succeed();
      }
    } catch {
      fail();
    }
  });
}

/**
 * 创建独立的高清图像 LRU 缓存。
 *
 * 缓存键使用规范化后的资源地址，内容去重产生的共享 fullPath
 * 只需要解码一次。最多同时解码两张高清图片。
 *
 * 默认保留 12 个最近使用的条目。容量为 0 时只合并并发请求，
 * 不保留解码完成后的图像。
 *
 * 淘汰时释放缓存持有的引用，不修改调用方正在使用的 Image.src。
 */
export function createStickerImageCache(
  maxEntries: number = DEFAULT_IMAGE_CACHE_SIZE,
): StickerImageCache {
  const capacity = Number.isFinite(maxEntries)
    ? Math.max(0, Math.floor(maxEntries))
    : DEFAULT_IMAGE_CACHE_SIZE;

  const concurrency = Math.max(
    1,
    Math.min(MAX_CONCURRENT_DECODES, capacity),
  );

  const entries = new Map<string, StickerImageEntry>();
  const pending = new Map<string, StickerImageEntry>();

  const waiting: Array<() => void> = [];
  let activeDecodes = 0;

  function releaseDecodeSlot(): void {
    activeDecodes -= 1;

    const next = waiting.shift();

    if (next !== undefined) {
      next();
    }
  }

  function scheduleDecode(
    url: string,
  ): Promise<HTMLImageElement> {
    return new Promise<HTMLImageElement>((resolve, reject) => {
      const start = (): void => {
        activeDecodes += 1;

        void decodeStickerImage(url)
          .then(resolve, reject)
          .then(releaseDecodeSlot);
      };

      if (activeDecodes < concurrency) {
        start();
      } else {
        waiting.push(start);
      }
    });
  }

  function touch(
    url: string,
    entry: StickerImageEntry,
  ): void {
    if (capacity === 0) {
      return;
    }

    entries.delete(url);
    entries.set(url, entry);

    while (entries.size > capacity) {
      const oldest = entries.keys().next();

      if (oldest.done) {
        break;
      }

      entries.delete(oldest.value);
    }
  }

  function load(
    source: StickerImageSource,
    baseUrl?: string,
  ): Promise<HTMLImageElement> {
    const url = resolveImageSource(source, baseUrl);

    if (url.length === 0) {
      return Promise.reject(
        new TypeError('高清贴图资源路径不能为空'),
      );
    }

    const existing = entries.get(url) ?? pending.get(url);

    if (existing !== undefined) {
      touch(url, existing);
      return existing.promise;
    }

    const entry: StickerImageEntry = {
      promise: scheduleDecode(url),
    };

    pending.set(url, entry);
    touch(url, entry);

    void entry.promise.then(
      (image) => {
        entry.image = image;

        if (pending.get(url) === entry) {
          pending.delete(url);
        }
      },
      () => {
        if (pending.get(url) === entry) {
          pending.delete(url);
        }

        if (entries.get(url) === entry) {
          entries.delete(url);
        }
      },
    );

    return entry.promise;
  }

  function peek(
    source: StickerImageSource,
    baseUrl?: string,
  ): HTMLImageElement | undefined {
    const url = resolveImageSource(source, baseUrl);
    return entries.get(url)?.image;
  }

  function has(
    source: StickerImageSource,
    baseUrl?: string,
  ): boolean {
    const url = resolveImageSource(source, baseUrl);
    return entries.has(url);
  }

  function deleteEntry(
    source: StickerImageSource,
    baseUrl?: string,
  ): boolean {
    const url = resolveImageSource(source, baseUrl);

    const removedEntry = entries.delete(url);
    const removedPending = pending.delete(url);

    return removedEntry || removedPending;
  }

  function clear(): void {
    entries.clear();
    pending.clear();
  }

  return {
    get size(): number {
      return entries.size;
    },

    get maxEntries(): number {
      return capacity;
    },

    load,
    get: load,
    peek,
    has,
    delete: deleteEntry,
    clear,
  };
}
