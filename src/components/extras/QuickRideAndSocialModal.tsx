import * as React from 'react';
import { isAndroidNativeApp, saveAndroidFile } from '../../utils/nativeBridge';
import type { DayPlan, HotelStay, Season, Spot } from '../../types/travel';
import {
  GO_TAXI_GUIDE_URL,
  SOCIAL_PLATFORM_IDS,
  SOCIAL_PLATFORM_NAMES,
  buildGoTaxiUrl,
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsNamedDirectionsUrl,
  buildGoogleMapsPlaceSearchUrl,
  buildSocialShareBundle,
  buildUberRideUrl,
  buildYahooTransitSearchUrl,
  coordinateText,
  estimateJapanTaxiFare,
  fitXPostText,
  getSeasonDayPlans,
  greatCircleDistanceKm,
  hasValidCoordinates,
  normalizeShareUrl,
  resolveSocialShare,
} from '../../utils/deepLinks';
import type {
  DirectionsMode,
  GeoCoordinate,
  RidePoint,
  SocialPlatformId,
  SocialShareAction,
  SocialShareInput,
} from '../../utils/deepLinks';

export interface QuickRideAndSocialModalProps {
  isOpen: boolean;
  onClose: () => void;
  season: Season;
  activeDayPlan: DayPlan;
  allDayPlans: DayPlan[];
  poiMap: Record<string, Spot>;
  selectedSpot?: Spot | null;
  shareUrl: string;
  collectedStampCount: number;
}

type MainTab = 'ride' | 'social' | 'cover';
type ShareScope = 'day' | 'spot' | 'all';
type CoverRatio = '3:4' | '9:16' | '16:9';
type CoverTone = 'auto' | 'day' | 'night';

interface TripData {
  season: Season;
  day: DayPlan;
  days: DayPlan[];
  spots: Spot[];
  poiMap: Record<string, Spot>;
  selected: Spot | null;
  shareUrl: string;
  stamps: number;
}

interface Place {
  id: string;
  zh: string;
  ja: string;
  area: string;
  query: string;
  point: RidePoint | null;
}

interface Notice {
  message: string;
  manual: string;
}

type Report = (message: string, manual?: string) => void;

interface NativePlugins {
  Share: {
    share: (data: {
      title?: string;
      text?: string;
      url?: string;
      files?: string[];
      dialogTitle?: string;
    }) => Promise<unknown>;
  };
  Clipboard: {
    write: (data: { string: string }) => Promise<unknown>;
  };
  AppLauncher: {
    openUrl: (data: { url: string }) => Promise<{
      completed?: boolean;
    }>;
  };
  Browser: {
    open: (data: { url: string }) => Promise<unknown>;
  };
  Filesystem: {
    writeFile: (data: {
      path: string;
      data: string;
      directory: 'CACHE' | 'DOCUMENTS';
      recursive?: boolean;
    }) => Promise<{ uri: string }>;
  };
}

interface CapacitorRuntime {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  isPluginAvailable?: (name: string) => boolean;
  Plugins?: Partial<NativePlugins>;
}

interface DeviceShareData {
  title?: string;
  text?: string;
  url?: string;
  files?: File[];
}

interface ShareNavigator {
  share?: (data: DeviceShareData) => Promise<void>;
  canShare?: (data: DeviceShareData) => boolean;
}

const NoticeContext = React.createContext<
  React.Dispatch<React.SetStateAction<Notice | null>> | null
>(null);

const TABS: readonly { id: MainTab; name: string; code: string }[] = [
  { id: 'ride', name: '打车导航', code: '01' },
  { id: 'social', name: '社交分享', code: '02' },
  { id: 'cover', name: '封面工坊', code: '03' },
];

const SCOPES: readonly { id: ShareScope; name: string }[] = [
  { id: 'day', name: '当前这一天行程' },
  { id: 'spot', name: '当前选中景点' },
  { id: 'all', name: '全 60 天总览' },
];

const RATIOS: readonly CoverRatio[] = ['3:4', '9:16', '16:9'];

const COVER_SIZES: Record<
  CoverRatio,
  { width: number; height: number; label: string; caption: string }
> = {
  '3:4': {
    width: 540,
    height: 720,
    label: '胶片手账',
    caption: '小红书 / 朋友圈',
  },
  '9:16': {
    width: 540,
    height: 960,
    label: '竖版物语',
    caption: 'Instagram Story / 微信状态',
  },
  '16:9': {
    width: 960,
    height: 540,
    label: '旅行电影',
    caption: 'B站 / YouTube',
  },
};

function useReport(): Report {
  const setNotice = React.useContext(NoticeContext);

  return React.useCallback(
    (message: string, manual = '') => {
      setNotice?.({ message, manual });
    },
    [setNotice],
  );
}

function nativePlugin<K extends keyof NativePlugins>(
  key: K,
): NativePlugins[K] | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }

  try {
    const runtime = (
      window as Window & { Capacitor?: CapacitorRuntime }
    ).Capacitor;

    if (!runtime) {
      return undefined;
    }

    if (runtime.isNativePlatform && !runtime.isNativePlatform()) {
      return undefined;
    }

    if (
      !runtime.isNativePlatform &&
      runtime.getPlatform?.() === 'web'
    ) {
      return undefined;
    }

    if (
      runtime.isPluginAvailable &&
      !runtime.isPluginAvailable(key)
    ) {
      return undefined;
    }

    return runtime.Plugins?.[key];
  } catch {
    return undefined;
  }
}

function isCancelled(error: unknown): boolean {
  if (error instanceof Error) {
    return (
      error.name === 'AbortError' ||
      /cancel|dismiss|取消/i.test(error.message)
    );
  }

  return typeof error === 'string' && /cancel|dismiss|取消/i.test(error);
}

function focusElement(element: HTMLElement | null): void {
  if (!element || !element.isConnected) {
    return;
  }

  try {
    element.focus({ preventScroll: true });
  } catch {
    try {
      element.focus();
    } catch {
      return;
    }
  }
}

function money(value: number): string {
  return Math.round(value).toLocaleString('ja-JP');
}

function smallText(value: string, limit: number): string {
  const units = Array.from(value.replace(/\s+/g, ' ').trim());

  return units.length <= limit
    ? units.join('')
    : `${units.slice(0, Math.max(1, limit - 1)).join('')}…`;
}

function normalizeName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[\s・･,，、。\-—_()（）]/g, '');
}

function japaneseNightNow(): boolean {
  const hour = (new Date().getUTCHours() + 9) % 24;
  return hour >= 22 || hour < 5;
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (!text || typeof document === 'undefined') {
    return false;
  }

  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard?.writeText
    ) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 部分 WebView 只允许原生剪贴板接口。
  }

  try {
    const clipboard = nativePlugin('Clipboard');

    if (clipboard) {
      await clipboard.write({ string: text });
      return true;
    }
  } catch {
    // 继续使用当前对话框内的可选中文本。
  }

  let field: HTMLTextAreaElement | null = null;
  const previous =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

  try {
    const host =
      previous?.closest('dialog[open]') ??
      document.querySelector('dialog.qrs[open]') ??
      document.body;

    field = document.createElement('textarea');
    field.value = text;
    field.readOnly = true;
    field.setAttribute('aria-label', '复制内容');
    field.style.cssText =
      'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;font-size:16px;padding:0;border:0;';
    host.appendChild(field);
    focusElement(field);
    field.select();
    field.setSelectionRange(0, text.length);

    return (
      typeof document.execCommand === 'function' &&
      document.execCommand('copy')
    );
  } catch {
    return false;
  } finally {
    field?.remove();
    focusElement(previous);
  }
}

async function copyWithFeedback(
  text: string,
  report: Report,
  success = '文案已复制',
): Promise<void> {
  if (!text.trim()) {
    report('当前没有可复制的内容。');
    return;
  }

  const copied = await copyToClipboard(text);

  if (copied) {
    report(success);
  } else {
    report('设备未开放剪贴板权限，可长按下方文字复制。', text);
  }
}

async function shareText(
  action: SocialShareAction,
  title: string,
  report: Report,
): Promise<void> {
  if (!action.copyText.trim()) {
    report('请先填写分享内容。');
    return;
  }

  const data: DeviceShareData = {
    title,
    text: action.nativeText,
    ...(action.link ? { url: action.link } : {}),
  };

  if (typeof navigator !== 'undefined') {
    try {
      const device = navigator as ShareNavigator;

      if (
        device.share &&
        (!device.canShare || device.canShare(data))
      ) {
        await device.share(data);
        report('已交给系统分享。');
        return;
      }
    } catch (error) {
      if (isCancelled(error)) {
        return;
      }
    }
  }

  try {
    const share = nativePlugin('Share');

    if (share) {
      await share.share({
        title,
        text: action.nativeText,
        ...(action.link ? { url: action.link } : {}),
        dialogTitle: '分享日本旅行手账',
      });
      report('已交给系统分享。');
      return;
    }
  } catch (error) {
    if (isCancelled(error)) {
      return;
    }
  }

  await copyWithFeedback(
    action.copyText,
    report,
    '系统分享不可用，内容已复制，可切换到目标应用粘贴。',
  );
}

async function openNativeLink(
  url: string,
  report: Report,
): Promise<void> {
  try {
    const launcher = nativePlugin('AppLauncher');

    if (launcher) {
      const result = await launcher.openUrl({ url });

      if (result?.completed !== false) {
        return;
      }
    }
  } catch {
    // 系统没有匹配的应用时，继续打开网页。
  }

  try {
    const browser = nativePlugin('Browser');

    if (browser) {
      await browser.open({ url });
      return;
    }
  } catch {
    // 将原始链接交给用户选择浏览器。
  }

  report('无法直接打开外部应用，可复制下方链接到浏览器。', url);
}

interface ExternalLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
  title?: string;
  onFollow?: () => void;
}

function ExternalLink({
  href,
  children,
  className = 'qr-btn',
  title,
  onFollow,
}: ExternalLinkProps) {
  const report = useReport();
  const safe = normalizeShareUrl(href);

  if (!safe) {
    return (
      <span
        className={`${className} qr-disabled`}
        aria-disabled="true"
        title={title}
      >
        {children}
      </span>
    );
  }

  return (
    <a
      className={className}
      href={safe}
      target="_blank"
      rel="noopener noreferrer"
      title={title}
      onClick={(event) => {
        onFollow?.();

        if (
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }

        if (nativePlugin('AppLauncher') || nativePlugin('Browser')) {
          event.preventDefault();
          void openNativeLink(safe, report);
        }
      }}
    >
      {children}
    </a>
  );
}

type IconName =
  | 'close'
  | 'arrow'
  | 'swap'
  | 'copy'
  | 'share'
  | 'photo'
  | 'train'
  | 'pin'
  | 'car'
  | 'walk'
  | 'download'
  | 'locate'
  | 'expand'
  | 'back'
  | 'check';

function Icon({
  name,
  size = 18,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, React.ReactNode> = {
    close: <path d="M6 6l12 12M18 6L6 18" />,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    swap: (
      <path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4" />
    ),
    copy: (
      <>
        <rect x="8" y="8" width="13" height="13" rx="3" />
        <path d="M15 5V4a2 2 0 0 0-2-2H5a3 3 0 0 0-3 3v8a2 2 0 0 0 2 2h1" />
      </>
    ),
    share: (
      <>
        <circle cx="18" cy="5" r="3" />
        <circle cx="5" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <path d="m8 11 7-4M8 13l7 4" />
      </>
    ),
    photo: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <circle cx="9" cy="9" r="2" />
        <path d="m4 18 5-5 3 3 5-6 4 5" />
      </>
    ),
    train: (
      <>
        <rect x="5" y="2" width="14" height="17" rx="4" />
        <path d="M5 11h14M12 3v8M8 19l-3 3m11-3 3 3M9 15h.1m5.9 0h.1" />
      </>
    ),
    pin: (
      <>
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.7" />
      </>
    ),
    car: (
      <>
        <path d="m4 10 2-5a2 2 0 0 1 2-1h8a2 2 0 0 1 2 1l2 5M3 11h18v7H3zM5 18v3m14-3v3M6 14h2m8 0h2" />
      </>
    ),
    walk: (
      <>
        <circle cx="14" cy="4" r="2" />
        <path d="m5 12 4-4 4-1 3 5 4 1m-8-5-2 7-5 6m6-7 5 3 1 5" />
      </>
    ),
    download: (
      <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
    ),
    locate: (
      <>
        <circle cx="12" cy="12" r="7" />
        <circle cx="12" cy="12" r="2" />
        <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
      </>
    ),
    expand: (
      <path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6" />
    ),
    back: <path d="M20 12H4m7-7-7 7 7 7" />,
    check: <path d="m4 12 5 5L20 6" />,
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
    >
      {paths[name]}
    </svg>
  );
}

function PlatformMark({ id }: { id: SocialPlatformId }) {
  let artwork: React.ReactNode;

  switch (id) {
    case 'wechat':
      artwork = (
        <>
          <path
            fill="currentColor"
            d="M2 11c0-4.5 4.3-8 9.5-8S21 6.5 21 11c0 4.4-4.3 8-9.5 8-1.1 0-2.1-.1-3.1-.4L4 21l1.1-4.1A7.5 7.5 0 0 1 2 11Z"
          />
          <circle cx="8" cy="10" r="1.2" fill="#079958" />
          <circle cx="14.5" cy="10" r="1.2" fill="#079958" />
          <path
            fill="currentColor"
            stroke="#079958"
            strokeWidth="1.1"
            d="M13 19c0-3.8 3.8-7 8.5-7S30 15.2 30 19s-3.8 7-8.5 7c-1 0-2-.1-2.9-.4L15 28l.7-3.7A6.3 6.3 0 0 1 13 19Z"
          />
          <circle cx="18.5" cy="18.5" r="1" fill="#079958" />
          <circle cx="24" cy="18.5" r="1" fill="#079958" />
        </>
      );
      break;

    case 'qq':
      artwork = (
        <text
          x="16"
          y="21"
          textAnchor="middle"
          fill="currentColor"
          fontSize="15"
          fontWeight="900"
          fontFamily="Arial,sans-serif"
        >
          QQ
        </text>
      );
      break;

    case 'xiaohongshu':
      artwork = (
        <text
          x="16"
          y="20"
          textAnchor="middle"
          fill="currentColor"
          fontSize="9.5"
          fontWeight="900"
        >
          小红书
        </text>
      );
      break;

    case 'bilibili':
      artwork = (
        <g
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
        >
          <rect x="4" y="9" width="24" height="17" rx="4" />
          <path d="m10 4 5 5m7-5-5 5M11 15v5m10-5v5" />
        </g>
      );
      break;

    case 'x':
      artwork = (
        <path
          fill="currentColor"
          d="M5 4h7l5.6 7.8L24.5 4H28l-8.8 10.1L28 28h-7.2l-6.1-8.6L7.2 28H4l9.2-10.8Zm4.4 2.5L22.1 25.6h1.7L11.1 6.5Z"
        />
      );
      break;

    case 'instagram':
      artwork = (
        <g fill="none" stroke="currentColor" strokeWidth="2.6">
          <rect x="4" y="4" width="24" height="24" rx="7" />
          <circle cx="16" cy="16" r="5.7" />
          <circle cx="23.2" cy="8.9" r="1.1" fill="currentColor" />
        </g>
      );
      break;

    case 'youtube':
      artwork = (
        <>
          <rect
            x="2"
            y="7"
            width="28"
            height="18"
            rx="5"
            fill="currentColor"
          />
          <path d="m13 11 9 5-9 5Z" fill="#e00022" />
        </>
      );
      break;

    case 'weibo':
      artwork = (
        <>
          <path
            fill="currentColor"
            d="M5 17c2-4.6 8.3-9.3 11.7-8.6 2 .4 1.6 2.6 1 4.1 4-1.6 7.6-.9 7.3 2.6 3 .9 4.5 3.2 3.4 5.7C26.3 26.1 16.5 29 9 26.4 3.8 24.5 2.6 20.8 5 17Z"
          />
          <ellipse
            cx="15.2"
            cy="20"
            rx="7.7"
            ry="4.7"
            fill="#dc352a"
            transform="rotate(-12 15 20)"
          />
          <circle cx="13.8" cy="19.7" r="2.2" fill="white" />
          <path
            d="M22 4c4.3-.3 7.4 2.8 7 7m-6.5-3.7c2-.2 3 1 2.9 2.9"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      );
      break;
  }

  return (
    <span className="qr-brand">
      <svg aria-hidden="true" width="31" height="31" viewBox="0 0 32 32">
        {artwork}
      </svg>
    </span>
  );
}

function discoverNight(element: HTMLElement): boolean {
  let ancestor: HTMLElement | null = element.parentElement;

  while (ancestor) {
    const indicators = [
      ancestor.getAttribute('data-theme'),
      ancestor.getAttribute('data-theme-variant'),
      ancestor.getAttribute('data-time-of-day'),
      ancestor.getAttribute('data-time'),
      ancestor.getAttribute('data-mode'),
      ancestor.getAttribute('data-color-scheme'),
      ancestor.getAttribute('class'),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    if (/(?:^|[\s_-])(night|dark)(?:$|[\s_-])/.test(indicators)) {
      return true;
    }

    if (/(?:^|[\s_-])(day|light)(?:$|[\s_-])/.test(indicators)) {
      return false;
    }

    ancestor = ancestor.parentElement;
  }

  try {
    const styles = window.getComputedStyle(
      element.parentElement ?? document.documentElement,
    );

    const theme = [
      styles.getPropertyValue('--theme-variant'),
      styles.getPropertyValue('--time-of-day'),
      styles.getPropertyValue('--theme-mode'),
    ]
      .join(' ')
      .toLowerCase();

    if (/night|dark/.test(theme)) {
      return true;
    }

    if (/day|light/.test(theme)) {
      return false;
    }

    if (styles.colorScheme === 'dark') {
      return true;
    }

    if (styles.colorScheme === 'light') {
      return false;
    }
  } catch {
    return false;
  }

  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

function useThemeNight(
  dialog: React.RefObject<HTMLDialogElement | null>,
): boolean {
  const [night, setNight] = React.useState(false);

  React.useEffect(() => {
    const node = dialog.current;

    if (!node || typeof window === 'undefined') {
      return;
    }

    const update = () => {
      setNight(discoverNight(node));
    };

    update();

    const observer =
      typeof MutationObserver === 'function'
        ? new MutationObserver(update)
        : null;

    let current: HTMLElement | null = node.parentElement;

    while (current) {
      observer?.observe(current, {
        attributes: true,
        attributeFilter: [
          'class',
          'style',
          'data-theme',
          'data-theme-variant',
          'data-time-of-day',
          'data-time',
          'data-mode',
          'data-color-scheme',
        ],
      });

      current = current.parentElement;
    }

    const media =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

    if (media?.addEventListener) {
      media.addEventListener('change', update);
    } else {
      media?.addListener?.(update);
    }

    return () => {
      observer?.disconnect();

      if (media?.removeEventListener) {
        media.removeEventListener('change', update);
      } else {
        media?.removeListener?.(update);
      }
    };
  }, [dialog]);

  return night;
}

function spotPlace(spot: Spot): Place {
  const zh = spot.nameZh.trim() || spot.nameJa.trim() || '目的地';
  const ja = spot.nameJa.trim() || zh;

  return {
    id: `poi:${spot.id}`,
    zh,
    ja,
    area: [spot.prefecture, spot.city].filter(Boolean).join(' · '),
    query: [spot.prefecture, spot.city, ja].filter(Boolean).join(' '),
    point: hasValidCoordinates(spot)
      ? { lat: spot.lat, lng: spot.lng, name: ja }
      : null,
  };
}

function hotelPlace(
  id: string,
  hotel: HotelStay,
  trip: TripData,
): Place {
  const zh = hotel.nameZh.trim() || hotel.nameJa.trim() || '住宿地点';
  const ja = hotel.nameJa.trim() || zh;
  const names = [normalizeName(zh), normalizeName(ja)].filter(Boolean);

  let match = hotel.poiId ? trip.poiMap[hotel.poiId] : undefined;

  if (!match || !hasValidCoordinates(match)) {
    const candidates = trip.spots.filter(
      (spot) =>
        hasValidCoordinates(spot) &&
        [normalizeName(spot.nameZh), normalizeName(spot.nameJa)].some(
          (name) => Boolean(name) && names.includes(name),
        ),
    );

    match = candidates.length === 1 ? candidates[0] : undefined;
  }

  return {
    id,
    zh,
    ja,
    area: hotel.area,
    query: [hotel.area, ja].filter(Boolean).join(' '),
    point:
      match && hasValidCoordinates(match)
        ? { lat: match.lat, lng: match.lng, name: ja }
        : null,
  };
}

function readCoordinates(value: string): GeoCoordinate | null {
  const pieces = value.trim().split(/[,，、\s]+/);

  if (
    pieces.length !== 2 ||
    !pieces.every((piece) => /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(piece))
  ) {
    return null;
  }

  const point = {
    lat: Number(pieces[0]),
    lng: Number(pieces[1]),
  };

  return hasValidCoordinates(point) ? point : null;
}

function withCoordinates(place: Place, value: string): Place {
  if (place.point || !value.trim()) {
    return place;
  }

  const coordinates = readCoordinates(value);

  return coordinates
    ? {
        ...place,
        point: {
          ...coordinates,
          name: place.ja,
        },
      }
    : place;
}

function resolveTripSpot(trip: TripData): Spot | null {
  if (trip.selected) {
    return trip.selected;
  }

  for (const item of trip.day.spots) {
    const spot = trip.poiMap[item.poiId];

    if (spot) {
      return spot;
    }
  }

  return trip.spots[0] ?? null;
}

function LocationFix({
  onFix,
  hasFix,
}: {
  onFix: (point: GeoCoordinate) => void;
  hasFix: boolean;
}) {
  const [pending, setPending] = React.useState(false);
  const request = React.useRef(0);
  const report = useReport();

  React.useEffect(
    () => () => {
      request.current += 1;
    },
    [],
  );

  const locate = () => {
    if (pending) {
      return;
    }

    const token = ++request.current;

    try {
      if (
        typeof navigator === 'undefined' ||
        !navigator.geolocation
      ) {
        report('设备未提供定位接口。仍可打开地图或 Uber 获取当前位置。');
        return;
      }

      setPending(true);

      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (request.current !== token) {
            return;
          }

          setPending(false);

          const fix = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };

          if (!hasValidCoordinates(fix)) {
            report('本次定位没有返回有效坐标。');
            return;
          }

          onFix(fix);
          report('已用本次定位计算参考费用，位置只保留在当前窗口。');
        },
        (error) => {
          if (request.current !== token) {
            return;
          }

          setPending(false);

          report(
            error.code === 1
              ? '定位权限未开启，可以选择已收录的起点。'
              : '暂时无法定位，请检查设备定位服务后重试。',
          );
        },
        {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 60000,
        },
      );
    } catch {
      setPending(false);
      report('当前环境无法启动定位，可以直接使用地图定位。');
    }
  };

  return (
    <button
      type="button"
      className="qr-link-button"
      disabled={pending}
      onClick={locate}
    >
      <Icon name="locate" size={15} />
      {pending ? '正在定位' : hasFix ? '更新定位估价' : '定位估价'}
    </button>
  );
}

function PlacePicker({
  label,
  value,
  positions,
  current,
  onChange,
}: {
  label: string;
  value: string;
  positions: Place[];
  current: boolean;
  onChange: (id: string) => void;
}) {
  const [filter, setFilter] = React.useState('');
  const [searching, setSearching] = React.useState(false);

  const keyword = normalizeName(filter);

  const visible = positions.filter(
    (position) =>
      !keyword ||
      position.id === value ||
      normalizeName(
        `${position.zh}${position.ja}${position.area}`,
      ).includes(keyword),
  );

  return (
    <div className="qr-field">
      <div className="qr-between">
        <span className="qr-label">{label}</span>
        {positions.length > 12 && (
          <button
            type="button"
            className="qr-link-button"
            aria-expanded={searching}
            onClick={() => {
              if (searching) {
                setFilter('');
              }

              setSearching(!searching);
            }}
          >
            {searching ? '收起筛选' : '筛选地点'}
          </button>
        )}
      </div>

      {searching && (
        <label className="qr-field">
          <span className="qr-tiny">输入中文名、日文名或城市</span>
          <input
            type="search"
            className="qr-input"
            value={filter}
            aria-label={`筛选${label}`}
            onChange={(event) => setFilter(event.currentTarget.value)}
          />
        </label>
      )}

      <select
        className="qr-input"
        value={value}
        aria-label={label}
        onChange={(event) => onChange(event.currentTarget.value)}
      >
        {current && <option value="">◎ 我的当前位置</option>}

        {visible.map((position) => (
          <option key={position.id} value={position.id}>
            {position.zh}
            {position.ja !== position.zh ? ` · ${position.ja}` : ''}
            {position.area ? `（${position.area}）` : ''}
          </option>
        ))}
      </select>

      {searching && keyword && (
        <span className="qr-tiny">
          可选地点 {visible.length} 个，保留当前选择
        </span>
      )}
    </div>
  );
}

function RideActions({
  from,
  to,
  night,
  fix,
}: {
  from: Place | null;
  to: Place;
  night: boolean;
  fix: GeoCoordinate | null;
}) {
  const start = from ? from.point : fix;
  const end = to.point;

  const km =
    start && end
      ? greatCircleDistanceKm(start, end) * 1.25
      : null;

  const same =
    Boolean(from && from.id === to.id) ||
    (km !== null && km < 0.01);

  const estimate =
    km !== null && !same
      ? estimateJapanTaxiFare(km, night)
      : null;

  const uber =
    !same && end && (!from || from.point)
      ? buildUberRideUrl({
          dropoff: end,
          ...(from?.point ? { pickup: from.point } : {}),
        })
      : '';

  const go = end
    ? buildGoTaxiUrl({ ...end, nameJa: to.ja })
    : null;

  const direction = (mode: DirectionsMode): string => {
    if (!to.query || (from && !from.query)) {
      return '';
    }

    if (end && (!from || from.point)) {
      return buildGoogleMapsDirectionsUrl(
        from?.point ?? 'current',
        end,
        mode,
      );
    }

    const origin = from
      ? from.point
        ? coordinateText(from.point)
        : from.query
      : '';

    const destination = end ? coordinateText(end) : to.query;

    return buildGoogleMapsNamedDirectionsUrl(
      origin,
      destination,
      mode,
    );
  };

  const yahoo =
    to.query && (!from || from.query)
      ? buildYahooTransitSearchUrl(from?.ja ?? '', to.ja)
      : '';

  const driving =
    !from && go
      ? go.googleMapsTaxiUrl
      : direction('driving');

  return (
    <div className="qr-stack qr-gap-sm">
      <div className="qr-fare">
        <div className="qr-stack qr-gap-xs">
          {same ? (
            <strong>起终点重合，无需叫车</strong>
          ) : estimate && km !== null ? (
            <>
              <div className="qr-fare-price">
                <span>¥{money(estimate.minJpy)}</span>
                <span className="qr-fare-separator">–</span>
                <span>¥{money(estimate.maxJpy)}</span>
              </div>
              <span className="qr-tiny">
                参考估算 · 约 {km.toFixed(1)} km · 约{' '}
                {estimate.estimatedMinutes} 分钟
                {night ? ' · 已加 20%' : ''}
              </span>
            </>
          ) : (
            <>
              <strong>
                {!from && !fix && end
                  ? '可使用当前位置估价'
                  : '需确认起终点坐标'}
              </strong>
              <span className="qr-tiny">
                {!from && !fix && end
                  ? 'Uber 与地图会在打开后获取位置'
                  : '已知地名仍可用于地图查询'}
              </span>
            </>
          )}
        </div>

        <ExternalLink
          href={driving}
          className="qr-link-button"
          title="Google Maps 车行路线"
        >
          车行路线
          <Icon name="arrow" size={14} />
        </ExternalLink>
      </div>

      {km !== null && km > 50 && (
        <p className="qr-note">
          此段距离较长。跨海、山区和跨城路段请先确认道路通行条件与接单范围。
        </p>
      )}

      <div className="qr-actions">
        <ExternalLink
          href={uber}
          className="qr-btn qr-uber"
          title={
            uber
              ? '已带入 Uber 起终点'
              : '需要准确的起终点坐标'
          }
        >
          <Icon name="car" />
          Uber 叫车
        </ExternalLink>

        <ExternalLink
          href={go?.appGuideUrl ?? GO_TAXI_GUIDE_URL}
          className="qr-btn qr-go"
        >
          <span className="qr-go-logo">GO</span>
          叫车指引
        </ExternalLink>

        <ExternalLink href={direction('transit')}>
          <Icon name="train" />
          谷歌电车
        </ExternalLink>

        <ExternalLink href={direction('walking')}>
          <Icon name="walk" />
          谷歌步行
        </ExternalLink>

        <ExternalLink href={yahoo}>
          <span className="qr-yahoo">Y!</span>
          乘换案内
        </ExternalLink>
      </div>
    </div>
  );
}

function RidePanel({
  trip,
}: {
  trip: TripData;
}) {
  const [night, setNight] = React.useState(japaneseNightNow);
  const [previousStart, setPreviousStart] = React.useState(true);
  const [manual, setManual] = React.useState<Record<string, string>>({});
  const [fix, setFix] = React.useState<GeoCoordinate | null>(null);

  const previous = trip.days.find(
    (plan) => plan.day === trip.day.day - 1,
  );

  const hotel = hotelPlace('hotel:tonight', trip.day.hotel, trip);
  const previousHotel = previous
    ? hotelPlace('hotel:previous', previous.hotel, trip)
    : null;

  const differentHotel = Boolean(
    previousHotel &&
      (
        normalizeName(previousHotel.ja) !== normalizeName(hotel.ja) ||
        normalizeName(previousHotel.area) !== normalizeName(hotel.area)
      ),
  );

  const rawHotels = previousHotel && differentHotel
    ? [previousHotel, hotel]
    : [hotel];

  const tonight = withCoordinates(hotel, manual[hotel.id] ?? '');

  const departure =
    previousHotel && differentHotel && previousStart
      ? withCoordinates(
          previousHotel,
          manual[previousHotel.id] ?? '',
        )
      : tonight;

  const dayStops: Place[] = trip.day.spots.map((item, index) => {
    const spot = trip.poiMap[item.poiId];

    if (spot) {
      return spotPlace(spot);
    }

    return {
      id: `unavailable:${index}`,
      zh: `第 ${index + 1} 站 · 地点未收录`,
      ja: '',
      area: item.timeSlot,
      query: '',
      point: null,
    };
  });

  const choices = new Map<string, Place>();

  dayStops
    .filter((position) => Boolean(position.query))
    .forEach((position) => choices.set(position.id, position));

  rawHotels.forEach((position) => {
    choices.set(
      position.id,
      withCoordinates(position, manual[position.id] ?? ''),
    );
  });

  trip.spots.forEach((spot) => {
    const position = spotPlace(spot);

    if (!choices.has(position.id)) {
      choices.set(position.id, position);
    }
  });

  const positions = Array.from(choices.values());
  const initialSpot = resolveTripSpot(trip);

  const [startId, setStartId] = React.useState('');
  const [endId, setEndId] = React.useState(
    initialSpot ? `poi:${initialSpot.id}` : tonight.id,
  );

  const origin = startId ? choices.get(startId) ?? null : null;
  const destination = choices.get(endId) ?? tonight;

  const route =
    dayStops.length > 0 || departure.id !== tonight.id
      ? [departure, ...dayStops, tonight]
      : [];

  return (
    <div className="qr-stack">
      <div className="qr-night-row">
        <div className="qr-stack qr-gap-xs">
          <strong>深夜 2 割加算</strong>
          <span className="qr-tiny">
            东京时间 22:00–05:00 · 初始按当前时段
          </span>
        </div>

        <button
          type="button"
          role="switch"
          aria-label="深夜加价百分之二十"
          aria-checked={night}
          className="qr-switch"
          onClick={() => setNight(!night)}
        >
          <span />
        </button>
      </div>

      <section className="qr-card qr-stack">
        <div className="qr-section-title">
          <div>
            <span className="qr-kicker">FREE ROUTE</span>
            <h3>自由选点</h3>
          </div>
          <button
            type="button"
            className="qr-btn qr-small"
            disabled={!origin}
            onClick={() => {
              if (!origin) {
                return;
              }

              setStartId(destination.id);
              setEndId(origin.id);
            }}
          >
            <Icon name="swap" size={16} />
            对调
          </button>
        </div>

        <div className="qr-origin-grid">
          <PlacePicker
            label="起点"
            value={origin?.id ?? ''}
            positions={positions}
            current
            onChange={setStartId}
          />

          <PlacePicker
            label="终点"
            value={destination.id}
            positions={positions}
            current={false}
            onChange={setEndId}
          />
        </div>

        {!origin && (
          <div className="qr-between">
            <span className="qr-tiny">定位仅用于本次费用计算</span>
            <LocationFix
              onFix={setFix}
              hasFix={Boolean(fix)}
            />
          </div>
        )}

        <RideActions
          from={origin}
          to={destination}
          night={night}
          fix={fix}
        />

        <p className="qr-note">
          Uber 会预填地点，最终上车点与价格请在应用内确认。GO
          提供官方安装和使用入口。Yahoo! 请核对车站候选，使用当前位置时需填写出发站。
        </p>
      </section>

      {rawHotels.some((position) => !position.point) && (
        <div className="qr-stack qr-gap-sm">
          {rawHotels
            .filter((position) => !position.point)
            .map((position) => {
              const value = manual[position.id] ?? '';
              const parsed = readCoordinates(value);

              return (
                <details key={position.id} className="qr-details">
                  <summary>
                    {parsed ? '已关联住宿坐标' : '确认住宿坐标'}
                    <span>{position.zh}</span>
                  </summary>

                  <div className="qr-stack qr-gap-sm">
                    <p className="qr-note">
                      该住宿未关联唯一景点。可在地图核对酒店入口，再粘贴十进制纬度和经度，两项用逗号分隔。
                    </p>

                    <ExternalLink
                      href={buildGoogleMapsPlaceSearchUrl(position.query)}
                      className="qr-link-button"
                    >
                      <Icon name="pin" size={16} />
                      在地图查找 {position.ja}
                    </ExternalLink>

                    <label className="qr-field">
                      <span className="qr-label">纬度，经度</span>
                      <input
                        className="qr-input"
                        type="text"
                        autoComplete="off"
                        value={value}
                        aria-invalid={Boolean(value && !parsed)}
                        onChange={(event) => {
                          const next = event.currentTarget.value;

                          setManual((current) => ({
                            ...current,
                            [position.id]: next,
                          }));
                        }}
                      />
                    </label>

                    <span className="qr-tiny">
                      {parsed
                        ? `已应用于本次路线 · ${coordinateText(parsed)}`
                        : value
                          ? '请检查坐标格式与经纬度顺序。'
                          : '未填写时保留按酒店名称导航。'}
                    </span>
                  </div>
                </details>
              );
            })}
        </div>
      )}

      <div className="qr-section-title">
        <div>
          <span className="qr-kicker">TODAY'S CONNECTIONS</span>
          <h3>当日相邻路段</h3>
        </div>
        <span className="qr-pill">
          {Math.max(0, route.length - 1)} 段
        </span>
      </div>

      {differentHotel && previousHotel && (
        <label className="qr-checkbox">
          <input
            type="checkbox"
            checked={previousStart}
            onChange={(event) =>
              setPreviousStart(event.currentTarget.checked)
            }
          />
          <span>
            首段从前一晚住宿出发
            <small>{previousHotel.zh}</small>
          </span>
        </label>
      )}

      <div className="qr-stack qr-gap-sm">
        {route.slice(1).map((to, index) => {
          const from = route[index];

          if (!from) {
            return null;
          }

          const arrival = trip.day.spots[index];
          const caption = arrival?.timeSlot || '返回住宿';

          return (
            <article
              className="qr-card qr-stack qr-gap-md"
              key={`${from.id}:${to.id}:${index}`}
            >
              <div className="qr-leg-heading">
                <span className="qr-leg-code">
                  {String(index + 1).padStart(2, '0')}
                </span>

                <div className="qr-leg-path">
                  <span>{from.zh}</span>
                  <Icon name="arrow" size={16} />
                  <strong>{to.zh}</strong>
                </div>

                <span className="qr-time">{caption}</span>
              </div>

              {to.ja && to.ja !== to.zh && (
                <div className="qr-japanese" lang="ja">
                  {to.ja}
                </div>
              )}

              <RideActions
                from={from}
                to={to}
                night={night}
                fix={null}
              />
            </article>
          );
        })}

        {route.length === 0 && (
          <div className="qr-card qr-note">
            当天尚未安排景点，可以使用上方自由选点规划出行。
          </div>
        )}
      </div>

      <details className="qr-details">
        <summary>费用与路程的计算方式</summary>
        <div className="qr-stack qr-gap-sm">
          <p className="qr-note">
            道路距离按两点球面距离的 1.25 倍推算，时间按平均时速
            24 km 计算。起表价按 500–700 円，首程约 1–1.2 km，
            后续每 220–280 m 加 100 円。
          </p>
          <p className="qr-note">
            深夜开关按 20% 加算。估价未计入等待、迎车、预约、高速公路和停车费用。
            各地区与车型费率不同，请以实际计价器和应用报价为准。
          </p>
        </div>
      </details>
    </div>
  );
}

function ScopePicker({
  trip,
  scope,
  spot,
  onScope,
  onSpot,
}: {
  trip: TripData;
  scope: ShareScope;
  spot: Spot | null;
  onScope: (scope: ShareScope) => void;
  onSpot: (id: string) => void;
}) {
  return (
    <section className="qr-stack qr-gap-sm">
      <div className="qr-segments" aria-label="选择分享范围">
        {SCOPES.map((entry) => (
          <button
            type="button"
            key={entry.id}
            aria-pressed={scope === entry.id}
            disabled={entry.id === 'spot' && !spot}
            onClick={() => onScope(entry.id)}
          >
            {entry.name}
          </button>
        ))}
      </div>

      {scope === 'spot' && spot && (
        <label className="qr-field">
          <span className="qr-label">当前景点</span>
          <select
            className="qr-input"
            value={spot.id}
            onChange={(event) => onSpot(event.currentTarget.value)}
          >
            {trip.spots.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.nameZh} · {entry.nameJa}（{entry.city}）
              </option>
            ))}
          </select>
        </label>
      )}

      {scope === 'day' && (
        <p className="qr-note">
          DAY {String(trip.day.day).padStart(2, '0')} ·{' '}
          {trip.day.title} · {trip.day.spots.length} 站
        </p>
      )}

      {scope === 'all' && (
        <p className="qr-note">
          {trip.season === 'winter' ? '冬季' : '夏季'} 60 天旅行计划 ·
          已载入 {trip.days.length} 天 · 已集 {trip.stamps} 枚印章
        </p>
      )}
    </section>
  );
}

function makeShareInput(
  trip: TripData,
  scope: ShareScope,
  spot: Spot | null,
): SocialShareInput {
  return {
    season: trip.season,
    shareUrl: trip.shareUrl,
    stampCount: trip.stamps,
    poiMap: trip.poiMap,
    allDayPlans: trip.days,
    ...(scope === 'day' ? { dayPlan: trip.day } : {}),
    ...(scope === 'spot' && spot ? { spot } : {}),
  };
}

function scopeKey(
  trip: TripData,
  scope: ShareScope,
  spot: Spot | null,
): string {
  return JSON.stringify([
    trip.season,
    scope,
    scope === 'day'
      ? trip.day.day
      : scope === 'spot'
        ? spot?.id
        : 'all',
  ]);
}

function SocialPanel({
  trip,
  scope,
  spot,
  openCover,
}: {
  trip: TripData;
  scope: ShareScope;
  spot: Spot | null;
  openCover: (ratio: CoverRatio) => void;
}) {
  const report = useReport();

  const [platform, setPlatform] =
    React.useState<SocialPlatformId>('wechat');

  const [variants, setVariants] =
    React.useState<Partial<Record<SocialPlatformId, number>>>({});

  const [drafts, setDrafts] =
    React.useState<Record<string, string>>({});

  const [sharing, setSharing] = React.useState(false);

  const bundle = React.useMemo(
    () => buildSocialShareBundle(makeShareInput(trip, scope, spot)),
    [trip, scope, spot],
  );

  const item = bundle[platform];
  const chosen = variants[platform] ?? 0;
  const variant = item.variants[chosen] ?? item.variants[0];
  const seed = variant?.text ?? item.text;

  const draftKey = JSON.stringify([
    scopeKey(trip, scope, spot),
    platform,
    chosen,
  ]);

  const draft = drafts[draftKey] ?? seed;
  const action = resolveSocialShare(item, trip.shareUrl, draft);
  const link = normalizeShareUrl(trip.shareUrl);

  const isYoutubeChapters = platform === 'youtube' && chosen === 1;

  const textToCopy = isYoutubeChapters
    ? draft.trim()
    : action.copyText;

  const prefilled =
    platform === 'qq' || platform === 'x' || platform === 'weibo';

  const launchNames: Record<SocialPlatformId, string> = {
    wechat: '系统分享至微信',
    qq: link ? '打开 QQ 空间' : '打开 QQ',
    xiaohongshu: '打开小红书创作',
    bilibili: '打开 B站动态',
    x: '打开 X 发帖',
    instagram: '打开 Instagram',
    youtube: '打开 Studio',
    weibo: '打开微博分享',
  };

  const share = () => {
    if (sharing) {
      return;
    }

    setSharing(true);

    const payload = isYoutubeChapters
      ? {
          ...action,
          nativeText: draft.trim(),
          copyText: draft.trim(),
          link: '',
        }
      : action;

    void shareText(payload, item.title, report)
      .catch(() => {
        report('当前系统未能打开分享面板，可复制文案后发送。');
      })
      .finally(() => {
        setSharing(false);
      });
  };

  const reset = () => {
    setDrafts((previous) => {
      const next = { ...previous };
      delete next[draftKey];
      return next;
    });
  };

  return (
    <div className="qr-stack">
      <div className="qr-platforms" aria-label="选择社交平台">
        {SOCIAL_PLATFORM_IDS.map((id) => (
          <button
            type="button"
            key={id}
            className="qr-platform"
            data-platform={id}
            aria-pressed={platform === id}
            aria-label={SOCIAL_PLATFORM_NAMES[id]}
            onClick={() => setPlatform(id)}
          >
            <PlatformMark id={id} />
            <span>{SOCIAL_PLATFORM_NAMES[id]}</span>

            {platform === id && (
              <span className="qr-platform-check">
                <Icon name="check" size={11} />
              </span>
            )}
          </button>
        ))}
      </div>

      <section className="qr-card qr-stack">
        <div className="qr-section-title">
          <div>
            <span className="qr-kicker">
              {platform === 'x' ? 'X / TWITTER' : item.name}
            </span>
            <h3>分享文案</h3>
          </div>

          <button
            type="button"
            className="qr-link-button"
            disabled={draft === seed}
            onClick={reset}
          >
            恢复生成内容
          </button>
        </div>

        {item.variants.length > 1 && (
          <div className="qr-chips" aria-label="文案版本">
            {item.variants.map((entry, index) => (
              <button
                type="button"
                key={`${platform}:${index}`}
                className="qr-chip"
                aria-pressed={index === chosen}
                onClick={() =>
                  setVariants((previous) => ({
                    ...previous,
                    [platform]: index,
                  }))
                }
              >
                {entry.label}
              </button>
            ))}
          </div>
        )}

        {platform === 'xiaohongshu' && (
          <div className="qr-red-titles">
            {bundle.xiaohongshu.titleOptions.map((heading, index) => (
              <button
                type="button"
                key={`${index}:${heading}`}
                aria-pressed={chosen === index}
                onClick={() =>
                  setVariants((previous) => ({
                    ...previous,
                    xiaohongshu: index,
                  }))
                }
              >
                <span>{String(index + 1).padStart(2, '0')}</span>
                {heading}
              </button>
            ))}
          </div>
        )}

        {platform === 'youtube' && (
          <div className="qr-video-note">
            <strong>{bundle.youtube.title}</strong>
            <button
              type="button"
              className="qr-link-button"
              onClick={() => {
                void copyWithFeedback(
                  bundle.youtube.title,
                  report,
                  '视频标题已复制',
                );
              }}
            >
              <Icon name="copy" size={15} />
              复制标题
            </button>
            <p className="qr-note">
              章节从 00:00 开始，按建议剪辑时长排列。发布前请根据成片核对时间戳。
            </p>
          </div>
        )}

        <label className="qr-field">
          <span className="qr-sr-only">
            编辑 {item.name} 分享文案
          </span>

          <textarea
            className="qr-editor"
            value={draft}
            rows={platform === 'x' ? 6 : 11}
            spellCheck={false}
            onChange={(event) => {
              const value = event.currentTarget.value;

              const next =
                platform === 'x'
                  ? fitXPostText(value, item.hashtags, link)
                  : value;

              setDrafts((previous) => ({
                ...previous,
                [draftKey]: next,
              }));
            }}
          />
        </label>

        <div className="qr-between">
          <span className="qr-tiny">
            {platform === 'x'
              ? `加权字数 ${action.xWeight} / 280`
              : `${Array.from(draft).length} 字符`}
          </span>

          <span className="qr-tiny">
            {draft === seed ? '自动生成' : '已编辑 · 当前窗口保留'}
          </span>
        </div>

        {platform === 'x' && (
          <div className="qr-tag-preview">
            {item.hashtags.map((tag) => (
              <span key={tag}>#{tag}</span>
            ))}
          </div>
        )}

        {platform === 'instagram' && (
          <div className="qr-between">
            <span className="qr-note">
              {chosen === 0
                ? '已配 30 个摄影话题，可按发布页要求删减。'
                : '搭配 9:16 竖版海报发布。'}
            </span>

            <button
              type="button"
              className="qr-link-button"
              onClick={() => openCover('9:16')}
            >
              制作 Story
              <Icon name="arrow" size={14} />
            </button>
          </div>
        )}

        {platform === 'youtube' && (
          <details className="qr-details">
            <summary>
              视频标签 Tags
              <span>{bundle.youtube.tags.length} 个</span>
            </summary>

            <div className="qr-stack qr-gap-sm">
              <p className="qr-note">
                {bundle.youtube.tags.join(', ')}
              </p>

              <button
                type="button"
                className="qr-btn"
                onClick={() => {
                  void copyWithFeedback(
                    bundle.youtube.tags.join(', '),
                    report,
                    '视频标签已复制',
                  );
                }}
              >
                <Icon name="copy" />
                复制 Tags
              </button>
            </div>
          </details>
        )}

        {link && !isYoutubeChapters ? (
          <div className="qr-share-link">
            <span>{link}</span>
            <button
              type="button"
              className="qr-link-button"
              onClick={() => {
                void copyWithFeedback(link, report, '行程链接已复制');
              }}
            >
              <Icon name="copy" size={14} />
              复制链接
            </button>
          </div>
        ) : !link ? (
          <p className="qr-note">
            当前没有可公开访问的网页链接，分享将保留文字内容。
          </p>
        ) : null}

        <div className="qr-actions">
          <button
            type="button"
            className="qr-btn qr-primary"
            disabled={!textToCopy.trim()}
            onClick={() => {
              void copyWithFeedback(
                textToCopy,
                report,
                isYoutubeChapters
                  ? '章节时间戳已复制'
                  : action.link
                    ? '文案与链接已复制'
                    : '文案已复制',
              );
            }}
          >
            <Icon name="copy" />
            {isYoutubeChapters ? '复制章节' : '复制文案'}
          </button>

          <button
            type="button"
            className="qr-btn qr-secondary"
            disabled={sharing || !textToCopy.trim()}
            onClick={share}
          >
            <Icon name="share" />
            {sharing
              ? '正在分享'
              : platform === 'wechat'
                ? '分享至微信'
                : '系统分享'}
          </button>

          {platform !== 'wechat' && (
            <ExternalLink
              href={action.url}
              className="qr-btn"
              onFollow={() => {
                if (!prefilled || (platform === 'qq' && !link)) {
                  void copyWithFeedback(
                    textToCopy,
                    report,
                    '文案已复制，可在发布页粘贴。',
                  );
                }
              }}
            >
              {launchNames[platform]}
              <Icon name="arrow" size={15} />
            </ExternalLink>
          )}

          {platform === 'xiaohongshu' ? (
            <ExternalLink href={bundle.xiaohongshu.searchUrl}>
              搜索相关笔记
              <Icon name="arrow" size={15} />
            </ExternalLink>
          ) : (
            <button
              type="button"
              className="qr-btn"
              onClick={() =>
                openCover(
                  platform === 'instagram'
                    ? '9:16'
                    : platform === 'youtube' || platform === 'bilibili'
                      ? '16:9'
                      : '3:4',
                )
              }
            >
              <Icon name="photo" />
              制作配图
            </button>
          )}
        </div>

        <p className="qr-note">
          {platform === 'wechat'
            ? '系统会列出设备上支持分享的应用，可选择微信、QQ 或其他接收目标。朋友圈发布方式由微信和设备权限决定。'
            : prefilled
              ? '发布页会按平台支持的参数预填内容，请在发布前确认。'
              : '打开发布页时会尝试复制文案。图片可在封面工坊导出，再添加到发布内容。'}
        </p>
      </section>
    </div>
  );
}

interface PosterStop {
  name: string;
  time: string;
}

interface PosterInfo {
  title: string;
  subtitle: string;
  code: string;
  station: string;
  stops: PosterStop[];
  stamps: number;
  season: Season;
}

interface PosterSpec {
  info: PosterInfo;
  ratio: CoverRatio;
  night: boolean;
  title: string;
}

interface PosterPalette {
  sky: string;
  horizon: string;
  sun: string;
  far: string;
  middle: string;
  near: string;
  water: string;
  waterLight: string;
  dark: string;
  paper: string;
  ink: string;
  accent: string;
  train: string;
  stripe: string;
}

const POSTER_PALETTES: Record<
  'winter-day' | 'winter-night' | 'summer-day' | 'summer-night',
  PosterPalette
> = {
  'winter-day': {
    sky: '#82b7d8',
    horizon: '#fce8d3',
    sun: '#fff8dd',
    far: '#adc7d6',
    middle: '#759ab4',
    near: '#456d87',
    water: '#6399b1',
    waterLight: '#d6e9e8',
    dark: '#203b50',
    paper: '#f7f4ea',
    ink: '#203d54',
    accent: '#b24736',
    train: '#f5f0dd',
    stripe: '#b95339',
  },
  'winter-night': {
    sky: '#101d40',
    horizon: '#635d89',
    sun: '#fff4ce',
    far: '#545b7d',
    middle: '#384966',
    near: '#233b54',
    water: '#233d5b',
    waterLight: '#89b9d1',
    dark: '#101e32',
    paper: '#e9eef0',
    ink: '#1c3450',
    accent: '#ab3b3e',
    train: '#c9d9e4',
    stripe: '#a34238',
  },
  'summer-day': {
    sky: '#57b9d4',
    horizon: '#f9e6bd',
    sun: '#fff5c9',
    far: '#94bea8',
    middle: '#568f7d',
    near: '#2c695f',
    water: '#258994',
    waterLight: '#c6efe0',
    dark: '#123d43',
    paper: '#f9f3df',
    ink: '#16463f',
    accent: '#b6482c',
    train: '#f7eed2',
    stripe: '#287c63',
  },
  'summer-night': {
    sky: '#112844',
    horizon: '#8c7190',
    sun: '#ffe4ad',
    far: '#4f6179',
    middle: '#315667',
    near: '#194449',
    water: '#164357',
    waterLight: '#67c7bc',
    dark: '#0e2c39',
    paper: '#f6efd9',
    ink: '#173d44',
    accent: '#b34231',
    train: '#dce4cc',
    stripe: '#20705f',
  },
};

const POSTER_SANS =
  '"Noto Sans CJK SC","Noto Sans JP","Yu Gothic","Microsoft YaHei","PingFang SC",system-ui,sans-serif';

const POSTER_SERIF =
  '"Noto Serif CJK SC","Noto Serif JP","Yu Mincho","Songti SC","SimSun",serif';

function posterInfo(
  trip: TripData,
  scope: ShareScope,
  spot: Spot | null,
): PosterInfo {
  const seasonLabel = trip.season === 'winter' ? '冬日' : '盛夏';

  if (scope === 'spot' && spot) {
    const stops: PosterStop[] = [];

    if (spot.city) {
      stops.push({ name: spot.city, time: 'AREA' });
    }

    stops.push({
      name: spot.nameJa || spot.nameZh,
      time: 'SPOT',
    });

    if (spot.bestTime) {
      stops.push({
        name: spot.bestTime,
        time: 'TIME',
      });
    }

    return {
      title: spot.nameZh || spot.nameJa,
      subtitle: [spot.prefecture, spot.city].filter(Boolean).join(' · '),
      code: 'ONE PLACE',
      station: spot.nameJa || spot.nameZh,
      stops,
      stamps: trip.stamps,
      season: trip.season,
    };
  }

  if (scope === 'all') {
    const stops: PosterStop[] = [];
    let previous = '';

    trip.days.forEach((day) => {
      if (!day.baseCity || day.baseCity === previous) {
        return;
      }

      previous = day.baseCity;
      stops.push({
        name: day.baseCity,
        time: `D${String(day.day).padStart(2, '0')}`,
      });
    });

    return {
      title: `${seasonLabel}日本巡礼`,
      subtitle: '60 DAYS · 日本を旅する',
      code: '60 DAYS',
      station: stops[0]?.name ?? '日本の旅',
      stops,
      stamps: trip.stamps,
      season: trip.season,
    };
  }

  const stops = trip.day.spots.map((item, index) => {
    const point = trip.poiMap[item.poiId];
    const match = item.timeSlot.match(/\d{1,2}[:：]\d{2}/);

    return {
      name:
        point?.nameJa ||
        point?.nameZh ||
        item.highlight ||
        `第${index + 1}站`,
      time: match?.[0] ?? String(index + 1).padStart(2, '0'),
    };
  });

  return {
    title: trip.day.title || trip.day.baseCity,
    subtitle: [trip.day.baseCity, trip.day.dateLabel]
      .filter(Boolean)
      .join(' · '),
    code: `DAY ${String(trip.day.day).padStart(2, '0')}`,
    station: stops[0]?.name ?? trip.day.baseCity,
    stops,
    stamps: trip.stamps,
    season: trip.season,
  };
}

function roundedPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(
    x + width,
    y + height,
    x + width - r,
    y + height,
  );
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function canvasLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width = 1,
): void {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function canvasCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
): void {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function canvasText(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  size: number,
  color: string,
  weight = 500,
  align: CanvasTextAlign = 'left',
  family = POSTER_SANS,
  maxWidth?: number,
): void {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';

  if (maxWidth !== undefined) {
    ctx.fillText(value, x, y, maxWidth);
  } else {
    ctx.fillText(value, x, y);
  }
}

function fittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  fontSize: number,
  weight = 600,
  family = POSTER_SANS,
): string {
  ctx.font = `${weight} ${fontSize}px ${family}`;

  if (ctx.measureText(text).width <= width) {
    return text;
  }

  let result = '';

  for (const unit of Array.from(text)) {
    if (ctx.measureText(`${result}${unit}…`).width > width) {
      break;
    }

    result += unit;
  }

  return `${result}…`;
}

function splitCanvasText(
  ctx: CanvasRenderingContext2D,
  value: string,
  maxWidth: number,
): string[] {
  const rows: string[] = [];
  let current = '';

  for (const unit of Array.from(value)) {
    if (unit === '\n') {
      if (current) {
        rows.push(current.trim());
      }

      current = '';
      continue;
    }

    const next = current + unit;

    if (current && ctx.measureText(next).width > maxWidth) {
      rows.push(current.trim());
      current = unit;
    } else {
      current = next;
    }
  }

  if (current.trim()) {
    rows.push(current.trim());
  }

  return rows;
}

function drawPosterTitle(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  centerY: number,
  width: number,
  maxSize: number,
  minSize: number,
  color: string,
  align: CanvasTextAlign = 'left',
): void {
  let size = maxSize;
  let lines: string[] = [];

  while (size >= minSize) {
    ctx.font = `800 ${size}px ${POSTER_SERIF}`;
    lines = splitCanvasText(ctx, value, width);

    if (lines.length <= 2) {
      break;
    }

    size -= 1;
  }

  size = Math.max(minSize, size);

  if (lines.length > 2) {
    const first = lines[0] ?? '';
    const rest = lines.slice(1).join('');

    lines = [
      first,
      fittedText(ctx, rest, width, size, 800, POSTER_SERIF),
    ];
  }

  const height = size * 1.16;
  const firstY = centerY - ((lines.length - 1) * height) / 2;

  lines.forEach((line, index) => {
    canvasText(
      ctx,
      line,
      x,
      firstY + height * index,
      size,
      color,
      800,
      align,
      POSTER_SERIF,
      width,
    );
  });
}

function randomSequence(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function drawMountainLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  profile: readonly number[],
  color: string,
): void {
  ctx.beginPath();
  ctx.moveTo(0, height);

  profile.forEach((value, index) => {
    ctx.lineTo(
      (index / Math.max(1, profile.length - 1)) * width,
      height * value,
    );
  });

  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawObservationWheel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  palette: PosterPalette,
  night: boolean,
): void {
  ctx.save();
  ctx.lineCap = 'round';

  const lineColor = night ? '#b2cbd4' : palette.dark;
  const thin = Math.max(0.65, radius / 85);

  canvasLine(
    ctx,
    x,
    y,
    x - radius * 0.48,
    y + radius * 1.22,
    lineColor,
    thin * 2.6,
  );

  canvasLine(
    ctx,
    x,
    y,
    x + radius * 0.48,
    y + radius * 1.22,
    lineColor,
    thin * 2.6,
  );

  [1, 0.92, 0.35].forEach((scale) => {
    ctx.beginPath();
    ctx.arc(x, y, radius * scale, 0, Math.PI * 2);
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = thin * (scale === 1 ? 1.8 : 0.8);
    ctx.stroke();
  });

  for (let i = 0; i < 18; i += 1) {
    const angle = (Math.PI * 2 * i) / 18 - Math.PI / 2;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;

    canvasLine(ctx, x, y, px, py, lineColor, thin * 0.65);

    const size = radius * 0.095;

    canvasLine(
      ctx,
      px,
      py,
      px,
      py + size * 0.5,
      lineColor,
      thin,
    );

    roundedPath(
      ctx,
      px - size * 0.55,
      py + size * 0.35,
      size * 1.1,
      size,
      size * 0.22,
    );

    ctx.fillStyle = night
      ? i % 3 === 0
        ? '#f0a59a'
        : '#ffe3a2'
      : i % 3 === 0
        ? palette.accent
        : palette.paper;

    ctx.fill();
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = thin * 0.8;
    ctx.stroke();
  }

  canvasCircle(ctx, x, y, radius * 0.09, palette.accent);
  canvasCircle(ctx, x, y, radius * 0.045, palette.paper);
  ctx.restore();
}

function drawFirework(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
): void {
  ctx.save();

  for (let i = 0; i < 32; i += 1) {
    const a = (Math.PI * 2 * i) / 32;
    const length = radius * (0.76 + (i % 3) * 0.12);
    const dx = Math.cos(a);
    const dy = Math.sin(a);

    ctx.globalAlpha = 0.65 + (i % 2) * 0.25;

    canvasLine(
      ctx,
      x + dx * length * 0.25,
      y + dy * length * 0.25,
      x + dx * length * 0.78,
      y + dy * length * 0.78,
      color,
      1.2,
    );

    canvasCircle(
      ctx,
      x + dx * length,
      y + dy * length + radius * 0.045,
      1.5,
      color,
    );
  }

  ctx.restore();
}

function drawRailway(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: PosterPalette,
  night: boolean,
  winter: boolean,
): void {
  const track = height * 0.873;
  const carWidth = Math.min(width * 0.265, height * 0.49);
  const carHeight = carWidth * 0.255;
  const startX = width * 0.47 - carWidth * 1.5;
  const roof = track - carHeight - 4;
  const cable = roof - carHeight * 0.54;

  ctx.save();

  ctx.fillStyle = palette.dark;
  ctx.fillRect(0, track, width, height * 0.032);

  for (let x = -width * 0.02; x < width; x += width * 0.125) {
    ctx.fillRect(x, track, width * 0.018, height - track);

    canvasLine(
      ctx,
      x + width * 0.01,
      track + 5,
      x + width * 0.13,
      height,
      palette.dark,
      2,
    );

    canvasLine(
      ctx,
      x + width * 0.13,
      track + 5,
      x + width * 0.01,
      height,
      palette.dark,
      2,
    );
  }

  canvasLine(ctx, 0, track - 1, width, track - 1, '#e4e0cc', 1.8);

  for (let car = 0; car < 3; car += 1) {
    const x = startX + car * (carWidth + 2);
    const y = roof;

    ctx.fillStyle = palette.dark;
    ctx.fillRect(
      x + carWidth * 0.1,
      track - 5,
      carWidth * 0.8,
      5,
    );

    [0.16, 0.25, 0.75, 0.84].forEach((position) => {
      canvasCircle(
        ctx,
        x + carWidth * position,
        track - 2,
        carHeight * 0.105,
        palette.dark,
      );
    });

    roundedPath(ctx, x, y, carWidth, carHeight, carHeight * 0.12);
    ctx.fillStyle = palette.train;
    ctx.fill();
    ctx.strokeStyle = palette.dark;
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.fillStyle = palette.stripe;
    ctx.fillRect(
      x,
      y + carHeight * 0.64,
      carWidth,
      carHeight * 0.16,
    );

    ctx.fillStyle = '#788f94';
    ctx.fillRect(
      x + carWidth * 0.12,
      y - 2.5,
      carWidth * 0.65,
      2.5,
    );

    for (let windowIndex = 0; windowIndex < 8; windowIndex += 1) {
      const wx = x + carWidth * (0.044 + windowIndex * 0.115);
      const wy = y + carHeight * 0.19;

      roundedPath(
        ctx,
        wx,
        wy,
        carWidth * 0.082,
        carHeight * 0.34,
        1.2,
      );

      ctx.fillStyle = night ? '#ffe1a0' : '#345b6c';
      ctx.fill();

      if (windowIndex % 3 === 1) {
        ctx.fillStyle = night ? '#805f4d' : '#98b7bd';
        ctx.fillRect(
          wx + carWidth * 0.031,
          wy,
          0.8,
          carHeight * 0.34,
        );
      }
    }

    [0.12, 0.8].forEach((door) => {
      ctx.strokeStyle = palette.dark;
      ctx.lineWidth = 0.6;
      ctx.strokeRect(
        x + carWidth * door,
        y + carHeight * 0.13,
        carWidth * 0.085,
        carHeight * 0.81,
      );
    });

    if (car === 1) {
      const cx = x + carWidth * 0.51;
      const middleY = (y + cable) / 2;

      canvasLine(ctx, cx - 6, y, cx + 6, middleY, palette.dark, 1.4);
      canvasLine(
        ctx,
        cx + 6,
        middleY,
        cx - 2,
        cable,
        palette.dark,
        1.4,
      );
      canvasLine(
        ctx,
        cx - 9,
        cable,
        cx + 7,
        cable,
        palette.dark,
        1.2,
      );
    }

    if (car === 2) {
      canvasCircle(
        ctx,
        x + carWidth - 3,
        y + carHeight * 0.72,
        1.6,
        '#fff6b8',
      );
    }
  }

  [0.045, 0.465, 0.9].forEach((fraction) => {
    const x = width * fraction;

    canvasLine(
      ctx,
      x,
      cable - 13,
      x,
      track + 6,
      palette.dark,
      2.2,
    );

    canvasLine(
      ctx,
      x - 8,
      cable - 7,
      x + 14,
      cable - 7,
      palette.dark,
      1.5,
    );

    canvasLine(
      ctx,
      x,
      cable - 4,
      x + 12,
      cable + 6,
      palette.dark,
      1.1,
    );
  });

  canvasLine(ctx, 0, cable, width, cable, palette.dark, 0.85);

  ctx.beginPath();
  ctx.moveTo(0, cable - 8);
  ctx.quadraticCurveTo(width * 0.24, cable + 6, width * 0.465, cable - 8);
  ctx.quadraticCurveTo(width * 0.68, cable + 6, width, cable - 8);
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = palette.dark;
  ctx.stroke();

  if (winter) {
    canvasLine(
      ctx,
      0,
      track + 2,
      width,
      track + 2,
      '#e8f0ee',
      1.6,
    );
  }

  ctx.restore();
}

function drawLandscape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  palette: PosterPalette,
  winter: boolean,
  night: boolean,
): void {
  const random = randomSequence(
    Math.round(width * 17 + height * 13 + (winter ? 437 : 971)),
  );

  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.clip();

  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.7);
  sky.addColorStop(0, palette.sky);
  sky.addColorStop(1, palette.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const portrait = height > width;
  const sunX = width * 0.68;
  const sunY = height * (portrait ? 0.39 : 0.275);
  const sunRadius = Math.min(width, height) * 0.092;

  const glow = ctx.createRadialGradient(
    sunX,
    sunY,
    0,
    sunX,
    sunY,
    sunRadius * 2.8,
  );

  glow.addColorStop(0, night ? '#ffe1a544' : '#fff2c985');
  glow.addColorStop(1, '#ffffff00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  canvasCircle(ctx, sunX, sunY, sunRadius, palette.sun);

  if (night) {
    for (let i = 0; i < 95; i += 1) {
      ctx.globalAlpha = 0.25 + random() * 0.7;

      canvasCircle(
        ctx,
        random() * width,
        random() * height * 0.52,
        random() * 1.15 + 0.3,
        '#fff4dc',
      );
    }

    ctx.globalAlpha = 1;

    if (!winter) {
      drawFirework(
        ctx,
        width * 0.27,
        height * 0.33,
        Math.min(width, height) * 0.12,
        '#ffc092',
      );

      drawFirework(
        ctx,
        width * 0.45,
        height * 0.22,
        Math.min(width, height) * 0.065,
        '#a3f2d7',
      );
    }
  } else {
    for (let i = 0; i < 10; i += 1) {
      const cx = random() * width;
      const cy = height * (0.12 + random() * 0.31);
      const cloudWidth = width * (0.05 + random() * 0.18);

      ctx.globalAlpha = 0.12 + random() * 0.22;

      ctx.beginPath();
      ctx.ellipse(cx, cy, cloudWidth, height * 0.009, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }

    ctx.globalAlpha = 1;

    for (let i = 0; i < 4; i += 1) {
      const bx = width * (0.12 + i * 0.043);
      const by = height * (0.24 + random() * 0.07);

      ctx.beginPath();
      ctx.moveTo(bx - 5, by - 2);
      ctx.quadraticCurveTo(bx - 1, by - 1, bx, by + 2);
      ctx.quadraticCurveTo(bx + 2, by - 2, bx + 6, by - 2);
      ctx.strokeStyle = palette.near;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }

  drawMountainLayer(
    ctx,
    width,
    height,
    [
      0.57, 0.5, 0.535, 0.44, 0.49, 0.38, 0.455, 0.51,
      0.455, 0.54, 0.49, 0.55, 0.47, 0.535, 0.58,
    ],
    palette.far,
  );

  if (winter) {
    ctx.beginPath();
    ctx.moveTo(width * 0.285, height * 0.49);
    ctx.lineTo(width * 0.357, height * 0.38);
    ctx.lineTo(width * 0.428, height * 0.455);
    ctx.lineTo(width * 0.393, height * 0.437);
    ctx.lineTo(width * 0.374, height * 0.464);
    ctx.lineTo(width * 0.351, height * 0.425);
    ctx.lineTo(width * 0.328, height * 0.463);
    ctx.closePath();
    ctx.fillStyle = night ? '#b1bdce' : '#f5f4e9';
    ctx.fill();
  }

  drawMountainLayer(
    ctx,
    width,
    height,
    [
      0.59, 0.535, 0.59, 0.55, 0.61, 0.565, 0.59, 0.535,
      0.59, 0.585, 0.555, 0.61, 0.56, 0.6,
    ],
    palette.middle,
  );

  const seaY = height * 0.635;

  const water = ctx.createLinearGradient(0, seaY, 0, height);
  water.addColorStop(0, palette.waterLight);
  water.addColorStop(0.38, palette.water);
  water.addColorStop(1, palette.near);

  ctx.fillStyle = water;
  ctx.fillRect(0, seaY, width, height - seaY);

  for (let i = 0; i < 145; i += 1) {
    const waveX = random() * width;
    const waveY = seaY + random() * height * 0.34;
    const length = 2 + random() * width * 0.065;

    ctx.globalAlpha = 0.09 + random() * 0.4;

    canvasLine(
      ctx,
      waveX,
      waveY,
      waveX + length,
      waveY + random() * 0.8,
      palette.waterLight,
      random() * 1.3 + 0.4,
    );
  }

  ctx.globalAlpha = 1;

  for (let i = 0; i < 17; i += 1) {
    const px = sunX + (random() - 0.5) * sunRadius * 1.9;
    const py = seaY + random() * height * 0.18;

    canvasLine(
      ctx,
      px,
      py,
      px + random() * sunRadius * 0.65,
      py,
      night ? '#ffe0a6aa' : '#fff4cecc',
      1.1,
    );
  }

  drawObservationWheel(
    ctx,
    width * 0.825,
    height * 0.535,
    Math.min(width * 0.115, height * 0.19),
    palette,
    night,
  );

  for (let i = 0; i < 35; i += 1) {
    const bx = random() * width;
    const buildingWidth = width * (0.012 + random() * 0.037);
    const buildingHeight = height * (0.018 + random() * 0.058);
    const by = seaY - buildingHeight;

    ctx.fillStyle = i % 3 === 0 ? palette.near : palette.middle;
    ctx.fillRect(bx, by, buildingWidth, buildingHeight + 1);

    if (night) {
      ctx.fillStyle = i % 2 === 0 ? '#ffd38d' : '#aadddc';

      for (let row = 0; row < 3; row += 1) {
        if (by + 3 + row * 4 < seaY) {
          ctx.fillRect(
            bx + buildingWidth * 0.2,
            by + 3 + row * 4,
            Math.max(1.5, buildingWidth * 0.25),
            1.5,
          );
        }
      }
    }
  }

  drawRailway(ctx, width, height, palette, night, winter);

  ctx.beginPath();
  ctx.moveTo(0, height * 0.91);
  ctx.quadraticCurveTo(
    width * 0.22,
    height * 0.985,
    width * 0.5,
    height * 0.955,
  );
  ctx.quadraticCurveTo(
    width * 0.79,
    height * 0.93,
    width,
    height * 0.88,
  );
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fillStyle = palette.near;
  ctx.fill();

  for (let i = 0; i < 55; i += 1) {
    const gx = random() * width;
    const gy = height * (0.946 + random() * 0.07);

    canvasLine(
      ctx,
      gx,
      gy,
      gx + random() * 6 - 3,
      gy - 3 - random() * 12,
      winter ? '#d2e3e3aa' : palette.dark,
      0.9,
    );
  }

  if (winter) {
    for (let i = 0; i < 120; i += 1) {
      ctx.globalAlpha = 0.3 + random() * 0.55;

      canvasCircle(
        ctx,
        random() * width,
        random() * height,
        random() * 1.5 + 0.35,
        '#ffffff',
      );
    }
  }

  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawStamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  station: string,
  palette: PosterPalette,
  backing = true,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.16);

  if (backing) {
    canvasCircle(ctx, 0, 0, radius + 3, palette.paper);
  }

  ctx.strokeStyle = palette.accent;

  [1, 0.92].forEach((scale) => {
    ctx.beginPath();
    ctx.arc(0, 0, radius * scale, 0, Math.PI * 2);
    ctx.lineWidth = scale === 1 ? 2.4 : 0.9;
    ctx.stroke();
  });

  const ink = palette.accent;

  canvasText(
    ctx,
    '旅 の 記 憶',
    0,
    -radius * 0.59,
    radius * 0.18,
    ink,
    700,
    'center',
  );

  ctx.beginPath();
  ctx.moveTo(-radius * 0.51, -radius * 0.19);
  ctx.lineTo(-radius * 0.2, -radius * 0.4);
  ctx.lineTo(0, -radius * 0.23);
  ctx.lineTo(radius * 0.18, -radius * 0.39);
  ctx.lineTo(radius * 0.51, -radius * 0.19);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  canvasLine(
    ctx,
    -radius * 0.75,
    -radius * 0.1,
    radius * 0.75,
    -radius * 0.1,
    ink,
    1.2,
  );

  const label = fittedText(
    ctx,
    station || '日本の旅',
    radius * 1.58,
    radius * 0.24,
    800,
  );

  canvasText(
    ctx,
    label,
    0,
    radius * 0.13,
    radius * 0.24,
    ink,
    800,
    'center',
  );

  canvasLine(
    ctx,
    -radius * 0.75,
    radius * 0.33,
    radius * 0.75,
    radius * 0.33,
    ink,
    1.1,
  );

  canvasText(
    ctx,
    'J A P A N',
    0,
    radius * 0.58,
    radius * 0.16,
    ink,
    800,
    'center',
  );

  ctx.restore();
}

function drawFilmBorder(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  dark: string,
): void {
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, width, height);

  for (let y = 17; y < height - 12; y += 24) {
    [7, width - 18].forEach((x) => {
      roundedPath(ctx, x, y, 11, 15, 2.4);
      ctx.fillStyle = '#e6e0cf';
      ctx.fill();
    });
  }
}

function visiblePosterStops(
  stops: readonly PosterStop[],
  maximum: number,
): PosterStop[] {
  if (stops.length <= maximum) {
    return [...stops];
  }

  const last = stops[stops.length - 1];

  if (!last) {
    return [];
  }

  return [
    ...stops.slice(0, maximum - 2),
    {
      name: `途经 ${stops.length - maximum + 1} 站`,
      time: '•••',
    },
    last,
  ];
}

function drawRouteList(
  ctx: CanvasRenderingContext2D,
  stops: readonly PosterStop[],
  x: number,
  y: number,
  width: number,
  height: number,
  palette: PosterPalette,
): void {
  const selected = visiblePosterStops(stops, 8);

  if (!selected.length) {
    canvasText(
      ctx,
      '下一站，留给出发的那一天。',
      x,
      y + height / 2,
      17,
      palette.ink,
      500,
      'left',
      POSTER_SERIF,
      width,
    );
    return;
  }

  const columns = selected.length > 4 ? 2 : 1;
  const rows = Math.ceil(selected.length / columns);
  const gap = 16;
  const columnWidth = (width - gap * (columns - 1)) / columns;
  const rowHeight = Math.min(31, height / rows);
  const startY = y + (height - rows * rowHeight) / 2 + rowHeight / 2;

  for (let column = 0; column < columns; column += 1) {
    const current = selected.slice(column * rows, (column + 1) * rows);
    const baseX = x + column * (columnWidth + gap);

    if (current.length > 1) {
      canvasLine(
        ctx,
        baseX + 4,
        startY,
        baseX + 4,
        startY + (current.length - 1) * rowHeight,
        palette.middle,
        1.5,
      );
    }

    current.forEach((stop, index) => {
      const cy = startY + index * rowHeight;

      canvasCircle(ctx, baseX + 4, cy, 4.2, palette.accent);
      canvasCircle(ctx, baseX + 4, cy, 1.5, palette.paper);

      canvasText(
        ctx,
        stop.time,
        baseX + 15,
        cy,
        11,
        palette.middle,
        800,
        'left',
        POSTER_SANS,
        43,
      );

      const size = columns === 1 ? 16 : 14;
      const remaining = columnWidth - 64;

      canvasText(
        ctx,
        fittedText(ctx, stop.name, remaining, size, 700),
        baseX + 63,
        cy,
        size,
        palette.ink,
        700,
        'left',
        POSTER_SANS,
        remaining,
      );
    });
  }
}

function drawPortraitPoster(
  ctx: CanvasRenderingContext2D,
  spec: PosterSpec,
  palette: PosterPalette,
): void {
  const { info, title, night } = spec;
  const winter = info.season === 'winter';

  drawFilmBorder(ctx, 540, 720, palette.dark);

  ctx.fillStyle = palette.paper;
  ctx.fillRect(26, 10, 488, 700);

  canvasText(
    ctx,
    'JAPAN  /  TRAVEL JOURNAL',
    45,
    37,
    11,
    palette.ink,
    800,
  );

  canvasText(
    ctx,
    info.code,
    494,
    37,
    13,
    palette.accent,
    800,
    'right',
  );

  canvasLine(ctx, 45, 54, 495, 54, palette.ink, 0.9);

  drawPosterTitle(
    ctx,
    title,
    45,
    105,
    449,
    37,
    23,
    palette.ink,
  );

  canvasText(
    ctx,
    info.subtitle || '日本の旅',
    45,
    153,
    13,
    palette.middle,
    650,
    'left',
    POSTER_SANS,
    448,
  );

  drawLandscape(
    ctx,
    44,
    174,
    452,
    264,
    palette,
    winter,
    night,
  );

  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 0.8;
  ctx.strokeRect(44, 174, 452, 264);

  canvasText(
    ctx,
    'ROUTE  /  旅の手帳',
    45,
    465,
    14,
    palette.ink,
    800,
  );

  canvasText(
    ctx,
    `${info.stops.length} STOPS`,
    45,
    486,
    10,
    palette.middle,
    700,
  );

  drawStamp(ctx, 438, 444, 48, info.station, palette);

  drawRouteList(
    ctx,
    info.stops,
    46,
    501,
    446,
    128,
    palette,
  );

  ctx.save();
  ctx.setLineDash([3, 4]);
  canvasLine(ctx, 45, 647, 495, 647, palette.middle, 1);
  ctx.restore();

  canvasText(
    ctx,
    winter ? '冬の旅  /  WINTER' : '夏の旅  /  SUMMER',
    45,
    672,
    13,
    palette.ink,
    700,
  );

  canvasText(
    ctx,
    `${String(info.stamps).padStart(2, '0')} STAMPS`,
    495,
    672,
    14,
    palette.accent,
    800,
    'right',
  );

  canvasText(
    ctx,
    'JAPAN BY RAIL  •  A LITTLE TRAVEL DIARY',
    45,
    694,
    8.5,
    palette.middle,
    600,
  );
}

function drawStoryPoster(
  ctx: CanvasRenderingContext2D,
  spec: PosterSpec,
  palette: PosterPalette,
): void {
  const { info, night, title } = spec;
  const winter = info.season === 'winter';

  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 0, 540, 960);

  drawLandscape(ctx, 0, 0, 540, 675, palette, winter, night);

  const shade = ctx.createLinearGradient(0, 0, 0, 335);
  shade.addColorStop(0, 'rgba(10,29,43,0.72)');
  shade.addColorStop(0.63, 'rgba(10,29,43,0.38)');
  shade.addColorStop(1, 'rgba(10,29,43,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 540, 335);

  ctx.strokeStyle = '#ffffffb0';
  ctx.lineWidth = 1;
  ctx.strokeRect(22, 28, 496, 622);

  canvasText(
    ctx,
    'J A P A N   /   T R A V E L',
    45,
    91,
    12,
    '#fff8e7',
    750,
  );

  canvasText(
    ctx,
    info.code,
    495,
    91,
    15,
    '#fff8e7',
    800,
    'right',
  );

  drawPosterTitle(
    ctx,
    title,
    45,
    165,
    450,
    48,
    27,
    '#fffaf0',
  );

  canvasText(
    ctx,
    info.subtitle,
    45,
    236,
    15,
    '#fff8e8',
    600,
    'left',
    POSTER_SANS,
    450,
  );

  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 675, 540, 285);

  drawStamp(ctx, 437, 676, 55, info.station, palette);

  canvasText(
    ctx,
    winter ? '冬の光を追いかけて。' : '夏の風を連れて。',
    38,
    706,
    21,
    palette.ink,
    800,
    'left',
    POSTER_SERIF,
    332,
  );

  canvasText(
    ctx,
    `${info.stops.length} STOPS  /  ${info.stamps} STAMPS`,
    38,
    744,
    12,
    palette.accent,
    800,
  );

  drawRouteList(
    ctx,
    info.stops,
    39,
    764,
    462,
    119,
    palette,
  );

  canvasLine(ctx, 38, 902, 502, 902, palette.middle, 0.8);

  canvasText(
    ctx,
    '窓の向こう、次の駅へ。',
    38,
    926,
    13,
    palette.ink,
    650,
    'left',
    POSTER_SERIF,
  );

  canvasText(
    ctx,
    'JAPAN  /  35mm',
    502,
    926,
    11,
    palette.middle,
    750,
    'right',
  );
}

function drawLandscapePoster(
  ctx: CanvasRenderingContext2D,
  spec: PosterSpec,
  palette: PosterPalette,
): void {
  const { info, night, title } = spec;
  const winter = info.season === 'winter';

  ctx.fillStyle = palette.dark;
  ctx.fillRect(0, 0, 960, 540);

  drawLandscape(ctx, 0, 18, 960, 504, palette, winter, night);

  const shade = ctx.createLinearGradient(0, 0, 820, 0);
  shade.addColorStop(0, 'rgba(8,28,41,0.88)');
  shade.addColorStop(0.46, 'rgba(8,28,41,0.65)');
  shade.addColorStop(0.8, 'rgba(8,28,41,0.13)');
  shade.addColorStop(1, 'rgba(8,28,41,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 18, 960, 504);

  roundedPath(ctx, 49, 62, 132, 35, 4);
  ctx.fillStyle = palette.paper;
  ctx.fill();

  canvasText(
    ctx,
    '4K  /  VLOG',
    115,
    79.5,
    16,
    palette.ink,
    900,
    'center',
  );

  canvasText(
    ctx,
    `${info.code}  ·  ${winter ? 'WINTER' : 'SUMMER'} IN JAPAN`,
    201,
    80,
    15,
    '#fff5de',
    750,
    'left',
    POSTER_SANS,
    510,
  );

  drawPosterTitle(
    ctx,
    title,
    49,
    214,
    535,
    63,
    36,
    '#fff9e9',
  );

  canvasLine(ctx, 51, 307, 136, 307, '#f1bb80', 3);

  canvasText(
    ctx,
    info.subtitle || '日本の旅',
    51,
    343,
    22,
    '#fbf1dc',
    650,
    'left',
    POSTER_SANS,
    510,
  );

  const route = visiblePosterStops(info.stops, 5)
    .map((stop) => stop.name)
    .join('  →  ');

  canvasText(
    ctx,
    fittedText(ctx, route || '次の駅へ', 590, 17, 600),
    51,
    410,
    17,
    '#fffaee',
    600,
    'left',
    POSTER_SANS,
    590,
  );

  canvasText(
    ctx,
    `JAPAN BY RAIL    /    ${info.stamps} STAMPS`,
    51,
    470,
    13,
    '#ffdab0',
    800,
  );

  drawStamp(ctx, 848, 416, 64, info.station, palette);
}

function renderPoster(
  canvas: HTMLCanvasElement,
  spec: PosterSpec,
): boolean {
  const dimensions = COVER_SIZES[spec.ratio];

  canvas.width = dimensions.width * 2;
  canvas.height = dimensions.height * 2;

  const ctx = canvas.getContext('2d', { alpha: false });

  if (!ctx) {
    return false;
  }

  const paletteKey =
    spec.info.season === 'winter'
      ? spec.night
        ? 'winter-night'
        : 'winter-day'
      : spec.night
        ? 'summer-night'
        : 'summer-day';

  const palette = POSTER_PALETTES[paletteKey];

  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (spec.ratio === '3:4') {
    drawPortraitPoster(ctx, spec, palette);
  } else if (spec.ratio === '9:16') {
    drawStoryPoster(ctx, spec, palette);
  } else {
    drawLandscapePoster(ctx, spec, palette);
  }

  const random = randomSequence(1729);

  ctx.save();
  ctx.globalAlpha = 0.055;

  for (let i = 0; i < 3200; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#071927';

    ctx.fillRect(
      random() * dimensions.width,
      random() * dimensions.height,
      0.35 + random() * 0.8,
      0.4 + random() * 0.6,
    );
  }

  ctx.restore();
  return true;
}

interface PngAsset {
  blob: Blob;
  url: string;
  spec: PosterSpec;
}

function canvasDataBlob(canvas: HTMLCanvasElement): Blob {
  const dataUrl = canvas.toDataURL('image/png');
  const encoded = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const bytes = window.atob(encoded);
  const buffer = new ArrayBuffer(bytes.length);
  const view = new Uint8Array(buffer);

  for (let i = 0; i < bytes.length; i += 1) {
    view[i] = bytes.charCodeAt(i);
  }

  return new Blob([buffer], { type: 'image/png' });
}

function blobBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const value = reader.result;

      if (typeof value === 'string' && value.includes(',')) {
        resolve(value.slice(value.indexOf(',') + 1));
      } else {
        reject(new Error('PNG 数据不可用'));
      }
    };

    reader.onerror = () => {
      reject(reader.error ?? new Error('PNG 读取失败'));
    };

    reader.onabort = () => {
      reject(new Error('PNG 读取已取消'));
    };

    reader.readAsDataURL(blob);
  });
}

async function saveNativePng(
  asset: PngAsset,
  filename: string,
  report: Report,
): Promise<void> {
  if (isAndroidNativeApp()) {
    report(await saveAndroidFile(filename, asset.blob));
    return;
  }
  const filesystem = nativePlugin('Filesystem');

  if (!filesystem) {
    report('可长按预览图片保存。');
    return;
  }

  try {
    const result = await filesystem.writeFile({
      path: filename.replace(/\.png$/i, `-${Date.now()}.png`),
      data: await blobBase64(asset.blob),
      directory: 'DOCUMENTS',
      recursive: true,
    });

    report(
      result.uri
        ? 'PNG 已保存至设备文档目录。'
        : 'PNG 已交给设备文件系统。',
    );
  } catch {
    report('设备未允许写入文档目录，可长按预览图保存或分享图片。');
  }
}

async function sharePng(
  asset: PngAsset,
  filename: string,
  title: string,
  report: Report,
): Promise<void> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      typeof File === 'function'
    ) {
      const device = navigator as ShareNavigator;
      const file = new File([asset.blob], filename, {
        type: 'image/png',
      });

      const payload: DeviceShareData = {
        title,
        files: [file],
      };

      if (
        device.share &&
        (!device.canShare || device.canShare(payload))
      ) {
        await device.share(payload);
        report('海报已交给系统分享。');
        return;
      }
    }
  } catch (error) {
    if (isCancelled(error)) {
      return;
    }
  }

  try {
    const filesystem = nativePlugin('Filesystem');
    const share = nativePlugin('Share');

    if (filesystem && share) {
      const saved = await filesystem.writeFile({
        path: filename,
        directory: 'CACHE',
        data: await blobBase64(asset.blob),
        recursive: true,
      });

      if (saved.uri) {
        await share.share({
          title,
          files: [saved.uri],
          dialogTitle: '分享旅行海报',
        });

        report('海报已交给系统分享。');
        return;
      }
    }
  } catch (error) {
    if (isCancelled(error)) {
      return;
    }
  }

  report('设备暂不支持直接分享图片，可下载 PNG 或长按预览图保存。');
}

function CoverWorkshop({
  trip,
  scope,
  spot,
  ratio,
  onRatio,
  themeNight,
  active,
}: {
  trip: TripData;
  scope: ShareScope;
  spot: Spot | null;
  ratio: CoverRatio;
  onRatio: (ratio: CoverRatio) => void;
  themeNight: boolean;
  active: boolean;
}) {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const report = useReport();

  const [tone, setTone] = React.useState<CoverTone>('auto');
  const [titles, setTitles] =
    React.useState<Record<string, string>>({});

  const [asset, setAsset] = React.useState<PngAsset | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [revision, setRevision] = React.useState(0);

  const info = React.useMemo(
    () => posterInfo(trip, scope, spot),
    [trip, scope, spot],
  );

  const key = scopeKey(trip, scope, spot);
  const editedTitle = titles[key] ?? info.title;
  const title = editedTitle.trim() || info.title || '日本巡礼';
  const night = tone === 'auto' ? themeNight : tone === 'night';

  const spec = React.useMemo<PosterSpec>(
    () => ({ info, ratio, night, title }),
    [info, ratio, night, title],
  );

  const currentAsset = asset?.spec === spec ? asset : null;
  const size = COVER_SIZES[ratio];

  const filename = [
    'Japan',
    trip.season,
    scope === 'day'
      ? `Day${String(trip.day.day).padStart(2, '0')}`
      : scope,
    ratio.replace(':', 'x'),
    night ? 'night' : 'day',
    '2x.png',
  ].join('-');

  React.useEffect(() => {
    const element = canvas.current;

    if (!active || !element) {
      return;
    }

    let disposed = false;
    let objectUrl = '';
    let frame = 0;

    setFailed(false);
    setAsset(null);

    const accept = (result: Blob | null) => {
      if (disposed) {
        return;
      }

      try {
        const blob =
          result && result.size > 0 ? result : canvasDataBlob(element);

        let url = '';

        if (
          typeof URL !== 'undefined' &&
          typeof URL.createObjectURL === 'function'
        ) {
          objectUrl = URL.createObjectURL(blob);
          url = objectUrl;
        } else {
          url = element.toDataURL('image/png');
        }

        if (!url || !blob.size) {
          setFailed(true);
          return;
        }

        setAsset({ blob, url, spec });
      } catch {
        setFailed(true);
      }
    };

    const draw = () => {
      if (disposed) {
        return;
      }

      try {
        if (!renderPoster(element, spec)) {
          setFailed(true);
          return;
        }

        if (typeof element.toBlob === 'function') {
          try {
            element.toBlob(accept, 'image/png');
          } catch {
            accept(null);
          }
        } else {
          accept(null);
        }
      } catch {
        if (!disposed) {
          setFailed(true);
        }
      }
    };

    if (typeof window.requestAnimationFrame === 'function') {
      frame = window.requestAnimationFrame(draw);
    } else {
      draw();
    }

    return () => {
      disposed = true;

      if (frame && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(frame);
      }

      if (
        objectUrl &&
        typeof URL !== 'undefined' &&
        typeof URL.revokeObjectURL === 'function'
      ) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [active, spec, revision]);

  const shareImage = () => {
    if (!currentAsset || busy) {
      return;
    }

    setBusy(true);

    void sharePng(currentAsset, filename, title, report)
      .catch(() => {
        report('无法分享 PNG，可长按预览图保存。');
      })
      .finally(() => {
        setBusy(false);
      });
  };

  return (
    <div className="qr-stack">
      <div className="qr-ratios" aria-label="选择海报比例">
        {RATIOS.map((entry) => {
          const item = COVER_SIZES[entry];

          return (
            <button
              type="button"
              key={entry}
              aria-pressed={entry === ratio}
              onClick={() => onRatio(entry)}
            >
              <span
                className="qr-ratio-icon"
                style={{
                  width: entry === '16:9' ? 29 : entry === '3:4' ? 21 : 15,
                  height: entry === '16:9' ? 17 : 28,
                }}
              />
              <strong>{entry}</strong>
              <small>{item.label}</small>
            </button>
          );
        })}
      </div>

      <div className="qr-workshop">
        <div className="qr-poster-frame">
          <div
            className="qr-art"
            style={{
              aspectRatio: `${size.width} / ${size.height}`,
              maxWidth:
                ratio === '9:16'
                  ? '285px'
                  : ratio === '3:4'
                    ? '365px'
                    : '100%',
            }}
          >
            <canvas
              ref={canvas}
              aria-label={`${title} 海报画布`}
              width={size.width * 2}
              height={size.height * 2}
              style={{
                visibility: currentAsset ? 'hidden' : 'visible',
              }}
            />

            {currentAsset && (
              <img
                src={currentAsset.url}
                alt={`${title}，${ratio} 日本旅行海报`}
                draggable
              />
            )}
          </div>

          <div className="qr-preview-caption">
            <span>
              {size.width * 2} × {size.height * 2} px
            </span>
            <span>PNG · 2×</span>
          </div>
        </div>

        <section className="qr-card qr-stack">
          <div className="qr-section-title">
            <div>
              <span className="qr-kicker">OFFLINE STUDIO</span>
              <h3>{size.label}</h3>
            </div>
            <span className="qr-pill">{ratio}</span>
          </div>

          <span className="qr-note">{size.caption}</span>

          <label className="qr-field">
            <span className="qr-label">封面标题</span>
            <input
              type="text"
              className="qr-input"
              maxLength={52}
              value={editedTitle}
              onChange={(event) => {
                const value = event.currentTarget.value;

                setTitles((previous) => ({
                  ...previous,
                  [key]: value,
                }));
              }}
            />
          </label>

          <div className="qr-field">
            <span className="qr-label">光线与色调</span>
            <div className="qr-segments">
              {(
                [
                  ['auto', '跟随主题'],
                  ['day', '白昼'],
                  ['night', '夜色'],
                ] as const
              ).map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={tone === value}
                  onClick={() => setTone(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="qr-between">
            <span className="qr-tiny">
              {trip.season === 'winter' ? '冬季' : '夏季'} ·{' '}
              {night ? '夜色' : '白昼'}
            </span>

            <button
              type="button"
              className="qr-link-button"
              disabled={editedTitle === info.title}
              onClick={() =>
                setTitles((previous) => {
                  const next = { ...previous };
                  delete next[key];
                  return next;
                })
              }
            >
              恢复标题
            </button>
          </div>

          {failed ? (
            <div className="qr-stack qr-gap-sm">
              <p className="qr-note">
                当前设备未能生成图片，请重试或切换比例。
              </p>

              <button
                type="button"
                className="qr-btn"
                onClick={() => setRevision((value) => value + 1)}
              >
                重新绘制
              </button>
            </div>
          ) : currentAsset ? (
            <div className="qr-stack qr-gap-sm">
              <a
                className="qr-btn qr-primary"
                href={currentAsset.url}
                download={filename}
                onClick={(event) => {
                  if (isAndroidNativeApp() || nativePlugin('Filesystem')) {
                    event.preventDefault();

                    if (busy) {
                      return;
                    }

                    setBusy(true);

                    void saveNativePng(
                      currentAsset,
                      filename,
                      report,
                    )
                      .catch((error: unknown) => {
                        report(error instanceof Error ? error.message : '保存失败，可长按预览图片保存。');
                      })
                      .finally(() => {
                        setBusy(false);
                      });
                  } else {
                    report('已请求下载 PNG。若未出现下载提示，可长按图片保存。');
                  }
                }}
              >
                <Icon name="download" />
                导出高清 PNG
              </a>

              <button
                type="button"
                className="qr-btn qr-secondary"
                disabled={busy}
                onClick={shareImage}
              >
                <Icon name="share" />
                {busy ? '正在处理' : '分享海报图片'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="qr-btn"
              disabled
            >
              正在生成高清海报
            </button>
          )}

          <p className="qr-note">
            海报由本地 Canvas 绘制，不请求外部图片。手机端也可以长按预览图保存。
          </p>
        </section>
      </div>
    </div>
  );
}

const STYLES = `
dialog.qrs {
  --qr-paper: #f0f5f8;
  --qr-card-base: #ffffff;
  --qr-soft-base: #e6eff5;
  --qr-ink-base: #243c51;
  --qr-muted-base: #536c7f;
  --qr-line-base: #cfdee7;
  --qr-action: #285e86;
  --qr-on: #ffffff;
  --qr-highlight: #dbeaf5;
  --qr-stamp: #a74935;
  --qr-shadow: 0 18px 70px rgba(15,39,60,.24);
  --qr-bg: var(--color-bg, var(--bg-color, var(--qr-paper)));
  --qr-surface: var(--color-surface, var(--surface, var(--qr-card-base)));
  --qr-ink: var(--color-text, var(--text-primary, var(--ink, var(--qr-ink-base))));
  --qr-muted: var(--color-text-muted, var(--text-muted, var(--qr-muted-base)));
  --qr-line: var(--color-border, var(--border-color, var(--qr-line-base)));
  --qr-soft: var(--color-surface-soft, var(--qr-soft-base));
  box-sizing: border-box;
  position: fixed;
  inset: 0;
  margin: 0;
  width: 100%;
  max-width: none;
  height: 100%;
  height: 100dvh;
  max-height: none;
  padding: 22px;
  border: 0;
  background: rgba(10,26,41,.52);
  color: var(--qr-ink);
  color-scheme: light;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.55;
  text-align: left;
  overflow: hidden;
  z-index: 2147483000;
  overscroll-behavior: contain;
  -webkit-text-size-adjust: 100%;
  -webkit-tap-highlight-color: transparent;
}
dialog.qrs[open] {
  display: flex;
  align-items: center;
  justify-content: center;
}
dialog.qrs:not([open]) {
  display: none;
}
dialog.qrs::backdrop {
  background: transparent;
}
dialog.qrs[data-season="summer"] {
  --qr-paper: #eff6ef;
  --qr-card-base: #fffef9;
  --qr-soft-base: #e4f0e7;
  --qr-ink-base: #1e423a;
  --qr-muted-base: #526e62;
  --qr-line-base: #cbded2;
  --qr-action: #21684f;
  --qr-highlight: #d7ebde;
  --qr-stamp: #aa452f;
}
dialog.qrs[data-night="true"] {
  --qr-paper: #101e2d;
  --qr-card-base: #182c40;
  --qr-soft-base: #21394e;
  --qr-ink-base: #edf5ff;
  --qr-muted-base: #afc6d8;
  --qr-line-base: #36536b;
  --qr-action: #a6d5fc;
  --qr-on: #102b43;
  --qr-highlight: #264760;
  --qr-stamp: #ffb29e;
  --qr-shadow: 0 18px 80px rgba(0,0,0,.38);
  color-scheme: dark;
}
dialog.qrs[data-season="summer"][data-night="true"] {
  --qr-paper: #0f2529;
  --qr-card-base: #17353a;
  --qr-soft-base: #20464a;
  --qr-ink-base: #e8f8f0;
  --qr-muted-base: #accec6;
  --qr-line-base: #345b5c;
  --qr-action: #9be1c8;
  --qr-on: #103a31;
  --qr-highlight: #28554f;
  --qr-stamp: #ffb19c;
}
.qrs *, .qrs *::before, .qrs *::after {
  box-sizing: border-box;
}
.qrs [hidden] {
  display: none !important;
}
.qrs button, .qrs input, .qrs select, .qrs textarea, .qrs a {
  font: inherit;
  -webkit-tap-highlight-color: transparent;
}
.qrs button, .qrs a {
  touch-action: manipulation;
}
.qrs button {
  cursor: pointer;
  color: inherit;
  border: 0;
  background: none;
  margin: 0;
  padding: 0;
}
.qrs a {
  color: inherit;
  text-decoration: none;
}
.qrs button:disabled, .qrs .qr-disabled {
  cursor: default;
  opacity: .47;
  pointer-events: none;
}
.qrs button:focus-visible, .qrs a:focus-visible,
.qrs textarea:focus-visible, .qrs input:focus-visible,
.qrs select:focus-visible, .qrs summary:focus-visible {
  outline: 3px solid var(--qr-action);
  outline-offset: 3px;
}
.qrs h2, .qrs h3, .qrs p {
  margin: 0;
}
.qrs h3 {
  font-size: 17px;
  line-height: 1.45;
  font-weight: 750;
  color: var(--qr-ink);
}
.qrs .qr-shell {
  display: flex;
  flex-direction: column;
  width: min(940px, 100%);
  height: min(900px, 100%);
  min-height: 0;
  min-width: 0;
  max-width: 100%;
  max-height: 100%;
  overflow: hidden;
  isolation: isolate;
  border: 1px solid var(--qr-line);
  border-radius: 25px;
  background: var(--qr-bg);
  color: var(--qr-ink);
  box-shadow: var(--qr-shadow);
}
.qrs .qr-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  min-width: 0;
  gap: 12px;
  padding: 21px 25px 16px;
  background: var(--qr-surface);
}
.qrs .qr-top-title {
  display: flex;
  align-items: center;
  gap: 13px;
  min-width: 0;
}
.qrs .qr-emblem {
  display: grid;
  flex: 0 0 46px;
  width: 46px;
  height: 46px;
  place-items: center;
  border: 1px solid var(--qr-line);
  border-radius: 15px;
  color: var(--qr-action);
  background: var(--qr-soft);
}
.qrs .qr-top h2 {
  font-size: clamp(18px, 2.4vw, 23px);
  font-weight: 800;
  line-height: 1.35;
  letter-spacing: .015em;
}
.qrs .qr-top-sub {
  color: var(--qr-muted);
  font-size: 12px;
  line-height: 1.4;
  margin-top: 4px;
  overflow-wrap: anywhere;
}
.qrs .qr-close {
  display: grid;
  flex: 0 0 42px;
  width: 42px;
  height: 42px;
  place-items: center;
  color: var(--qr-muted);
  border-radius: 50%;
  background: var(--qr-soft);
}
.qrs .qr-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
  padding: 0 21px 12px;
  border-bottom: 1px solid var(--qr-line);
  background: var(--qr-surface);
  flex-shrink: 0;
}
.qrs .qr-tabs button {
  display: flex;
  min-width: 0;
  min-height: 45px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px 4px;
  color: var(--qr-muted);
  font-size: 14px;
  font-weight: 700;
  border-radius: 12px;
  transition: color .15s ease, background-color .15s ease;
}
.qrs .qr-tabs button[aria-selected="true"] {
  color: var(--qr-on);
  background: var(--qr-action);
}
.qrs .qr-tab-code {
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 10px;
  opacity: .8;
}
.qrs .qr-scroll {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  width: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 22px 25px 30px;
  scroll-padding-block: 16px;
  overscroll-behavior-y: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: thin;
  scrollbar-color: var(--qr-line) transparent;
}
.qrs .qr-scroll > *, .qrs .qr-scroll section,
.qrs .qr-scroll article {
  min-width: 0;
  max-width: 100%;
}
.qrs .qr-stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}
.qrs .qr-gap-xs { gap: 3px; }
.qrs .qr-gap-sm { gap: 9px; }
.qrs .qr-gap-md { gap: 12px; }
.qrs .qr-card {
  padding: 18px;
  border: 1px solid var(--qr-line);
  background: var(--qr-surface);
  border-radius: 18px;
  box-shadow: 0 3px 10px rgba(25,49,58,.028);
  min-width: 0;
}
.qrs .qr-section-title, .qrs .qr-between,
.qrs .qr-night-row, .qrs .qr-fare {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.qrs .qr-section-title > div,
.qrs .qr-between > span,
.qrs .qr-night-row > div,
.qrs .qr-fare > div {
  min-width: 0;
  overflow-wrap: anywhere;
}
.qrs .qr-kicker {
  display: block;
  color: var(--qr-action);
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .115em;
  margin-bottom: 3px;
}
.qrs .qr-tiny, .qrs .qr-note {
  color: var(--qr-muted);
  font-size: 12px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}
.qrs .qr-note {
  font-size: 13px;
}
.qrs .qr-label {
  color: var(--qr-ink);
  font-size: 13px;
  font-weight: 700;
}
.qrs .qr-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  min-height: 27px;
  padding: 3px 11px;
  border-radius: 999px;
  background: var(--qr-highlight);
  color: var(--qr-action);
  font-size: 12px;
  font-weight: 700;
}
.qrs .qr-field {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 6px;
}
.qrs .qr-input, .qrs .qr-editor {
  display: block;
  min-width: 0;
  width: 100%;
  max-width: 100%;
  min-height: 46px;
  padding: 10px 12px;
  margin: 0;
  color: var(--qr-ink);
  background: var(--qr-surface);
  border: 1px solid var(--qr-line);
  border-radius: 12px;
  font-size: 15px;
  line-height: 1.5;
  font-weight: 500;
}
.qrs select.qr-input {
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}
.qrs .qr-input[aria-invalid="true"] {
  border-color: var(--qr-stamp);
}
.qrs .qr-editor {
  resize: vertical;
  min-height: 142px;
  max-height: 52vh;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.75;
  background: var(--qr-bg);
  padding: 14px;
}
.qrs .qr-btn, .qrs .qr-link-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-width: 0;
  max-width: 100%;
  text-align: center;
  line-height: 1.35;
  overflow-wrap: anywhere;
  font-weight: 700;
  transition: background-color .15s ease, border-color .15s ease, transform .15s ease;
}
.qrs .qr-btn {
  min-height: 46px;
  padding: 10px 13px;
  border: 1px solid var(--qr-line);
  border-radius: 12px;
  background: var(--qr-surface);
  color: var(--qr-ink);
  font-size: 14px;
}
.qrs .qr-btn:active, .qrs .qr-platform:active,
.qrs .qr-ratios button:active {
  transform: scale(.98);
}
.qrs .qr-link-button {
  padding: 5px 0;
  min-height: 30px;
  color: var(--qr-action);
  font-size: 12px;
  flex-shrink: 0;
}
.qrs .qr-small {
  min-height: 37px;
  padding: 7px 11px;
  font-size: 13px;
}
.qrs .qr-primary {
  color: var(--qr-on);
  background: var(--qr-action);
  border-color: var(--qr-action);
}
.qrs .qr-secondary {
  color: var(--qr-action);
  background: var(--qr-highlight);
  border-color: transparent;
}
.qrs .qr-uber {
  color: #fff;
  background: #101214;
  border-color: #101214;
}
.qrs .qr-go {
  color: #fff;
  background: #0969c4;
  border-color: #0969c4;
}
.qrs .qr-go-logo {
  font-family: Arial, sans-serif;
  font-weight: 900;
  font-size: 17px;
  letter-spacing: -.06em;
}
.qrs .qr-yahoo {
  font-family: Georgia, serif;
  color: #e4434e;
  font-weight: 900;
  font-size: 18px;
}
.qrs .qr-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
  min-width: 0;
}
.qrs .qr-actions > * {
  width: 100%;
  min-width: 0;
}
.qrs .qr-origin-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 15px;
  min-width: 0;
}
.qrs .qr-night-row {
  padding: 12px 15px;
  border-radius: 15px;
  border: 1px solid var(--qr-line);
  background: var(--qr-soft);
}
.qrs .qr-night-row strong {
  font-size: 14px;
}
.qrs .qr-switch {
  display: flex;
  width: 50px;
  height: 29px;
  padding: 3px;
  flex: 0 0 50px;
  align-items: center;
  border-radius: 99px;
  background: var(--qr-muted);
  transition: background-color .15s ease;
}
.qrs .qr-switch span {
  display: block;
  width: 23px;
  height: 23px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 2px 4px rgba(0,0,0,.16);
  transform: translateX(0);
  transition: transform .16s ease;
}
.qrs .qr-switch[aria-checked="true"] {
  background: var(--qr-action);
}
.qrs .qr-switch[aria-checked="true"] span {
  transform: translateX(21px);
}
.qrs .qr-fare {
  padding: 11px 13px;
  border-radius: 13px;
  background: var(--qr-soft);
}
.qrs .qr-fare-price {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 5px;
  color: var(--qr-action);
  font-size: 19px;
  font-variant-numeric: tabular-nums;
  line-height: 1.35;
  font-weight: 800;
}
.qrs .qr-fare-separator {
  font-size: 15px;
  color: var(--qr-muted);
}
.qrs .qr-leg-heading {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.qrs .qr-leg-code {
  display: grid;
  place-items: center;
  flex: 0 0 34px;
  width: 34px;
  height: 34px;
  border-radius: 11px;
  background: var(--qr-highlight);
  color: var(--qr-action);
  font-family: ui-monospace, Consolas, monospace;
  font-size: 13px;
  font-weight: 800;
}
.qrs .qr-leg-path {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px 8px;
  color: var(--qr-ink);
  font-size: 15px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.qrs .qr-leg-path span, .qrs .qr-leg-path strong {
  min-width: 0;
  max-width: 100%;
}
.qrs .qr-leg-path svg {
  color: var(--qr-action);
}
.qrs .qr-time {
  flex: 0 1 auto;
  max-width: 30%;
  color: var(--qr-muted);
  font-size: 12px;
  text-align: right;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.qrs .qr-japanese {
  color: var(--qr-muted);
  font-size: 13px;
  padding-left: 46px;
  overflow-wrap: anywhere;
}
.qrs .qr-details {
  min-width: 0;
  padding: 12px 15px;
  border: 1px solid var(--qr-line);
  border-radius: 14px;
  background: var(--qr-surface);
}
.qrs .qr-details summary {
  cursor: pointer;
  font-size: 13px;
  font-weight: 700;
  overflow-wrap: anywhere;
}
.qrs .qr-details summary span {
  display: inline;
  margin-left: 8px;
  font-size: 12px;
  font-weight: 500;
  color: var(--qr-muted);
}
.qrs .qr-details[open] summary {
  margin-bottom: 12px;
}
.qrs .qr-checkbox {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  cursor: pointer;
  color: var(--qr-ink);
  font-size: 13px;
}
.qrs .qr-checkbox input {
  width: 18px;
  height: 18px;
  margin: 1px 0 0;
  flex-shrink: 0;
  accent-color: var(--qr-action);
}
.qrs .qr-checkbox small {
  display: block;
  color: var(--qr-muted);
  margin-top: 2px;
}
.qrs .qr-segments {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  padding: 4px;
  border: 1px solid var(--qr-line);
  border-radius: 14px;
  background: var(--qr-soft);
  min-width: 0;
}
.qrs .qr-segments button {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 40px;
  padding: 6px 5px;
  color: var(--qr-muted);
  border-radius: 10px;
  text-align: center;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.qrs .qr-segments button[aria-pressed="true"] {
  color: var(--qr-action);
  background: var(--qr-surface);
  box-shadow: 0 2px 7px rgba(19,51,63,.09);
}
.qrs .qr-platforms {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 9px;
  min-width: 0;
}
.qrs .qr-platform {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  min-height: 89px;
  padding: 10px 3px 8px;
  border-radius: 16px;
  border: 1px solid var(--qr-line);
  background: var(--qr-surface);
  color: var(--qr-ink);
  font-size: 11.5px;
  font-weight: 750;
}
.qrs .qr-platform[aria-pressed="true"] {
  border-color: var(--qr-action);
  box-shadow: inset 0 0 0 1px var(--qr-action);
}
.qrs .qr-brand {
  display: grid;
  place-items: center;
  width: 41px;
  height: 41px;
  border-radius: 13px;
  color: #fff;
}
.qrs [data-platform="wechat"] .qr-brand { background: #079958; }
.qrs [data-platform="qq"] .qr-brand { background: #087fc9; }
.qrs [data-platform="xiaohongshu"] .qr-brand { background: #f32244; }
.qrs [data-platform="bilibili"] .qr-brand { background: #e75b89; }
.qrs [data-platform="x"] .qr-brand { background: #101214; }
.qrs [data-platform="instagram"] .qr-brand {
  background: linear-gradient(145deg, #6743c8 4%, #c52e93 43%, #fa6654 72%, #ffc55e);
}
.qrs [data-platform="youtube"] .qr-brand { background: #e00022; }
.qrs [data-platform="weibo"] .qr-brand { background: #dc352a; }
.qrs .qr-platform-check {
  position: absolute;
  display: grid;
  place-items: center;
  top: 4px;
  right: 4px;
  width: 16px;
  height: 16px;
  background: var(--qr-action);
  color: var(--qr-on);
  border-radius: 50%;
}
.qrs .qr-chips, .qrs .qr-tag-preview {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  min-width: 0;
}
.qrs .qr-chip, .qrs .qr-tag-preview span {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6px 12px;
  min-height: 35px;
  border: 1px solid var(--qr-line);
  border-radius: 99px;
  color: var(--qr-muted);
  font-size: 12px;
  font-weight: 650;
}
.qrs .qr-chip[aria-pressed="true"], .qrs .qr-tag-preview span {
  color: var(--qr-action);
  border-color: transparent;
  background: var(--qr-highlight);
}
.qrs .qr-red-titles {
  display: grid;
  gap: 6px;
}
.qrs .qr-red-titles button {
  display: flex;
  align-items: center;
  gap: 9px;
  text-align: left;
  padding: 9px 12px;
  border-radius: 11px;
  border: 1px solid var(--qr-line);
  font-size: 13px;
  overflow-wrap: anywhere;
}
.qrs .qr-red-titles button span {
  color: var(--qr-stamp);
  font-weight: 800;
}
.qrs .qr-red-titles button[aria-pressed="true"] {
  border-color: var(--qr-action);
  background: var(--qr-soft);
}
.qrs .qr-share-link {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 11px;
  border-radius: 10px;
  background: var(--qr-soft);
  min-width: 0;
}
.qrs .qr-share-link > span {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--qr-muted);
  font-size: 12px;
}
.qrs .qr-video-note {
  padding: 12px;
  border-radius: 12px;
  background: var(--qr-soft);
  overflow-wrap: anywhere;
}
.qrs .qr-video-note strong {
  display: block;
  font-size: 14px;
}
.qrs .qr-ratios {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
}
.qrs .qr-ratios button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 104px;
  padding: 10px 5px;
  border: 1px solid var(--qr-line);
  border-radius: 15px;
  background: var(--qr-surface);
  color: var(--qr-muted);
}
.qrs .qr-ratios button[aria-pressed="true"] {
  color: var(--qr-action);
  background: var(--qr-highlight);
  border-color: var(--qr-action);
}
.qrs .qr-ratios strong {
  line-height: 1.35;
  font-size: 16px;
}
.qrs .qr-ratios small {
  font-size: 12px;
}
.qrs .qr-ratio-icon {
  display: inline-block;
  border: 1.8px solid currentColor;
  border-radius: 3px;
  margin: 2px 0;
}
.qrs .qr-workshop {
  display: grid;
  grid-template-columns: minmax(0, 1.22fr) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
  min-width: 0;
}
.qrs .qr-poster-frame {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  gap: 13px;
  padding: 19px;
  border-radius: 18px;
  border: 1px solid var(--qr-line);
  background: var(--qr-soft);
}
.qrs .qr-art {
  position: relative;
  width: 100%;
  min-width: 0;
  flex-shrink: 0;
  box-shadow: 0 9px 24px rgba(20,43,54,.18);
  overflow: hidden;
}
.qrs .qr-art canvas, .qrs .qr-art img {
  display: block;
  width: 100%;
  height: auto;
  max-width: 100%;
  min-width: 0;
}
.qrs .qr-art img {
  position: absolute;
  inset: 0;
  -webkit-touch-callout: default;
  -webkit-user-select: auto;
  user-select: auto;
}
.qrs .qr-preview-caption {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  gap: 8px;
  font-size: 11px;
  color: var(--qr-muted);
  font-family: ui-monospace, Consolas, monospace;
}
.qrs .qr-notice {
  display: flex;
  flex-shrink: 0;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 18px;
  border-top: 1px solid var(--qr-line);
  background: var(--qr-surface);
  color: var(--qr-ink);
}
.qrs .qr-notice > div {
  min-width: 0;
  flex: 1 1 auto;
  font-size: 13px;
  overflow-wrap: anywhere;
}
.qrs .qr-notice textarea {
  display: block;
  width: 100%;
  height: 87px;
  margin-top: 7px;
  padding: 8px;
  border-radius: 9px;
  color: var(--qr-ink);
  background: var(--qr-bg);
  border: 1px solid var(--qr-line);
  font-size: 14px;
  resize: none;
}
.qrs .qr-notice button {
  display: grid;
  flex: 0 0 30px;
  height: 30px;
  place-items: center;
  color: var(--qr-muted);
}
.qrs .qr-driver-layer {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: #fffdf7;
  color: #112b41;
  overflow: hidden;
}
.qrs .qr-driver {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 20px;
  min-height: 0;
  min-width: 0;
  width: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  padding: max(18px, env(safe-area-inset-top, 0px))
    max(22px, env(safe-area-inset-right, 0px))
    max(22px, env(safe-area-inset-bottom, 0px))
    max(22px, env(safe-area-inset-left, 0px));
  overscroll-behavior: contain;
}
.qrs .qr-driver-toolbar, .qrs .qr-driver-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  width: min(850px, 100%);
  margin-inline: auto;
}
.qrs .qr-driver .qr-btn {
  border-color: #c4d3da;
  background: #eef4f5;
  color: #193c53;
}
.qrs .qr-driver-content {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: clamp(18px, 3.2vh, 35px);
  min-width: 0;
  width: min(950px, 100%);
  margin: auto;
  padding: 10px 0;
  text-align: center;
}
.qrs .qr-driver-label {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
  color: #4b6675;
  font-size: clamp(16px, 3vw, 24px);
  font-weight: 650;
}
.qrs .qr-driver-content h2 {
  max-width: 100%;
  font-family: "Noto Sans JP","Yu Gothic","Hiragino Sans","Microsoft YaHei",sans-serif;
  font-size: clamp(42px, 10.5vw, 96px);
  color: #102d46;
  font-weight: 900;
  line-height: 1.25;
  letter-spacing: .015em;
  overflow-wrap: anywhere;
  word-break: normal;
}
.qrs .qr-driver-request {
  font-size: clamp(24px, 5.7vw, 45px);
  color: #173b53;
  font-weight: 800;
}
.qrs .qr-driver-coordinates {
  max-width: 100%;
  padding: 15px 20px;
  background: #e8f0f1;
  border: 1px solid #c6d8dd;
  border-radius: 16px;
  font-size: clamp(17px, 4.2vw, 32px);
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  line-height: 1.65;
  text-align: left;
  overflow-wrap: anywhere;
}
.qrs .qr-driver-polite {
  white-space: pre-line;
  color: #465f70;
  font-size: clamp(15px, 3.5vw, 23px);
  line-height: 1.8;
  max-width: 32em;
}
.qrs .qr-driver-foot {
  padding-top: 15px;
  border-top: 1px solid #c9d6d9;
}
.qrs .qr-driver-foot > div {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 2px;
  flex: 1 1 140px;
  overflow-wrap: anywhere;
}
.qrs .qr-driver-foot span, .qrs .qr-driver-foot small {
  color: #526e7d;
  font-size: 13px;
}
.qrs .qr-driver-foot strong {
  font-size: 18px;
  color: #153b52;
}
.qrs .qr-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0,0,0,0);
  white-space: nowrap;
  clip-path: inset(50%);
}
@media (min-width: 730px) {
  .qrs .qr-leg-heading + .qr-stack .qr-actions,
  .qrs article .qr-actions {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 760px) {
  .qrs .qr-platforms {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .qrs .qr-workshop {
    grid-template-columns: minmax(0, 1fr);
  }
  .qrs .qr-origin-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
}
@media (max-width: 600px) {
  dialog.qrs {
    align-items: stretch;
    padding: 0;
  }
  .qrs .qr-shell {
    width: 100%;
    height: 100%;
    max-height: 100%;
    border: 0;
    border-radius: 0;
  }
  .qrs .qr-top {
    padding: calc(15px + env(safe-area-inset-top, 0px))
      max(15px, env(safe-area-inset-right, 0px))
      13px
      max(15px, env(safe-area-inset-left, 0px));
  }
  .qrs .qr-top-title {
    gap: 10px;
  }
  .qrs .qr-emblem {
    flex-basis: 40px;
    width: 40px;
    height: 40px;
    border-radius: 13px;
  }
  .qrs .qr-top h2 {
    font-size: 18px;
  }
  .qrs .qr-top-sub {
    font-size: 11px;
  }
  .qrs .qr-close {
    flex-basis: 39px;
    width: 39px;
    height: 39px;
  }
  .qrs .qr-tabs {
    padding: 0 max(12px, env(safe-area-inset-right, 0px)) 10px
      max(12px, env(safe-area-inset-left, 0px));
    gap: 4px;
  }
  .qrs .qr-tabs button {
    min-height: 43px;
    font-size: 13px;
    gap: 5px;
    padding: 8px 2px;
  }
  .qrs .qr-tab-code {
    font-size: 9px;
  }
  .qrs .qr-scroll {
    padding: 15px
      max(13px, env(safe-area-inset-right, 0px))
      calc(24px + env(safe-area-inset-bottom, 0px))
      max(13px, env(safe-area-inset-left, 0px));
  }
  .qrs .qr-card {
    padding: 14px;
    border-radius: 17px;
  }
  .qrs .qr-stack {
    gap: 14px;
  }
  .qrs .qr-gap-xs { gap: 3px; }
  .qrs .qr-gap-sm { gap: 8px; }
  .qrs .qr-gap-md { gap: 11px; }
  .qrs .qr-input, .qrs .qr-editor {
    font-size: 16px;
  }
  .qrs .qr-btn {
    font-size: 13px;
    padding: 10px 8px;
    gap: 5px;
    min-height: 45px;
  }
  .qrs .qr-small {
    min-height: 36px;
  }
  .qrs .qr-actions {
    gap: 8px;
  }
  .qrs .qr-fare {
    padding: 10px 11px;
    gap: 7px;
  }
  .qrs .qr-fare-price {
    font-size: 17px;
    gap: 3px;
  }
  .qrs .qr-fare strong {
    font-size: 13px;
  }
  .qrs .qr-platforms {
    gap: 8px;
  }
  .qrs .qr-platform {
    border-radius: 14px;
    min-height: 83px;
    font-size: 11px;
  }
  .qrs .qr-brand {
    width: 38px;
    height: 38px;
    border-radius: 12px;
  }
  .qrs .qr-segments button {
    font-size: 12px;
    padding: 7px 3px;
  }
  .qrs .qr-leg-heading {
    gap: 9px;
  }
  .qrs .qr-leg-path {
    font-size: 14px;
  }
  .qrs .qr-time {
    font-size: 11px;
  }
  .qrs .qr-japanese {
    padding-left: 43px;
  }
  .qrs .qr-poster-frame {
    padding: 14px;
  }
  .qrs .qr-notice {
    padding: 11px 15px calc(11px + env(safe-area-inset-bottom, 0px));
  }
}
@media (max-width: 345px) {
  .qrs .qr-tab-code {
    display: none;
  }
  .qrs .qr-platforms {
    gap: 5px;
  }
  .qrs .qr-platform {
    font-size: 10px;
  }
  .qrs .qr-emblem {
    display: none;
  }
  .qrs .qr-card {
    padding: 11px;
  }
  .qrs .qr-actions .qr-btn {
    font-size: 12px;
  }
  .qrs .qr-segments button {
    font-size: 11px;
  }
  .qrs .qr-fare {
    align-items: flex-start;
    flex-wrap: wrap;
  }
}
@media (hover: hover) {
  .qrs .qr-btn:not(.qr-primary):not(.qr-uber):not(.qr-go):hover,
  .qrs .qr-platform:hover, .qrs .qr-ratios button:hover {
    border-color: var(--qr-action);
  }
  .qrs .qr-link-button:hover {
    text-decoration: underline;
  }
  .qrs .qr-tabs button:not([aria-selected="true"]):hover {
    background: var(--qr-soft);
  }
}
@media (prefers-reduced-motion: reduce) {
  .qrs *, .qrs *::before, .qrs *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;

function Feedback({
  notice,
  onDismiss,
}: {
  notice: Notice;
  onDismiss: () => void;
}) {
  return (
    <div className="qr-notice" role="status" aria-live="polite">
      <div>
        <span>{notice.message}</span>

        {notice.manual && (
          <textarea
            readOnly
            value={notice.manual}
            aria-label="可手动复制的内容"
            onFocus={(event) => event.currentTarget.select()}
            onClick={(event) => event.currentTarget.select()}
          />
        )}
      </div>

      <button
        type="button"
        aria-label="关闭提示"
        onClick={onDismiss}
      >
        <Icon name="close" />
      </button>
    </div>
  );
}

function OpenQuickRideAndSocialModal({
  onClose,
  season,
  activeDayPlan,
  allDayPlans,
  poiMap,
  selectedSpot,
  shareUrl,
  collectedStampCount,
}: QuickRideAndSocialModalProps) {
  const dialog = React.useRef<HTMLDialogElement>(null);
  const closeButton = React.useRef<HTMLButtonElement>(null);
  const scroll = React.useRef<HTMLDivElement>(null);
  const tabs = React.useRef<HTMLDivElement>(null);

  const [tab, setTab] = React.useState<MainTab>('ride');
  const [scope, setScope] = React.useState<ShareScope>('day');
  const [spotId, setSpotId] = React.useState(selectedSpot?.id ?? '');
  const [ratio, setRatio] = React.useState<CoverRatio>('3:4');
  const [notice, setNotice] = React.useState<Notice | null>(null);

  const night = useThemeNight(dialog);
  const instanceId = React.useId();

  const trip = React.useMemo<TripData>(() => {
    const byId = new Map<string, Spot>();

    Object.values(poiMap).forEach((spot) => {
      if (spot?.id) {
        byId.set(spot.id, spot);
      }
    });

    if (selectedSpot?.id) {
      byId.set(selectedSpot.id, selectedSpot);
    }

    const points: Record<string, Spot> = { ...poiMap };

    byId.forEach((point, id) => {
      points[id] = point;
    });

    const days = getSeasonDayPlans(
      [...allDayPlans, activeDayPlan],
      season,
    );

    const spots = Array.from(byId.values()).sort((left, right) => {
      const area = left.prefecture.localeCompare(right.prefecture);

      return area || left.nameZh.localeCompare(right.nameZh);
    });

    return {
      season,
      day: activeDayPlan,
      days,
      spots,
      poiMap: points,
      selected: selectedSpot ?? null,
      shareUrl,
      stamps: Number.isFinite(collectedStampCount)
        ? Math.max(0, Math.floor(collectedStampCount))
        : 0,
    };
  }, [
    season,
    activeDayPlan,
    allDayPlans,
    poiMap,
    selectedSpot,
    shareUrl,
    collectedStampCount,
  ]);

  const spot =
    (spotId ? trip.spots.find((entry) => entry.id === spotId) : null) ??
    resolveTripSpot(trip);

  const effectiveScope = scope === 'spot' && !spot ? 'day' : scope;

  const dismissTop = React.useCallback(() => {
    onClose();
  }, [onClose]);

  const selectTab = React.useCallback((next: MainTab) => {
    setTab(next);
    setNotice(null);
  }, []);

  const openCover = React.useCallback(
    (next: CoverRatio) => {
      setRatio(next);
      selectTab('cover');
    },
    [selectTab],
  );

  React.useEffect(() => {
    if (selectedSpot?.id) {
      setSpotId(selectedSpot.id);
    }
  }, [selectedSpot?.id]);

  React.useEffect(() => {
    const element = dialog.current;

    if (!element || typeof document === 'undefined') {
      return;
    }

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const bodyOverflow = document.body.style.overflow;
    const htmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    try {
      if (typeof element.showModal === 'function') {
        if (!element.open) {
          element.showModal();
        }
      } else {
        element.setAttribute('open', '');
      }
    } catch {
      element.setAttribute('open', '');
    }

    focusElement(closeButton.current);

    return () => {
      document.body.style.overflow = bodyOverflow;
      document.documentElement.style.overflow = htmlOverflow;

      try {
        if (element.open && typeof element.close === 'function') {
          element.close();
        }
      } catch {
        element.removeAttribute('open');
      }

      element.removeAttribute('open');
      focusElement(previousFocus);
    };
  }, []);

  React.useEffect(() => {
    const element = dialog.current;

    if (!element) {
      return;
    }

    const keyDown = (event: KeyboardEvent) => {
      if (event.isComposing) {
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        dismissTop();
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const focusable = Array.from(
        element.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex="0"]',
        ),
      ).filter(
        (node) =>
          !node.closest('[hidden]') &&
          node.tabIndex >= 0 &&
          node.getClientRects().length > 0,
      );

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (!first || !last) {
        event.preventDefault();
        focusElement(element);
        return;
      }

      const current = document.activeElement;

      if (
        event.shiftKey &&
        (current === first || !element.contains(current))
      ) {
        event.preventDefault();
        focusElement(last);
      } else if (
        !event.shiftKey &&
        (current === last || !element.contains(current))
      ) {
        event.preventDefault();
        focusElement(first);
      }
    };

    const back = (event: Event) => {
      event.preventDefault();
      dismissTop();
    };

    document.addEventListener('keydown', keyDown, true);
    document.addEventListener('backbutton', back, true);

    return () => {
      document.removeEventListener('keydown', keyDown, true);
      document.removeEventListener('backbutton', back, true);
    };
  }, [dismissTop]);

  React.useEffect(() => {
    if (scroll.current) {
      scroll.current.scrollTop = 0;
    }
  }, [tab]);

  React.useEffect(() => {
    if (!notice || notice.manual) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setNotice(null);
    }, 4800);

    return () => window.clearTimeout(timeout);
  }, [notice]);

  const handleTabKey = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let next = index;

    if (event.key === 'ArrowRight') {
      next = (index + 1) % TABS.length;
    } else if (event.key === 'ArrowLeft') {
      next = (index - 1 + TABS.length) % TABS.length;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = TABS.length - 1;
    } else {
      return;
    }

    event.preventDefault();

    const entry = TABS[next];

    if (entry) {
      selectTab(entry.id);

      const button = tabs.current?.querySelectorAll<HTMLButtonElement>(
        '[role="tab"]',
      )[next];

      focusElement(button ?? null);
    }
  };

  return (
    <NoticeContext.Provider value={setNotice}>
      <dialog
        ref={dialog}
        className="qrs"
        data-season={season}
        data-night={night ? 'true' : 'false'}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${instanceId}-title`}
        tabIndex={-1}
        onCancel={(event) => {
          event.preventDefault();
          dismissTop();
        }}
        onClick={(event) => {
          event.stopPropagation();

          if (event.target === event.currentTarget) {
            dismissTop();
          }
        }}
      >
        <style>{STYLES}</style>

        <div className="qr-shell">
          <header className="qr-top">
            <div className="qr-top-title">
              <span className="qr-emblem">
                <Icon name="train" size={24} />
              </span>

              <div style={{ minWidth: 0 }}>
                <h2 id={`${instanceId}-title`}>出行与分享</h2>
                <div className="qr-top-sub">
                  {season === 'winter' ? '冬の旅' : '夏の旅'} · DAY{' '}
                  {String(activeDayPlan.day).padStart(2, '0')} ·{' '}
                  {smallText(activeDayPlan.baseCity, 20)}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="qr-close"
              ref={closeButton}
              aria-label="关闭出行与分享"
              onClick={onClose}
            >
              <Icon name="close" size={22} />
            </button>
          </header>

          <div
            className="qr-tabs"
            role="tablist"
            aria-label="出行与分享功能"
            ref={tabs}
          >
            {TABS.map((entry, index) => (
              <button
                type="button"
                role="tab"
                key={entry.id}
                id={`${instanceId}-tab-${entry.id}`}
                aria-controls={`${instanceId}-panel-${entry.id}`}
                aria-selected={tab === entry.id}
                tabIndex={tab === entry.id ? 0 : -1}
                onClick={() => selectTab(entry.id)}
                onKeyDown={(event) => handleTabKey(event, index)}
              >
                <span className="qr-tab-code">{entry.code}</span>
                <span>{entry.name}</span>
              </button>
            ))}
          </div>

          <div className="qr-scroll" ref={scroll}>
            <section
              role="tabpanel"
              id={`${instanceId}-panel-ride`}
              aria-labelledby={`${instanceId}-tab-ride`}
              hidden={tab !== 'ride'}
            >
              <RidePanel trip={trip} />
            </section>

            <div
              className="qr-stack"
              hidden={tab === 'ride'}
            >
              <ScopePicker
                trip={trip}
                scope={effectiveScope}
                spot={spot}
                onScope={(next) => {
                  setScope(next);
                  setNotice(null);
                }}
                onSpot={(id) => {
                  setSpotId(id);
                  setNotice(null);
                }}
              />

              <section
                role="tabpanel"
                id={`${instanceId}-panel-social`}
                aria-labelledby={`${instanceId}-tab-social`}
                hidden={tab !== 'social'}
              >
                <SocialPanel
                  trip={trip}
                  scope={effectiveScope}
                  spot={spot}
                  openCover={openCover}
                />
              </section>

              <section
                role="tabpanel"
                id={`${instanceId}-panel-cover`}
                aria-labelledby={`${instanceId}-tab-cover`}
                hidden={tab !== 'cover'}
              >
                <CoverWorkshop
                  trip={trip}
                  scope={effectiveScope}
                  spot={spot}
                  ratio={ratio}
                  onRatio={setRatio}
                  themeNight={night}
                  active={tab === 'cover'}
                />
              </section>
            </div>
          </div>

          {notice && (
            <Feedback
              notice={notice}
              onDismiss={() => setNotice(null)}
            />
          )}
        </div>
      </dialog>
    </NoticeContext.Provider>
  );
}

export function QuickRideAndSocialModal(
  props: QuickRideAndSocialModalProps,
) {
  if (!props.isOpen) {
    return null;
  }

  return (
    <OpenQuickRideAndSocialModal
      key={`${props.season}:${props.activeDayPlan.day}`}
      {...props}
    />
  );
}

export default QuickRideAndSocialModal;
