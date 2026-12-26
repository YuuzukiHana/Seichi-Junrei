import * as React from 'react';

export interface LazyChunkErrorBoundaryProps {
  /** 展示用模块名称，例如“圣地巡礼贴图出框画工坊”或“30日行程工作台” */
  moduleLabel?: string;
  /** 弹层模式会自带居中遮罩卡片，视图模式则嵌入主内容区 */
  variant?: 'modal' | 'view';
  /** 切换不同工具/视图时自动重置错误状态 */
  resetKey?: string | number | null;
  /** 用户点击“返回主界面 / 关闭”回调 */
  onDismiss?: () => void;
  /** 用户点击“重新尝试加载”回调（可用于递增重试键） */
  onRetry?: () => void;
  children: React.ReactNode;
}

interface LazyChunkErrorBoundaryState {
  hasError: boolean;
  isChunkLoadError: boolean;
  errorMessage: string;
  retryAttempt: number;
}

function detectChunkError(error: unknown): boolean {
  const text =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : String(error ?? '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk|ChunkLoadError|NetworkError|Load failed/i.test(
    text,
  );
}

const failedLazyResetters = new Set<() => void>();

/** 清空已失败的按需分包缓存，供错误边界“重试”或“返回”后重新发起导入。 */
export function resetFailedLazyModules(): void {
  for (const reset of failedLazyResetters) {
    reset();
  }
  failedLazyResetters.clear();
}

/**
 * 可重试的 React.lazy 包装器：
 * 动态分包在断网时加载失败会保留本次失败状态供 React 错误边界捕获（避免 Suspense 死循环），
 * 仅在用户点击“重新尝试加载”或关闭返回时由 resetFailedLazyModules() 清空失败缓存。
 */
export function lazyRetryable<T extends React.ComponentType<any>>(
  loader: () => Promise<{ default: T }>,
): React.FC<React.ComponentProps<T>> {
  let cached: React.LazyExoticComponent<T> | null = null;

  const resolveLazy = (): React.LazyExoticComponent<T> => {
    if (!cached) {
      cached = React.lazy(async () => {
        try {
          return await loader();
        } catch (err: unknown) {
          failedLazyResetters.add(() => {
            cached = null;
          });
          throw err;
        }
      });
    }
    return cached;
  };

  return function RetryableLazyComponent(props: React.ComponentProps<T>) {
    const Component = resolveLazy() as unknown as React.ComponentType<
      React.ComponentProps<T>
    >;
    return React.createElement(Component, props);
  };
}

/**
 * 局部异步分包错误边界：
 * 当用户在离线网页环境下点击尚未缓存的按需模块时，拦截动态导入失败，
 * 保护主界面外壳、顶栏与本地存档绝不白屏，并提供“重试”与“返回”恢复入口。
 */
export class LazyChunkErrorBoundary extends React.Component<
  LazyChunkErrorBoundaryProps,
  LazyChunkErrorBoundaryState
> {
  state: LazyChunkErrorBoundaryState = {
    hasError: false,
    isChunkLoadError: false,
    errorMessage: '',
    retryAttempt: 0,
  };

  static getDerivedStateFromError(error: unknown): Partial<LazyChunkErrorBoundaryState> {
    const isChunk = detectChunkError(error);
    const msg = error instanceof Error ? error.message : String(error ?? '');
    return {
      hasError: true,
      isChunkLoadError: isChunk,
      errorMessage: msg,
    };
  }

  componentDidUpdate(prevProps: LazyChunkErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({
        hasError: false,
        isChunkLoadError: false,
        errorMessage: '',
      });
    }
  }

  componentDidCatch(error: unknown): void {
    if (typeof console !== 'undefined' && typeof console.warn === 'function') {
      console.warn('[Seichi-Junrei] 局部按需模块加载失败（已由错误边界安全隔离）:', error);
    }
  }

  private handleRetry = (): void => {
    resetFailedLazyModules();
    this.setState((prev) => ({
      hasError: false,
      isChunkLoadError: false,
      errorMessage: '',
      retryAttempt: prev.retryAttempt + 1,
    }));
    this.props.onRetry?.();
  };

  private handleDismiss = (): void => {
    resetFailedLazyModules();
    this.setState({
      hasError: false,
      isChunkLoadError: false,
      errorMessage: '',
    });
    this.props.onDismiss?.();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return (
        <React.Fragment key={this.state.retryAttempt}>
          {this.props.children}
        </React.Fragment>
      );
    }

    const { moduleLabel = '该功能模块', variant = 'modal' } = this.props;
    const offlineNow =
      typeof navigator !== 'undefined' && navigator.onLine === false;

    const card = (
      <section
        className="sj-offline-fallback-card"
        role="alertdialog"
        aria-modal={variant === 'modal' ? 'true' : undefined}
        aria-label={`${moduleLabel}离线加载提示`}
        data-testid="lazy-chunk-error-fallback"
      >
        <div className="sj-offline-fallback-card__badge">
          {this.state.isChunkLoadError || offlineNow ? '离线未缓存模块' : '局部模块异常'}
        </div>
        <h2 className="sj-offline-fallback-card__title">
          {this.state.isChunkLoadError || offlineNow
            ? `「${moduleLabel}」尚未离线缓存`
            : `「${moduleLabel}」暂时无法加载`}
        </h2>
        <p className="sj-offline-fallback-card__desc">
          {this.state.isChunkLoadError || offlineNow
            ? '当前网页处于断网状态，且该按需模块此前尚未在线访问过。你的主界面与本地旅行手账数据均完好保留；恢复网络后点击重试即可立即加载。'
            : '单个扩展模块出现加载异常，已安全隔离，不影响主界面与本地存档。'}
        </p>
        <p className="sj-offline-fallback-card__note">
          说明：网页版通过 Service Worker 对按需扩展模块和贴图执行访问后缓存；未来正式打包的 Android APK 将把全部模块与离线贴图全量内置于安装包内，实现首启零网可用。
        </p>
        <div className="sj-offline-fallback-card__actions">
          <button
            type="button"
            className="sj-btn sj-btn--primary"
            data-action="lazy-retry"
            onClick={this.handleRetry}
          >
            重新尝试加载
          </button>
          <button
            type="button"
            className="sj-btn sj-btn--subtle"
            data-action="lazy-dismiss"
            onClick={this.handleDismiss}
          >
            {variant === 'modal' ? '关闭并返回主界面' : '返回全境总览'}
          </button>
        </div>
      </section>
    );

    if (variant === 'modal') {
      return (
        <div
          className="sj-offline-fallback-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              this.handleDismiss();
            }
          }}
        >
          {card}
        </div>
      );
    }

    return <div className="sj-offline-fallback-inline">{card}</div>;
  }
}
