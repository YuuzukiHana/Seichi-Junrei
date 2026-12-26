import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const ROOT = fs.realpathSync(process.cwd());
const SOURCE_DIR = path.join(ROOT, '透卡素材库');
const OUT_DIR = path.join(ROOT, '.codex-logs', 'sticker-qa-sheets');
const REPORT_JSON = path.join(OUT_DIR, 'metrics.json');

interface StickerMetric {
  index: number;
  relPath: string;
  folderName: string;
  subCategory: string;
  fileName: string;
  sizeBytes: number;
  sha256: string;
  dhash: string;
  width: number;
  height: number;
  aspectRatio: number;
  hasAlpha: boolean;
  opaqueRatio: number;
  visibleRatio: number;
  semiRatio: number;
  cornerOpaqueCount: number;
  borderOpaqueRatio: number;
  sharpness: number;
  flags: string[];
}

interface DuplicateCluster {
  type: 'exact' | 'near';
  representativeIndex: number;
  representativeRelPath: string;
  members: Array<{
    index: number;
    relPath: string;
    folderName: string;
    width: number;
    height: number;
    sharpness: number;
    distance: number;
  }>;
}

const IMAGE_EXTS = new Set(['.png', '.webp', '.jpg', '.jpeg']);

function collectFiles(dir: string): string[] {
  const out: string[] = [];
  const stack = [dir];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    const entries = fs.readdirSync(cur, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
    for (const ent of entries) {
      const full = path.join(cur, ent.name);
      if (ent.isDirectory()) {
        stack.push(full);
      } else if (ent.isFile() && IMAGE_EXTS.has(path.extname(ent.name).toLowerCase())) {
        out.push(full);
      }
    }
  }
  out.sort((a, b) => a.localeCompare(b, 'zh-CN'));
  return out;
}

function hammingHex64(a: string, b: string): number {
  let dist = 0;
  for (let i = 0; i < 16; i += 1) {
    let x = parseInt(a[i]!, 16) ^ parseInt(b[i]!, 16);
    while (x) {
      dist += x & 1;
      x >>= 1;
    }
  }
  return dist;
}

async function analyzeSticker(absPath: string, index: number): Promise<StickerMetric> {
  const relPath = path.relative(SOURCE_DIR, absPath).replace(/\\/g, '/');
  const parts = relPath.split('/');
  const folderName = parts[0] ?? '';
  const subCategory = parts.length >= 3 ? parts[1]! : 'root';
  const fileName = parts[parts.length - 1] ?? '';

  const buf = fs.readFileSync(absPath);
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);

  const img = sharp(buf).rotate();
  const meta = await img.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const hasAlpha = Boolean(meta.hasAlpha);

  // Downsample to max 160x160 RGBA for fast alpha + sharpness analysis
  const { data: rgba, info } = await img
    .clone()
    .resize(160, 160, { fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const totalPx = Math.max(1, w * h);
  let opaquePx = 0;
  let visiblePx = 0;
  let semiPx = 0;
  let borderTotal = 0;
  let borderOpaque = 0;

  // Grayscale array for Laplacian sharpness
  const gray = new Float32Array(totalPx);
  const alphaArr = new Uint8Array(totalPx);

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const idx = y * w + x;
      const off = idx * 4;
      const r = rgba[off]!;
      const g = rgba[off + 1]!;
      const b = rgba[off + 2]!;
      const a = rgba[off + 3]!;
      alphaArr[idx] = a;
      gray[idx] = 0.299 * r + 0.587 * g + 0.114 * b;

      if (a >= 240) opaquePx += 1;
      if (a >= 25) visiblePx += 1;
      if (a >= 25 && a < 240) semiPx += 1;

      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
        borderTotal += 1;
        if (a >= 200) borderOpaque += 1;
      }
    }
  }

  // Check 4 corners (3x3 patch average alpha)
  const cornerAlpha = (cx: number, cy: number): number => {
    let sum = 0;
    let cnt = 0;
    for (let dy = 0; dy < 3; dy += 1) {
      for (let dx = 0; dx < 3; dx += 1) {
        const px = Math.min(w - 1, Math.max(0, cx + dx));
        const py = Math.min(h - 1, Math.max(0, cy + dy));
        sum += alphaArr[py * w + px]!;
        cnt += 1;
      }
    }
    return sum / Math.max(1, cnt);
  };

  let cornerOpaqueCount = 0;
  if (cornerAlpha(0, 0) >= 200) cornerOpaqueCount += 1;
  if (cornerAlpha(w - 3, 0) >= 200) cornerOpaqueCount += 1;
  if (cornerAlpha(0, h - 3) >= 200) cornerOpaqueCount += 1;
  if (cornerAlpha(w - 3, h - 3) >= 200) cornerOpaqueCount += 1;

  // Laplacian variance inside opaque interior pixels
  let lapSum = 0;
  let lapSqSum = 0;
  let lapCount = 0;
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const idx = y * w + x;
      if (alphaArr[idx]! < 200) continue;
      if (
        alphaArr[idx - 1]! < 200 ||
        alphaArr[idx + 1]! < 200 ||
        alphaArr[idx - w]! < 200 ||
        alphaArr[idx + w]! < 200
      ) {
        continue;
      }
      const lap =
        gray[idx - w]! +
        gray[idx + w]! +
        gray[idx - 1]! +
        gray[idx + 1]! -
        4 * gray[idx]!;
      lapSum += lap;
      lapSqSum += lap * lap;
      lapCount += 1;
    }
  }
  const lapMean = lapCount > 0 ? lapSum / lapCount : 0;
  const sharpness = lapCount > 20 ? Math.max(0, lapSqSum / lapCount - lapMean * lapMean) : 0;

  // 64-bit dHash (9x8 grayscale on white-flattened background so transparent areas match consistently)
  const { data: dBuf } = await img
    .clone()
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .resize(9, 8, { fit: 'fill' })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let bits = '';
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      const left = dBuf[y * 9 + x]!;
      const right = dBuf[y * 9 + x + 1]!;
      bits += left > right ? '1' : '0';
    }
  }
  let dhash = '';
  for (let i = 0; i < 64; i += 4) {
    dhash += parseInt(bits.slice(i, i + 4), 2).toString(16);
  }

  const opaqueRatio = opaquePx / totalPx;
  const visibleRatio = visiblePx / totalPx;
  const semiRatio = visiblePx > 0 ? semiPx / visiblePx : 0;
  const borderOpaqueRatio = borderTotal > 0 ? borderOpaque / borderTotal : 0;
  const aspectRatio = height > 0 ? width / height : 1;

  const flags: string[] = [];
  if (!hasAlpha) flags.push('no-alpha');
  if (Math.min(width, height) < 180 || Math.max(width, height) < 280) flags.push('low-res');
  if (opaqueRatio > 0.90 && cornerOpaqueCount >= 3) flags.push('opaque-bg');
  else if (cornerOpaqueCount === 4 && borderOpaqueRatio > 0.72) flags.push('opaque-border');
  if (visibleRatio < 0.018) flags.push('almost-empty');
  if (semiRatio > 0.42) flags.push('dirty-semi-alpha');
  if (aspectRatio > 5.0 || aspectRatio < 0.2) flags.push('extreme-aspect');
  if (sharpness < 45 && lapCount > 50) flags.push('very-blurry');
  else if (sharpness < 110 && lapCount > 50) flags.push('soft-blurry');

  return {
    index,
    relPath,
    folderName,
    subCategory,
    fileName,
    sizeBytes: buf.length,
    sha256,
    dhash,
    width,
    height,
    aspectRatio: Number(aspectRatio.toFixed(2)),
    hasAlpha,
    opaqueRatio: Number(opaqueRatio.toFixed(3)),
    visibleRatio: Number(visibleRatio.toFixed(3)),
    semiRatio: Number(semiRatio.toFixed(3)),
    cornerOpaqueCount,
    borderOpaqueRatio: Number(borderOpaqueRatio.toFixed(3)),
    sharpness: Number(sharpness.toFixed(1)),
    flags,
  };
}

function makeCheckerSvg(w: number, h: number): Buffer {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <defs>
        <pattern id="chk" width="20" height="20" patternUnits="userSpaceOnUse">
          <rect width="20" height="20" fill="#d8dde6"/>
          <rect width="10" height="10" fill="#eef1f6"/>
          <rect x="10" y="10" width="10" height="10" fill="#eef1f6"/>
        </pattern>
      </defs>
      <rect width="${w}" height="${h}" fill="url(#chk)"/>
    </svg>`,
  );
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

async function renderSheet(
  items: Array<{ item: StickerMetric; tag: string }>,
  outFile: string,
  title: string,
  cols = 8,
  rows = 8,
): Promise<void> {
  const cellW = 240;
  const cellH = 264;
  const headerH = 44;
  const width = cols * cellW;
  const height = headerH + rows * cellH;

  const base = sharp(makeCheckerSvg(width, height));
  const composites: Parameters<typeof base.composite>[0] = [];

  // Header & grid labels SVG
  const labelSvgParts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">`,
    `<rect x="0" y="0" width="${width}" height="${headerH}" fill="#111827"/>`,
    `<text x="14" y="29" fill="#f8fafc" font-size="18" font-family="sans-serif" font-weight="700">${escapeXml(title)}</text>`,
  ];

  const thumbBufs = await Promise.all(
    items.map(async ({ item }) => {
      try {
        const abs = path.join(SOURCE_DIR, item.relPath);
        const buf = await sharp(abs)
          .rotate()
          .resize(cellW - 16, cellH - 46, { fit: 'inside', withoutEnlargement: false })
          .png()
          .toBuffer();
        const m = await sharp(buf).metadata();
        return { buf, w: m.width ?? 100, h: m.height ?? 100 };
      } catch {
        return null;
      }
    }),
  );

  for (let i = 0; i < items.length; i += 1) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x0 = col * cellW;
    const y0 = headerH + row * cellH;
    const { item, tag } = items[i]!;
    const th = thumbBufs[i];
    if (th) {
      const dx = Math.round((cellW - th.w) / 2);
      const dy = Math.round((cellH - 38 - th.h) / 2);
      composites.push({ input: th.buf, left: x0 + dx, top: y0 + dy });
    }

    const borderColor = item.flags.length > 0 ? '#ef4444' : '#64748b';
    labelSvgParts.push(
      `<rect x="${x0}" y="${y0}" width="${cellW}" height="${cellH}" fill="none" stroke="${borderColor}" stroke-width="${item.flags.length > 0 ? 2 : 1}"/>`,
      `<rect x="${x0}" y="${y0 + cellH - 36}" width="${cellW}" height="36" fill="rgba(15,23,42,0.88)"/>`,
      `<text x="${x0 + 6}" y="${y0 + cellH - 20}" fill="#fde047" font-size="13" font-family="sans-serif" font-weight="700">#${item.index} ${escapeXml(tag.slice(0, 22))}</text>`,
      `<text x="${x0 + 6}" y="${y0 + cellH - 5}" fill="#cbd5e1" font-size="11" font-family="sans-serif">${escapeXml(item.fileName.replace(/\.png$/i, '').slice(0, 26))}</text>`,
    );
  }

  labelSvgParts.push('</svg>');
  composites.push({ input: Buffer.from(labelSvgParts.join('')), left: 0, top: 0 });

  await base.composite(composites).webp({ quality: 82 }).toFile(outFile);
}

async function runPool<T, R>(items: T[], concurrency: number, fn: (item: T, idx: number) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (true) {
        const i = next++;
        if (i >= items.length) return;
        results[i] = await fn(items[i]!, i);
      }
    }),
  );
  return results;
}

async function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const files = collectFiles(SOURCE_DIR);
  console.log(`[qa-scan] 扫描 ${files.length} 张原始贴图...`);
  const metrics = await runPool(files, 8, (f, idx) => analyzeSticker(f, idx + 1));

  // 1. Exact duplicates by SHA-256
  const bySha = new Map<string, StickerMetric[]>();
  for (const m of metrics) {
    const arr = bySha.get(m.sha256) ?? [];
    arr.push(m);
    bySha.set(m.sha256, arr);
  }

  const exactClusters: DuplicateCluster[] = [];
  const exactDupSet = new Set<number>();
  for (const [, group] of bySha) {
    if (group.length > 1) {
      const sorted = [...group].sort((a, b) => a.relPath.localeCompare(b.relPath, 'zh-CN'));
      const rep = sorted[0]!;
      for (const member of sorted.slice(1)) {
        member.flags.push('exact-duplicate');
        exactDupSet.add(member.index);
      }
      exactClusters.push({
        type: 'exact',
        representativeIndex: rep.index,
        representativeRelPath: rep.relPath,
        members: sorted.map((m) => ({
          index: m.index,
          relPath: m.relPath,
          folderName: m.folderName,
          width: m.width,
          height: m.height,
          sharpness: m.sharpness,
          distance: 0,
        })),
      });
    }
  }

  // 2. Near-duplicates within same folder (dHash Hamming <= 5)
  const byFolder = new Map<string, StickerMetric[]>();
  for (const m of metrics) {
    const arr = byFolder.get(m.folderName) ?? [];
    arr.push(m);
    byFolder.set(m.folderName, arr);
  }

  const nearClusters: DuplicateCluster[] = [];
  const nearVisited = new Set<number>();
  for (const [, folderItems] of byFolder) {
    for (let i = 0; i < folderItems.length; i += 1) {
      const a = folderItems[i]!;
      if (nearVisited.has(a.index)) continue;
      const cluster: Array<{ m: StickerMetric; dist: number }> = [{ m: a, dist: 0 }];
      for (let j = i + 1; j < folderItems.length; j += 1) {
        const b = folderItems[j]!;
        if (nearVisited.has(b.index) || a.sha256 === b.sha256) continue;
        const dist = hammingHex64(a.dhash, b.dhash);
        if (dist <= 5) {
          cluster.push({ m: b, dist });
        }
      }
      if (cluster.length > 1) {
        // Keep highest quality (resolution * sharpness)
        cluster.sort((x, y) => y.m.width * y.m.height * (y.m.sharpness + 10) - x.m.width * x.m.height * (x.m.sharpness + 10));
        const rep = cluster[0]!.m;
        for (const entry of cluster) nearVisited.add(entry.m.index);
        for (const entry of cluster.slice(1)) {
          entry.m.flags.push(`near-dup-of-#${rep.index}`);
        }
        nearClusters.push({
          type: 'near',
          representativeIndex: rep.index,
          representativeRelPath: rep.relPath,
          members: cluster.map((c) => ({
            index: c.m.index,
            relPath: c.m.relPath,
            folderName: c.m.folderName,
            width: c.m.width,
            height: c.m.height,
            sharpness: c.m.sharpness,
            distance: c.dist,
          })),
        });
      }
    }
  }

  // Flag summary
  const flagCounts: Record<string, number> = {};
  for (const m of metrics) {
    for (const fl of m.flags) {
      const key = fl.startsWith('near-dup') ? 'near-duplicate' : fl;
      flagCounts[key] = (flagCounts[key] ?? 0) + 1;
    }
  }

  // Generate suspect contact sheets (first priority for visual review!)
  const suspects = metrics.filter((m) => m.flags.length > 0);
  const suspectSheets: string[] = [];
  const PER_SHEET = 64;
  for (let i = 0; i < suspects.length; i += PER_SHEET) {
    const slice = suspects.slice(i, i + PER_SHEET);
    const sheetNo = Math.floor(i / PER_SHEET) + 1;
    const name = `suspect-${String(sheetNo).padStart(2, '0')}.webp`;
    await renderSheet(
      slice.map((item) => ({ item, tag: item.flags.join(',') })),
      path.join(OUT_DIR, name),
      `Suspect Sheet #${sheetNo} (${i + 1}-${i + slice.length} / ${suspects.length})`,
    );
    suspectSheets.push(name);
  }

  // Generate full catalog contact sheets (all 2,772 stickers, 64 per sheet, for complete visual ugliness/artifact review)
  const catalogSheets: string[] = [];
  for (let i = 0; i < metrics.length; i += PER_SHEET) {
    const slice = metrics.slice(i, i + PER_SHEET);
    const sheetNo = Math.floor(i / PER_SHEET) + 1;
    const name = `catalog-${String(sheetNo).padStart(2, '0')}.webp`;
    const firstFolder = slice[0]?.folderName ?? '';
    const lastFolder = slice[slice.length - 1]?.folderName ?? '';
    await renderSheet(
      slice.map((item) => ({ item, tag: item.folderName.slice(0, 12) })),
      path.join(OUT_DIR, name),
      `Catalog #${sheetNo} (#${slice[0]!.index}-#${slice[slice.length - 1]!.index}) ${firstFolder} .. ${lastFolder}`,
    );
    catalogSheets.push(name);
  }

  const summary = {
    scannedAt: new Date().toISOString(),
    totalStickers: metrics.length,
    totalFolders: byFolder.size,
    suspectCount: suspects.length,
    exactClusterCount: exactClusters.length,
    nearClusterCount: nearClusters.length,
    flagCounts,
    suspectSheets,
    catalogSheets,
    exactClusters,
    nearClusters,
    metrics,
  };

  fs.writeFileSync(REPORT_JSON, JSON.stringify(summary, null, 2), 'utf8');
  console.log(
    `[qa-scan] 完成！总计 ${metrics.length} 张 | 算法疑似 ${suspects.length} 张 | 精确重复组 ${exactClusters.length} | 相似重复组 ${nearClusters.length} | 疑似图板 ${suspectSheets.length} 张 | 全库图板 ${catalogSheets.length} 张`,
  );
  console.log('[qa-scan] 异常分布:', JSON.stringify(flagCounts));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
