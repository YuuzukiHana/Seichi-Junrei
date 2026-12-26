import {
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { URL } from 'node:url';
import * as typescript from 'typescript';

import {
  ALL_POIS,
  POI_MAP,
  RESOLVED_WORKS_CATALOG,
  SUZURAN_DATA,
} from '../src/data/pois';
import {
  CANONICAL_WORKS,
  CANONICAL_WORK_LIST,
} from '../src/data/work-ids';
import {
  WINTER_DAYS,
  WINTER_LOGISTICS,
} from '../src/data/winter';
import {
  SUMMER_DAYS,
  SUMMER_LOGISTICS,
} from '../src/data/summer';
import { STAMP_DESIGN_CATALOG, type StampDesignId } from '../src/types/stamps';
import type {
  BudgetBreakdownItem,
  DayPlan,
  Season,
  SeasonLogistics,
  SpecialThemeId,
  Spot,
  WorkTier,
} from '../src/types/travel';

const ts = (
  typescript as typeof typescript & {
    default?: typeof typescript;
  }
).default ?? typescript;

const DAYS_PER_SEASON = 30;
const EXPECTED_WORK_COUNT = 89;
const MIN_PRIVATE_ONSEN_NIGHTS = 4;
const MIN_SEASON_DIFFERENCE_PERCENT = 35;

const SEASON_NAMES: Record<Season, string> = {
  winter: '冬季',
  summer: '夏季',
};

const WORK_TIERS: readonly WorkTier[] = [1, 2, 3, 4, 5];

const BUDGET_CATEGORIES: readonly BudgetBreakdownItem['category'][] = [
  'rail-ferry',
  'daily-hotel',
  'private-onsen',
  'food-sweets',
  'tickets-misc',
];

const pois: readonly Spot[] = ALL_POIS;
const poiMap: Readonly<Record<string, Spot>> = POI_MAP;

let assertionCount = 0;
let scannedFileCount = 0;

function assertData(
  condition: unknown,
  message: string,
): asserts condition {
  if (!condition) {
    throw new Error(message);
  }

  assertionCount += 1;
}

function report(message: string): void {
  console.log(`[通过] ${message}`);
}

function heading(message: string): void {
  console.log(`\n━━ ${message} ━━`);
}

function hasOwn(target: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(target, key);
}

function isText(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.replace(/[\s\u200B-\u200D\uFEFF]/gu, '').length > 0
  );
}

function isYen(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

function isDayNumber(value: number): boolean {
  return (
    Number.isInteger(value) &&
    value >= 1 &&
    value <= DAYS_PER_SEASON
  );
}

function isPrivateBathType(value: unknown): boolean {
  return (
    value === 'in-room-rotenburo' ||
    value === 'reservable-kashikiri' ||
    value === 'both'
  );
}

function requireList(
  values: readonly unknown[],
  label: string,
  exactLength?: number,
): void {
  assertData(Array.isArray(values), `${label} 必须是数组`);

  if (exactLength === undefined) {
    assertData(values.length > 0, `${label} 不能为空`);
    return;
  }

  assertData(
    values.length === exactLength,
    `${label} 应有 ${exactLength} 项，实际为 ${values.length} 项`,
  );
}

function requireTextFields<T extends object>(
  target: T,
  fields: readonly (keyof T)[],
  label: string,
): void {
  for (const field of fields) {
    assertData(
      isText(target[field]),
      `${label}.${String(field)} 必须是非空文本`,
    );
  }
}

function requirePoi(id: string, context: string): Spot {
  assertData(isText(id), `${context} 的 POI ID 不能为空`);

  assertData(
    hasOwn(poiMap, id),
    `${context} 引用了 POI_MAP 中不存在的景点 ${id}`,
  );

  const poi = poiMap[id];

  assertData(
    poi !== undefined && poi !== null && poi.id === id,
    `${context} 的 POI_MAP 索引与景点 ID 不一致，索引为 ${id}`,
  );

  return poi;
}

function validateMapsUrl(value: string, context: string): void {
  const message = `${context}.googleMapsUrl 不是合法的 HTTPS 链接，实际为 ${String(value)}`;

  assertData(
    isText(value) &&
      /^https:\/\/[^\s\\/?#][^\s\\]*$/iu.test(value) &&
      !/[\u0000-\u001F\u007F]/u.test(value),
    message,
  );

  let parsed: URL;

  try {
    parsed = new URL(value);
  } catch (error: unknown) {
    throw new Error(`${message}，URL 解析失败 ${String(error)}`);
  }

  assertData(
    parsed.protocol === 'https:' && parsed.hostname.length > 0,
    message,
  );
}

/**
 * 使用语法树区分源码标识符、文本、注释和 JSX 属性。
 * 注释不参与扫描，带赋值的 JSX 占位提示属性仍需扫描其属性值。
 */
const FORBIDDEN_ANYWHERE =
  /\b(?:TODO|TBD|placeholder)\b|受限于篇幅|仅做示例|自行补充|简化替代/iu;

const FORBIDDEN_IN_TEXT =
  /同上|^[\p{P}\p{Zs}\t\uFEFF]*(略)[\p{P}\p{Zs}\t\uFEFF]*$/mu;

interface TextViolation {
  word: string;
  offset: number;
}

function findTextViolation(
  value: string,
  isDataText: boolean,
): TextViolation | null {
  const common = FORBIDDEN_ANYWHERE.exec(value);
  const data = isDataText ? FORBIDDEN_IN_TEXT.exec(value) : null;

  const match =
    data && (!common || data.index < common.index)
      ? data
      : common;

  if (!match) {
    return null;
  }

  const word = match[1] ?? match[0];

  return {
    word,
    offset: match.index + match[0].indexOf(word),
  };
}

/**
 * TypeScript 的字面量文本已解码转义序列。
 * 将解码后的 UTF-16 偏移量映射回原文件，以便报告真实源码行列。
 */
function sourceOffset(
  raw: string,
  decoded: string,
  decodedOffset: number,
): number {
  if (raw === decoded) {
    return decodedOffset;
  }

  const escapes =
    /\r\n|\\(?:(\r\n|[\r\n\u2028\u2029])|u\{([\da-fA-F]+)\}|u[\da-fA-F]{4}|x[\da-fA-F]{2}|[0-3][0-7]{0,2}|[4-7][0-7]?|[\s\S])/g;

  let offset = decodedOffset;

  for (const match of raw.matchAll(escapes)) {
    const start = match.index!;

    const decodedWidth = match[1]
      ? 0
      : match[2] && Number.parseInt(match[2], 16) > 0xffff
        ? 2
        : 1;

    if (
      start > offset ||
      (start === offset && decodedWidth !== 0)
    ) {
      break;
    }

    offset += match[0].length - decodedWidth;
  }

  return offset;
}

function scanSourceFile(filePath: string): void {
  const content = readFileSync(filePath, 'utf8');

  const kind = /\.tsx$/iu.test(filePath)
    ? ts.ScriptKind.TSX
    : /\.json$/iu.test(filePath)
      ? ts.ScriptKind.JSON
      : ts.ScriptKind.TS;

  const source = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.Latest,
    true,
    kind,
  );

  function inspect(
    start: number,
    end: number,
    value: string,
    isDataText: boolean,
  ): void {
    const violation = findTextViolation(value, isDataText);

    if (!violation) {
      return;
    }

    const raw = content.slice(start, end);

    const position =
      start + sourceOffset(raw, value, violation.offset);

    const { line, character } =
      source.getLineAndCharacterOfPosition(position);

    throw new Error(
      `${filePath}:${line + 1}:${character + 1} 发现禁止内容「${violation.word}」`,
    );
  }

  function visit(node: typescript.Node): void {
    if (
      ts.isJsxAttribute(node) &&
      node.initializer !== undefined &&
      node.name.getText(source) === 'placeholder'
    ) {
      visit(node.initializer);
      return;
    }

    if (ts.isJsxText(node)) {
      inspect(
        node.getFullStart(),
        node.getEnd(),
        node.getFullText(source),
        true,
      );
      return;
    }

    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      const closingLength =
        ts.isTemplateHead(node) || ts.isTemplateMiddle(node)
          ? 2
          : 1;

      inspect(
        node.getStart(source) + 1,
        node.getEnd() - closingLength,
        node.text,
        true,
      );
      return;
    }

    if (ts.isIdentifier(node) || ts.isPrivateIdentifier(node)) {
      inspect(
        node.getStart(source),
        node.getEnd(),
        node.text,
        false,
      );
      return;
    }

    if (ts.isRegularExpressionLiteral(node)) {
      inspect(
        node.getStart(source),
        node.getEnd(),
        node.getText(source),
        false,
      );
      return;
    }

    ts.forEachChild(node, visit);
  }

  visit(source);
  scannedFileCount += 1;
}

function scanSources(): void {
  heading('数据与组件源码全文扫描');

  const validatorPath = realpathSync(
    resolve('scripts', 'validate-data.ts'),
  );

  for (const root of ['src/data', 'src/components']) {
    const visitedDirectories = new Set<string>();
    const previousCount = scannedFileCount;

    function walk(directory: string): void {
      const physicalDirectory = realpathSync(directory);

      if (visitedDirectories.has(physicalDirectory)) {
        return;
      }

      visitedDirectories.add(physicalDirectory);

      const entries = readdirSync(directory, {
        withFileTypes: true,
      }).sort((a, b) => a.name.localeCompare(b.name));

      for (const entry of entries) {
        const filePath = join(directory, entry.name);

        const info = entry.isSymbolicLink()
          ? statSync(filePath)
          : entry;

        if (info.isDirectory()) {
          walk(filePath);
          continue;
        }

        if (
          info.isFile() &&
          /\.(?:tsx?|json)$/iu.test(entry.name) &&
          realpathSync(filePath) !== validatorPath
        ) {
          scanSourceFile(filePath);
        }
      }
    }

    walk(resolve(root));

    const count = scannedFileCount - previousCount;

    report(`${root} 已扫描 ${count} 个文件，未发现禁止内容`);
  }

  assertData(scannedFileCount > 0, '未找到可扫描的源码文件');

  report(`共扫描 ${scannedFileCount} 个 TypeScript、TSX 与 JSON 文件`);
}

function readCanonicalId(entry: unknown): string {
  let id: unknown;

  if (typeof entry === 'string') {
    id = entry;
  } else if (entry !== null && typeof entry === 'object') {
    if ('id' in entry) {
      id = entry.id;
    } else if ('workId' in entry) {
      id = entry.workId;
    }
  }

  assertData(
    isText(id),
    `规范作品条目缺少有效 ID，实际为 ${JSON.stringify(entry)}`,
  );

  return id;
}

function registryIds(registry: unknown): ReadonlySet<string> {
  if (registry instanceof Map) {
    return new Set(Array.from(registry.keys(), readCanonicalId));
  }

  if (registry instanceof Set) {
    return new Set(Array.from(registry, readCanonicalId));
  }

  if (Array.isArray(registry)) {
    return new Set(registry.map(readCanonicalId));
  }

  assertData(
    registry !== null && typeof registry === 'object',
    'CANONICAL_WORKS 必须提供可检索的作品索引',
  );

  return new Set(Object.keys(registry));
}

function validateCanonicalWorks(): ReadonlySet<string> {
  heading('规范作品清单');

  requireList(
    CANONICAL_WORK_LIST,
    'CANONICAL_WORK_LIST',
    EXPECTED_WORK_COUNT,
  );

  const registered = registryIds(CANONICAL_WORKS);
  const canonical = new Set<string>();

  for (const entry of CANONICAL_WORK_LIST) {
    const id = readCanonicalId(entry);

    assertData(
      !canonical.has(id),
      `CANONICAL_WORK_LIST 出现重复作品 ID ${id}`,
    );

    assertData(
      registered.has(id),
      `规范作品 ${id} 未注册在 CANONICAL_WORKS 中`,
    );

    canonical.add(id);
  }

  assertData(
    canonical.size === EXPECTED_WORK_COUNT,
    `规范作品应有 ${EXPECTED_WORK_COUNT} 个不同 ID，实际为 ${canonical.size} 个`,
  );

  report(`规范作品清单包含 ${canonical.size} 个唯一且已注册的作品 ID`);

  return canonical;
}

function validatePois(canonical: ReadonlySet<string>): void {
  heading('POI 地理坐标、索引与引用完整性');

  assertData(
    Array.isArray(pois) && pois.length >= 200,
    `ALL_POIS 至少应包含 200 个景点，实际为 ${pois.length} 个`,
  );

  const seen = new Set<string>();
  let workReferenceCount = 0;

  for (const [index, poi] of pois.entries()) {
    assertData(
      poi !== undefined && poi !== null && isText(poi.id),
      `ALL_POIS[${index}] 缺少有效景点 ID`,
    );

    const context = `ALL_POIS[${index}]（${poi.id}）`;

    assertData(
      !seen.has(poi.id),
      `${context} 出现重复景点 ID`,
    );

    seen.add(poi.id);

    assertData(
      Number.isFinite(poi.lat) &&
        poi.lat >= 24.0 &&
        poi.lat <= 46.0,
      `${context}.lat 超出日本纬度范围 [24, 46]，实际为 ${poi.lat}`,
    );

    assertData(
      Number.isFinite(poi.lng) &&
        poi.lng >= 122.0 &&
        poi.lng <= 146.0,
      `${context}.lng 超出日本经度范围 [122, 146]，实际为 ${poi.lng}`,
    );

    const indexed = requirePoi(poi.id, context);

    assertData(
      indexed.lat === poi.lat && indexed.lng === poi.lng,
      `${context} 在 POI_MAP 中的坐标与 ALL_POIS 不一致`,
    );

    const rawStampId = poi.stampDesignId;
    assertData(
      isText(rawStampId) &&
        hasOwn(STAMP_DESIGN_CATALOG, rawStampId) &&
        STAMP_DESIGN_CATALOG[rawStampId as StampDesignId]?.id === rawStampId,
      `${context} 引用了无效朱印设计 ${String(rawStampId)}`,
    );

    validateMapsUrl(poi.googleMapsUrl, context);

    assertData(
      Array.isArray(poi.works),
      `${context}.works 必须是数组`,
    );

    for (const [workIndex, work] of poi.works.entries()) {
      assertData(
        work !== undefined &&
          work !== null &&
          isText(work.workId) &&
          canonical.has(work.workId),
        `${context}.works[${workIndex}] 引用了未注册作品 ${String(work?.workId)}`,
      );

      assertData(
        WORK_TIERS.includes(work.tier),
        `${context}.works[${workIndex}] 的作品档位无效，实际为 ${String(work.tier)}`,
      );

      workReferenceCount += 1;
    }
  }

  assertData(
    seen.size === pois.length,
    `ALL_POIS 的唯一 ID 数量 ${seen.size} 与景点数量 ${pois.length} 不一致`,
  );

  assertData(
    Object.keys(poiMap).length === seen.size,
    `POI_MAP 包含 ${Object.keys(poiMap).length} 个索引，与 ALL_POIS 的 ${seen.size} 个景点不一致`,
  );

  report(`${seen.size} 个 POI 的 ID 全部唯一`);
  report('全部 POI 的纬度均在 [24, 46] 范围内');
  report('全部 POI 的经度均在 [122, 146] 范围内');
  report('POI_MAP 与 ALL_POIS 的景点 ID 及坐标逐项一致');
  report('全部景点的 stampDesignId 均已注册');
  report('全部景点的 googleMapsUrl 均为合法 HTTPS 链接');
  report(`${workReferenceCount} 条景点作品引用全部有效`);
}

function validateResolvedWorks(
  canonical: ReadonlySet<string>,
): void {
  heading('作品目录覆盖率与五档实景支撑');

  requireList(
    RESOLVED_WORKS_CATALOG,
    'RESOLVED_WORKS_CATALOG',
    EXPECTED_WORK_COUNT,
  );

  const remaining = new Set(canonical);
  const resolvedIds = new Set<string>();
  const tierSupport = new Map<WorkTier, Set<string>>();

  for (const tier of WORK_TIERS) {
    tierSupport.set(tier, new Set<string>());
  }

  for (const work of RESOLVED_WORKS_CATALOG) {
    assertData(
      isText(work.id) && canonical.has(work.id),
      `解析后的作品目录包含未注册作品 ${String(work.id)}`,
    );

    assertData(
      !resolvedIds.has(work.id),
      `解析后的作品目录出现重复 ID ${work.id}`,
    );

    resolvedIds.add(work.id);
    remaining.delete(work.id);

    const supportingPois = tierSupport.get(work.tier);

    assertData(
      supportingPois !== undefined,
      `作品 ${work.id} 的档位无效，实际为 ${String(work.tier)}`,
    );

    assertData(
      Array.isArray(work.spotIds),
      `作品 ${work.id} 的 spotIds 必须是数组`,
    );

    for (const poiId of work.spotIds) {
      const poi = requirePoi(poiId, `作品 ${work.id}.spotIds`);

      // 档位支撑只计入目录与景点双方均记录的作品关联。
      const linked = poi.works.some(
        (reference) =>
          reference.workId === work.id &&
          reference.tier === work.tier,
      );

      if (linked) {
        supportingPois.add(poi.id);
      }
    }
  }

  assertData(
    remaining.size === 0,
    `作品目录未覆盖以下规范作品 ${Array.from(remaining).join('、')}`,
  );

  assertData(
    resolvedIds.size === canonical.size &&
      resolvedIds.size === EXPECTED_WORK_COUNT,
    `解析作品目录的唯一 ID 数量应为 ${EXPECTED_WORK_COUNT}，实际为 ${resolvedIds.size}`,
  );

  report(
    `作品目录覆盖 ${resolvedIds.size}/${canonical.size}，覆盖率 100%`,
  );

  for (const tier of WORK_TIERS) {
    const count = tierSupport.get(tier)!.size;

    assertData(
      count >= 1,
      `Tier ${tier} 缺少具有双向作品关联的真实 POI`,
    );

    report(`Tier ${tier} 由 ${count} 个不同的实景 POI 支撑`);
  }
}

function validateSpecialThemes(): void {
  heading('铃兰实景与五大专题');

  requireList(
    SUZURAN_DATA.realLocations,
    'SUZURAN_DATA.realLocations',
    9,
  );

  const suzuranIds = new Set<string>();

  for (const [index, location] of
    SUZURAN_DATA.realLocations.entries()) {
    const context = `SUZURAN_DATA.realLocations[${index}]`;

    requirePoi(location.poiId, context);

    assertData(
      !suzuranIds.has(location.poiId),
      `${context} 重复引用铃兰实景 ${location.poiId}`,
    );

    suzuranIds.add(location.poiId);
  }

  assertData(
    suzuranIds.size === 9,
    `铃兰实景应有 9 个不同的 POI，实际为 ${suzuranIds.size} 个`,
  );

  report('《铃兰》的 9 个实景 POI 全部存在且互不重复');

  const rules: ReadonlyArray<{
    id: SpecialThemeId;
    label: string;
    minimum: number;
    supports: (poi: Spot) => boolean;
  }> = [
    {
      id: 'ferris-wheel',
      label: '摩天轮',
      minimum: 6,
      supports: (poi) =>
        poi.ferrisWheelMeta !== undefined &&
        Number.isFinite(poi.ferrisWheelMeta.heightMeters) &&
        poi.ferrisWheelMeta.heightMeters > 0 &&
        Number.isFinite(poi.ferrisWheelMeta.rideMinutes) &&
        poi.ferrisWheelMeta.rideMinutes > 0,
    },
    {
      id: 'night-view',
      label: '日本三大夜景',
      minimum: 3,
      supports: (poi) =>
        poi.nightViewMeta?.isJapanTop3 === true,
    },
    {
      id: 'sweets-parfait',
      label: '甜品与芭菲',
      minimum: 6,
      supports: (poi) => isText(poi.sweetsMeta?.signatureDish),
    },
    {
      id: 'private-onsen',
      label: '私汤温泉',
      minimum: 6,
      supports: (poi) =>
        isPrivateBathType(poi.onsenMeta?.privateBathType),
    },
    {
      id: 'suzuran',
      label: '铃兰实景专题',
      minimum: 1,
      supports: (poi) => suzuranIds.has(poi.id),
    },
  ];

  for (const rule of rules) {
    const members = pois.filter(
      (poi) =>
        poi.specialThemes?.includes(rule.id) === true &&
        rule.supports(poi),
    );

    assertData(
      members.length >= rule.minimum,
      `${rule.id} 专题至少需要 ${rule.minimum} 个具备实景资料的 POI，实际为 ${members.length} 个`,
    );

    report(
      `${rule.label}（${rule.id}）有 ${members.length} 个有效 POI，最低要求 ${rule.minimum} 个`,
    );
  }
}

function validateSeason(
  season: Season,
  days: readonly DayPlan[],
): void {
  const name = SEASON_NAMES[season];

  heading(`${name} 30 天完整性`);

  requireList(days, `${name}日程`, DAYS_PER_SEASON);

  report(`${name}日程共 ${days.length} 天`);

  const seenDays = new Set<number>();
  let privateOnsenNights = 0;
  let spotCount = 0;
  let transportCount = 0;

  for (const [index, day] of days.entries()) {
    const expectedDay = index + 1;
    const context = `${name}第 ${expectedDay} 天`;

    assertData(
      day !== undefined && day !== null,
      `${context} 缺少日程对象`,
    );

    assertData(
      day.day === expectedDay,
      `${context} 天序错误，实际为 ${String(day.day)}`,
    );

    assertData(
      !seenDays.has(day.day),
      `${name}日程重复出现第 ${day.day} 天`,
    );

    seenDays.add(day.day);

    assertData(
      day.season === season,
      `${context}.season 应为 ${season}，实际为 ${String(day.season)}`,
    );

    requireTextFields(
      day,
      [
        'title',
        'subtitle',
        'baseCity',
        'paceSummary',
        'weatherSeasonalNote',
        'dayPlanB',
      ],
      context,
    );

    requireList(day.spots, `${context}.spots`);

    for (const [spotIndex, item] of day.spots.entries()) {
      const itemContext = `${context}.spots[${spotIndex}]`;

      assertData(
        item !== undefined && item !== null,
        `${itemContext} 缺少景点安排`,
      );

      requirePoi(item.poiId, itemContext);

      assertData(
        isText(item.timeSlot) &&
          Number.isFinite(item.stayMinutes) &&
          item.stayMinutes > 0,
        `${itemContext} 必须提供有效时段与正数停留分钟数`,
      );
    }

    requireList(day.transports, `${context}.transports`);

    for (const [legIndex, leg] of day.transports.entries()) {
      const legContext = `${context}.transports[${legIndex}]`;

      assertData(
        leg !== undefined && leg !== null,
        `${legContext} 缺少交通段`,
      );

      requireTextFields(
        leg,
        ['from', 'to', 'mode', 'lineName'],
        legContext,
      );

      assertData(
        Number.isFinite(leg.durationMin) &&
          leg.durationMin >= 0,
        `${legContext}.durationMin 必须是非负有限数值`,
      );

      assertData(
        isYen(leg.costJpy),
        `${legContext}.costJpy 必须是非负整数日元金额`,
      );

      assertData(
        typeof leg.passCovered === 'boolean',
        `${legContext}.passCovered 必须是布尔值`,
      );
    }

    const hotel = day.hotel;

    assertData(
      hotel !== null &&
        typeof hotel === 'object' &&
        !Array.isArray(hotel),
      `${context} 缺少完整酒店对象`,
    );

    requireTextFields(
      hotel,
      [
        'nameZh',
        'nameJa',
        'area',
        'priceRangeJpy',
        'bookingTip',
      ],
      `${context}.hotel`,
    );

    assertData(
      typeof hotel.isPrivateOnsen === 'boolean',
      `${context}.hotel.isPrivateOnsen 必须是布尔值`,
    );

    assertData(
      isYen(hotel.estimatedNightJpy),
      `${context}.hotel.estimatedNightJpy 必须是非负整数日元金额`,
    );

    if (hotel.privateBathType !== undefined) {
      assertData(
        isPrivateBathType(hotel.privateBathType),
        `${context}.hotel.privateBathType 无效，实际为 ${String(hotel.privateBathType)}`,
      );
    }

    if (hotel.poiId !== undefined) {
      requirePoi(hotel.poiId, `${context}.hotel.poiId`);
    }

    if (hotel.isPrivateOnsen === true) {
      privateOnsenNights += 1;
    }

    spotCount += day.spots.length;
    transportCount += day.transports.length;

    report(
      `${context}「${day.title}」正文完整，${day.spots.length} 个景点，${day.transports.length} 段交通，入住${hotel.nameZh}${hotel.isPrivateOnsen ? '（私汤）' : ''}`,
    );
  }

  assertData(
    seenDays.size === DAYS_PER_SEASON,
    `${name}天序未完整覆盖 1 至 ${DAYS_PER_SEASON}`,
  );

  report(`${name}天序严格为 1 至 30，无缺失、重复或乱序`);
  report(
    `${name}共核验 ${spotCount} 次景点访问、${transportCount} 段交通和 ${days.length} 晚住宿`,
  );

  assertData(
    privateOnsenNights >= MIN_PRIVATE_ONSEN_NIGHTS,
    `${name}私汤住宿至少需要 ${MIN_PRIVATE_ONSEN_NIGHTS} 晚，实际为 ${privateOnsenNights} 晚`,
  );

  report(
    `${name}私汤住宿 ${privateOnsenNights} 晚，达到至少 ${MIN_PRIVATE_ONSEN_NIGHTS} 晚的要求`,
  );
}

function normalizedTitle(day: DayPlan): string {
  return day.title.normalize('NFKC').trim().replace(/\s+/gu, ' ');
}

function spotCombination(day: DayPlan): string {
  const ids = new Set(day.spots.map((spot) => spot.poiId));

  return JSON.stringify(Array.from(ids).sort());
}

function validateSeasonDifference(
  winter: readonly DayPlan[],
  summer: readonly DayPlan[],
): void {
  heading('冬夏季节差异');

  assertData(
    winter.length === DAYS_PER_SEASON &&
      summer.length === DAYS_PER_SEASON,
    '季节差异计算要求冬夏两季均有完整的 30 天日程',
  );

  const differentDays: number[] = [];
  let changedTitles = 0;
  let changedCombinations = 0;

  // 对齐同一天序。相同景点的单纯重排不计为新的景点组合。
  for (const [index, winterDay] of winter.entries()) {
    const summerDay = summer[index];

    assertData(
      summerDay !== undefined &&
        winterDay.day === summerDay.day,
      `冬夏第 ${index + 1} 天无法按天序对齐`,
    );

    const titleChanged =
      normalizedTitle(winterDay) !== normalizedTitle(summerDay);

    const combinationChanged =
      spotCombination(winterDay) !== spotCombination(summerDay);

    if (titleChanged) {
      changedTitles += 1;
    }

    if (combinationChanged) {
      changedCombinations += 1;
    }

    if (titleChanged || combinationChanged) {
      differentDays.push(winterDay.day);
    }
  }

  const percentage =
    (differentDays.length / DAYS_PER_SEASON) * 100;

  assertData(
    differentDays.length * 100 >=
      MIN_SEASON_DIFFERENCE_PERCENT * DAYS_PER_SEASON,
    `冬夏差异仅有 ${differentDays.length}/${DAYS_PER_SEASON} 天（${percentage.toFixed(2)}%），未达到 ${MIN_SEASON_DIFFERENCE_PERCENT}%`,
  );

  report(
    `标题不同 ${changedTitles} 天，景点组合不同 ${changedCombinations} 天`,
  );

  report(
    `合并去重后共 ${differentDays.length}/${DAYS_PER_SEASON} 天不同，季节差异率 ${percentage.toFixed(2)}%`,
  );

  report(`差异天序为 ${differentDays.join('、')}`);
}

function validateLogistics(
  season: Season,
  logistics: SeasonLogistics,
): void {
  const name = SEASON_NAMES[season];

  heading(`${name}预算、周游券、抢票与行李配送`);

  assertData(
    logistics !== null &&
      typeof logistics === 'object' &&
      logistics.season === season,
    `${name}后勤数据缺失或季节标识错误`,
  );

  requireList(
    logistics.budgetBreakdown,
    `${name}.budgetBreakdown`,
    BUDGET_CATEGORIES.length,
  );

  const missingCategories = new Set(BUDGET_CATEGORIES);
  let total = 0;

  for (const [index, item] of
    logistics.budgetBreakdown.entries()) {
    const context = `${name}.budgetBreakdown[${index}]`;

    assertData(
      item !== null && item !== undefined,
      `${context} 缺少预算明细`,
    );

    assertData(
      missingCategories.delete(item.category),
      `${context} 出现重复或未知预算类别 ${String(item.category)}`,
    );

    requireTextFields(item, ['labelZh', 'note'], context);

    assertData(
      isYen(item.amountJpy),
      `${context}.amountJpy 必须是非负整数日元金额`,
    );

    total += item.amountJpy;

    assertData(
      Number.isSafeInteger(total),
      `${name}预算累计金额超出安全整数范围`,
    );

    report(`${name}预算 ${item.labelZh}（${item.category}）${item.amountJpy} 日元`);
  }

  assertData(
    missingCategories.size === 0,
    `${name}预算缺少类别 ${Array.from(missingCategories).join('、')}`,
  );

  assertData(
    isYen(logistics.totalBudgetJpy),
    `${name}.totalBudgetJpy 必须是非负整数日元金额`,
  );

  assertData(
    total === logistics.totalBudgetJpy,
    `${name}五项预算之和为 ${total} 日元，totalBudgetJpy 为 ${logistics.totalBudgetJpy} 日元，相差 ${total - logistics.totalBudgetJpy} 日元`,
  );

  report(`${name}五项预算合计 ${total} 日元，与总预算严格一致`);

  requireList(
    logistics.passComparisons,
    `${name}.passComparisons`,
    3,
  );

  const passNames = new Set<string>();

  for (const [index, option] of
    logistics.passComparisons.entries()) {
    const context = `${name}.passComparisons[${index}]`;

    requireTextFields(option, ['name', 'coverage'], context);

    const optionName = option.name.trim();

    assertData(
      !passNames.has(optionName),
      `${context} 重复使用周游券方案名称 ${optionName}`,
    );

    passNames.add(optionName);

    assertData(
      isYen(option.totalCostJpy),
      `${context}.totalCostJpy 必须是非负整数日元金额`,
    );

    assertData(
      typeof option.recommended === 'boolean',
      `${context}.recommended 必须是布尔值`,
    );

    assertData(
      Array.isArray(option.pros) &&
        Array.isArray(option.cons) &&
        option.pros.every(isText) &&
        option.cons.every(isText),
      `${context} 的优缺点列表包含无效文本`,
    );

    report(
      `${name}周游券方案 ${index + 1}「${option.name}」总价 ${option.totalCostJpy} 日元`,
    );
  }

  assertData(
    passNames.size === 3,
    `${name}必须提供 3 组不同的周游券比价方案`,
  );

  report(`${name}已提供 3 组不同的周游券比价方案`);

  requireList(
    logistics.bookingCalendar,
    `${name}.bookingCalendar`,
  );

  for (const [index, booking] of
    logistics.bookingCalendar.entries()) {
    const context = `${name}.bookingCalendar[${index}]`;

    requireTextFields(
      booking,
      ['item', 'channel', 'criticalNote'],
      context,
    );

    assertData(
      Number.isSafeInteger(booking.daysBefore) &&
        booking.daysBefore >= 0,
      `${context}.daysBefore 必须是非负整数`,
    );

    assertData(
      isDayNumber(booking.dayNumber),
      `${context}.dayNumber 应在 1 至 30 之间，实际为 ${booking.dayNumber}`,
    );
  }

  report(
    `${name}抢票日历包含 ${logistics.bookingCalendar.length} 条有效预约记录`,
  );

  requireList(
    logistics.luggageStrategy,
    `${name}.luggageStrategy`,
  );

  for (const [index, leg] of
    logistics.luggageStrategy.entries()) {
    const context = `${name}.luggageStrategy[${index}]`;

    requireTextFields(
      leg,
      ['fromCity', 'toCity', 'reason'],
      context,
    );

    assertData(
      isDayNumber(leg.sendDay) &&
        isDayNumber(leg.receiveDay) &&
        leg.receiveDay >= leg.sendDay,
      `${context} 的寄收日期无效，寄出日 ${leg.sendDay}，收件日 ${leg.receiveDay}`,
    );

    assertData(
      isYen(leg.estimatedJpy),
      `${context}.estimatedJpy 必须是非负整数日元金额`,
    );
  }

  report(
    `${name}黑猫宅急便策略包含 ${logistics.luggageStrategy.length} 段有效配送安排`,
  );
}

function main(): void {
  console.log('日本双季巡礼数据完整性校验');

  scanSources();

  const canonical = validateCanonicalWorks();

  validatePois(canonical);
  validateResolvedWorks(canonical);
  validateSpecialThemes();

  validateSeason('winter', WINTER_DAYS);
  validateSeason('summer', SUMMER_DAYS);
  validateSeasonDifference(WINTER_DAYS, SUMMER_DAYS);

  validateLogistics('winter', WINTER_LOGISTICS);
  validateLogistics('summer', SUMMER_LOGISTICS);

  heading('校验完成');

  console.log(
    `[通过] ${assertionCount} 项断言全部成立，已扫描 ${scannedFileCount} 个源码文件`,
  );

  console.log(
    `[通过] 共核验 ${WINTER_DAYS.length + SUMMER_DAYS.length} 天行程、${pois.length} 个 POI 和 ${canonical.size} 部作品`,
  );
}

try {
  main();
} catch (error: unknown) {
  console.error(
    '\n[失败]',
    error instanceof Error ? error.stack ?? error.message : String(error),
  );

  process.exit(1);
}
