import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { CANONICAL_WORK_LIST, CANONICAL_WORKS } from '../src/data/work-ids';

type StickerCategory = '单人' | '多人' | '装饰贴图' | '通用贴图';

interface StickerAssetItem {
  id: string;
  workId: string;
  workTitleZh: string;
  workTitleJa: string;
  folderName: string;
  category: StickerCategory;
  character: string;
  variant: string;
  serial: string;
  hash: string;
  width: number;
  height: number;
  thumbPath: string;
  fullPath: string;
}

interface StickerWorkGroup {
  workId: string;
  workTitleZh: string;
  workTitleJa: string;
  folderName: string;
  count: number;
  categories: Record<StickerCategory, number>;
}

interface StickerManifest {
  version: 1;
  generatedAt: string;
  totalEntries: number;
  uniqueAssets: number;
  dedupSavedBytes: number;
  groups: StickerWorkGroup[];
  items: StickerAssetItem[];
}

const ROOT_DIR = fs.realpathSync(process.cwd());
const SOURCE_DIR = path.join(ROOT_DIR, '透卡素材库');
const OUT_ROOT = path.join(ROOT_DIR, 'public', 'stickers');
const FULL_DIR = path.join(OUT_ROOT, 'full');
const THUMB_DIR = path.join(OUT_ROOT, 'thumb');
const MANIFEST_PATH = path.join(OUT_ROOT, 'manifest.json');

const IMAGE_EXTS = new Set(['.png', '.webp', '.jpg', '.jpeg']);
const FULL_MAX_EDGE = 1280;
const THUMB_MAX_EDGE = 240;
const CONCURRENCY = 8;

const EXPLICIT_FOLDER_MAP: Record<string, string> = {
  '84 神椿 KAMITSUBAKI': 'kamitsubaki-studio',
  '85 神椿市建设中。': 'kamitsubaki-city',
  '86 我心里危险的东西': 'bokuyaba',
  '87 夜鹿 Yorushika': 'yorushika',
  '88 可惜夜 Atarayo': 'atarayo',
  '89 明透・存流 Albemuth': 'albemuth-sinsekai',
};

const WORK_BY_TITLE_ZH = new Map(
  CANONICAL_WORK_LIST.map((work) => [work.titleZh.trim(), work] as const),
);

function resolveWorkForFolder(folderName: string): {
  workId: string;
  workTitleZh: string;
  workTitleJa: string;
} {
  if (folderName === '通用贴图') {
    return {
      workId: 'general',
      workTitleZh: '通用装饰与旅行贴图',
      workTitleJa: '汎用デコレーション',
    };
  }

  const explicitId = EXPLICIT_FOLDER_MAP[folderName];
  if (explicitId && CANONICAL_WORKS[explicitId]) {
    const work = CANONICAL_WORKS[explicitId]!;
    return {
      workId: work.id,
      workTitleZh: work.titleZh,
      workTitleJa: work.titleJa,
    };
  }

  const stripped = folderName.replace(/^\d+\s+/, '').trim();
  const exact = WORK_BY_TITLE_ZH.get(stripped);
  if (exact) {
    return {
      workId: exact.id,
      workTitleZh: exact.titleZh,
      workTitleJa: exact.titleJa,
    };
  }

  // Fuzzy prefix/substring fallback for future folders
  for (const work of CANONICAL_WORK_LIST) {
    if (
      work.titleZh.includes(stripped) ||
      stripped.includes(work.titleZh) ||
      work.titleJa.includes(stripped)
    ) {
      return {
        workId: work.id,
        workTitleZh: work.titleZh,
        workTitleJa: work.titleJa,
      };
    }
  }

  const fallbackId = `custom-${crypto.createHash('sha1').update(folderName).digest('hex').slice(0, 8)}`;
  return {
    workId: fallbackId,
    workTitleZh: stripped || folderName,
    workTitleJa: stripped || folderName,
  };
}

function parseStickerFileName(
  fileName: string,
  category: StickerCategory,
): { character: string; variant: string; serial: string } {
  const base = fileName.replace(/\.[^.]+$/, '').trim();
  const parts = base.split(/\s*[·・]\s*/).filter(Boolean);

  if (parts.length >= 3) {
    return {
      character: parts[0]!,
      variant: parts.slice(1, -1).join(' · '),
      serial: parts[parts.length - 1]!,
    };
  }
  if (parts.length === 2) {
    return {
      character: parts[0]!,
      variant: category === '通用贴图' ? '通用贴图' : category,
      serial: parts[1]!,
    };
  }
  return {
    character: base,
    variant: category,
    serial: '',
  };
}

interface DiscoveredFile {
  absPath: string;
  folderName: string;
  category: StickerCategory;
  fileName: string;
  workId: string;
  workTitleZh: string;
  workTitleJa: string;
  sizeBytes: number;
}

function discoverAllStickers(): DiscoveredFile[] {
  if (!fs.existsSync(SOURCE_DIR)) {
    throw new Error(`未找到贴图源目录: ${SOURCE_DIR}`);
  }

  const discovered: DiscoveredFile[] = [];
  const topDirs = fs
    .readdirSync(SOURCE_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, 'zh-CN'));

  for (const folderName of topDirs) {
    const folderAbs = path.join(SOURCE_DIR, folderName);
    const workInfo = resolveWorkForFolder(folderName);

    if (folderName === '通用贴图') {
      const files = fs
        .readdirSync(folderAbs, { withFileTypes: true })
        .filter((e) => e.isFile() && IMAGE_EXTS.has(path.extname(e.name).toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
      for (const file of files) {
        const absPath = path.join(folderAbs, file.name);
        discovered.push({
          absPath,
          folderName,
          category: '通用贴图',
          fileName: file.name,
          ...workInfo,
          sizeBytes: fs.statSync(absPath).size,
        });
      }
      continue;
    }

    const subEntries = fs.readdirSync(folderAbs, { withFileTypes: true });
    for (const sub of subEntries) {
      if (sub.isDirectory()) {
        const catName: StickerCategory =
          sub.name === '单人' || sub.name === '多人' || sub.name === '装饰贴图'
            ? sub.name
            : '装饰贴图';
        const subAbs = path.join(folderAbs, sub.name);
        const files = fs
          .readdirSync(subAbs, { withFileTypes: true })
          .filter((e) => e.isFile() && IMAGE_EXTS.has(path.extname(e.name).toLowerCase()))
          .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
        for (const file of files) {
          const absPath = path.join(subAbs, file.name);
          discovered.push({
            absPath,
            folderName,
            category: catName,
            fileName: file.name,
            ...workInfo,
            sizeBytes: fs.statSync(absPath).size,
          });
        }
      } else if (sub.isFile() && IMAGE_EXTS.has(path.extname(sub.name).toLowerCase())) {
        const absPath = path.join(folderAbs, sub.name);
        discovered.push({
          absPath,
          folderName,
          category: '单人',
          fileName: sub.name,
          ...workInfo,
          sizeBytes: fs.statSync(absPath).size,
        });
      }
    }
  }

  return discovered;
}

async function runPool<T>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<void>,
): Promise<void> {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const idx = cursor;
      cursor += 1;
      if (idx >= items.length) return;
      await worker(items[idx]!, idx);
    }
  });
  await Promise.all(runners);
}

async function main() {
  const startedAt = Date.now();
  fs.mkdirSync(FULL_DIR, { recursive: true });
  fs.mkdirSync(THUMB_DIR, { recursive: true });

  const discovered = discoverAllStickers();
  console.log(`[stickers] 扫描完成：共发现 ${discovered.length} 张原始贴图（保留原件只读）`);

  const hashToSource = new Map<string, { absPath: string; sizeBytes: number }>();
  const fileHashes = new Array<string>(discovered.length);
  let totalRawBytes = 0;
  let dedupSavedBytes = 0;
  let duplicateEntries = 0;

  // Phase 1: fast SHA-256 content addressing
  for (let i = 0; i < discovered.length; i += 1) {
    const file = discovered[i]!;
    totalRawBytes += file.sizeBytes;
    const buf = fs.readFileSync(file.absPath);
    const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
    fileHashes[i] = hash;

    if (hashToSource.has(hash)) {
      duplicateEntries += 1;
      dedupSavedBytes += file.sizeBytes;
    } else {
      hashToSource.set(hash, { absPath: file.absPath, sizeBytes: file.sizeBytes });
    }
  }

  console.log(
    `[stickers] 内容去重：${discovered.length} 条记录 → ${hashToSource.size} 份唯一图像（复用 ${duplicateEntries} 处副本，节省原始 ${(dedupSavedBytes / (1024 * 1024)).toFixed(1)} MiB）`,
  );

  // Phase 2: encode unique full & thumb alpha-WebP derivatives (incremental skip if already present)
  const uniqueList = Array.from(hashToSource.entries());
  const dimsByHash = new Map<string, { width: number; height: number }>();
  let encodedCount = 0;
  let reusedCount = 0;
  let failedCount = 0;
  let alphaVerifiedCount = 0;
  let totalFullBytes = 0;
  let totalThumbBytes = 0;

  await runPool(uniqueList, CONCURRENCY, async ([hash, info], idx) => {
    const fullOut = path.join(FULL_DIR, `${hash}.webp`);
    const thumbOut = path.join(THUMB_DIR, `${hash}.webp`);

    try {
      const fullExists = fs.existsSync(fullOut) && fs.statSync(fullOut).size > 0;
      const thumbExists = fs.existsSync(thumbOut) && fs.statSync(thumbOut).size > 0;

      if (fullExists && thumbExists) {
        const meta = await sharp(fullOut).metadata();
        dimsByHash.set(hash, {
          width: meta.width ?? FULL_MAX_EDGE,
          height: meta.height ?? FULL_MAX_EDGE,
        });
        if (meta.hasAlpha) alphaVerifiedCount += 1;
        totalFullBytes += fs.statSync(fullOut).size;
        totalThumbBytes += fs.statSync(thumbOut).size;
        reusedCount += 1;
      } else {
        const inputBuf = fs.readFileSync(info.absPath);
        const fullInfo = await sharp(inputBuf)
          .rotate()
          .resize({
            width: FULL_MAX_EDGE,
            height: FULL_MAX_EDGE,
            fit: 'inside',
            withoutEnlargement: true,
          })
          .webp({
            quality: 86,
            alphaQuality: 95,
            effort: 4,
          })
          .toFile(fullOut);

        const thumbInfo = await sharp(inputBuf)
          .rotate()
          .resize({
            width: THUMB_MAX_EDGE,
            height: THUMB_MAX_EDGE,
            fit: 'inside',
            withoutEnlargement: true,
          })
          .webp({
            quality: 76,
            alphaQuality: 90,
            effort: 3,
          })
          .toFile(thumbOut);

        dimsByHash.set(hash, {
          width: fullInfo.width,
          height: fullInfo.height,
        });
        if (fullInfo.channels >= 4) alphaVerifiedCount += 1;
        totalFullBytes += fullInfo.size;
        totalThumbBytes += thumbInfo.size;
        encodedCount += 1;
      }

      if ((idx + 1) % 300 === 0 || idx + 1 === uniqueList.length) {
        console.log(
          `[stickers] 进度 ${idx + 1}/${uniqueList.length}（新转码 ${encodedCount} / 复用缓存 ${reusedCount}）`,
        );
      }
    } catch (err) {
      failedCount += 1;
      console.error(`[stickers] 转码失败 ${info.absPath}:`, err);
    }
  });

  if (failedCount > 0) {
    throw new Error(`[stickers] 共有 ${failedCount} 张图片转码失败，请排查源图损坏问题。`);
  }

  // Prune orphan WebP files left over from removed/cleaned original stickers
  const validHashes = new Set(hashToSource.keys());
  let prunedOrphans = 0;
  for (const dir of [FULL_DIR, THUMB_DIR]) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir)) {
      if (!entry.endsWith('.webp')) continue;
      const hash = entry.slice(0, -5);
      if (!validHashes.has(hash)) {
        fs.unlinkSync(path.join(dir, entry));
        prunedOrphans += 1;
      }
    }
  }
  if (prunedOrphans > 0) {
    console.log(`[stickers] 已自动清理 ${prunedOrphans} 个失效孤立 WebP 缓存文件`);
  }

  // Phase 3: build bidirectional manifest (keeping all current entries across active categories)
  const groupMap = new Map<string, StickerWorkGroup>();
  const items: StickerAssetItem[] = [];

  for (let i = 0; i < discovered.length; i += 1) {
    const file = discovered[i]!;
    const hash = fileHashes[i]!;
    const dims = dimsByHash.get(hash) ?? { width: FULL_MAX_EDGE, height: FULL_MAX_EDGE };
    const parsed = parseStickerFileName(file.fileName, file.category);
    const id = `${file.workId}__${file.category}__${hash}__${i}`;

    items.push({
      id,
      workId: file.workId,
      workTitleZh: file.workTitleZh,
      workTitleJa: file.workTitleJa,
      folderName: file.folderName,
      category: file.category,
      character: parsed.character,
      variant: parsed.variant,
      serial: parsed.serial,
      hash,
      width: dims.width,
      height: dims.height,
      thumbPath: `stickers/thumb/${hash}.webp`,
      fullPath: `stickers/full/${hash}.webp`,
    });

    let group = groupMap.get(file.workId);
    if (!group) {
      group = {
        workId: file.workId,
        workTitleZh: file.workTitleZh,
        workTitleJa: file.workTitleJa,
        folderName: file.folderName,
        count: 0,
        categories: {
          单人: 0,
          多人: 0,
          装饰贴图: 0,
          通用贴图: 0,
        },
      };
      groupMap.set(file.workId, group);
    }
    group.count += 1;
    group.categories[file.category] += 1;
  }

  const groups = Array.from(groupMap.values()).sort((a, b) => {
    if (a.workId === 'general') return 1;
    if (b.workId === 'general') return -1;
    return a.folderName.localeCompare(b.folderName, 'zh-CN');
  });

  const manifest: StickerManifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    totalEntries: items.length,
    uniqueAssets: uniqueList.length,
    dedupSavedBytes,
    groups,
    items,
  };

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest), 'utf8');
  const manifestKb = (fs.statSync(MANIFEST_PATH).size / 1024).toFixed(1);
  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);

  console.log('=== STICKER PIPELINE SUMMARY ===');
  console.log({
    elapsedSec,
    totalEntries: items.length,
    totalGroups: groups.length,
    uniqueAssets: uniqueList.length,
    duplicateEntries,
    alphaVerifiedCount,
    rawTotalMiB: Number((totalRawBytes / (1024 * 1024)).toFixed(2)),
    fullWebpTotalMiB: Number((totalFullBytes / (1024 * 1024)).toFixed(2)),
    thumbWebpTotalMiB: Number((totalThumbBytes / (1024 * 1024)).toFixed(2)),
    manifestKb: Number(manifestKb),
    compressionRatioPercent: Number(
      (((totalFullBytes + totalThumbBytes) / Math.max(1, totalRawBytes)) * 100).toFixed(1),
    ),
  });
}

void main();
