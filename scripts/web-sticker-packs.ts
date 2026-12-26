import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import type { StickerManifest } from '../src/utils/stickerCatalog';

// Packs exist only in the web build. Keep individual URLs for browsing and
// sharing, but make a full offline save cost tens of requests, not thousands.
export function webStickerPacks(root: string, android: boolean): Plugin {
  const name = 'virtual:seichi-sticker-packs';
  let production = false;
  return {
    name: 'seichi-offline-sticker-packs',
    configResolved(config) { production = config.command === 'build'; },
    resolveId(id) { if (id === name) return '\0' + name; },
    load(id) {
      if (id !== '\0' + name) return;
      if (android || !production) return 'export default []';
      const base = path.join(root, 'public');
      const manifest: StickerManifest = JSON.parse(
        fs.readFileSync(path.join(base, 'stickers/manifest.json'), 'utf8'),
      );
      const unique = new Map(manifest.items.map(item => [item.hash, item]));
      const starters = new Map<string, { hash: string; score: number }>();
      for (const item of unique.values()) {
        if (!/^[a-f0-9]+$/.test(item.hash) ||
            item.thumbPath !== 'stickers/thumb/' + item.hash + '.webp' ||
            item.fullPath !== 'stickers/full/' + item.hash + '.webp') {
          throw new Error('Unexpected sticker asset path');
        }
        const bytes = fs.statSync(path.join(base, item.fullPath)).size;
        const score = bytes + (item.category === '单人' ? 0 : 1e7) +
          (item.height >= 320 ? 0 : 1e6);
        if (score < (starters.get(item.workId)?.score ?? Infinity)) {
          starters.set(item.workId, { hash: item.hash, score });
        }
      }
      const first = new Set(Array.from(starters.values(), row => row.hash));
      const packs: Array<{ file: string; digest: string; bytes: number; entries: [string, number, number][] }> = [];
      let parts: Buffer[] = [];
      let entries: [string, number, number][] = [];
      let bytes = 0;
      const flush = (starter: boolean) => {
        if (!bytes) return;
        const source = Buffer.concat(parts);
        const digest = createHash('sha256').update(source).digest('hex');
        const file = 'offline/' + (starter ? 'starter-' : 'pack-') + digest + '.bin';
        this.emitFile({ type: 'asset', fileName: file, source });
        packs.push({ file, digest, bytes, entries });
        parts = [];
        entries = [];
        bytes = 0;
      };
      for (const starter of [true, false]) {
        for (const item of unique.values()) {
          if (first.has(item.hash) !== starter) continue;
          const thumb = fs.readFileSync(path.join(base, item.thumbPath));
          const full = fs.readFileSync(path.join(base, item.fullPath));
          if (!starter && bytes + thumb.length + full.length > 4 * 1024 * 1024) flush(false);
          parts.push(thumb, full);
          entries.push([item.hash, thumb.length, full.length]);
          bytes += thumb.length + full.length;
        }
        flush(starter);
      }
      return 'export default ' + JSON.stringify(packs) + ';';
    },
  };
}
