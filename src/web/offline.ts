import { useSyncExternalStore } from 'react';
import packs from 'virtual:seichi-sticker-packs';
import { loadStickerManifest, type StickerAssetItem } from '@/utils/stickerCatalog';

type Pack = typeof packs[number];
type Slice = { pack: Pack; start: number; middle: number; end: number };
const base = import.meta.env.BASE_URL;
const cacheName = 'seichi-offline-sticker-packs-v1';
const visitedName = 'seichi-stickers-webp-v1';
export const webPacks = packs.length > 0;
const slices = new Map<string, Slice>();
for (const pack of packs) {
  let start = 0;
  for (const [hash, small, large] of pack.entries) {
    const end = start + small + large;
    slices.set(hash, { pack, start, middle: start + small, end });
    start = end;
  }
}
const saved = new Set<string>();
const visited = new Set<string>();
const pendingReads = new Map<string, Promise<Blob>>();
const listeners = new Set<() => void>();
let running: AbortController | undefined;
let initialized = false;
let inspection = 0;
const totalBytes = packs.reduce((sum, pack) => sum + pack.bytes, 0);
let state = {
  online: true, ready: false, checking: true, downloading: false, warning: '',
  available: 0, total: slices.size, bytes: 0, totalBytes,
};

function publish(change: Partial<typeof state> = {}) {
  let bytes = 0;
  let available = 0;
  for (const pack of packs) {
    if (saved.has(pack.file)) {
      bytes += pack.bytes;
      available += pack.entries.length;
    }
  }
  state = { ...state, ...change, bytes, available };
  for (const listener of listeners) listener();
}

const url = (pack: Pack) => new URL(base + pack.file, location.href).href;
const read = (pack: Pack) => caches.match(url(pack), { ignoreSearch: true });

export function usableOffline(item: StickerAssetItem): boolean {
  const pos = slices.get(item.hash);
  return Boolean(pos && saved.has(pos.pack.file)) || visited.has(item.fullPath);
}

// Cache Storage holds bounded binary packs. Only the requested slice is
// decoded, with concurrent thumbnail reads sharing a single response.
export async function savedSticker(item: StickerAssetItem, thumb: boolean): Promise<Blob | undefined> {
  const pos = slices.get(item.hash);
  if (!pos || !saved.has(pos.pack.file)) {
    if (state.online || !visited.has(item.fullPath)) return;
    const path = thumb && visited.has(item.thumbPath) ? item.thumbPath : item.fullPath;
    return (await caches.match(base + path))?.blob();
  }
  const { pack, start, middle, end } = pos;
  let request = pendingReads.get(pack.file);
  if (!request) {
    request = (async () => {
      const response = await read(pack);
      if (!response?.ok) throw new Error('missing pack');
      const blob = await response.blob();
      if (blob.size !== pack.bytes) throw new Error('incomplete pack');
      return blob;
    })();
    pendingReads.set(pack.file, request);
  }
  try {
    const blob = await request;
    return thumb ? blob.slice(start, middle, 'image/webp') : blob.slice(middle, end, 'image/webp');
  } catch {
    if (saved.delete(pack.file)) publish({ ready: state.ready && pack !== packs[0],
      warning: '浏览器已清理部分离线贴图，联网后可补齐。' });
    return;
  } finally {
    if (pendingReads.get(pack.file) === request) pendingReads.delete(pack.file);
  }
}

async function inspect() {
  const run = ++inspection;
  const online = navigator.onLine;
  if (!online) running?.abort();
  try {
    const keys = await caches.keys();
    const [local, visitedKeys, starter, page, manifest] = await Promise.all([
      keys.includes(cacheName) ? caches.open(cacheName).then(c => c.keys()) : [],
      keys.includes(visitedName) ? caches.open(visitedName).then(c => c.keys()) : [],
      read(packs[0]),
      caches.match(base + 'index.html', { ignoreSearch: true }),
      caches.match(base + 'stickers/manifest.json', { ignoreSearch: true }),
    ]);
    if (run !== inspection) return;
    if (!running) saved.clear();
    const files = new Set(local.map(req => req.url));
    for (const pack of packs) if (files.has(url(pack))) saved.add(pack.file);
    if (starter?.ok) saved.add(packs[0].file);
    visited.clear();
    for (const req of visitedKeys) {
      const path = new URL(req.url).pathname;
      if (path.startsWith(base)) visited.add(path.slice(base.length));
    }
    const controller = navigator.serviceWorker?.controller;
    const ready = Boolean(controller && new URL(controller.scriptURL).pathname === base + 'sw.js' &&
      page?.ok && manifest?.ok && starter?.ok);
    publish({ online, ready, checking: !ready && !timedOut && online });
  } catch {
    if (run === inspection) publish({ online, ready: false, checking: false,
      warning: '浏览器暂时不能保存离线文件，请允许网站存储或使用普通窗口。' });
  }
}

let timedOut = false;
function initialize() {
  if (initialized || !webPacks) return;
  initialized = true;
  // Warm the catalog even in browsers that disallow service workers.
  void loadStickerManifest(base).catch(() => {});
  window.addEventListener('online', inspect);
  window.addEventListener('offline', inspect);
  window.addEventListener('pageshow', inspect);
  try {
    navigator.serviceWorker?.addEventListener('controllerchange', inspect);
    void navigator.serviceWorker?.ready.then(inspect, () => {});
  } catch {
    timedOut = true;
  }
  void inspect();
  window.setTimeout(() => {
    timedOut = true;
    if (!state.ready) void prepareWithoutWorker();
  }, 12000);
}

// Some in-app browsers allow Cache Storage but disable service workers.
// Keep the starter usable in the open tab without promising an offline reload.
async function prepareWithoutWorker() {
  await inspect();
  if (running || !state.online || saved.has(packs[0].file)) return;
  try {
    if ((await navigator.serviceWorker?.getRegistration(base))?.installing) return;
    const cache = await caches.open(cacheName);
    if (!running && !saved.has(packs[0].file)) {
      await savePack(packs[0], cache, new AbortController().signal);
    }
  } catch {
    // A denied storage permission must not disable local photo editing.
  }
}

function subscribe(listener: () => void) {
  if (!webPacks) return () => {};
  listeners.add(listener);
  initialize();
  return () => { listeners.delete(listener); };
}

const snapshot = () => state;
export const useOffline = () => useSyncExternalStore(subscribe, snapshot, snapshot);
export function pauseOffline() { running?.abort(); }

async function savePack(pack: Pack, cache: Cache, signal: AbortSignal) {
  const response = await fetch(url(pack), { signal, cache: 'no-store', redirect: 'error' });
  if (!response.ok) throw new Error('download failed');
  const data = await response.arrayBuffer();
  if (data.byteLength !== pack.bytes) throw new Error('length mismatch');
  const digest = await crypto.subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(digest), v => v.toString(16).padStart(2, '0')).join('');
  if (pack.digest !== hex) throw new Error('checksum mismatch');
  if (signal.aborted) return;
  await cache.put(url(pack), new Response(data, { headers: { 'Content-Type': 'application/octet-stream' } }));
  saved.add(pack.file);
  publish();
}

export async function saveOffline() {
  if (!webPacks || running || !navigator.onLine) return;
  const job = new AbortController();
  running = job;
  publish({ downloading: true, warning: '' });
  try {
    const cache = await caches.open(cacheName);
    const queue = packs.filter(p => !saved.has(p.file));
    const worker = async () => {
      while (!job.signal.aborted) {
        const pack = queue.shift();
        if (!pack) return;
        try {
          await savePack(pack, cache, job.signal);
        } catch (error) {
          if (!job.signal.aborted) {
            job.abort();
            publish({ warning: error instanceof DOMException && error.name === 'QuotaExceededError'
              ? '浏览器可用空间不足。释放空间后可继续下载。'
              : '下载中断或校验未通过，已保存的贴图仍可用。请继续下载。' });
          }
        }
      }
    };
    await Promise.all([worker(), worker()]);
  } catch {
    publish({ warning: '无法写入浏览器存储，请检查网站权限和可用空间。' });
  } finally {
    running = undefined;
    publish({ downloading: false });
    void inspect();
  }
}
