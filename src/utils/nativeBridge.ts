import type { ThemeVariant } from '../types/theme';
import type { ViewId } from '../types/travel';
import { writeAndroidFile } from './androidExport';

export { saveAndroidFile } from './androidExport';

/**
 * 浏览器与 Capacitor WebView 共用的运行时接口。
 * 三份源码已按内联契约静态核对，本次未运行 TypeScript 编译或 Android 真机测试。
 */

export type RuntimePlatform = 'android-apk' | 'ios-app' | 'pwa-standalone' | 'web';

type NativeResult<T> = T | PromiseLike<T>;
type StatusBarStyle = 'DARK' | 'LIGHT';

interface NativeListenerHandle {
  remove(): NativeResult<void>;
}

interface NativeAppPlugin {
  addListener?(
    eventName: 'backButton',
    callback: (event: { canGoBack?: boolean }) => void,
  ): NativeResult<NativeListenerHandle>;
  minimizeApp?(): NativeResult<void>;
}

interface NativePlugins {
  App?: NativeAppPlugin;
  StatusBar?: {
    setStyle?(options: { style: StatusBarStyle }): NativeResult<void>;
    setBackgroundColor?(options: { color: string }): NativeResult<void>;
  };
  Haptics?: {
    impact(options: { style: 'LIGHT' }): NativeResult<void>;
  };
  AppLauncher?: {
    openUrl(options: { url: string }): NativeResult<{ completed?: boolean } | void>;
  };
  InAppBrowser?: {
    openInExternalBrowser(options: { url: string }): NativeResult<void>;
  };
  Browser?: {
    open(options: { url: string }): NativeResult<void>;
  };
}

interface CapacitorRuntime {
  isNativePlatform?(): boolean;
  getPlatform?(): string;
  isNative?: boolean;
  platform?: string;
  Plugins?: NativePlugins;
}

interface MobileNavigation {
  view: ViewId;
  selectView: (view: ViewId) => void;
}

interface BackSubscription {
  handle: () => boolean;
}

const THEME_CANVAS: Readonly<Record<ThemeVariant, string>> = {
  'winter-day': '#f5f8fc',
  'summer-day': '#f7faf6',
  'winter-night': '#0b1224',
  'summer-night': '#091422',
};

const HOME_VIEW: ViewId = 'hero-atlas';
const BACK_ENTRY_KEY = '__seichi_mobile_back_entry__';
const EXIT_CONFIRMATION_MS = 2000;
const DUPLICATE_BACK_EVENT_MS = 250;

function readSafely<T>(read: () => T): T | undefined {
  try {
    return read();
  } catch {
    return undefined;
  }
}

async function invokeSafely(action: () => unknown): Promise<boolean> {
  try {
    await action();
    return true;
  } catch {
    return false;
  }
}

function getCapacitor(): CapacitorRuntime | undefined {
  if (typeof window === 'undefined') return undefined;

  return readSafely(
    () => (window as Window & { Capacitor?: CapacitorRuntime }).Capacitor,
  );
}

function matchesMedia(query: string): boolean {
  if (typeof window === 'undefined') return false;
  return readSafely(() => window.matchMedia?.(query).matches) === true;
}

export function getRuntimePlatform(): RuntimePlatform {
  if (typeof window === 'undefined') return 'web';

  const capacitor = getCapacitor();

  if (capacitor) {
    const native =
      readSafely(() => capacitor.isNativePlatform?.()) ??
      readSafely(() => capacitor.isNative);

    const platform =
      readSafely(() => capacitor.getPlatform?.()) ??
      readSafely(() => capacitor.platform);

    if (native !== false) {
      if (platform === 'android') return 'android-apk';
      if (platform === 'ios') return 'ios-app';

      if (native === true) {
        const userAgent = readSafely(() => window.navigator.userAgent) ?? '';

        if (/android/i.test(userAgent)) return 'android-apk';
        if (/iphone|ipad|ipod/i.test(userAgent)) return 'ios-app';

        const isTouchMac = readSafely(
          () =>
            window.navigator.platform === 'MacIntel' &&
            window.navigator.maxTouchPoints > 1,
        );

        if (isTouchMac) return 'ios-app';
      }
    }
  }

  const standalone = readSafely(
    () => (window.navigator as Navigator & { standalone?: boolean }).standalone,
  );

  if (matchesMedia('(display-mode: standalone)') || standalone === true) {
    return 'pwa-standalone';
  }

  return 'web';
}

export function isAndroidNativeApp(): boolean {
  return getRuntimePlatform() === 'android-apk';
}

function getNativePlugins(): NativePlugins | undefined {
  const platform = getRuntimePlatform();

  if (platform !== 'android-apk' && platform !== 'ios-app') {
    return undefined;
  }

  return readSafely(() => getCapacitor()?.Plugins);
}

function updateThemeColorMeta(color: string): void {
  if (typeof document === 'undefined') return;

  readSafely(() => {
    const existing = document.querySelectorAll<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );

    if (existing.length > 0) {
      existing.forEach((element) => {
        if (element.content !== color) {
          element.content = color;
        }
      });
      return;
    }

    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = color;
    (document.head ?? document.documentElement).appendChild(meta);
  });
}

let statusBarRevision = 0;
let statusBarQueue: Promise<void> = Promise.resolve();

/**
 * 背景色与 tokens.css 中四套 --bg-canvas 保持一致。
 * Capacitor 的 DARK 用于深色背景上的浅色状态栏文字。
 * 串行提交原生更新，避免快速切换季节时旧请求覆盖新主题。
 */
export async function syncNativeStatusBar(theme: ThemeVariant): Promise<void> {
  const color = THEME_CANVAS[theme];
  const revision = ++statusBarRevision;

  updateThemeColorMeta(color);

  const statusBar = readSafely(() => getNativePlugins()?.StatusBar);

  if (!statusBar) return;

  const style: StatusBarStyle = theme.endsWith('-night') ? 'DARK' : 'LIGHT';

  statusBarQueue = statusBarQueue.then(async () => {
    if (revision !== statusBarRevision) return;

    await Promise.all([
      invokeSafely(() => statusBar.setStyle?.({ style })),
      invokeSafely(() => statusBar.setBackgroundColor?.({ color })),
    ]);
  });

  await statusBarQueue;
}

function prefersReducedMotion(): boolean {
  if (matchesMedia('(prefers-reduced-motion: reduce)')) return true;

  const applicationPreference = readSafely(() =>
    document.querySelector(
      '[data-reduced-motion="true"], [data-reduce-motion="true"], ' +
        '[data-motion="reduced"], .reduced-motion, .reduce-motion',
    ),
  );

  if (applicationPreference) return true;

  return (
    readSafely(() => window.localStorage.getItem('reducedMotion')) === 'true'
  );
}

function vibrateLightly(): void {
  readSafely(() => window.navigator.vibrate?.(12));
}

export function triggerLightHaptic(): void {
  if (typeof window === 'undefined' || prefersReducedMotion()) return;

  const haptics = readSafely(() => getNativePlugins()?.Haptics);

  if (!haptics) {
    vibrateLightly();
    return;
  }

  void invokeSafely(() => haptics.impact({ style: 'LIGHT' })).then((success) => {
    if (!success && !prefersReducedMotion()) {
      vibrateLightly();
    }
  });
}

function openBrowserWindow(url: string): void {
  if (typeof window === 'undefined') return;

  readSafely(() => {
    window.open(url, '_blank', 'noopener,noreferrer');
  });
}

async function launchNativeUrl(
  plugins: NativePlugins,
  url: string,
): Promise<void> {
  const launcher = readSafely(() => plugins.AppLauncher);

  if (launcher && readSafely(() => typeof launcher.openUrl === 'function')) {
    try {
      const result = await launcher.openUrl({ url });

      if (!result || result.completed !== false) return;
    } catch {
      // 继续尝试系统浏览器接口。
    }
  }

  const externalBrowser = readSafely(() => plugins.InAppBrowser);

  if (
    externalBrowser &&
    readSafely(() => typeof externalBrowser.openInExternalBrowser === 'function')
  ) {
    const opened = await invokeSafely(() =>
      externalBrowser.openInExternalBrowser({ url }),
    );

    if (opened) return;
  }

  const browser = readSafely(() => plugins.Browser);

  if (browser && readSafely(() => typeof browser.open === 'function')) {
    const opened = await invokeSafely(() => browser.open({ url }));

    if (opened) return;
  }

  openBrowserWindow(url);
}

/**
 * 只接受完整的 HTTP/HTTPS 地址。
 * Android 优先交给系统 ACTION_VIEW 处理，允许 Google Maps 接管地图链接。
 */
export function openExternalUrl(url: string): void {
  if (typeof window === 'undefined' || typeof url !== 'string') return;

  const parsed = readSafely(() => new URL(url.trim()));

  if (
    !parsed ||
    (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
    parsed.username !== '' ||
    parsed.password !== ''
  ) {
    return;
  }

  const plugins = getNativePlugins();

  if (plugins) {
    void launchNativeUrl(plugins, parsed.href);
    return;
  }

  openBrowserWindow(parsed.href);
}

function normalizeFilename(filename: string): string {
  const normalized = Array.from(filename.trim())
    .map((character) => {
      if (character.charCodeAt(0) < 32) return '_';
      return /[\\/:*?"<>|]/.test(character) ? '_' : character;
    })
    .join('')
    .replace(/[. ]+$/g, '');

  return normalized || 'Seichi-Junrei';
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('无法生成文件下载地址'));
      }
    };

    reader.onerror = () => {
      reject(reader.error ?? new Error('文件读取失败'));
    };

    reader.onabort = () => {
      reject(new Error('文件读取已取消'));
    };

    reader.readAsDataURL(blob);
  });
}

/**
 * 保留原始文件内容和 MIME 类型。
 * 系统分享未完成时进入下载路径，下载链接触发后返回 downloaded。
 */
export async function shareOrDownloadFile(
  filename: string,
  content: string | Blob,
  mimeType: string,
): Promise<'shared' | 'downloaded'> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('文件导出需要可用的浏览器文档');
  }

  const name = normalizeFilename(filename);
  const type =
    mimeType.trim() ||
    (typeof content === 'string' ? '' : content.type) ||
    'application/octet-stream';

  const blob =
    typeof content !== 'string' && content.type === type
      ? content
      : new Blob([content], { type });

  if (isAndroidNativeApp()) {
    const result = await writeAndroidFile(name, blob);
    if (result === 'cancelled') throw new DOMException('已取消保存。', 'AbortError');
    return 'downloaded';
  }

  const navigatorApi = window.navigator;

  if (
    typeof File !== 'undefined' &&
    readSafely(() => typeof navigatorApi.share === 'function')
  ) {
    try {
      const file = new File([blob], name, {
        type,
        lastModified: Date.now(),
      });

      const shareData: ShareData = { files: [file] };
      const canShare =
        typeof navigatorApi.canShare !== 'function' ||
        navigatorApi.canShare(shareData);

      if (canShare) {
        await navigatorApi.share(shareData);
        return 'shared';
      }
    } catch {
      // 分享权限、文件类型或系统分享面板不可用时继续下载。
    }
  }

  const objectUrl = readSafely(() => window.URL.createObjectURL(blob));
  const downloadUrl = objectUrl ?? (await readBlobAsDataUrl(blob));
  const anchor = document.createElement('a');

  anchor.href = downloadUrl;
  anchor.download = name;
  anchor.rel = 'noopener noreferrer';
  anchor.tabIndex = -1;
  anchor.setAttribute('aria-hidden', 'true');
  anchor.style.display = 'none';

  try {
    (document.body ?? document.documentElement).appendChild(anchor);
    anchor.click();
    return 'downloaded';
  } finally {
    anchor.remove();

    if (objectUrl) {
      window.setTimeout(() => {
        readSafely(() => window.URL.revokeObjectURL(objectUrl));
      }, 60_000);
    }
  }
}

let mobileNavigation: MobileNavigation | undefined;
let cancelPendingExit: (() => void) | undefined;
let releaseBackListeners: (() => void) | undefined;

const backSubscriptions = new Set<BackSubscription>();

/**
 * Dock 将受控视图交给返回键协调器。
 * 页面切换始终使用 React 的视图回调，保留部署目录和当前文档地址。
 */
export function bindMobileNavigation(
  activeView: ViewId,
  onSelectView: (view: ViewId) => void,
): () => void {
  const navigation: MobileNavigation = {
    view: activeView,
    selectView: onSelectView,
  };

  mobileNavigation = navigation;

  if (activeView !== HOME_VIEW) {
    cancelPendingExit?.();
  }

  return () => {
    if (mobileNavigation === navigation) {
      mobileNavigation = undefined;
    }
  };
}

function returnToAtlasIfNeeded(): boolean {
  const navigation = mobileNavigation;

  if (navigation) {
    if (navigation.view === HOME_VIEW) return false;

    navigation.selectView(HOME_VIEW);
    return true;
  }

  const address = readSafely(() => new URL(window.location.href));

  if (!address) return false;

  const hashView = address.hash.replace(/^#\/?/, '');
  const queryView = address.searchParams.get('view');

  const awayFromHome =
    (hashView !== '' && hashView !== HOME_VIEW) ||
    (queryView !== null && queryView !== '' && queryView !== HOME_VIEW);

  if (!awayFromHome) return false;

  const homeControl = readSafely(() =>
    document.querySelector<HTMLElement>(
      '[data-view="hero-atlas"], a[href="#hero-atlas"], a[href="#/hero-atlas"]',
    ),
  );

  if (homeControl) {
    homeControl.click();
    return true;
  }

  const previousUrl = address.href;

  if (hashView) {
    address.hash = address.hash.startsWith('#/')
      ? `/${HOME_VIEW}`
      : HOME_VIEW;
  }

  if (queryView) {
    address.searchParams.set('view', HOME_VIEW);
  }

  if (queryView && queryView !== HOME_VIEW) {
    window.location.replace(address.href);
    return true;
  }

  window.history.replaceState(window.history.state, '', address.href);

  if (typeof HashChangeEvent !== 'undefined') {
    window.dispatchEvent(
      new HashChangeEvent('hashchange', {
        oldURL: previousUrl,
        newURL: address.href,
      }),
    );
  }

  return true;
}

function consumeBackRequest(): boolean {
  const subscriptions = Array.from(backSubscriptions).reverse();

  for (const subscription of subscriptions) {
    if (!backSubscriptions.has(subscription)) continue;

    if (subscription.handle()) {
      return true;
    }
  }

  return returnToAtlasIfNeeded();
}

function isBackEntry(state: unknown): boolean {
  return (
    typeof state === 'object' &&
    state !== null &&
    (state as Record<string, unknown>)[BACK_ENTRY_KEY] === true
  );
}

function isMobileBrowser(): boolean {
  return (
    matchesMedia('(max-width: 768px)') ||
    (readSafely(() => window.innerWidth) ?? Number.POSITIVE_INFINITY) <= 768 ||
    getRuntimePlatform() === 'pwa-standalone'
  );
}

function createBackHint(): HTMLDivElement | undefined {
  return readSafely(() => {
    const element = document.createElement('div');

    element.className = 'mobile-back-hint';
    element.setAttribute('role', 'status');
    element.setAttribute('aria-live', 'polite');
    element.setAttribute('aria-atomic', 'true');
    element.textContent = '再按一次退出';

    (document.body ?? document.documentElement).appendChild(element);

    return element;
  });
}

function installBackListeners(): () => void {
  const android = isAndroidNativeApp();
  const app = android
    ? readSafely(() => getNativePlugins()?.App)
    : undefined;

  let disposed = false;
  let nativeHandle: NativeListenerHandle | undefined;
  let browserFallback = false;
  let guardedUrl: string | undefined;
  let confirmationDeadline = 0;
  let confirmationTimer: number | undefined;
  let hint: HTMLDivElement | undefined;
  let previousSource: 'native' | 'browser' | undefined;
  let previousBackTime = 0;

  function protectCurrentEntry(): void {
    if (
      disposed ||
      !browserFallback ||
      (!android && !isMobileBrowser())
    ) {
      return;
    }

    readSafely(() => {
      const state: unknown = window.history.state;

      if (
        state !== null &&
        (typeof state !== 'object' ||
          Array.isArray(state) ||
          Object.getPrototypeOf(state) !== Object.prototype)
      ) {
        return;
      }

      if (!isBackEntry(state)) {
        window.history.pushState(
          {
            ...(state ?? {}),
            [BACK_ENTRY_KEY]: true,
          },
          '',
        );
      }

      guardedUrl = window.location.href;
    });
  }

  function enableBrowserFallback(): void {
    if (disposed) return;

    browserFallback = true;
    protectCurrentEntry();
  }

  function clearConfirmation(): void {
    confirmationDeadline = 0;

    if (confirmationTimer !== undefined) {
      window.clearTimeout(confirmationTimer);
      confirmationTimer = undefined;
    }

    hint?.remove();
    hint = undefined;
  }

  function cancelConfirmation(): void {
    const wasPending = confirmationDeadline > 0;
    clearConfirmation();

    if (
      wasPending &&
      !disposed &&
      guardedUrl === window.location.href
    ) {
      protectCurrentEntry();
    }
  }

  function handleBack(source: 'native' | 'browser'): void {
    if (disposed) return;

    const now = Date.now();

    if (
      previousSource !== undefined &&
      previousSource !== source &&
      now >= previousBackTime &&
      now - previousBackTime < DUPLICATE_BACK_EVENT_MS
    ) {
      return;
    }

    previousSource = source;
    previousBackTime = now;

    const consumed = readSafely(consumeBackRequest);

    if (consumed !== false) {
      clearConfirmation();

      if (source === 'browser' && guardedUrl === window.location.href) {
        protectCurrentEntry();
      }

      return;
    }

    if (!android && guardedUrl !== window.location.href) return;

    if (confirmationDeadline > now) {
      clearConfirmation();

      if (android && app) {
        void invokeSafely(() => app.minimizeApp?.());
      }

      return;
    }

    clearConfirmation();

    confirmationDeadline = now + EXIT_CONFIRMATION_MS;
    hint = createBackHint();

    confirmationTimer = window.setTimeout(
      cancelConfirmation,
      EXIT_CONFIRMATION_MS,
    );
  }

  function handlePopState(event: PopStateEvent): void {
    if (disposed || isBackEntry(event.state)) return;
    handleBack('browser');
  }

  function handleNativeBack(): void {
    handleBack('native');
  }

  function handleVisibilityChange(): void {
    if (document.visibilityState !== 'visible') {
      cancelConfirmation();
    }
  }

  function removeNativeHandle(handle: NativeListenerHandle): void {
    void invokeSafely(() => handle.remove());
  }

  cancelPendingExit = cancelConfirmation;

  window.addEventListener('popstate', handlePopState);
  window.addEventListener('pointerdown', cancelConfirmation, true);
  window.addEventListener('keydown', cancelConfirmation, true);
  window.addEventListener('pagehide', cancelConfirmation);

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  const registration = readSafely(() =>
    app?.addListener?.('backButton', handleNativeBack),
  );

  if (registration) {
    void Promise.resolve(registration).then(
      (handle) => {
        if (!handle || typeof handle.remove !== 'function') {
          enableBrowserFallback();
          return;
        }

        if (disposed) {
          removeNativeHandle(handle);
          return;
        }

        nativeHandle = handle;
      },
      () => {
        enableBrowserFallback();
      },
    );
  } else {
    enableBrowserFallback();
  }

  return () => {
    if (disposed) return;

    disposed = true;
    clearConfirmation();

    if (cancelPendingExit === cancelConfirmation) {
      cancelPendingExit = undefined;
    }

    window.removeEventListener('popstate', handlePopState);
    window.removeEventListener('pointerdown', cancelConfirmation, true);
    window.removeEventListener('keydown', cancelConfirmation, true);
    window.removeEventListener('pagehide', cancelConfirmation);

    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }

    if (nativeHandle) {
      removeNativeHandle(nativeHandle);
      nativeHandle = undefined;
    }
  };
}

/**
 * 后注册的弹层优先处理返回请求。
 * 所有订阅共享一个原生监听器，最后一个订阅卸载时释放资源。
 * 首页两秒内再次返回只执行最小化，保留 Android 中的旅行进度。
 */
export function registerAndroidBackHandler(
  handler: () => boolean,
): () => void {
  if (typeof window === 'undefined') return () => undefined;

  const subscription: BackSubscription = { handle: handler };
  backSubscriptions.add(subscription);

  if (!releaseBackListeners) {
    releaseBackListeners = installBackListeners();
  }

  let removed = false;

  return () => {
    if (removed) return;

    removed = true;
    backSubscriptions.delete(subscription);

    if (backSubscriptions.size === 0) {
      releaseBackListeners?.();
      releaseBackListeners = undefined;
    }
  };
}
