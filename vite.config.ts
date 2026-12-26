import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';

const projectRoot = fs.realpathSync(__dirname);
const isAndroidTarget = process.env.VITE_APP_TARGET === 'android';

const WEB_BASE = '/Seichi-Junrei/';
const INITIAL_ASSETS = new Map<string, number>();

// Keep the signed update channel out of Android's own input and the PWA
// precache. A public web build only serves the manifest and numbered parts.
const publishChannel: Plugin = {
  name: 'seichi-publish-update-channel',
  apply: 'build',
  writeBundle(options) {
    if (!options.dir) return;
    const source = path.join(projectRoot, 'updates');
    if (!fs.existsSync(source)) return;
    for (const item of fs.readdirSync(source, { recursive: true, withFileTypes: true })) {
      const file = path.join(item.parentPath, item.name);
      const name = path.relative(source, file).replace(/\\/g, '/');
      if (item.isDirectory() && /^[1-9]\d{0,9}$/.test(name)) continue;
      if (!item.isFile() || !/^(?:release-manifest\.json|[1-9]\d{0,9}\/part-\d{3}\.bin)$/.test(name)) {
        throw new Error('Unexpected file in update channel: ' + name);
      }
      const destination = path.join(options.dir, 'updates', name);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.copyFileSync(file, destination);
    }
  },
};

interface ViteChunkMetadata {
  importedCss?: Set<string>;
  importedAssets?: Set<string>;
}

function normalizeAssetPath(value: string): string {
  return value
    .replace(/\\/g, '/')
    .replace(/^(?:\.\/|\/)+/, '')
    .replace(/^Seichi-Junrei\//, '');
}

/**
 * 从最终 Rollup 输出追踪 HTML 入口的静态依赖闭包。
 * App 和 store 的同步数据仍需随入口取得，动态入口由运行时缓存接管。
 */
const collectInitialAssets: Plugin = {
  name: 'seichi-collect-initial-assets',
  apply: 'build',
  enforce: 'post',

  generateBundle(_options, bundle) {
    INITIAL_ASSETS.clear();

    const visited = new Set<string>();

    function visit(fileName: string): void {
      const key = normalizeAssetPath(fileName);
      if (visited.has(key)) return;

      visited.add(key);

      const item = bundle[key];
      if (!item) return;

      if (item.type === 'asset') {
        const size =
          typeof item.source === 'string'
            ? Buffer.byteLength(item.source, 'utf8')
            : item.source.byteLength;

        INITIAL_ASSETS.set(key, size);
        return;
      }

      INITIAL_ASSETS.set(key, Buffer.byteLength(item.code, 'utf8'));

      for (const dependency of item.imports) {
        visit(dependency);
      }

      const metadata = (
        item as typeof item & {
          viteMetadata?: ViteChunkMetadata;
        }
      ).viteMetadata;

      metadata?.importedCss?.forEach(visit);
      metadata?.importedAssets?.forEach(visit);
    }

    for (const item of Object.values(bundle)) {
      if (
        item.type === 'chunk' &&
        (item.isEntry ||
          /^assets\/OutFrameStudioModal-[^/]+\.js$/i.test(
            normalizeAssetPath(item.fileName),
          ))
      ) {
        visit(item.fileName);
      }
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
      return 'vendor-dnd';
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
  base: isAndroidTarget ? './' : WEB_BASE,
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
    ...(!isAndroidTarget
      ? [
          publishChannel,
          collectInitialAssets,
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
                /^\/Seichi-Junrei\/(?:assets|stickers)\//,
              ],
              globPatterns: [
                // 图标和应用清单已由插件加入预缓存。
                '{index.html,registerSW.js}',
                'assets/index-*.{js,css}',
                'assets/OutFrameStudioModal-*.js',
              ],
              globIgnores: [
                '**/node_modules/**',
                '**/stickers/**',
                '**/*.map',
                '**/*.br',
                '**/*.gz',
                '**/sw.js',
                '**/workbox-*.js',
              ],
              maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,

              // 追加真实同步依赖，避免按文件名排除必需数据后离线白屏。
              // Vite 输出的 assets 文件带内容哈希，可直接使用 URL 作为版本键。
              manifestTransforms: [
                async (entries) => {
                  const manifest = entries.filter(({ url }) => {
                    const key = normalizeAssetPath(url);

                    return (
                      !key.startsWith('assets/') ||
                      INITIAL_ASSETS.has(key) ||
                      /^assets\/index-[^/]+\.css$/i.test(key) ||
                      /^assets\/OutFrameStudioModal-[^/]+\.js$/i.test(key)
                    );
                  });

                  const included = new Set(
                    manifest.map(({ url }) => normalizeAssetPath(url)),
                  );

                  for (const [url, size] of INITIAL_ASSETS) {
                    if (included.has(url)) continue;
                    if (!url.startsWith('assets/')) continue;

                    manifest.push({
                      url,
                      size,
                      revision: null,
                    });

                    included.add(url);
                  }

                  return {
                    manifest,
                    warnings: [],
                  };
                },
              ],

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
                    /\/Seichi-Junrei\/stickers\/manifest\.json(?:\?[^#]*)?$/i,
                  handler: 'StaleWhileRevalidate',
                  options: {
                    cacheName: 'seichi-stickers-manifest-v1',
                    cacheableResponse: {
                      statuses: [200],
                    },
                    expiration: {
                      maxEntries: 4,
                      maxAgeSeconds: 60 * 60 * 24 * 30,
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
