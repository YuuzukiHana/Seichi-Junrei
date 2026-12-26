import * as React from 'react';

import type { Season, ViewId } from '../../types/travel';
import type { ThemeVariant, TimeOfDay } from '../../types/theme';
import {
  bindMobileNavigation,
  isAndroidNativeApp,
  registerAndroidBackHandler,
  syncNativeStatusBar,
  triggerLightHaptic,
} from '../../utils/nativeBridge';

import '../../styles/mobile-apk.css';

export interface MobileBottomDockProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  onOpenToolbox: () => void;
  onOpenSearch: () => void;
  season: Season;
  timeOfDay: TimeOfDay;
  collectedStampCount: number;
  toolboxOpenCount?: number;
}

type AlternateSlot = 'collections' | 'toolbox';
type IconName = ViewId | 'toolbox' | 'search' | 'close';

interface HoldGesture {
  pointerId: number;
  startX: number;
  startY: number;
  timer: number;
}

interface DockBadgeProps {
  count: number;
}

interface DockIconProps {
  name: IconName;
}

const PRIMARY_DESTINATIONS = [
  { view: 'hero-atlas', label: '图谱' },
  { view: 'itinerary-studio', label: '60天' },
  { view: 'works-wall', label: '作品' },
] as const;

const TOPIC_DESTINATIONS = [
  { view: 'collections', label: '专题图鉴' },
  { view: 'suzuran-feature', label: '《铃兰》' },
  { view: 'stamps-logistics', label: '旅行白皮书' },
] as const;

const HOLD_DURATION_MS = 460;
const HOLD_MOVEMENT_LIMIT = 11;

const ICON_ART: Record<IconName, React.ReactElement> = {
  'hero-atlas': (
    <>
      <path d="M3 6.1 8.5 3.5l6.8 2.4L21 3.4v14.5l-5.7 2.6-6.8-2.4L3 20.6Z" />
      <path d="M8.5 3.7v5.1m0 5.8v3.5M15.3 6v2m0 7.3v5" />
      <path
        d="M5.6 13.8c1.8-3.6 3.5-3.9 5-2.5 1.2 1.1 2.4 1.5 3.6.5"
        strokeDasharray="1.5 2.4"
      />
      <path d="M18.7 10.5c0 1.8-2.1 4-2.1 4s-2.1-2.2-2.1-4a2.1 2.1 0 1 1 4.2 0Z" />
      <circle cx="16.6" cy="10.5" r=".55" fill="currentColor" stroke="none" />
    </>
  ),
  'itinerary-studio': (
    <>
      <path d="M7.3 3.3h9.4a3 3 0 0 1 3 3v9.2a3 3 0 0 1-3 3H7.3a3 3 0 0 1-3-3V6.3a3 3 0 0 1 3-3Z" />
      <path d="M7.2 6.6h9.6a.8.8 0 0 1 .8.8v3.8a.8.8 0 0 1-.8.8H7.2a.8.8 0 0 1-.8-.8V7.4a.8.8 0 0 1 .8-.8Z" />
      <path d="M12 6.7v5.1M7.6 18.6l-2.1 2.7m10.9-2.7 2.1 2.7M7.2 20.2h9.6" />
      <circle cx="8" cy="15.3" r="1" fill="currentColor" stroke="none" />
      <circle cx="16" cy="15.3" r="1" fill="currentColor" stroke="none" />
      <path d="M10.1 3.2V2.1h3.8v1.1" />
    </>
  ),
  'works-wall': (
    <>
      <rect x="3" y="4.2" width="18" height="15.6" rx="2.3" />
      <path d="M3.3 8h17.4M3.3 16h17.4M7.5 4.5v3.2M12 4.5v3.2m4.5-3.2v3.2M7.5 16.3v3.2m4.5-3.2v3.2m4.5-3.2v3.2" />
      <path d="m6 15.7 3.5-3.9 2.7 2.7 2.5-2.1 3.3 3.3" />
      <circle cx="15.8" cy="10.2" r=".95" fill="currentColor" stroke="none" />
    </>
  ),
  collections: (
    <>
      <path d="M12 6.7C9.1 4.5 6.5 4.1 3 4.7v13.8c3.3-.7 6.1-.1 9 2 2.9-2.1 5.7-2.7 9-2V9.9" />
      <path d="M12 6.7v13.7M12 6.7c1.1-.9 2.3-1.5 3.6-1.9M6 9.3c1.1 0 2 .3 3 .8m-3 3c1.1 0 2 .3 3 .8m6-.1c1-.5 2-.8 3.1-.8" />
      <path d="M18.5 2.1c.4 2.3 1.1 3 3.4 3.4-2.3.4-3 1.1-3.4 3.4-.4-2.3-1.1-3-3.4-3.4 2.3-.4 3-1.1 3.4-3.4Z" />
    </>
  ),
  'suzuran-feature': (
    <>
      <path d="M10.5 21.4c.5-4.3.8-8.7 2.4-12.8 1-2.5 2.4-4.7 5.4-5.3" />
      <path d="M10.5 21.2C6 19.4 3.4 15.3 3.3 10.7c4.4 1.6 7.1 5.8 7.2 10.5Z" />
      <path d="M10.6 21.2c2.3-3.9 5.4-5.9 9.6-6.8-1.3 3.8-4.8 6.7-9.6 6.8Z" />
      <path d="M15.3 5.2c-2.6-1.3-5.1-.6-6.2 1.6M9.1 6.8c-1.6-.4-3 .5-3.5 1.7l-.5 1.6c1 .9 3.2 1.2 4.7.7l.3-1.5c.3-1.1.1-2.1-1-2.5Z" />
      <path d="M13.4 7.5c2.7-.8 4.5.3 5.3 2.2m-1.9 2.8.3-1.7c.2-1.1 1-1.7 2-1.5 1.1.1 1.6 1 1.5 2.1l-.2 1.3c-1.1.5-2.5.4-3.6-.2Z" />
    </>
  ),
  'stamps-logistics': (
    <>
      <path d="M5.1 3.3h11.7a2 2 0 0 1 2 2v13.4a2 2 0 0 1-2 2H5.1a1.9 1.9 0 0 1-1.9-1.9V5.2a1.9 1.9 0 0 1 1.9-1.9Z" />
      <path d="M6.8 3.6v16.8M9.9 7.1h5.9M10 17.7h5.7M19 7h1.8m-1.8 5h1.8M19 17h1.8" />
      <circle cx="12.8" cy="12.4" r="3" />
      <path d="m11.5 12.4.9.9 1.8-1.9" />
    </>
  ),
  toolbox: (
    <>
      <path d="M8.2 7V5.5a2 2 0 0 1 2-2h3.6a2 2 0 0 1 2 2V7" />
      <rect x="2.7" y="7" width="18.6" height="13.3" rx="2.5" />
      <path d="M3 11.6c2.2 1.1 4.6 1.6 7.3 1.8m3.4 0c2.7-.2 5.1-.7 7.3-1.8" />
      <rect x="10.3" y="11.5" width="3.4" height="4.1" rx=".8" />
      <path d="M6 17.5h2.2m7.6 0H18" />
    </>
  ),
  search: (
    <>
      <circle cx="10.3" cy="10.3" r="6.9" />
      <path d="m15.4 15.4 5.3 5.3M7.2 10.1a3.3 3.3 0 0 1 3.3-3.3" />
    </>
  ),
  close: (
    <>
      <path d="M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5" />
    </>
  ),
};

function DockIcon({ name }: DockIconProps): React.ReactElement {
  return (
    <svg
      className="mobile-bottom-dock__icon"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICON_ART[name]}
    </svg>
  );
}

function normalizeCount(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value) || value <= 0) {
    return 0;
  }

  return Math.min(Number.MAX_SAFE_INTEGER, Math.trunc(value));
}

function DockBadge({ count }: DockBadgeProps): React.ReactElement | null {
  if (count <= 0) return null;

  return (
    <span className="mobile-bottom-dock__badge" aria-hidden="true">
      {count > 99 ? '99+' : count}
    </span>
  );
}

function getTopicLabel(activeView: ViewId): string {
  switch (activeView) {
    case 'suzuran-feature':
      return '专题，当前为《铃兰》';
    case 'stamps-logistics':
      return '专题，当前为旅行白皮书';
    case 'collections':
      return '专题，当前为专题图鉴';
    default:
      return '专题';
  }
}

export function MobileBottomDock({
  activeView,
  onSelectView,
  onOpenToolbox,
  onOpenSearch,
  season,
  timeOfDay,
  collectedStampCount,
  toolboxOpenCount = 0,
}: MobileBottomDockProps): React.ReactElement {
  const theme: ThemeVariant = `${season}-${timeOfDay}`;

  const section =
    activeView === 'suzuran-feature' || activeView === 'stamps-logistics'
      ? 'collections'
      : activeView;

  const stampCount = normalizeCount(collectedStampCount);
  const toolCount = normalizeCount(toolboxOpenCount);

  const topicLabel = `${getTopicLabel(activeView)}${
    stampCount > 0 ? `，已收集 ${stampCount} 枚印章` : ''
  }`;

  const toolboxLabel =
    toolCount > 0 ? `百宝箱，已打开 ${toolCount} 次` : '百宝箱';

  const [panelOpen, setPanelOpen] = React.useState(false);

  const dockRef = React.useRef<HTMLElement>(null);
  const topicButtonRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const panelOpenRef = React.useRef(false);
  const holdRef = React.useRef<HoldGesture | null>(null);
  const suppressedClickRef = React.useRef<AlternateSlot | null>(null);

  const panelId = React.useId();
  const topicHelpId = React.useId();
  const toolboxHelpId = React.useId();

  const cancelHold = React.useCallback((): void => {
    const hold = holdRef.current;

    if (hold) {
      window.clearTimeout(hold.timer);
      holdRef.current = null;
    }
  }, []);

  const dismissPanel = React.useCallback((restoreFocus: boolean): void => {
    if (!panelOpenRef.current) return;

    panelOpenRef.current = false;
    setPanelOpen(false);

    if (restoreFocus) {
      topicButtonRef.current?.focus({ preventScroll: true });
    }
  }, []);

  const showPanel = React.useCallback((): void => {
    if (panelOpenRef.current) return;

    panelOpenRef.current = true;
    setPanelOpen(true);
  }, []);

  React.useEffect(() => {
    void syncNativeStatusBar(theme);
  }, [theme]);

  React.useEffect(
    () => bindMobileNavigation(activeView, onSelectView),
    [activeView, onSelectView],
  );

  React.useEffect(() => {
    cancelHold();
    dismissPanel(false);
  }, [activeView, cancelHold, dismissPanel]);

  React.useEffect(() => {
    let releaseBackHandler: (() => void) | undefined;

    const handleBack = (): boolean => {
      if (!panelOpenRef.current) return false;

      cancelHold();
      dismissPanel(true);
      return true;
    };

    const updateViewport = (): void => {
      const mobile = window.innerWidth <= 768;

      if (mobile || isAndroidNativeApp()) {
        if (!releaseBackHandler) {
          releaseBackHandler = registerAndroidBackHandler(handleBack);
        }
      } else {
        releaseBackHandler?.();
        releaseBackHandler = undefined;
      }

      if (!mobile) {
        cancelHold();
        dismissPanel(false);
      }
    };

    const handleVisibilityChange = (): void => {
      if (document.visibilityState !== 'visible') {
        cancelHold();
      }
    };

    updateViewport();

    window.addEventListener('resize', updateViewport);
    window.addEventListener('blur', cancelHold);
    window.addEventListener('pagehide', cancelHold);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      releaseBackHandler?.();
      cancelHold();

      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('blur', cancelHold);
      window.removeEventListener('pagehide', cancelHold);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [cancelHold, dismissPanel]);

  React.useEffect(() => {
    if (!panelOpen) return;

    const panel = panelRef.current;
    const currentButton = panel?.querySelector<HTMLButtonElement>(
      'button[aria-current="page"]',
    );

    const firstDestination = panel?.querySelector<HTMLButtonElement>(
      'button[data-view]',
    );

    (currentButton ?? firstDestination)?.focus({ preventScroll: true });

    const handleOutsideInteraction = (event: Event): void => {
      const target = event.target;

      if (target instanceof Node && !dockRef.current?.contains(target)) {
        dismissPanel(false);
      }
    };

    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return;

      event.preventDefault();
      event.stopPropagation();
      cancelHold();
      dismissPanel(true);
    };

    const releasePanelBackHandler = registerAndroidBackHandler(() => {
      if (!panelOpenRef.current) return false;

      cancelHold();
      dismissPanel(true);
      return true;
    });

    document.addEventListener('pointerdown', handleOutsideInteraction, true);
    document.addEventListener('focusin', handleOutsideInteraction, true);
    document.addEventListener('keydown', handleEscape, true);

    return () => {
      releasePanelBackHandler();

      document.removeEventListener('pointerdown', handleOutsideInteraction, true);
      document.removeEventListener('focusin', handleOutsideInteraction, true);
      document.removeEventListener('keydown', handleEscape, true);
    };
  }, [panelOpen, cancelHold, dismissPanel]);

  function selectView(view: ViewId): void {
    const restoreFocus =
      panelRef.current?.contains(document.activeElement) === true;

    cancelHold();
    dismissPanel(restoreFocus);
    triggerLightHaptic();
    onSelectView(view);
  }

  function openToolbox(): void {
    cancelHold();
    dismissPanel(false);
    triggerLightHaptic();
    onOpenToolbox();
  }

  function openSearch(): void {
    cancelHold();
    dismissPanel(false);
    triggerLightHaptic();
    onOpenSearch();
  }

  function activateAlternate(slot: AlternateSlot): void {
    if (slot === 'toolbox') {
      openSearch();
      return;
    }

    triggerLightHaptic();
    showPanel();
  }

  function activateSlot(slot: AlternateSlot): void {
    if (slot === 'toolbox') {
      openToolbox();
      return;
    }

    if (panelOpenRef.current) {
      triggerLightHaptic();
      dismissPanel(true);
      return;
    }

    if (activeView === 'collections') {
      activateAlternate('collections');
      return;
    }

    selectView('collections');
  }

  function getGestureProps(
    slot: AlternateSlot,
  ): React.ButtonHTMLAttributes<HTMLButtonElement> {
    return {
      onPointerDown(event) {
        if (event.isPrimary === false) return;

        cancelHold();
        suppressedClickRef.current = null;

        if (event.button !== 0) return;

        const { pointerId, clientX, clientY } = event;

        const timer = window.setTimeout(() => {
          const hold = holdRef.current;

          if (!hold || hold.pointerId !== pointerId) return;

          holdRef.current = null;
          suppressedClickRef.current = slot;
          activateAlternate(slot);
        }, HOLD_DURATION_MS);

        holdRef.current = {
          pointerId,
          startX: clientX,
          startY: clientY,
          timer,
        };
      },

      onPointerMove(event) {
        const hold = holdRef.current;

        if (!hold || hold.pointerId !== event.pointerId) return;

        const distance = Math.hypot(
          event.clientX - hold.startX,
          event.clientY - hold.startY,
        );

        if (distance > HOLD_MOVEMENT_LIMIT) {
          suppressedClickRef.current = slot;
          cancelHold();
        }
      },

      onPointerUp(event) {
        if (holdRef.current?.pointerId === event.pointerId) {
          cancelHold();
        }
      },

      onPointerCancel(event) {
        if (holdRef.current?.pointerId === event.pointerId) {
          cancelHold();
        }
      },

      onPointerLeave(event) {
        if (holdRef.current?.pointerId === event.pointerId) {
          cancelHold();
        }
      },

      onLostPointerCapture(event) {
        if (holdRef.current?.pointerId === event.pointerId) {
          cancelHold();
        }
      },

      onContextMenu(event) {
        event.preventDefault();

        if (suppressedClickRef.current === slot) return;

        cancelHold();
        suppressedClickRef.current = slot;
        activateAlternate(slot);
      },

      onKeyDown(event) {
        if (event.key === 'Enter' || event.key === ' ') {
          suppressedClickRef.current = null;
          cancelHold();
          return;
        }

        const alternateKey =
          event.key === 'ArrowUp' ||
          event.key === 'ContextMenu' ||
          (event.shiftKey && event.key === 'F10');

        if (!alternateKey) return;

        event.preventDefault();

        if (event.repeat) return;

        cancelHold();
        suppressedClickRef.current = slot;
        activateAlternate(slot);
      },

      onClick(event) {
        cancelHold();

        if (suppressedClickRef.current === slot && event.detail > 0) {
          suppressedClickRef.current = null;
          event.preventDefault();
          return;
        }

        suppressedClickRef.current = null;
        activateSlot(slot);
      },
    };
  }

  return (
    <nav
      ref={dockRef}
      className="mobile-bottom-dock"
      role="navigation"
      aria-label="旅行主导航"
      data-theme={theme}
      data-section={section}
      data-active-view={activeView}
      data-mobile-dock=""
    >
      <span className="mobile-bottom-dock__rail" aria-hidden="true">
        <span className="mobile-bottom-dock__train" />
      </span>

      {PRIMARY_DESTINATIONS.map(({ view, label }) => (
        <button
          key={view}
          type="button"
          className="mobile-bottom-dock__item"
          data-slot={view}
          data-view={view}
          aria-label={label}
          aria-current={section === view ? 'page' : undefined}
          onClick={() => selectView(view)}
        >
          <DockIcon name={view} />
          <span className="mobile-bottom-dock__label">{label}</span>
        </button>
      ))}

      <button
        {...getGestureProps('collections')}
        ref={topicButtonRef}
        type="button"
        className="mobile-bottom-dock__item"
        data-slot="collections"
        data-view="collections"
        aria-label={topicLabel}
        aria-current={section === 'collections' ? 'page' : undefined}
        aria-haspopup="dialog"
        aria-expanded={panelOpen}
        aria-controls={panelOpen ? panelId : undefined}
        aria-describedby={topicHelpId}
        aria-keyshortcuts="ArrowUp Shift+F10"
        title="专题 · 长按打开《铃兰》和旅行白皮书"
      >
        <DockIcon name="collections" />
        <span className="mobile-bottom-dock__label">专题</span>
        <DockBadge count={stampCount} />
      </button>

      <button
        {...getGestureProps('toolbox')}
        type="button"
        className="mobile-bottom-dock__item"
        data-slot="toolbox"
        aria-label={toolboxLabel}
        aria-haspopup="dialog"
        aria-describedby={toolboxHelpId}
        aria-keyshortcuts="ArrowUp Shift+F10"
        title="百宝箱 · 长按全站搜索"
      >
        <DockIcon name="toolbox" />
        <span className="mobile-bottom-dock__label">百宝箱</span>
        <DockBadge count={toolCount} />
      </button>

      <span id={topicHelpId} className="mobile-bottom-dock__sr-only">
        轻点进入专题图鉴。长按、按向上方向键或在专题图鉴中再次轻点，可打开《铃兰》、旅行白皮书和搜索入口。
      </span>

      <span id={toolboxHelpId} className="mobile-bottom-dock__sr-only">
        轻点打开旅行工具抽屉，长按或按向上方向键直接搜索。
      </span>

      {panelOpen && (
        <div
          ref={panelRef}
          id={panelId}
          className="mobile-bottom-dock__panel"
          role="dialog"
          aria-label="专题与旅行快捷入口"
        >
          <div className="mobile-bottom-dock__panel-header">
            <h2 className="mobile-bottom-dock__panel-title">快速前往</h2>

            <button
              type="button"
              className="mobile-bottom-dock__close"
              aria-label="关闭快捷入口"
              onClick={() => {
                triggerLightHaptic();
                dismissPanel(true);
              }}
            >
              <DockIcon name="close" />
            </button>
          </div>

          {TOPIC_DESTINATIONS.map(({ view, label }) => (
            <button
              key={view}
              type="button"
              className="mobile-bottom-dock__shortcut"
              data-view={view}
              aria-current={activeView === view ? 'page' : undefined}
              aria-label={
                view === 'stamps-logistics' && stampCount > 0
                  ? `${label}，已收集 ${stampCount} 枚印章`
                  : label
              }
              onClick={() => selectView(view)}
            >
              <DockIcon name={view} />
              <span>{label}</span>
            </button>
          ))}

          <button
            type="button"
            className="mobile-bottom-dock__shortcut"
            aria-label="全站搜索"
            aria-haspopup="dialog"
            onClick={openSearch}
          >
            <DockIcon name="search" />
            <span>全站搜索</span>
          </button>
        </div>
      )}
    </nav>
  );
}

export default MobileBottomDock;
