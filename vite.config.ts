import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { webStickerPacks } from './scripts/web-sticker-packs';
import fs from 'node:fs';
import path from 'node:path';

const projectRoot = fs.realpathSync(__dirname);
const isAndroidTarget = process.env.VITE_APP_TARGET === 'android';

const WEB_BASE = '/Seichi-Junrei/';

// Keep the signed update channel out of Android's own input and the PWA
// precache. A public web build only serves the manifest and numbered parts.
const publishChannel: Plugin = {
  name: 'seichi-publish-update-channel',
  apply: 'build',
  writeBundle(options) {
    if (!options.dir) return;
    const source = path.join(projectRoot, 'updates');
    if (!fs.existsSync(source)) return;
    // Keep the published channel and its neighbour available across a Pages
    // cutover. Older 213 MiB bundles stay in Git, outside the live website.
    const manifest = JSON.parse(fs.readFileSync(path.join(source, 'release-manifest.json'), 'utf8'));
    const { release } = JSON.parse(Buffer.from(manifest.payload, 'base64').toString('utf8'));
    if (!Number.isSafeInteger(release) || release < 1) throw new Error('Invalid OTA release');
    const versions = fs.readdirSync(source).filter(name => /^[1-9]\d{0,9}$/.test(name))
      .map(Number).sort((a, b) => b - a);
    const published = new Set([release, versions.find(version => version !== release)]);
    for (const item of fs.readdirSync(source, { recursive: true, withFileTypes: true })) {
      const file = path.join(item.parentPath, item.name);
      const name = path.relative(source, file).replace(/\\/g, '/');
      if (item.isDirectory() && /^[1-9]\d{0,9}$/.test(name)) continue;
      if (!item.isFile() || !/^(?:release-manifest\.json|[1-9]\d{0,9}\/part-\d{3}\.bin)$/.test(name)) {
        throw new Error('Unexpected file in update channel: ' + name);
      }
      if (name.includes('/') && !published.has(Number(name.split('/')[0]))) continue;
      const destination = path.join(options.dir, 'updates', name);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.copyFileSync(file, destination);
    }
  },
};

/**
 * 精确识别真实包路径，兼容 Windows、嵌套 node_modules 和 pnpm。
 * CommonJS 公共辅助函数保持独立，避免依赖库反向引用业务入口。
 */
function manualChunks(id: string): string | undefined {
  const normalized = id.replace(/\\/g, '/');

  if (
    normalized === '\0commonjsHelpers.js' ||
    normalized.endsWith('/commonjsHelpers.js')
  ) {
    return 'vendor-runtime';
  }

  if (
    normalized.startsWith('\0') ||
    /[?&](?:raw|url|worker|sharedworker|inline|commonjs-proxy|commonjs-external)(?:[=&]|$)/.test(
      normalized,
    )
  ) {
    return undefined;
  }

  const file = `/${normalized.replace(/[?#].*$/, '')}`;

  if (!/\.(?:[cm]?[jt]sx?|json)$/i.test(file)) {
    return undefined;
  }

  const dependencyRoot = '/node_modules/';
  const dependencyAt = file.lastIndexOf(dependencyRoot);

  if (dependencyAt >= 0) {
    const dependency = file.slice(
      dependencyAt + dependencyRoot.length,
    );

    if (/^(?:react|react-dom|scheduler)(?:\/|$)/.test(dependency)) {
      return 'vendor-react';
    }

    if (
      /^(?:framer-motion|motion-dom|motion-utils)(?:\/|$)/.test(
        dependency,
      )
    ) {
      return 'vendor-motion';
    }

    if (/^zustand(?:\/|$)/.test(dependency)) {
      return 'vendor-state';
    }

    if (/^leaflet(?:\/|$)/.test(dependency)) {
      return 'vendor-map';
    }

    if (/^@dnd-kit\//.test(dependency)) {
      return 'travel-web';
    }

    if (/^(?:qrcode|lz-string)(?:\/|$)/.test(dependency)) {
      return 'vendor-share';
    }

    if (/^lucide-react(?:\/|$)/.test(dependency)) {
      return 'vendor-icons';
    }

    return undefined;
  }

  const sourceAt = file.lastIndexOf('/src/');
  if (sourceAt < 0) return undefined;

  const source = file.slice(sourceAt + 5);

  // Use the same locally loaded tool set on web and Android. No first click
  // depends on a live connection or an already active service worker.
  if (source === 'App.tsx' || source.startsWith('components/')) {
    return 'travel-web';
  }

  if (/^data\/pois\/expansion-[^/]+(?:\/|$)/.test(source)) {
    return 'data-pois-expansions';
  }

  if (
    /^data\/pois\/(?:kanto|tohoku|chubu|kansai|chugoku-shikoku|kyushu|hokkaido|entity-dedup)(?:\/|\.)/.test(
      source,
    ) ||
    /^data\/(?:poi-share-registry|work-ids|works-catalog)(?:\/|\.)/.test(source)
  ) {
    return 'data-pois-base';
  }

  if (/^data\/winter\//.test(source)) {
    return 'data-itinerary-winter';
  }

  if (/^data\/summer\//.test(source)) {
    return 'data-itinerary-summer';
  }

  if (source === 'data/suzuran-extract.json') {
    return 'data-suzuran';
  }

  return undefined;
}

const chunkOutput = {
  manualChunks,
};

export default defineConfig({
  root: projectRoot,
  // Do not optimize HTML from previous native builds or private QA folders.
  optimizeDeps: { entries: ['index.html'] },
  base: isAndroidTarget ? './' : WEB_BASE,
  define: {
    'import.meta.env.SEICHI_BUNDLED_STICKERS': isAndroidTarget
      ? JSON.stringify(JSON.parse(fs.readFileSync(path.join(projectRoot, 'public/stickers/manifest.json'), 'utf8')).uniqueAssets)
      : '0',
  },
  resolve: {
    alias: {
      '@': path.resolve(projectRoot, 'src'),
      ...(isAndroidTarget
        ? {
            'virtual:pwa-register': path.resolve(
              projectRoot,
              'src/utils/pwaRegisterStub.ts',
            ),
          }
        : {}),
    },
  },
  plugins: [
    react(),
    webStickerPacks(projectRoot, isAndroidTarget),
    ...(!isAndroidTarget
      ? [
          publishChannel,
          VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['favicon.svg', 'pwa-icon.svg'],
            manifest: {
              lang: 'zh-CN',
              name: 'Seichi-Junrei · 日本全境 60 天双季圣地巡礼剧场手账',
              short_name: 'Seichi-Junrei',
              description:
                '日本全境冬/夏双季 60 天慢节奏圣地巡礼、手绘矢量图谱、交互地图、车站朱印与行程动态规划工作台',
              theme_color: '#1b2b48',
              background_color: '#f7f9fc',
              display: 'standalone',
              start_url: WEB_BASE,
              scope: WEB_BASE,
              icons: [
                {
                  src: 'pwa-icon.svg',
                  sizes: 'any',
                  type: 'image/svg+xml',
                  purpose: 'any maskable',
                },
              ],
            },
            workbox: {
              clientsClaim: true,
              skipWaiting: true,
              cleanupOutdatedCaches: true,
              navigateFallback: 'index.html',
              navigateFallbackDenylist: [
                /^\/Seichi-Junrei\/(?:assets|stickers|updates|offline)\//,
              ],
              // The whole app, including previously unvisited tools, the catalog
              // and one real sticker per work. Extra packs are opt-in.
              globPatterns: [
                '{index.html,registerSW.js}',
                'assets/**/*.{js,mjs,css,wasm,json,svg,woff2,png}',
                'stickers/manifest.json',
                'offline/starter-*.bin',
              ],
              dontCacheBustURLsMatching: /^(?:assets\/|offline\/starter-)/,
              manifestTransforms: [async entries => ({
                manifest: entries.map(entry => {
                  const match = /^offline\/starter-([0-9a-f]{64})\.bin$/.exec(entry.url);
                  if (!match) return entry;
                  return { ...entry, integrity: 'sha256-' + Buffer.from(match[1], 'hex').toString('base64') };
                }),
                warnings: [],
              })],
              maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
              runtimeCaching: [
                {
                  urlPattern:
                    /\/Seichi-Junrei\/stickers\/(?:thumb|full)\/[a-f0-9]+\.webp(?:\?[^#]*)?$/i,
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'seichi-stickers-webp-v1',
                    cacheableResponse: {
                      statuses: [200],
                    },
                    expiration: {
                      maxEntries: 3600,
                      maxAgeSeconds: 60 * 60 * 24 * 90,
                    },
                  },
                },
                {
                  urlPattern:
                    /\/Seichi-Junrei\/assets\/[^?#]+\.(?:m?js|css|json|wasm)(?:\?[^#]*)?$/i,
                  handler: 'StaleWhileRevalidate',
                  options: {
                    cacheName: 'seichi-visited-modules-v1',
                    cacheableResponse: {
                      statuses: [200],
                    },
                    expiration: {
                      maxEntries: 512,
                    },
                  },
                },
                {
                  urlPattern:
                    /\/Seichi-Junrei\/[^?#]+\.(?:svg|png|webp|avif|jpe?g|gif|ico|woff2?|ttf|otf|json)(?:\?[^#]*)?$/i,
                  handler: 'StaleWhileRevalidate',
                  options: {
                    cacheName: 'seichi-visited-resources-v1',
                    cacheableResponse: {
                      statuses: [200],
                    },
                    expiration: {
                      maxEntries: 512,
                    },
                  },
                },
                // Street tiles use their own HTTP caching headers. Never prefetch
                // them or keep opaque responses in Workbox's Cache Storage.
                {
                  urlPattern:
                    /^https:\/\/fonts\.googleapis\.com\/css2?(?:\?|$)/i,
                  handler: 'StaleWhileRevalidate',
                  options: {
                    cacheName: 'seichi-font-styles-v1',
                    cacheableResponse: {
                      statuses: [0, 200],
                    },
                    expiration: {
                      maxEntries: 8,
                      maxAgeSeconds: 60 * 60 * 24 * 30,
                    },
                  },
                },
                {
                  urlPattern:
                    /^https:\/\/fonts\.gstatic\.com\/s\/.*/i,
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'seichi-font-files-v1',
                    cacheableResponse: {
                      statuses: [0, 200],
                    },
                    expiration: {
                      maxEntries: 160,
                      maxAgeSeconds: 60 * 60 * 24 * 365,
                    },
                  },
                },
              ],
            },
          }),
        ]
      : []),
  ],
  build: {
    outDir: isAndroidTarget ? 'dist-android' : 'dist',
    emptyOutDir: true,
    target: 'es2020',
    sourcemap: false,
    cssCodeSplit: true,
    rollupOptions: {
      output: chunkOutput,
    },
  },
});
