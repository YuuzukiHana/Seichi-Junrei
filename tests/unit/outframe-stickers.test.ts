// @vitest-environment node

import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import {
  rankStickerGroupsForSpot,
  resolveStickerAssetUrl,
  searchStickerItems,
} from '../../src/utils/stickerCatalog';

import * as colorPresets from '../../src/utils/outframeColorPresets';

import {
  OUTFRAME_DEFAULT_MAX_PIXELS,
  OUTFRAME_PREVIEW_LONG_EDGE,
  computeCanvasDimensions,
  computeFrameLayout,
  createDefaultOutFrameCompositionState,
  renderOutOfFrameComposition,
  type OutFrameAspectRatio,
  type OutFrameCompositionState,
  type OutFrameDimensions,
  type OutFrameQuality,
  type OutFrameRect,
  type OutFrameStyle,
} from '../../src/utils/outframeCompositor';

// 目录接口按 groups、items 数组接入。调色辅助函数按模块公开名称绑定。
// 随题只提供了合成器源码，本轮未在本机执行 TypeScript 编译或 Vitest。

const MANIFEST_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../public/stickers/manifest.json',
);

const STICKER_ROOT = dirname(MANIFEST_PATH);
const MINIMUM_GROUPS = 89;
const MINIMUM_ENTRIES = 1500;
const WEBP_SAMPLE_COUNT = 20;

// 两种规格以完全相同的唯一 hash 集合计算平均字节数。
const MAXIMUM_THUMB_RATIO = 0.5;

const KAMITSUBAKI = 'kamitsubaki-studio';
const ALBEMUTH = 'albemuth-sinsekai';
const GENERAL = 'general';

const UJI_WORK_IDS = [
  'hibike-euphonium',
  'liz-bluebird',
];

type StickerVariant = 'thumb' | 'full';

type DataRow = Record<string, unknown>;

interface ManifestStatistics {
  totalEntries: number;
  uniqueAssets: number;
  dedupSavedBytes: number;
}

interface DiskManifest extends ManifestStatistics {
  version: number;
  groups: Parameters<typeof rankStickerGroupsForSpot>[0];
  items: Parameters<typeof searchStickerItems>[0];
  stats?: ManifestStatistics;
}

interface WorkIndex {
  group: DataRow;
  entries: DataRow[];
  hashes: Set<string>;
}

interface CatalogIndex {
  manifest: DiskManifest;
  statistics: ManifestStatistics;
  groups: DataRow[];
  items: DataRow[];
  works: Map<string, WorkIndex>;
  owners: Map<string, Set<string>>;
}

function asRow(value: unknown, location: string): DataRow {
  if (
    value === null ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) {
    throw new TypeError(`${location} 必须是非空对象`);
  }

  return value as DataRow;
}

function asRows(value: unknown, location: string): DataRow[] {
  if (!Array.isArray(value)) {
    throw new TypeError(`${location} 必须是数组`);
  }

  return value.map((entry: unknown, index: number) =>
    asRow(entry, `${location}[${index}]`),
  );
}

function requiredText(value: unknown, location: string): string {
  if (
    typeof value !== 'string' ||
    value.trim().length === 0 ||
    value.trim() !== value
  ) {
    throw new TypeError(`${location} 必须是无首尾空白的非空字符串`);
  }

  return value;
}

function groupWorkId(value: unknown): string {
  const group = asRow(value, '贴图分组');

  return requiredText(
    group['workId'] ?? group['id'] ?? group['groupId'],
    '分组 workId',
  );
}

function itemWorkId(value: unknown): string {
  const item = asRow(value, '贴图条目');

  return requiredText(
    item['workId'] ?? item['groupId'],
    '条目 workId',
  );
}

function itemHash(value: unknown): string {
  const item = asRow(value, '贴图条目');
  const hash = requiredText(item['hash'], '条目 hash');

  if (!/^[a-zA-Z0-9_-]+$/.test(hash)) {
    throw new Error(`贴图 hash 含有非法文件名字符 ${hash}`);
  }

  return hash;
}

function assetFile(hash: string, variant: StickerVariant): string {
  return join(STICKER_ROOT, variant, `${hash}.webp`);
}

function requireWork(index: CatalogIndex, workId: string): WorkIndex {
  const work = index.works.get(workId);

  if (!work) {
    throw new Error(`manifest.json 缺少作品分组 ${workId}`);
  }

  return work;
}

function readCatalogIndex(): CatalogIndex {
  expect(existsSync(MANIFEST_PATH), MANIFEST_PATH).toBe(true);

  const manifestStat = statSync(MANIFEST_PATH);

  expect(manifestStat.isFile(), MANIFEST_PATH).toBe(true);
  expect(manifestStat.size, MANIFEST_PATH).toBeGreaterThan(0);

  const source = readFileSync(MANIFEST_PATH, 'utf8')
    .replace(/^\uFEFF/, '');

  const manifest: DiskManifest = JSON.parse(source);

  asRow(manifest, 'manifest.json');

  const groups = asRows(manifest.groups, 'manifest.groups');
  const items = asRows(manifest.items, 'manifest.items');
  const statistics = manifest.stats ?? manifest;

  const works = new Map<string, WorkIndex>();
  const owners = new Map<string, Set<string>>();

  for (const group of groups) {
    const workId = groupWorkId(group);

    if (works.has(workId)) {
      throw new Error(`manifest.groups 中存在重复作品 ${workId}`);
    }

    works.set(workId, {
      group,
      entries: [],
      hashes: new Set<string>(),
    });
  }

  for (const item of items) {
    const workId = itemWorkId(item);
    const hash = itemHash(item);
    const work = works.get(workId);

    if (!work) {
      throw new Error(
        `条目 ${hash} 指向不存在的作品分组 ${workId}`,
      );
    }

    work.entries.push(item);
    work.hashes.add(hash);

    const existingOwners = owners.get(hash);

    if (existingOwners) {
      existingOwners.add(workId);
    } else {
      owners.set(hash, new Set([workId]));
    }
  }

  return {
    manifest,
    statistics,
    groups,
    items,
    works,
    owners,
  };
}

function assertAssetSize(
  hash: string,
  variant: StickerVariant,
): number {
  const filename = assetFile(hash, variant);
  const info = statSync(filename);

  expect(info.isFile(), `${filename} 必须是普通文件`).toBe(true);
  expect(info.size, `${filename} 文件为空`).toBeGreaterThan(0);

  return info.size;
}

interface WebPInspection {
  width: number;
  height: number;
  extendedAlpha: boolean;
  losslessAlpha: boolean;
}

function inspectTransparentWebP(filename: string): WebPInspection {
  const bytes = readFileSync(filename);

  expect(bytes.length, filename).toBeGreaterThanOrEqual(20);
  expect(bytes.toString('ascii', 0, 4), filename).toBe('RIFF');
  expect(bytes.toString('ascii', 8, 12), filename).toBe('WEBP');

  const declaredLength = bytes.readUInt32LE(4) + 8;

  expect(
    declaredLength,
    `${filename} 的 RIFF 长度与实际文件长度不一致`,
  ).toBe(bytes.length);

  let offset = 12;
  let extendedAlpha = false;
  let losslessAlpha = false;
  let alphaChunk = false;
  let lossyImage = false;
  let losslessImage = false;
  let extendedWidth = 0;
  let extendedHeight = 0;
  let width = 0;
  let height = 0;

  while (offset < declaredLength) {
    expect(
      offset + 8,
      `${filename} 在偏移 ${offset} 处缺少完整分块头`,
    ).toBeLessThanOrEqual(declaredLength);

    const fourCC = bytes.toString('ascii', offset, offset + 4);
    const chunkSize = bytes.readUInt32LE(offset + 4);
    const start = offset + 8;
    const end = start + chunkSize;
    const paddedEnd = end + (chunkSize & 1);

    expect(
      paddedEnd,
      `${filename} 的 ${fourCC} 分块越过 RIFF 边界`,
    ).toBeLessThanOrEqual(declaredLength);

    switch (fourCC) {
      case 'VP8X': {
        expect(offset, filename).toBe(12);
        expect(chunkSize, filename).toBe(10);

        const flags = bytes.readUInt8(start);

        extendedAlpha = (flags & 0x10) !== 0;
        extendedWidth = bytes.readUIntLE(start + 4, 3) + 1;
        extendedHeight = bytes.readUIntLE(start + 7, 3) + 1;

        expect(extendedWidth, filename).toBeGreaterThan(0);
        expect(extendedHeight, filename).toBeGreaterThan(0);
        break;
      }

      case 'ALPH': {
        expect(chunkSize, filename).toBeGreaterThan(0);
        expect(alphaChunk, `${filename} 含有重复 ALPH 分块`).toBe(false);
        expect(lossyImage, `${filename} 的 ALPH 分块顺序错误`).toBe(false);

        alphaChunk = true;
        break;
      }

      case 'VP8 ': {
        expect(chunkSize, filename).toBeGreaterThanOrEqual(10);

        expect(
          bytes.readUIntBE(start + 3, 3),
          `${filename} 的 VP8 关键帧签名错误`,
        ).toBe(0x9d012a);

        expect(lossyImage || losslessImage, filename).toBe(false);

        width = bytes.readUInt16LE(start + 6) & 0x3fff;
        height = bytes.readUInt16LE(start + 8) & 0x3fff;
        lossyImage = true;
        break;
      }

      case 'VP8L': {
        expect(chunkSize, filename).toBeGreaterThan(5);

        expect(
          bytes.readUInt8(start),
          `${filename} 的 VP8L 签名错误`,
        ).toBe(0x2f);

        expect(lossyImage || losslessImage, filename).toBe(false);

        const packed = bytes.readUInt32LE(start + 1);

        width = (packed & 0x3fff) + 1;
        height = ((packed >>> 14) & 0x3fff) + 1;

        // VP8L 的第 28 位表示使用 Alpha，第 29–31 位表示版本。
        losslessAlpha = (packed & 0x10000000) !== 0;

        expect(packed >>> 29, `${filename} 的 VP8L 版本错误`).toBe(0);

        losslessImage = true;
        break;
      }
    }

    offset = paddedEnd;
  }

  expect(offset, filename).toBe(declaredLength);

  expect(
    lossyImage || losslessImage,
    `${filename} 缺少有效静态图像数据`,
  ).toBe(true);

  expect(width, filename).toBeGreaterThan(0);
  expect(height, filename).toBeGreaterThan(0);

  if (extendedWidth !== 0 || extendedHeight !== 0) {
    expect(width, `${filename} 的画布宽度不一致`).toBe(extendedWidth);
    expect(height, `${filename} 的画布高度不一致`).toBe(extendedHeight);
  }

  expect(
    extendedAlpha || losslessAlpha,
    `${filename} 未声明 VP8X 或 VP8L Alpha 通道`,
  ).toBe(true);

  if (lossyImage) {
    expect(
      extendedAlpha && alphaChunk,
      `${filename} 的有损图像缺少 Alpha 标志或 ALPH 数据`,
    ).toBe(true);
  }

  return {
    width,
    height,
    extendedAlpha,
    losslessAlpha,
  };
}

interface WebPSample {
  workId: string;
  hash: string;
}

function selectWebPSamples(index: CatalogIndex): WebPSample[] {
  const usedHashes = new Set<string>();
  const candidates: WebPSample[] = [];

  const workIds = [...index.works.keys()]
    .filter((workId) => workId !== GENERAL)
    .sort();

  for (const workId of workIds) {
    const work = requireWork(index, workId);

    const hash = [...work.hashes]
      .sort()
      .find((candidate) => !usedHashes.has(candidate));

    if (hash !== undefined) {
      candidates.push({ workId, hash });
      usedHashes.add(hash);
    }
  }

  expect(
    candidates.length,
    '需要至少 20 个拥有不同素材的作品分组',
  ).toBeGreaterThanOrEqual(WEBP_SAMPLE_COUNT);

  // 从按作品 ID 排序的全集等距取样，取样过程不读取图像内容。
  const samples = Array.from(
    { length: WEBP_SAMPLE_COUNT },
    (_, indexInSample) => {
      const position = Math.floor(
        (indexInSample * candidates.length) / WEBP_SAMPLE_COUNT,
      );

      return candidates[position]!;
    },
  );

  expect(new Set(samples.map((sample) => sample.workId)).size)
    .toBe(WEBP_SAMPLE_COUNT);

  expect(new Set(samples.map((sample) => sample.hash)).size)
    .toBe(WEBP_SAMPLE_COUNT);

  return samples;
}

describe('圣地巡礼贴图库 · 本地离线素材与双向索引', () => {
  let catalog: CatalogIndex;

  beforeAll(() => {
    catalog = readCatalogIndex();
  }, 60_000);

  it('manifest.json 为版本 1，包含全部作品分组和通用贴图', () => {
    const { manifest, groups, items, works, statistics } = catalog;

    expect(manifest.version).toBe(1);
    expect(groups.length).toBeGreaterThanOrEqual(MINIMUM_GROUPS);
    expect(works.size).toBe(groups.length);
    expect(works.has(GENERAL)).toBe(true);
    expect(works.size - 1).toBeGreaterThanOrEqual(88);

    expect(
      groups.filter((group) => groupWorkId(group) === GENERAL),
    ).toHaveLength(1);

    expect(Number.isSafeInteger(statistics.totalEntries)).toBe(true);
    expect(statistics.totalEntries).toBeGreaterThanOrEqual(MINIMUM_ENTRIES);
    expect(items.length).toBe(statistics.totalEntries);

    expect(requireWork(catalog, GENERAL).entries.length)
      .toBeGreaterThan(0);
  });

  it('所有作品均有真实条目，分组声明数量、条目 ID 和内容索引一致', () => {
    let indexedEntries = 0;

    for (const [workId, work] of catalog.works) {
      const { group, entries, hashes } = work;

      expect(entries.length, `${workId} 缺少贴图条目`).toBeGreaterThan(0);
      expect(hashes.size, `${workId} 缺少内容 hash`).toBeGreaterThan(0);
      expect(hashes.size, workId).toBeLessThanOrEqual(entries.length);

      for (const field of ['count', 'itemCount', 'entryCount']) {
        if (field in group) {
          expect(
            group[field],
            `${workId} 的 ${field} 与实际条目数量不一致`,
          ).toBe(entries.length);
        }
      }

      const itemIds = group['itemIds'];

      if (Array.isArray(itemIds)) {
        const declaredIds = itemIds.map((id: unknown) =>
          requiredText(id, `${workId}.itemIds`),
        );

        const actualIds = entries.map((entry) =>
          requiredText(entry['id'], `${workId}.items.id`),
        );

        expect(declaredIds.sort(), `${workId} 条目 ID 索引缺失`)
          .toEqual(actualIds.sort());
      }

      for (const entry of entries) {
        const hash = itemHash(entry);

        expect(itemWorkId(entry), hash).toBe(workId);
        expect(hashes.has(hash), `${workId}/${hash}`).toBe(true);

        expect(
          catalog.owners.get(hash)?.has(workId),
          `${hash} 反向索引缺少 ${workId}`,
        ).toBe(true);
      }

      indexedEntries += entries.length;
    }

    expect(indexedEntries).toBe(catalog.statistics.totalEntries);

    for (const [hash, workIds] of catalog.owners) {
      expect(workIds.size, hash).toBeGreaterThan(0);

      for (const workId of workIds) {
        expect(
          requireWork(catalog, workId).hashes.has(hash),
          `${workId} 正向索引缺少 ${hash}`,
        ).toBe(true);
      }
    }
  }, 60_000);

  it('唯一内容数量与实际 hash 基数严格一致，去重统计准确', () => {
    const { totalEntries, uniqueAssets, dedupSavedBytes } =
      catalog.statistics;

    const actualHashes = new Set(catalog.items.map(itemHash));

    expect(Number.isSafeInteger(uniqueAssets)).toBe(true);
    expect(uniqueAssets).toBeGreaterThan(0);
    expect(uniqueAssets).toBeLessThanOrEqual(totalEntries);
    expect(uniqueAssets).toBe(actualHashes.size);
    expect(uniqueAssets).toBe(catalog.owners.size);

    expect(Number.isSafeInteger(dedupSavedBytes)).toBe(true);
    expect(dedupSavedBytes).toBeGreaterThanOrEqual(0);
    if (totalEntries > uniqueAssets) {
      expect(dedupSavedBytes).toBeGreaterThan(0);
    }
  });

  it('84 神椿与 89 Albemuth 均保留独立素材，且共享 hash（如有）双向索引一致', () => {
    const kamitsubaki = requireWork(catalog, KAMITSUBAKI);
    const albemuth = requireWork(catalog, ALBEMUTH);

    const shared = [...kamitsubaki.hashes].filter(
      (hash) => albemuth.hashes.has(hash),
    );

    const kamitsubakiOnly = [...kamitsubaki.hashes].filter(
      (hash) => !albemuth.hashes.has(hash),
    );

    const albemuthOnly = [...albemuth.hashes].filter(
      (hash) => !kamitsubaki.hashes.has(hash),
    );

    expect(kamitsubakiOnly.length).toBeGreaterThan(0);
    expect(albemuthOnly.length).toBeGreaterThan(0);

    expect(kamitsubaki.hashes.size)
      .toBe(shared.length + kamitsubakiOnly.length);

    expect(albemuth.hashes.size)
      .toBe(shared.length + albemuthOnly.length);

    expect(kamitsubaki.entries.length)
      .toBeGreaterThanOrEqual(kamitsubaki.hashes.size);

    expect(albemuth.entries.length)
      .toBeGreaterThanOrEqual(albemuth.hashes.size);

    const reverseShared = [...catalog.owners]
      .filter(
        ([, owners]) =>
          owners.has(KAMITSUBAKI) && owners.has(ALBEMUTH),
      )
      .map(([hash]) => hash);

    expect(reverseShared.sort()).toEqual([...shared].sort());

    for (const hash of shared) {
      const owners = catalog.owners.get(hash);

      expect(owners?.has(KAMITSUBAKI), hash).toBe(true);
      expect(owners?.has(ALBEMUTH), hash).toBe(true);

      expect(
        kamitsubaki.entries.some(
          (entry) =>
            itemHash(entry) === hash &&
            itemWorkId(entry) === KAMITSUBAKI,
        ),
        `${hash} 的神椿条目丢失`,
      ).toBe(true);

      expect(
        albemuth.entries.some(
          (entry) =>
            itemHash(entry) === hash &&
            itemWorkId(entry) === ALBEMUTH,
        ),
        `${hash} 的 Albemuth 条目丢失`,
      ).toBe(true);
    }

    for (const hash of kamitsubakiOnly) {
      expect(catalog.owners.get(hash)?.has(KAMITSUBAKI), hash).toBe(true);
      expect(catalog.owners.get(hash)?.has(ALBEMUTH), hash).toBe(false);
    }

    for (const hash of albemuthOnly) {
      expect(catalog.owners.get(hash)?.has(ALBEMUTH), hash).toBe(true);
      expect(catalog.owners.get(hash)?.has(KAMITSUBAKI), hash).toBe(false);
    }
  });

  it('逐个唯一 hash 核验 thumb/full 文件配对、非空及平均体积差异', () => {
    let thumbBytes = 0;
    let fullBytes = 0;
    let checkedPairs = 0;

    for (const hash of catalog.owners.keys()) {
      thumbBytes += assertAssetSize(hash, 'thumb');
      fullBytes += assertAssetSize(hash, 'full');
      checkedPairs += 1;
    }

    expect(checkedPairs).toBe(catalog.statistics.uniqueAssets);
    expect(checkedPairs).toBeGreaterThan(0);

    const averageThumbBytes = thumbBytes / checkedPairs;
    const averageFullBytes = fullBytes / checkedPairs;

    expect(Number.isFinite(averageThumbBytes)).toBe(true);
    expect(Number.isFinite(averageFullBytes)).toBe(true);
    expect(averageThumbBytes).toBeGreaterThan(0);
    expect(averageFullBytes).toBeGreaterThan(0);

    expect(
      averageThumbBytes,
      `thumb 均值 ${averageThumbBytes.toFixed(2)} B，` +
        `full 均值 ${averageFullBytes.toFixed(2)} B`,
    ).toBeLessThan(averageFullBytes * MAXIMUM_THUMB_RATIO);
  }, 180_000);

  it('跨 20 部不同作品检查 40 个 WebP 文件的 RIFF 结构和 Alpha 特征', () => {
    const samples = selectWebPSamples(catalog);

    let inspectedFiles = 0;

    for (const { workId, hash } of samples) {
      expect(workId).not.toBe(GENERAL);
      expect(requireWork(catalog, workId).hashes.has(hash)).toBe(true);

      const thumb = inspectTransparentWebP(assetFile(hash, 'thumb'));
      const full = inspectTransparentWebP(assetFile(hash, 'full'));

      expect(
        thumb.extendedAlpha || thumb.losslessAlpha,
        `${workId}/${hash} 的 thumb 缺少透明通道`,
      ).toBe(true);

      expect(
        full.extendedAlpha || full.losslessAlpha,
        `${workId}/${hash} 的 full 缺少透明通道`,
      ).toBe(true);

      expect(thumb.width, `${workId}/${hash} 的 thumb 宽度异常`)
        .toBeLessThanOrEqual(full.width);

      expect(thumb.height, `${workId}/${hash} 的 thumb 高度异常`)
        .toBeLessThanOrEqual(full.height);

      inspectedFiles += 2;
    }

    expect(inspectedFiles).toBe(WEBP_SAMPLE_COUNT * 2);
  }, 60_000);

  describe('stickerCatalog · 离线路径解析', () => {
    for (const base of ['/Seichi-Junrei/', './'] as const) {
      for (const variant of ['thumb', 'full'] as const) {
        it(`${base} 正确解析 ${variant} 本地资源且不引入外链`, () => {
          const [hash] = catalog.owners.keys();

          if (hash === undefined) {
            throw new Error('贴图库没有可解析的真实 hash');
          }

          const relativePath = `stickers/${variant}/${hash}.webp`;
          const resolvedUrl = resolveStickerAssetUrl(relativePath, base);

          expect(resolvedUrl).toBe(`${base}${relativePath}`);
          expect(resolvedUrl).not.toContain('//');
          expect(resolvedUrl).not.toContain('\\');
          expect(resolvedUrl).not.toContain('/public/');
          expect(resolvedUrl).not.toMatch(/^[a-z][a-z0-9+.-]*:/i);
          expect(resolvedUrl).not.toMatch(/[?#]/);
          expect(resolvedUrl).not.toContain('../');

          expect(statSync(assetFile(hash, variant)).isFile()).toBe(true);
        });
      }
    }
  });

  describe('stickerCatalog · 地点关联番剧置顶', () => {
    const spots = [
      {
        name: '宇治桥・吹响吧！上低音号',
        pinnedWorkIds: ['hibike-euphonium'],
      },
      {
        name: '宇治桥・莉兹与青鸟',
        pinnedWorkIds: ['liz-bluebird'],
      },
      {
        name: '宇治桥・双番关联',
        pinnedWorkIds: [...UJI_WORK_IDS],
      },
      {
        name: '下北泽・孤独摇滚',
        pinnedWorkIds: ['bocchi-the-rock'],
      },
      {
        name: '涩谷塔店・神椿',
        pinnedWorkIds: [KAMITSUBAKI],
      },
      {
        name: '涩谷・Albemuth',
        pinnedWorkIds: [ALBEMUTH],
      },
    ];

    for (const { name, pinnedWorkIds } of spots) {
      it(`${name} 仅置顶关联作品并完整保留其余分组`, () => {
        const originalIds = catalog.groups.map(groupWorkId);
        const requested = new Set(pinnedWorkIds);

        for (const workId of requested) {
          expect(catalog.works.has(workId), workId).toBe(true);
        }

        const ranked = rankStickerGroupsForSpot(
          catalog.manifest.groups,
          [...pinnedWorkIds],
        );

        const pinned = ranked.pinned.map(groupWorkId);
        const others = ranked.others.map(groupWorkId);
        const combined = [...pinned, ...others];

        const expectedOthers = originalIds.filter(
          (workId) => !requested.has(workId),
        );

        expect(pinned).toHaveLength(requested.size);
        expect([...pinned].sort()).toEqual([...requested].sort());

        expect(others).toHaveLength(originalIds.length - requested.size);

        if (requested.size === 1) {
          expect(others.length).toBeGreaterThanOrEqual(88);
          expect(combined[0]).toBe(pinnedWorkIds[0]);
        }

        expect([...others].sort()).toEqual([...expectedOthers].sort());
        expect(others).toContain(GENERAL);

        expect(others.every((workId) => !requested.has(workId)))
          .toBe(true);

        expect(combined).toHaveLength(originalIds.length);
        expect(new Set(combined).size).toBe(originalIds.length);
        expect([...combined].sort()).toEqual([...originalIds].sort());

        expect(
          asRows(catalog.manifest.groups, 'manifest.groups')
            .map(groupWorkId),
        ).toEqual(originalIds);
      });
    }

    it('没有关联作品时保持完整的可浏览贴图库', () => {
      const ranked = rankStickerGroupsForSpot(
        catalog.manifest.groups,
        [],
      );

      expect(ranked.pinned).toHaveLength(0);
      expect(ranked.others).toHaveLength(catalog.groups.length);

      expect(ranked.others.map(groupWorkId).sort())
        .toEqual(catalog.groups.map(groupWorkId).sort());
    });

    it('重复和未知作品 ID 不会制造重复分组或吞掉其他作品', () => {
      const ranked = rankStickerGroupsForSpot(
        catalog.manifest.groups,
        [
          'bocchi-the-rock',
          'bocchi-the-rock',
          'seichi-nonexistent-work-2027',
        ],
      );

      const pinned = ranked.pinned.map(groupWorkId);
      const others = ranked.others.map(groupWorkId);

      expect(pinned).toEqual(['bocchi-the-rock']);
      expect(others).not.toContain('bocchi-the-rock');
      expect(others).not.toContain('seichi-nonexistent-work-2027');

      expect([...pinned, ...others].sort())
        .toEqual(catalog.groups.map(groupWorkId).sort());
    });
  });

  describe('stickerCatalog · 宇治双番置顶后的跨番搜索', () => {
    const searchCases = [
      {
        query: '花谱',
        workPattern: /^kamitsubaki-studio$/,
        contentPattern: /花[谱譜]|(?:^|[^a-z])kaf(?:[^a-z]|$)|かふ/i,
      },
      {
        query: '高松灯',
        workPattern: /^(?!general$).+$/,
        contentPattern: /高松[\s_-]*[灯燈]|tomori|たかまつ[\s_-]*ともり/i,
      },
      {
        query: '夜鹿',
        workPattern: /^(?!general$).+$/,
        contentPattern: /夜鹿|ヨルシカ|yorushika/i,
      },
      {
        query: '三色团子',
        workPattern: /^general$/,
        contentPattern: /三色[\s_-]*[团團団]子|san[\s_-]*shoku[\s_-]*dango/i,
      },
    ];

    for (const { query, workPattern, contentPattern } of searchCases) {
      it(`搜索“${query}”命中真实非置顶素材且可读取对应高清图`, () => {
        const ranked = rankStickerGroupsForSpot(
          catalog.manifest.groups,
          [...UJI_WORK_IDS],
        );

        const pinnedIds = new Set(ranked.pinned.map(groupWorkId));
        const otherIds = new Set(ranked.others.map(groupWorkId));

        expect([...pinnedIds].sort()).toEqual([...UJI_WORK_IDS].sort());
        expect(otherIds.has(GENERAL)).toBe(true);

        const results = asRows(
          searchStickerItems(catalog.manifest.items, query),
          `searchStickerItems(${query})`,
        );

        expect(results.length, `未命中 ${query}`).toBeGreaterThan(0);

        expect(
          results.length,
          `搜索 ${query} 时返回未经筛选的全量贴图库`,
        ).toBeLessThan(catalog.items.length);

        for (const result of results) {
          const workId = itemWorkId(result);
          const hash = itemHash(result);

          expect(
            catalog.owners.get(hash)?.has(workId),
            `搜索结果包含不存在的素材 ${workId}/${hash}`,
          ).toBe(true);
        }

        const matched = results.filter((result) => {
          const workId = itemWorkId(result);
          const hash = itemHash(result);

          if (
            pinnedIds.has(workId) ||
            !otherIds.has(workId) ||
            !workPattern.test(workId)
          ) {
            return false;
          }

          const work = requireWork(catalog, workId);

          return work.entries.some(
            (entry) =>
              itemHash(entry) === hash &&
              contentPattern.test(JSON.stringify(entry)),
          );
        });

        expect(
          matched.length,
          `搜索 ${query} 未命中名称和作品归属均正确的贴图`,
        ).toBeGreaterThan(0);

        const selected = matched[0]!;

        const selectedWork = itemWorkId(selected);
        const selectedHash = itemHash(selected);

        expect(pinnedIds.has(selectedWork)).toBe(false);
        expect(otherIds.has(selectedWork)).toBe(true);

        expect(assertAssetSize(selectedHash, 'thumb')).toBeGreaterThan(0);
        expect(assertAssetSize(selectedHash, 'full')).toBeGreaterThan(0);

        const fullPath = `stickers/full/${selectedHash}.webp`;

        expect(resolveStickerAssetUrl(fullPath, './'))
          .toBe(`./${fullPath}`);

        expect(resolveStickerAssetUrl(fullPath, '/Seichi-Junrei/'))
          .toBe(`/Seichi-Junrei/${fullPath}`);
      });
    }

    it('不存在的完整检索词不会误返回置顶素材或全量条目', () => {
      const impossibleQuery = '不存在的巡礼贴图qzxv937462851';

      expect(
        searchStickerItems(catalog.manifest.items, impossibleQuery),
      ).toHaveLength(0);
    });

    it('无专属分类（如 suzuran）及多作品部分匹配地点可正常回退并置顶有效分类', () => {
      const suzuranOnly = rankStickerGroupsForSpot(
        catalog.manifest.groups,
        ['suzuran'],
      );
      expect(suzuranOnly.pinned).toHaveLength(0);
      expect(suzuranOnly.others.some((g) => g.workId === GENERAL)).toBe(true);
      expect(suzuranOnly.ordered.length).toBe(catalog.manifest.groups.length);

      const mixed = rankStickerGroupsForSpot(
        catalog.manifest.groups,
        ['suzuran', 'hibike-euphonium'],
      );
      expect(mixed.pinned.map((g) => g.workId)).toEqual(['hibike-euphonium']);
      expect(mixed.ordered[0]?.workId).toBe('hibike-euphonium');
      expect(mixed.others.some((g) => g.workId === GENERAL)).toBe(true);
    });
  });
});

interface ColorValues {
  brightness: number;
  contrast: number;
  saturation: number;
}

const NEUTRAL_COLOR: Readonly<ColorValues> = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
};

type ColorOperation = (input: ColorValues) => unknown;

// 只绑定模块实际导出的函数。缺失或存在歧义时直接报告接口错误。
function colorOperation(
  purpose: string,
  patterns: readonly RegExp[],
): ColorOperation {
  const exports: Array<[string, unknown]> = Object.entries(colorPresets);

  for (const pattern of patterns) {
    const matches = exports.filter(
      ([name, value]) => typeof value === 'function' && pattern.test(name),
    );

    if (matches.length === 0) {
      continue;
    }

    if (matches.length !== 1) {
      throw new Error(
        `${purpose} 匹配到多个公开函数 ${matches
          .map(([name]) => name)
          .join(', ')}`,
      );
    }

    const operation = matches[0]![1];

    if (typeof operation !== 'function') {
      throw new TypeError(`${purpose} 导出不是函数`);
    }

    return (input: ColorValues): unknown => operation(input);
  }

  throw new Error(
    `outframeColorPresets 缺少${purpose}函数。现有导出 ${exports
      .map(([name]) => name)
      .join(', ')}`,
  );
}

function clampColorOperation(): ColorOperation {
  return colorOperation('调色限幅', [
    /^clampColorAdjust(?:ment)?s?$/i,
    /^clamp.*adjust.*$/i,
    /^normalizeColorAdjust(?:ment)?s?$/i,
    /^normalize.*adjust.*$/i,
    /^(?:clamp|normalize).*color.*$/i,
  ]);
}

function filterColorOperation(): ColorOperation {
  return colorOperation('Canvas 调色滤镜', [
    /^colorAdjustTo(?:Canvas|Css)?Filter$/i,
    /^buildColorAdjustFilter$/i,
    /^buildCanvasColorFilter$/i,
    /^toCanvasFilter$/i,
    /^toCssFilter$/i,
    /^(?:build|create|make|get|format|to|serialize).*filter(?:string|value|css)?$/i,
    /^.*(?:color|adjust).*to.*filter(?:string|value|css)?$/i,
  ]);
}

function resetColorOperation(): ColorOperation {
  return colorOperation('调色重置', [
    /^resetColorAdjust(?:ment)?s?$/i,
    /^reset.*adjust.*$/i,
    /^reset.*color.*$/i,
    /^createDefaultColorAdjust(?:ment)?s?$/i,
    /^(?:create|get|make)Default.*(?:color|adjust).*$/i,
  ]);
}

function runColorAdjustment(
  operation: ColorOperation,
  source: ColorValues,
): unknown {
  const editable = { ...source };
  const result = operation(editable);

  return result === undefined ? editable : result;
}

function makeAlphaRamp(): Uint8ClampedArray {
  const data = new Uint8ClampedArray(256 * 4);

  for (let alpha = 0; alpha <= 255; alpha += 1) {
    const offset = alpha * 4;

    data[offset] = 24 + (alpha % 31);
    data[offset + 1] = 96 + (alpha % 43);
    data[offset + 2] = 220 - (alpha % 29);
    data[offset + 3] = alpha;
  }

  return data;
}

function applyPixelAdjustment(
  source: Uint8ClampedArray,
  adjustment: ColorValues,
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(source);

  const imageData = {
    width: 16,
    height: 16,
    data,
    colorSpace: 'srgb' as const,
    pixelFormat: 'rgba-unorm8' as const,
  };

  const result: unknown = colorPresets.applyColorAdjustToImageData(
    imageData,
    { ...adjustment },
  );

  if (result === undefined) {
    return data;
  }

  if (result instanceof Uint8ClampedArray) {
    return result;
  }

  const resultData = asRow(result, '调色后的 ImageData')['data'];

  if (!(resultData instanceof Uint8ClampedArray)) {
    throw new TypeError('调色结果必须包含 Uint8ClampedArray 像素数据');
  }

  return resultData;
}

describe('outframeColorPresets · 简单调色与透明边缘', () => {
  const clampCases: Array<{
    name: string;
    input: ColorValues;
    expected: ColorValues;
  }> = [
    {
      name: '三个通道全部低于下界',
      input: { brightness: -500, contrast: -300, saturation: -50 },
      expected: { brightness: 50, contrast: 50, saturation: 0 },
    },
    {
      name: '三个通道全部高于上界',
      input: { brightness: 500, contrast: 800, saturation: 999 },
      expected: { brightness: 150, contrast: 150, saturation: 200 },
    },
    {
      name: '亮度下溢、对比度上溢、饱和度处于有效区间',
      input: { brightness: 49, contrast: 151, saturation: 87 },
      expected: { brightness: 50, contrast: 150, saturation: 87 },
    },
    {
      name: '亮度上溢、对比度下溢、饱和度上溢',
      input: { brightness: 151, contrast: 49, saturation: 201 },
      expected: { brightness: 150, contrast: 50, saturation: 200 },
    },
    {
      name: '下界值保持不变',
      input: { brightness: 50, contrast: 50, saturation: 0 },
      expected: { brightness: 50, contrast: 50, saturation: 0 },
    },
    {
      name: '上界值保持不变',
      input: { brightness: 150, contrast: 150, saturation: 200 },
      expected: { brightness: 150, contrast: 150, saturation: 200 },
    },
    {
      name: '有效区间内的独立参数不会串扰',
      input: { brightness: 113, contrast: 84, saturation: 167 },
      expected: { brightness: 113, contrast: 84, saturation: 167 },
    },
  ];

  for (const { name, input, expected } of clampCases) {
    it(`限幅正确处理${name}`, () => {
      const clamp = clampColorOperation();

      expect(runColorAdjustment(clamp, input)).toMatchObject(expected);

      expect(runColorAdjustment(clamp, expected))
        .toMatchObject(expected);
    });
  }

  it('100/100/100 返回 none，非默认参数生成实际亮度、对比度和饱和度滤镜', () => {
    const filter = filterColorOperation();

    expect(filter({ ...NEUTRAL_COLOR })).toBe('none');

    const active = filter({
      brightness: 125,
      contrast: 80,
      saturation: 145,
    });

    expect(typeof active).toBe('string');
    expect(active).not.toBe('none');
    expect(active).toMatch(/brightness\s*\(/i);
    expect(active).toMatch(/contrast\s*\(/i);
    expect(active).toMatch(/saturate\s*\(/i);

    if (typeof active !== 'string') {
      throw new TypeError('Canvas 滤镜必须返回字符串');
    }

    for (const [name, expected] of [
      ['brightness', 1.25],
      ['contrast', 0.8],
      ['saturate', 1.45],
    ] as const) {
      const match = new RegExp(
        `${name}\\s*\\(\\s*([0-9]+(?:\\.[0-9]+)?)\\s*(%?)\\s*\\)`,
        'i',
      ).exec(active);

      expect(match, `无法解析 ${name} 滤镜值`).not.toBeNull();

      const numeric = Number(match![1]);
      const ratio = match![2] === '%' ? numeric / 100 : numeric;

      expect(ratio, name).toBeCloseTo(expected, 6);
    }
  });

  it('重置恢复默认值，重复重置保持一致，重置后不再应用滤镜', () => {
    const reset = resetColorOperation();
    const filter = filterColorOperation();

    const adjusted = {
      brightness: 150,
      contrast: 50,
      saturation: 0,
    };

    const resetResult = runColorAdjustment(reset, adjusted);

    expect(resetResult).toMatchObject(NEUTRAL_COLOR);

    const values = asRow(resetResult, '重置后的调色参数');

    const restored: ColorValues = {
      brightness: Number(values['brightness']),
      contrast: Number(values['contrast']),
      saturation: Number(values['saturation']),
    };

    expect(restored).toEqual(NEUTRAL_COLOR);
    expect(filter(restored)).toBe('none');

    expect(runColorAdjustment(reset, restored))
      .toMatchObject(NEUTRAL_COLOR);
  });

  it('默认参数在像素回退路径中保持全部 RGBA 字节不变', () => {
    const source = makeAlphaRamp();
    const expected = new Uint8ClampedArray(source);

    const output = applyPixelAdjustment(source, { ...NEUTRAL_COLOR });

    expect(output.length).toBe(expected.length);
    expect(Array.from(output)).toEqual(Array.from(expected));
  });

  const pixelCases: Array<{
    name: string;
    settings: ColorValues;
  }> = [
    {
      name: '最低亮度',
      settings: { brightness: 50, contrast: 100, saturation: 100 },
    },
    {
      name: '最高亮度',
      settings: { brightness: 150, contrast: 100, saturation: 100 },
    },
    {
      name: '最高对比度',
      settings: { brightness: 100, contrast: 150, saturation: 100 },
    },
    {
      name: '完全去饱和',
      settings: { brightness: 100, contrast: 100, saturation: 0 },
    },
    {
      name: '最高饱和度',
      settings: { brightness: 100, contrast: 100, saturation: 200 },
    },
    {
      name: '综合色彩调整',
      settings: { brightness: 127, contrast: 63, saturation: 158 },
    },
  ];

  for (const { name, settings } of pixelCases) {
    it(`${name}逐像素保留全部 256 种 Alpha，并真实改变 RGB`, () => {
      const source = makeAlphaRamp();
      const before = new Uint8ClampedArray(source);

      const output = applyPixelAdjustment(source, settings);

      expect(output.length).toBe(before.length);

      let changedOpaquePixels = 0;
      let changedSemitransparentPixels = 0;

      for (let alpha = 0; alpha <= 255; alpha += 1) {
        const offset = alpha * 4;

        expect(
          output[offset + 3],
          `${name} 修改了第 ${alpha} 个像素的 Alpha`,
        ).toBe(before[offset + 3]);

        const rgbChanged =
          output[offset] !== before[offset] ||
          output[offset + 1] !== before[offset + 1] ||
          output[offset + 2] !== before[offset + 2];

        if (rgbChanged && alpha === 255) {
          changedOpaquePixels += 1;
        }

        if (rgbChanged && alpha > 0 && alpha < 255) {
          changedSemitransparentPixels += 1;
        }
      }

      expect(output[3]).toBe(0);
      expect(output[7]).toBe(1);
      expect(output[127 * 4 + 3]).toBe(127);
      expect(output[128 * 4 + 3]).toBe(128);
      expect(output[254 * 4 + 3]).toBe(254);
      expect(output[255 * 4 + 3]).toBe(255);

      expect(changedOpaquePixels).toBe(1);
      expect(changedSemitransparentPixels).toBeGreaterThan(0);
    });
  }

  it('饱和度为零时所有可见像素变成灰阶，透明度仍逐字节一致', () => {
    const source = makeAlphaRamp();

    const output = applyPixelAdjustment(source, {
      brightness: 100,
      contrast: 100,
      saturation: 0,
    });

    for (let alpha = 1; alpha <= 255; alpha += 1) {
      const offset = alpha * 4;

      const red = output[offset]!;
      const green = output[offset + 1]!;
      const blue = output[offset + 2]!;

      expect(Math.abs(red - green), `Alpha ${alpha} 的 R/G`)
        .toBeLessThanOrEqual(1);

      expect(Math.abs(green - blue), `Alpha ${alpha} 的 G/B`)
        .toBeLessThanOrEqual(1);

      expect(Math.abs(red - blue), `Alpha ${alpha} 的 R/B`)
        .toBeLessThanOrEqual(1);

      expect(output[offset + 3]).toBe(alpha);
    }

    expect(output[3]).toBe(0);
  });
});

interface AspectCase {
  ratio: OutFrameAspectRatio;
  previewWidth: number;
  previewHeight: number;
  ratioWidth: number;
  ratioHeight: number;
}

const ASPECT_CASES: readonly AspectCase[] = [
  {
    ratio: '3:4',
    previewWidth: 960,
    previewHeight: 1280,
    ratioWidth: 3,
    ratioHeight: 4,
  },
  {
    ratio: '4:5',
    previewWidth: 1024,
    previewHeight: 1280,
    ratioWidth: 4,
    ratioHeight: 5,
  },
  {
    ratio: '1:1',
    previewWidth: 1280,
    previewHeight: 1280,
    ratioWidth: 1,
    ratioHeight: 1,
  },
  {
    ratio: '9:16',
    previewWidth: 720,
    previewHeight: 1280,
    ratioWidth: 9,
    ratioHeight: 16,
  },
  {
    ratio: '16:9',
    previewWidth: 1280,
    previewHeight: 720,
    ratioWidth: 16,
    ratioHeight: 9,
  },
];

const FRAME_RADII: Record<OutFrameStyle, number> = {
  polaroid: 5,
  'film-35mm': 4,
  'gallery-mat': 2,
  'washi-ticket': 13,
  'minimal-line': 30,
};

const FRAME_STYLES: readonly OutFrameStyle[] = [
  'polaroid',
  'film-35mm',
  'gallery-mat',
  'washi-ticket',
  'minimal-line',
];

const QUALITY_CASES: ReadonlyArray<{
  quality: OutFrameQuality;
  multiplier: number;
}> = [
  { quality: 'preview', multiplier: 1 },
  { quality: 'hd-2x', multiplier: 2 },
  { quality: 'ultra-3x', multiplier: 3 },
];

const GEOMETRY_EPSILON = 1e-7;

function right(rect: OutFrameRect): number {
  return rect.x + rect.width;
}

function bottom(rect: OutFrameRect): number {
  return rect.y + rect.height;
}

function assertPositiveDimensions(
  dimensions: OutFrameDimensions,
  label: string,
): void {
  expect(Number.isSafeInteger(dimensions.width), label).toBe(true);
  expect(Number.isSafeInteger(dimensions.height), label).toBe(true);
  expect(dimensions.width, label).toBeGreaterThan(0);
  expect(dimensions.height, label).toBeGreaterThan(0);
}

function assertContainedRect(
  rect: OutFrameRect,
  container: OutFrameRect,
  label: string,
  allowEmpty = false,
): void {
  for (const field of ['x', 'y', 'width', 'height'] as const) {
    expect(Number.isFinite(rect[field]), `${label}.${field}`).toBe(true);

    expect(rect[field], `${label}.${field}`)
      .toBeGreaterThanOrEqual(0);
  }

  if (!allowEmpty) {
    expect(rect.width, `${label}.width`).toBeGreaterThan(0);
    expect(rect.height, `${label}.height`).toBeGreaterThan(0);
  }

  expect(rect.x, `${label} 左边界`)
    .toBeGreaterThanOrEqual(container.x - GEOMETRY_EPSILON);

  expect(rect.y, `${label} 上边界`)
    .toBeGreaterThanOrEqual(container.y - GEOMETRY_EPSILON);

  expect(right(rect), `${label} 右边界`)
    .toBeLessThanOrEqual(right(container) + GEOMETRY_EPSILON);

  expect(bottom(rect), `${label} 下边界`)
    .toBeLessThanOrEqual(bottom(container) + GEOMETRY_EPSILON);
}

function expectedFooterHeight(
  style: OutFrameStyle,
  outer: OutFrameRect,
  border: number,
): number {
  if (style === 'polaroid') {
    return Math.max(
      border * 2.15,
      Math.min(outer.width * 0.162, outer.height * 0.205),
    );
  }

  if (style === 'washi-ticket') {
    return Math.max(
      border,
      Math.min(outer.width * 0.12, outer.height * 0.18),
    );
  }

  return border;
}

describe('outframeCompositor · 默认构图与画布尺寸', () => {
  it('默认状态具有明确的画幅、遮挡方向、变换和预览参数', () => {
    const state = createDefaultOutFrameCompositionState();

    expect(state).toEqual({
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
      popoutEdges: {
        top: true,
        right: true,
        bottom: false,
        left: true,
      },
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
      colorGrade: {
        photo: { brightness: 100, contrast: 100, saturation: 100 },
        character: { brightness: 100, contrast: 100, saturation: 100 },
      },
      caption: {
        show: false,
        title: '',
        subtitle: '',
        workBadge: '',
        dateCoords: '',
      },
      brushMasks: [],
    });

    expect(OUTFRAME_PREVIEW_LONG_EDGE).toBe(1280);
    expect(OUTFRAME_DEFAULT_MAX_PIXELS).toBe(14_000_000);
  });

  it('不同默认状态不共享任何可编辑的嵌套对象和画笔数组', () => {
    const first = createDefaultOutFrameCompositionState();
    const second = createDefaultOutFrameCompositionState();
    const original = createDefaultOutFrameCompositionState();

    expect(first).not.toBe(second);
    expect(first).toEqual(second);

    for (const field of [
      'frameInset',
      'photoTransform',
      'characterTransform',
      'popoutEdges',
      'popoutShadow',
      'ambientMatch',
      'caption',
      'brushMasks',
    ] as const) {
      expect(first[field], field).not.toBe(second[field]);
    }

    first.frameInset.left = 0.25;
    first.photoTransform.scale = 4;
    first.characterTransform.opacity = 0.35;
    first.popoutEdges.bottom = true;
    first.popoutShadow.blur = 45;
    first.ambientMatch.preset = 'night-blue';
    first.caption.title = '宇治桥';

    first.brushMasks!.push({
      mode: 'keep-front',
      points: [{ x: 0.5, y: 0.2 }],
      radius: 0.05,
    });

    expect(second).toEqual(original);
    expect(createDefaultOutFrameCompositionState()).toEqual(original);
  });

  for (const aspect of ASPECT_CASES) {
    for (const { quality, multiplier } of QUALITY_CASES) {
      it(`${aspect.ratio} / ${quality} 保持整数比例与默认像素预算`, () => {
        const dimensions = computeCanvasDimensions(
          aspect.ratio,
          quality,
        );

        assertPositiveDimensions(dimensions, `${aspect.ratio}/${quality}`);

        const { width, height } = dimensions;

        expect(width * aspect.ratioHeight)
          .toBe(height * aspect.ratioWidth);

        expect(width * height)
          .toBeLessThanOrEqual(OUTFRAME_DEFAULT_MAX_PIXELS);

        if (aspect.ratio === '1:1' && quality === 'ultra-3x') {
          expect(dimensions).toEqual({
            width: 3741,
            height: 3741,
          });

          expect((width + 1) * (height + 1))
            .toBeGreaterThan(OUTFRAME_DEFAULT_MAX_PIXELS);
        } else {
          expect(dimensions).toEqual({
            width: aspect.previewWidth * multiplier,
            height: aspect.previewHeight * multiplier,
          });

          expect(Math.max(width, height)).toBe(1280 * multiplier);
        }
      });
    }

    it(`${aspect.ratio} 在极小及非整数预算下仍然生成合法画布`, () => {
      for (const budget of [0, -80, 1, 7, 51.9, 1024, 123_457]) {
        const dimensions = computeCanvasDimensions(
          aspect.ratio,
          'ultra-3x',
          budget,
        );

        assertPositiveDimensions(dimensions, `${aspect.ratio}/${budget}`);

        const effectiveBudget = Math.max(1, Math.floor(budget));

        expect(dimensions.width * dimensions.height)
          .toBeLessThanOrEqual(effectiveBudget);

        if (effectiveBudget === 1) {
          expect(dimensions).toEqual({ width: 1, height: 1 });
        }

        if (effectiveBudget >= aspect.ratioWidth * aspect.ratioHeight) {
          expect(dimensions.width * aspect.ratioHeight)
            .toBe(dimensions.height * aspect.ratioWidth);
        }
      }
    });

    it(`${aspect.ratio} 非有限预算回到默认预算`, () => {
      const standard = computeCanvasDimensions(
        aspect.ratio,
        'ultra-3x',
      );

      for (const budget of [Number.NaN, Infinity, -Infinity]) {
        expect(
          computeCanvasDimensions(aspect.ratio, 'ultra-3x', budget),
        ).toEqual(standard);
      }
    });
  }

  it('预算足够时正方形超高清输出恢复完整 3840 像素长边', () => {
    expect(
      computeCanvasDimensions('1:1', 'ultra-3x', 3840 * 3840),
    ).toEqual({
      width: 3840,
      height: 3840,
    });
  });
});

describe('outframeCompositor · 五种画幅与五种实体相框', () => {
  for (const aspect of ASPECT_CASES) {
    for (const style of FRAME_STYLES) {
      it(`${aspect.ratio} / ${style} 在预览、高清及超高清下均保持合法几何`, () => {
        const state = createDefaultOutFrameCompositionState();

        state.aspectRatio = aspect.ratio;
        state.frameStyle = style;

        const before = JSON.stringify(state);

        for (const { quality } of QUALITY_CASES) {
          const { width, height } = computeCanvasDimensions(
            state.aspectRatio,
            quality,
          );

          const canvas: OutFrameRect = {
            x: 0,
            y: 0,
            width,
            height,
          };

          const layout = computeFrameLayout(width, height, state);

          const {
            outerFrameRect: outer,
            innerRect: inner,
            footerRect: footer,
            popoutClipRect: clip,
            borderPx: border,
            innerRadius,
            outerRadius,
            splitY,
            unit,
          } = layout;

          assertContainedRect(outer, canvas, '外框');
          assertContainedRect(inner, outer, '照片内框');
          assertContainedRect(footer, outer, '题签底栏');
          assertContainedRect(clip, canvas, '越框前景');

          expect(unit).toBeCloseTo(Math.max(width, height) / 1280, 10);
          expect(unit).toBeGreaterThan(0);

          expect(outer.x).toBeCloseTo(width * 0.12, 8);
          expect(outer.y).toBeCloseTo(height * 0.14, 8);
          expect(outer.width).toBeCloseTo(width * 0.76, 8);
          expect(outer.height).toBeCloseTo(height * 0.76, 8);

          expect(right(outer)).toBeCloseTo(width * 0.88, 8);
          expect(bottom(outer)).toBeCloseTo(height * 0.9, 8);

          expect(Number.isFinite(border)).toBe(true);
          expect(border).toBeCloseTo(24 * unit, 8);
          expect(border).toBeGreaterThan(0);

          expect(border).toBeLessThanOrEqual(
            Math.min(outer.width, outer.height) * 0.22 +
              GEOMETRY_EPSILON,
          );

          expect(inner.x - outer.x).toBeCloseTo(border, 8);
          expect(inner.y - outer.y).toBeCloseTo(border, 8);
          expect(right(outer) - right(inner)).toBeCloseTo(border, 8);

          expect(inner.width).toBeCloseTo(outer.width - 2 * border, 8);

          expect(inner.height + border + footer.height)
            .toBeCloseTo(outer.height, 8);

          expect(footer.x).toBeCloseTo(inner.x, 8);
          expect(footer.y).toBeCloseTo(bottom(inner), 8);
          expect(footer.width).toBeCloseTo(inner.width, 8);
          expect(bottom(footer)).toBeCloseTo(bottom(outer), 8);

          expect(footer.height).toBeCloseTo(
            expectedFooterHeight(style, outer, border),
            8,
          );

          expect(footer.height)
            .toBeGreaterThanOrEqual(border - GEOMETRY_EPSILON);

          expect(footer.height)
            .toBeLessThanOrEqual(outer.height * 0.3 + GEOMETRY_EPSILON);

          expect(Number.isFinite(innerRadius)).toBe(true);
          expect(Number.isFinite(outerRadius)).toBe(true);

          expect(innerRadius).toBeCloseTo(6 * unit, 8);
          expect(outerRadius).toBeCloseTo(FRAME_RADII[style] * unit, 8);

          expect(innerRadius).toBeGreaterThanOrEqual(0);
          expect(outerRadius).toBeGreaterThanOrEqual(0);

          expect(innerRadius).toBeLessThanOrEqual(
            Math.min(inner.width, inner.height) / 2,
          );

          expect(outerRadius).toBeLessThanOrEqual(
            Math.min(outer.width, outer.height) / 2,
          );

          expect(Number.isFinite(splitY)).toBe(true);

          expect(splitY).toBeCloseTo(
            inner.y + inner.height * 0.72,
            8,
          );

          expect(splitY).toBeGreaterThan(inner.y);
          expect(splitY).toBeLessThan(bottom(inner));

          expect(layout.popoutEdges).toEqual({
            top: true,
            right: true,
            bottom: false,
            left: true,
          });

          expect(clip.x).toBe(0);
          expect(clip.y).toBe(0);
          expect(clip.width).toBe(width);
          expect(clip.height).toBeCloseTo(splitY, 8);

          expect(JSON.stringify(state)).toBe(before);
        }
      });
    }
  }

  it('默认 3:4 拍立得构图的关键坐标符合固定预览尺寸', () => {
    const state = createDefaultOutFrameCompositionState();
    const layout = computeFrameLayout(960, 1280, state);

    expect(layout.outerFrameRect.x).toBeCloseTo(115.2, 8);
    expect(layout.outerFrameRect.y).toBeCloseTo(179.2, 8);
    expect(layout.outerFrameRect.width).toBeCloseTo(729.6, 8);
    expect(layout.outerFrameRect.height).toBeCloseTo(972.8, 8);

    expect(layout.innerRect.x).toBeCloseTo(139.2, 8);
    expect(layout.innerRect.y).toBeCloseTo(203.2, 8);
    expect(layout.innerRect.width).toBeCloseTo(681.6, 8);
    expect(layout.innerRect.height).toBeCloseTo(830.6048, 8);

    expect(layout.footerRect.y).toBeCloseTo(1033.8048, 8);
    expect(layout.footerRect.height).toBeCloseTo(118.1952, 8);
    expect(bottom(layout.footerRect)).toBeCloseTo(1152, 8);
    expect(layout.splitY).toBeCloseTo(801.235456, 8);
  });

  it('题签开启时增加底栏空间且不破坏照片和外框的包含关系', () => {
    for (const style of FRAME_STYLES) {
      const state = createDefaultOutFrameCompositionState();

      state.frameStyle = style;

      const withoutCaption = computeFrameLayout(960, 1280, state);

      state.caption.show = true;
      state.caption.title = '宇治桥';
      state.caption.subtitle = '京都府宇治市';
      state.caption.workBadge = '吹响吧！上低音号';
      state.caption.dateCoords = '2027-01-15';

      const withCaption = computeFrameLayout(960, 1280, state);

      expect(withCaption.outerFrameRect)
        .toEqual(withoutCaption.outerFrameRect);

      expect(withCaption.footerRect.height)
        .toBeGreaterThanOrEqual(withoutCaption.footerRect.height);

      expect(withCaption.innerRect.height)
        .toBeLessThanOrEqual(withoutCaption.innerRect.height);

      if (style !== 'polaroid') {
        expect(withCaption.footerRect.height)
          .toBeGreaterThan(withoutCaption.footerRect.height);
      }

      assertContainedRect(
        withCaption.innerRect,
        withCaption.outerFrameRect,
        `${style} 题签内框`,
      );

      assertContainedRect(
        withCaption.footerRect,
        withCaption.outerFrameRect,
        `${style} 题签底栏`,
      );

      expect(bottom(withCaption.innerRect))
        .toBeCloseTo(withCaption.footerRect.y, 8);

      expect(bottom(withCaption.footerRect))
        .toBeCloseTo(bottom(withCaption.outerFrameRect), 8);
    }
  });

  it('极端留白、边框及圆角输入被限制到安全几何范围', () => {
    for (const style of FRAME_STYLES) {
      const state = createDefaultOutFrameCompositionState();

      state.frameStyle = style;
      state.frameInset = {
        top: -10,
        right: 12,
        bottom: Number.NaN,
        left: Infinity,
      };

      state.frameBorderPx = 100_000;
      state.frameRadiusPx = 100_000;
      state.occlusionSplitY = Number.NaN;

      const layout = computeFrameLayout(960, 1280, state);

      const outer = layout.outerFrameRect;
      const inner = layout.innerRect;

      expect(outer.x).toBeCloseTo(960 * 0.12, 8);
      expect(outer.y).toBeCloseTo(1280 * 0.06, 8);
      expect(right(outer)).toBeCloseTo(960 * 0.72, 8);
      expect(bottom(outer)).toBeCloseTo(1280 * 0.9, 8);

      expect(layout.borderPx).toBeCloseTo(
        Math.min(outer.width, outer.height) * 0.22,
        8,
      );

      expect(layout.innerRadius).toBeCloseTo(
        Math.min(inner.width, inner.height) / 2,
        8,
      );

      expect(layout.splitY)
        .toBeCloseTo(inner.y + inner.height * 0.72, 8);

      assertContainedRect(
        outer,
        { x: 0, y: 0, width: 960, height: 1280 },
        `${style} 极端输入外框`,
      );

      assertContainedRect(inner, outer, `${style} 极端输入内框`);

      assertContainedRect(
        layout.footerRect,
        outer,
        `${style} 极端输入底栏`,
      );

      expect(layout.outerRadius).toBeGreaterThanOrEqual(0);
      expect(layout.outerRadius).toBeLessThanOrEqual(
        Math.min(outer.width, outer.height) / 2,
      );
    }
  });

  it('负边框与负圆角归零，零高度底栏仍保持合法坐标', () => {
    const state = createDefaultOutFrameCompositionState();

    state.frameStyle = 'minimal-line';
    state.frameBorderPx = -999;
    state.frameRadiusPx = -999;

    const layout = computeFrameLayout(960, 1280, state);

    expect(layout.borderPx).toBe(0);
    expect(layout.innerRadius).toBe(0);
    expect(layout.outerRadius).toBe(0);
    expect(layout.footerRect.height).toBe(0);
    expect(layout.innerRect).toEqual(layout.outerFrameRect);

    assertContainedRect(
      layout.footerRect,
      layout.outerFrameRect,
      '零高度底栏',
      true,
    );
  });

  it('拒绝零、负数、无穷大及 NaN 画布尺寸', () => {
    const state = createDefaultOutFrameCompositionState();

    for (const invalid of [0, -1, Number.NaN, Infinity, -Infinity]) {
      expect(() => computeFrameLayout(invalid, 1280, state))
        .toThrow(RangeError);

      expect(() => computeFrameLayout(960, invalid, state))
        .toThrow(RangeError);
    }
  });
});

describe('outframeCompositor · 四方向越框与遮挡分界线', () => {
  const splitCases = [
    { requested: -2, expected: 0 },
    { requested: 0, expected: 0 },
    { requested: 0.25, expected: 0.25 },
    { requested: 0.72, expected: 0.72 },
    { requested: 1, expected: 1 },
    { requested: 3, expected: 1 },
    { requested: Number.NaN, expected: 0.72 },
    { requested: Infinity, expected: 0.72 },
  ];

  for (let bits = 0; bits < 16; bits += 1) {
    const edges = {
      top: (bits & 1) !== 0,
      right: (bits & 2) !== 0,
      bottom: (bits & 4) !== 0,
      left: (bits & 8) !== 0,
    };

    const edgeLabel = [
      `上${Number(edges.top)}`,
      `右${Number(edges.right)}`,
      `下${Number(edges.bottom)}`,
      `左${Number(edges.left)}`,
    ].join(' ');

    it(`${edgeLabel} 正确约束前景遮罩的四条边界`, () => {
      const state = createDefaultOutFrameCompositionState();

      state.popoutEdges = { ...edges };

      for (const { requested, expected } of splitCases) {
        state.occlusionSplitY = requested;

        const width = 960;
        const height = 1280;

        const layout = computeFrameLayout(width, height, state);
        const inner = layout.innerRect;
        const clip = layout.popoutClipRect;

        const expectedSplitY = inner.y + inner.height * expected;

        expect(layout.popoutEdges).toEqual(edges);
        expect(layout.popoutEdges).not.toBe(state.popoutEdges);

        expect(layout.splitY).toBeCloseTo(expectedSplitY, 8);
        expect(layout.splitY).toBeGreaterThanOrEqual(inner.y);
        expect(layout.splitY).toBeLessThanOrEqual(bottom(inner));

        expect(clip.x).toBeCloseTo(edges.left ? 0 : inner.x, 8);
        expect(clip.y).toBeCloseTo(edges.top ? 0 : inner.y, 8);

        expect(right(clip)).toBeCloseTo(
          edges.right ? width : right(inner),
          8,
        );

        expect(bottom(clip)).toBeCloseTo(
          edges.bottom ? height : expectedSplitY,
          8,
        );

        assertContainedRect(
          clip,
          { x: 0, y: 0, width, height },
          `${edgeLabel} 前景遮罩`,
          true,
        );

        if (!edges.top && !edges.bottom && expected === 0) {
          expect(clip.height).toBeCloseTo(0, 8);
        }

        if (edges.top && edges.right && edges.bottom && edges.left) {
          expect(clip).toEqual({
            x: 0,
            y: 0,
            width,
            height,
          });
        }
      }
    });
  }

  it('仅打开底边时，前景横向范围严格锁定在照片内框宽度', () => {
    const state = createDefaultOutFrameCompositionState();

    state.popoutEdges = {
      top: false,
      right: false,
      bottom: true,
      left: false,
    };

    state.occlusionSplitY = 0.35;

    const { innerRect, popoutClipRect, splitY } =
      computeFrameLayout(960, 1280, state);

    expect(popoutClipRect.x).toBeCloseTo(innerRect.x, 8);
    expect(popoutClipRect.y).toBeCloseTo(innerRect.y, 8);
    expect(popoutClipRect.width).toBeCloseTo(innerRect.width, 8);
    expect(bottom(popoutClipRect)).toBeCloseTo(1280, 8);
    expect(splitY).toBeCloseTo(innerRect.y + innerRect.height * 0.35, 8);
  });

  it('遮挡分界线从顶部到底部单调移动，底边关闭时绝不穿越题签', () => {
    const state = createDefaultOutFrameCompositionState();

    state.popoutEdges.bottom = false;

    let previousSplit = -1;

    for (let step = 0; step <= 100; step += 1) {
      state.occlusionSplitY = step / 100;

      const layout = computeFrameLayout(960, 1280, state);

      expect(layout.splitY).toBeGreaterThan(previousSplit);

      expect(bottom(layout.popoutClipRect))
        .toBeCloseTo(layout.splitY, 8);

      expect(layout.splitY)
        .toBeLessThanOrEqual(layout.footerRect.y + GEOMETRY_EPSILON);

      previousSplit = layout.splitY;
    }
  });
});

interface PaintCall {
  surface: object;
  method: string;
  args: unknown[];
  composite: unknown;
}

interface RenderTrace {
  calls: PaintCall[];
  canvas: OffscreenCanvas;
  photo: OffscreenCanvas;
  character: OffscreenCanvas;
}

// 记录真实合成入口发出的 Canvas 指令，独立检查绘制次序和裁切几何。
// 此处验证绘制调用与 Alpha 合成模式，不执行浏览器光栅化。
function traceComposition(state: OutFrameCompositionState): RenderTrace {
  const calls: PaintCall[] = [];

  class RecordingCanvas {
    width: number;
    height: number;

    constructor(width: number, height: number) {
      this.width = width;
      this.height = height;
    }

    getContext(kind: string): object {
      if (kind !== '2d') {
        throw new Error(`不支持的画布上下文 ${kind}`);
      }

      const compositeStack: unknown[] = [];

      const properties: Record<string, unknown> = {
        globalCompositeOperation: 'source-over',
      };

      return new Proxy(properties, {
        get: (target, key, receiver: unknown): unknown => {
          if (typeof key !== 'string' || key in target) {
            return Reflect.get(target, key);
          }

          return (...args: unknown[]): unknown => {
            const composite = target['globalCompositeOperation'];

            calls.push({
              surface: this,
              method: key,
              args,
              composite,
            });

            switch (key) {
              case 'save':
                compositeStack.push(composite);
                break;

              case 'restore':
                if (compositeStack.length === 0) {
                  throw new Error('Canvas restore 缺少配对的 save');
                }

                target['globalCompositeOperation'] = compositeStack.pop();
                break;

              case 'createImageData': {
                const width = Number(args[0]);
                const height = Number(args[1]);

                return {
                  width,
                  height,
                  data: new Uint8ClampedArray(width * height * 4),
                  colorSpace: 'srgb',
                };
              }

              case 'createLinearGradient':
              case 'createRadialGradient':
              case 'createPattern':
                return receiver;

              case 'measureText':
                return { width: String(args[0]).length * 8 };
            }

            return undefined;
          };
        },
      });
    }
  }

  vi.stubGlobal('OffscreenCanvas', RecordingCanvas);

  try {
    const canvas = new OffscreenCanvas(480, 640);
    const photo = new OffscreenCanvas(960, 1280);
    const character = new OffscreenCanvas(480, 640);

    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('无法建立合成指令记录上下文');
    }

    renderOutOfFrameComposition(
      context,
      canvas.width,
      canvas.height,
      state,
      { photo, character },
    );

    return {
      calls,
      canvas,
      photo,
      character,
    };
  } finally {
    vi.unstubAllGlobals();
  }
}

function mainCanvasCalls(trace: RenderTrace): PaintCall[] {
  return trace.calls.filter((call) => call.surface === trace.canvas);
}

function mainImageCalls(trace: RenderTrace): PaintCall[] {
  return mainCanvasCalls(trace).filter(
    (call) => call.method === 'drawImage',
  );
}

function frontSurfaceCalls(trace: RenderTrace): PaintCall[] {
  const images = mainImageCalls(trace);

  expect(images).toHaveLength(3);

  const surface = images[2]!.args[0];

  expect(surface).not.toBe(trace.canvas);
  expect(surface).not.toBe(trace.photo);
  expect(surface).not.toBe(trace.character);

  const calls = trace.calls.filter((call) => call.surface === surface);

  expect(calls.length).toBeGreaterThan(0);

  return calls;
}

describe('renderOutOfFrameComposition · 四层绘制与实际遮罩指令', () => {
  it('外衬先绘制，照片与框内角色先于实体框，越框前景最后合成', () => {
    const state = createDefaultOutFrameCompositionState();

    state.frameStyle = 'minimal-line';
    state.frameRadiusPx = 0;
    state.popoutShadow.enabled = false;

    const layout = computeFrameLayout(480, 640, state);
    const trace = traceComposition(state);

    const main = mainCanvasCalls(trace);
    const images = mainImageCalls(trace);

    expect(images).toHaveLength(3);

    const photoDraw = images[0]!;
    const characterDraw = images[1]!;
    const frontDraw = images[2]!;

    const backdropIndex = main.findIndex(
      (call) =>
        call.method === 'fillRect' &&
        call.args[0] === 0 &&
        call.args[1] === 0 &&
        call.args[2] === 480 &&
        call.args[3] === 640,
    );

    const frameIndex = main.findIndex(
      (call) =>
        call.method === 'fill' &&
        call.args[0] === 'evenodd',
    );

    expect(backdropIndex).toBeGreaterThanOrEqual(0);
    expect(backdropIndex).toBeLessThan(main.indexOf(photoDraw));

    expect(photoDraw.args[0]).toBe(trace.photo);
    expect(characterDraw.args[0]).toBe(trace.character);

    expect(main.indexOf(photoDraw))
      .toBeLessThan(main.indexOf(characterDraw));

    expect(frameIndex).toBeGreaterThan(main.indexOf(characterDraw));
    expect(frameIndex).toBeLessThan(main.indexOf(frontDraw));

    expect(photoDraw.args).toHaveLength(9);

    expect(photoDraw.args.slice(5)).toEqual([
      layout.innerRect.x,
      layout.innerRect.y,
      layout.innerRect.width,
      layout.innerRect.height,
    ]);

    const beforePhoto = main.slice(0, main.indexOf(photoDraw));

    expect(
      beforePhoto.some(
        (call) =>
          call.method === 'rect' &&
          call.args[0] === layout.innerRect.x &&
          call.args[1] === layout.innerRect.y &&
          call.args[2] === layout.innerRect.width &&
          call.args[3] === layout.innerRect.height,
      ),
    ).toBe(true);

    expect(
      beforePhoto.some((call) => call.method === 'clip'),
    ).toBe(true);

    const beforeFrame = main.slice(
      main.indexOf(characterDraw) + 1,
      frameIndex,
    );

    expect(
      beforeFrame.some(
        (call) =>
          call.method === 'clip' &&
          call.args[0] === 'evenodd',
      ),
    ).toBe(true);

    const beforeFront = main.slice(
      frameIndex + 1,
      main.indexOf(frontDraw),
    );

    expect(
      beforeFront.filter(
        (call) =>
          call.method === 'clip' &&
          call.args[0] === 'evenodd',
      ).length,
    ).toBeGreaterThanOrEqual(2);

    const front = frontSurfaceCalls(trace);

    const foregroundStamp = front.find(
      (call) =>
        call.method === 'drawImage' &&
        call.args[0] === trace.character,
    );

    expect(foregroundStamp?.composite).toBe('source-in');

    expect(
      front.some(
        (call) =>
          call.method === 'fill' &&
          call.composite === 'destination-out',
      ),
    ).toBe(true);

    expect(
      front
        .filter((call) => call.method === 'rect')
        .map((call) => call.args),
    ).toContainEqual([
      0,
      0,
      480,
      layout.splitY,
    ]);

    expect(frontDraw.args.slice(1)).toEqual([0, 0]);
    expect(trace.photo.width).toBe(960);
    expect(trace.photo.height).toBe(1280);
    expect(trace.character.width).toBe(480);
    expect(trace.character.height).toBe(640);
  });

  it('开启底边后分界线以下只开放内框宽度，侧向前景仍受遮挡', () => {
    const state = createDefaultOutFrameCompositionState();

    state.frameStyle = 'minimal-line';
    state.frameRadiusPx = 0;
    state.occlusionSplitY = 0.4;
    state.popoutEdges.bottom = true;
    state.popoutShadow.enabled = false;

    const layout = computeFrameLayout(480, 640, state);
    const trace = traceComposition(state);
    const front = frontSurfaceCalls(trace);

    const lowerStart = bottom(layout.innerRect);
    const rectangles = front
      .filter((call) => call.method === 'rect')
      .map((call) => call.args);

    expect(rectangles).toContainEqual([
      0,
      0,
      480,
      layout.splitY,
    ]);

    expect(rectangles).toContainEqual([
      layout.innerRect.x,
      lowerStart,
      layout.innerRect.width,
      640 - lowerStart,
    ]);

    expect(rectangles).not.toContainEqual([
      0,
      lowerStart,
      480,
      640 - lowerStart,
    ]);
  });

  it('分界线移到内框底部后，底边与两侧形成连续开放前景', () => {
    const state = createDefaultOutFrameCompositionState();

    state.frameStyle = 'minimal-line';
    state.frameRadiusPx = 0;
    state.occlusionSplitY = 1;
    state.popoutEdges.bottom = true;

    const layout = computeFrameLayout(480, 640, state);
    const trace = traceComposition(state);
    const front = frontSurfaceCalls(trace);
    const lowerStart = bottom(layout.innerRect);

    expect(
      front
        .filter((call) => call.method === 'rect')
        .map((call) => call.args),
    ).toContainEqual([
      0,
      lowerStart,
      480,
      640 - lowerStart,
    ]);
  });

  it('关闭全部方向且无手绘前景时只绘制照片与框内角色', () => {
    const state = createDefaultOutFrameCompositionState();

    state.frameStyle = 'minimal-line';

    state.popoutEdges = {
      top: false,
      right: false,
      bottom: false,
      left: false,
    };

    const trace = traceComposition(state);
    const images = mainImageCalls(trace);

    expect(images).toHaveLength(2);
    expect(images[0]!.args[0]).toBe(trace.photo);
    expect(images[1]!.args[0]).toBe(trace.character);

    expect(
      trace.calls.some(
        (call) =>
          call.method === 'drawImage' &&
          call.composite === 'source-in',
      ),
    ).toBe(false);
  });

  it('关闭自动出框后手绘仍可建立前景，两种坐标制和画笔覆盖次序正确', () => {
    const state = createDefaultOutFrameCompositionState();

    state.frameStyle = 'minimal-line';

    state.popoutEdges = {
      top: false,
      right: false,
      bottom: false,
      left: false,
    };

    state.brushMasks = [
      {
        mode: 'keep-front',
        points: [{ x: 0.5, y: 0.05 }],
        radius: 0.02,
      },
      {
        mode: 'tuck-behind',
        points: [{ x: 480, y: 64 }],
        radius: 8,
      },
    ];

    const trace = traceComposition(state);
    const front = frontSurfaceCalls(trace);

    const arcs = front.filter((call) => call.method === 'arc');

    expect(arcs).toHaveLength(2);

    expect(arcs[0]!.composite).toBe('source-over');
    expect(arcs[0]!.args[0]).toBeCloseTo(240, 8);
    expect(arcs[0]!.args[1]).toBeCloseTo(32, 8);
    expect(arcs[0]!.args[2]).toBeCloseTo(9.6, 8);

    expect(arcs[1]!.composite).toBe('destination-out');
    expect(arcs[1]!.args[0]).toBeCloseTo(240, 8);
    expect(arcs[1]!.args[1]).toBeCloseTo(32, 8);
    expect(arcs[1]!.args[2]).toBeCloseTo(4, 8);

    const stampIndex = front.findIndex(
      (call) =>
        call.method === 'drawImage' &&
        call.args[0] === trace.character,
    );

    expect(stampIndex).toBeGreaterThan(front.indexOf(arcs[1]!));
    expect(front[stampIndex]!.composite).toBe('source-in');

    state.brushMasks.reverse();

    const reversedTrace = traceComposition(state);

    const reversedArcs = frontSurfaceCalls(reversedTrace).filter(
      (call) => call.method === 'arc',
    );

    expect(reversedArcs).toHaveLength(2);
    expect(reversedArcs[0]!.composite).toBe('destination-out');
    expect(reversedArcs[1]!.composite).toBe('source-over');
  });

  it('角色完全透明时不绘制框内角色、前景角色或角色投影', () => {
    const state = createDefaultOutFrameCompositionState();

    state.frameStyle = 'minimal-line';
    state.characterTransform.opacity = 0;

    const trace = traceComposition(state);
    const images = mainImageCalls(trace);

    expect(images).toHaveLength(1);
    expect(images[0]!.args[0]).toBe(trace.photo);

    expect(
      trace.calls.some(
        (call) =>
          call.method === 'drawImage' &&
          call.args[0] === trace.character,
      ),
    ).toBe(false);
  });
});
