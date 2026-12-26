/**
 * 原生容器目标（VITE_APP_TARGET=android）使用的 virtual:pwa-register 本地空实现。
 * 原生壳层通过内置静态资产与可信 OTA 更新机制管理资源，不在 WebView 内注册网页 Service Worker。
 */
export interface RegisterSWOptions {
  immediate?: boolean;
  onNeedRefresh?: () => void;
  onOfflineReady?: () => void;
  onRegistered?: (registration: ServiceWorkerRegistration | undefined) => void;
  onRegisteredSW?: (
    swUrl: string,
    registration: ServiceWorkerRegistration | undefined,
  ) => void;
  onRegisterError?: (error: unknown) => void;
}

export function registerSW(
  _options?: RegisterSWOptions,
): (reloadPage?: boolean) => Promise<void> {
  return async () => {};
}
