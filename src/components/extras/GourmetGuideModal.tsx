import * as React from 'react';

import { REGION_META } from '../../types/travel';
import type { RegionId, Season } from '../../types/travel';

import {
  GOURMET_DISH_LABELS,
  GOURMET_DISH_ORDER,
  GOURMET_GUIDE_LIST,
  GOURMET_REVIEWED_ON,
  getGourmetSeasonalPick,
} from '../../data/gourmet-guide';
import type {
  GourmetDishCategory,
  GourmetShopEntry,
} from '../../data/gourmet-guide';

export interface GourmetGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  season: Season;
  onSelectPoi?: (poiId: string) => void;
}

type GourmetMark = 'want' | 'visited';
type GourmetScope = 'all' | GourmetMark;
type GourmetMarks = Partial<Record<string, GourmetMark>>;

interface GuideFilters {
  region: RegionId | 'all';
  category: GourmetDishCategory | 'all';
  keyword: string;
  scope: GourmetScope;
  seasonalOnly: boolean;
}

interface GuideRow {
  shop: GourmetShopEntry;
  serial: string;
  searchText: string;
}

interface GuideSelection {
  id: string;
  reading: boolean;
}

interface BudgetSummary {
  count: number;
  estimated: number;
  minimum: number;
  maximum: number;
  wantedCount: number;
  wantedEstimate: number;
  visitedCount: number;
  visitedEstimate: number;
}

interface MarkButtonsProps {
  shop: GourmetShopEntry;
  value: GourmetMark | undefined;
  onToggle: (shopId: string, mark: GourmetMark) => void;
}

interface GuideBookProps extends GourmetGuideModalProps {
  marks: GourmetMarks;
  sessionOnly: boolean;
  onToggle: (shopId: string, mark: GourmetMark) => void;
}

const STORAGE_KEY = 'seichi-gourmet-checked-v1';

const INITIAL_FILTERS: GuideFilters = {
  region: 'all',
  category: 'all',
  keyword: '',
  scope: 'all',
  seasonalOnly: false,
};

const SEASON_NAMES: Record<Season, string> = {
  winter: '冬季',
  summer: '夏季',
};

const REGIONS: RegionId[] = Array.from(
  new Set(GOURMET_GUIDE_LIST.map((shop) => shop.region)),
);

const NUMBER_FORMATTER = new Intl.NumberFormat('zh-CN', {
  maximumFractionDigits: 0,
});

const STATUS_OPTIONS: ReadonlyArray<{
  value: GourmetScope;
  label: string;
}> = [
  { value: 'all', label: '全部' },
  { value: 'want', label: '想吃' },
  { value: 'visited', label: '已打卡' },
];

function formatYen(amount: number): string {
  return `¥${NUMBER_FORMATTER.format(amount)}`;
}

function formatRange(minimum: number, maximum: number): string {
  if (minimum === maximum) {
    return formatYen(minimum);
  }

  return `${formatYen(minimum)}–${formatYen(maximum)}`;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (character) =>
      String.fromCharCode(character.charCodeAt(0) - 0x60),
    )
    .replace(/[\s·・.。､、，,「」『』（）()／/]+/g, '');
}

const GUIDE_ROWS: GuideRow[] = GOURMET_GUIDE_LIST.map((shop, index) => ({
  shop,
  serial: String(index + 1).padStart(2, '0'),
  searchText: normalizeSearchText(
    [
      shop.nameZh,
      shop.nameJa,
      shop.city,
      shop.address,
      REGION_META[shop.region].nameZh,
      REGION_META[shop.region].nameJa,
      GOURMET_DISH_LABELS[shop.dishCategory],
      shop.signatureDish,
      shop.seasonalPick?.winter?.signatureDish ?? '',
      shop.seasonalPick?.summer?.signatureDish ?? '',
      shop.queueStrategy,
      shop.paymentNote,
      shop.routeNote,
      shop.seasonalWarning,
      shop.holidayNotice ?? '',
      shop.budgetPerPersonJpy.basis,
      ...shop.howToEatGuide,
    ].join(' '),
  ),
}));

function decodeMarks(raw: string | null): GourmetMarks {
  if (!raw) {
    return {};
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (
      parsed === null ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed)
    ) {
      return {};
    }

    const values = parsed as Record<string, unknown>;
    const result: GourmetMarks = {};

    for (const shop of GOURMET_GUIDE_LIST) {
      const value = values[shop.id];

      if (value === 'want' || value === 'visited') {
        result[shop.id] = value;
      }
    }

    return result;
  } catch {
    return {};
  }
}

function readStoredMarks(): GourmetMarks | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return decodeMarks(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function useGourmetChecklist(isOpen: boolean) {
  const [marks, setMarks] = React.useState<GourmetMarks>({});
  const [sessionOnly, setSessionOnly] = React.useState(false);

  const marksRef = React.useRef<GourmetMarks>({});
  const pendingInMemory = React.useRef(false);

  React.useEffect(() => {
    if (!isOpen || typeof window === 'undefined') {
      return;
    }

    const refresh = () => {
      if (pendingInMemory.current) {
        return;
      }

      const saved = readStoredMarks();

      if (saved === null) {
        setSessionOnly(true);
        return;
      }

      marksRef.current = saved;
      setMarks(saved);
      setSessionOnly(false);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        refresh();
      }
    };

    refresh();
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener('storage', handleStorage);
    };
  }, [isOpen]);

  const toggleMark = React.useCallback(
    (shopId: string, mark: GourmetMark) => {
      const current = pendingInMemory.current
        ? marksRef.current
        : readStoredMarks() ?? marksRef.current;

      const next: GourmetMarks = { ...current };

      if (next[shopId] === mark) {
        delete next[shopId];
      } else {
        next[shopId] = mark;
      }

      marksRef.current = next;
      setMarks(next);

      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        pendingInMemory.current = false;
        setSessionOnly(false);
      } catch {
        pendingInMemory.current = true;
        setSessionOnly(true);
      }
    },
    [],
  );

  return { marks, sessionOnly, toggleMark };
}

function calculateBudget(
  marks: GourmetMarks,
  season: Season,
): BudgetSummary {
  const summary: BudgetSummary = {
    count: 0,
    estimated: 0,
    minimum: 0,
    maximum: 0,
    wantedCount: 0,
    wantedEstimate: 0,
    visitedCount: 0,
    visitedEstimate: 0,
  };

  for (const shop of GOURMET_GUIDE_LIST) {
    const mark = marks[shop.id];

    if (!mark) {
      continue;
    }

    const price = getGourmetSeasonalPick(shop, season).estimate;

    summary.count += 1;
    summary.estimated += price;
    summary.minimum += shop.budgetPerPersonJpy.min;
    summary.maximum += shop.budgetPerPersonJpy.max;

    if (mark === 'want') {
      summary.wantedCount += 1;
      summary.wantedEstimate += price;
    } else {
      summary.visitedCount += 1;
      summary.visitedEstimate += price;
    }
  }

  return summary;
}

function getSeasonLabel(
  shop: GourmetShopEntry,
  season: Season,
): string {
  if (shop.bestSeason === 'both') {
    return '四季皆宜';
  }

  if (shop.bestSeason === season) {
    return season === 'winter' ? '冬季推荐' : '夏季推荐';
  }

  return shop.bestSeason === 'winter' ? '冬日更佳' : '夏日更佳';
}

type IconName =
  | 'close'
  | 'search'
  | 'heart'
  | 'check'
  | 'snow'
  | 'sun'
  | 'left'
  | 'right'
  | 'external'
  | 'pin'
  | 'clock'
  | 'phone'
  | 'wallet'
  | 'alert'
  | 'book'
  | 'filter'
  | 'chevron'
  | 'reset';

function GuideIcon({
  name,
  size = 18,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, React.ReactNode> = {
    close: <path d="M6 6l12 12M18 6 6 18" />,
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m15.5 15.5 5 5" />
      </>
    ),
    heart: (
      <path
        d="M20.7 5.9a5 5 0 0 0-7.1 0L12 7.5l-1.6-1.6a5 5 0 1 0-7.1 7.1L12 21l8.7-8a5 5 0 0 0 0-7.1Z"
      />
    ),
    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m7.5 12 3 3 6-6" />
      </>
    ),
    snow: (
      <>
        <path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7" />
        <path d="m9 4 3 3 3-3M9 20l3-3 3 3M3.6 10l4-1-1-4M17.4 19l-1-4 4-1M3.6 14l4 1-1 4M17.4 5l-1 4 4 1" />
      </>
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="4.3" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" />
      </>
    ),
    left: <path d="m14.5 5-7 7 7 7" />,
    right: <path d="m9.5 5 7 7-7 7" />,
    external: (
      <>
        <path d="M14 4h6v6M20 4l-9 9" />
        <path d="M10 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5" />
      </>
    ),
    pin: (
      <>
        <path d="M20 10c0 5.2-8 12-8 12S4 15.2 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.6" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 6v6l4 2" />
      </>
    ),
    phone: (
      <path d="M6.7 3.1 9 7.4a1.6 1.6 0 0 1-.3 1.9l-1.4 1.4a15 15 0 0 0 6 6l1.4-1.4a1.6 1.6 0 0 1 1.9-.3l4.3 2.3c.8.4 1 1.4.5 2.2-1 1.5-2.8 2.2-4.6 1.9C9.7 20.2 3.8 14.3 2.6 7.2c-.3-1.8.4-3.6 1.9-4.6.8-.5 1.8-.3 2.2.5Z" />
    ),
    wallet: (
      <>
        <path d="M4 6.5V5a2 2 0 0 1 2-2h12v4M4 6.5h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5.5" />
        <path d="M21 11h-5a2.5 2.5 0 0 0 0 5h5M16.5 13.5h.1" />
      </>
    ),
    alert: (
      <>
        <path d="M10.4 4a1.85 1.85 0 0 1 3.2 0l8.1 14a1.85 1.85 0 0 1-1.6 2.8H3.9A1.85 1.85 0 0 1 2.3 18Z" />
        <path d="M12 9v4m0 3.5h.01" />
      </>
    ),
    book: (
      <>
        <path d="M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Z" />
        <path d="M12 5v15" />
      </>
    ),
    filter: (
      <>
        <path d="M3 6h8m4 0h6M3 12h3m4 0h11M3 18h11m4 0h3" />
        <circle cx="13" cy="6" r="2" />
        <circle cx="8" cy="12" r="2" />
        <circle cx="16" cy="18" r="2" />
      </>
    ),
    chevron: <path d="m6 9 6 6 6-6" />,
    reset: (
      <>
        <path d="M3.5 11a8.5 8.5 0 1 1 2.3 7M3.5 4.5V11H10" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}

function DishIllustration({
  category,
}: {
  category: GourmetDishCategory;
}) {
  const illustrations: Record<GourmetDishCategory, React.ReactNode> = {
    bbq: (
      <>
        <ellipse cx="56" cy="42" rx="40" ry="15" />
        <ellipse cx="56" cy="42" rx="35" ry="11" />
        <path d="M16 42q3 26 40 27 37-1 40-27M31 63l-4 10m54-10 4 10" />
        <path d="m29 36 18 16m-4-20 22 21m-5-21 19 17m-1-14 8 8M25 45l14-12M33 50l21-19M50 53l22-20M68 52l17-15" />
        <path d="M35 39q3-8 11-6l5 5-3 6-9 1Zm23 5q1-9 9-10l7 3-1 6-8 4Z" />
        <path d="M37 25c-7-9 8-9 2-18m17 17c-7-9 8-10 2-19m17 21c-7-9 7-10 2-17" />
      </>
    ),
    'burger-curry': (
      <>
        <path d="M22 39q0-21 34-24 34 3 34 24Z" />
        <path d="M23 45q8-5 16 0t16 0 16 0 17 0M21 50q0-5 7-5h56q7 0 7 5t-7 5H28q-7 0-7-5Z" />
        <path d="M24 60h64q-2 12-16 12H40Q26 72 24 60Z" />
        <path d="m34 55 9 7 13-7 13 7 9-7M13 74h86" />
        <path d="m36 28 3-2m13-3 3-1m14 3 3 2m-24 4 3 1m10-2 3-2" />
      </>
    ),
    'unagi-seafood': (
      <>
        <path d="M14 40Q35 15 66 29L87 18l-3 18 12 14-24-3Q48 68 14 40Z" />
        <path d="M30 29q9 11 1 21m13-22q9 10-1 24M57 29q8 8 1 19" />
        <path d="m47 25 9-10 10 14M46 54l9 10 9-13" />
        <circle cx="24" cy="38" r="1.7" />
        <path d="M16 41h5m47-7 11 3m-11 6 12-3M13 69q8-6 16 0t16 0 16 0 16 0 16 0M27 75q8-5 16 0t16 0 16 0" />
      </>
    ),
    'tofu-washoku': (
      <>
        <path d="M19 40h74l-7 20q-2 7-10 8H36q-8-1-10-8Zm-1 4H9q-4 7 11 9m74-9h9q4 7-11 9" />
        <path d="M22 39q9-11 34-11t34 11M47 28v-5h18v5M30 50h52M39 69l-2 5m36-5 2 5" />
        <path d="M35 25c-8-6 6-10 1-17m19 11c-8-6 6-10 1-16m19 22c-8-6 6-10 1-17" />
        <path d="M43 55v6h12v-6m5 0v6h11v-6" />
      </>
    ),
    'street-food': (
      <>
        <path d="M15 58q41 10 82 0L86 72H26Z" />
        <circle cx="32" cy="46" r="13" />
        <circle cx="56" cy="48" r="13" />
        <circle cx="80" cy="46" r="13" />
        <path d="M25 36q8 4 14-1m-17 8q10 5 20-1m7-4q7 5 14 0m-17 8q10 5 20 0m7-10q8 4 14-1m-17 8q10 5 20-1" />
        <path d="M38 34 54 9m23 25L96 7M32 56l-4-5m27 8-3-5m29 2-4-5" />
      </>
    ),
    'ramen-noodle': (
      <>
        <path d="M15 40h82q-8 28-41 30Q23 68 15 40Z" />
        <ellipse cx="56" cy="40" rx="41" ry="9" />
        <path d="M39 68v5h34v-5M22 50q34 12 68 0M28 58q28 9 56 0" />
        <path d="M48 20 100 7M48 24l52-10" />
        <path d="M51 23c-7 7 5 11-3 17m10-19c-6 9 5 14-2 20m9-21c-6 10 6 14-1 21m8-22c-5 10 6 15-1 22" />
        <path d="M29 29c-8-9 7-11 1-20m11 17c-7-9 8-10 2-19" />
      </>
    ),
  };

  return (
    <svg
      className="sgm-art"
      viewBox="0 0 112 84"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle
        cx="56"
        cy="42"
        r="39"
        strokeWidth="0.8"
        strokeDasharray="1 4"
        opacity="0.55"
      />
      {illustrations[category]}
    </svg>
  );
}

function MarkButtons({ shop, value, onToggle }: MarkButtonsProps) {
  return (
    <div className="sgm-marks" role="group" aria-label={`${shop.nameZh}打卡状态`}>
      <button
        type="button"
        className="sgm-mark sgm-mark-want"
        aria-pressed={value === 'want'}
        aria-label={`${shop.nameZh} 想吃`}
        title={value === 'want' ? '取消想吃' : '加入想吃清单'}
        onClick={() => onToggle(shop.id, 'want')}
      >
        <GuideIcon name="heart" size={15} />
        <span>想吃</span>
      </button>
      <button
        type="button"
        className="sgm-mark sgm-mark-visited"
        aria-pressed={value === 'visited'}
        aria-label={`${shop.nameZh} 已打卡`}
        title={value === 'visited' ? '取消打卡' : '标记已打卡'}
        onClick={() => onToggle(shop.id, 'visited')}
      >
        <GuideIcon name="check" size={15} />
        <span>已打卡</span>
      </button>
    </div>
  );
}

function ExternalLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={className}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
      <GuideIcon name="external" size={14} />
    </a>
  );
}

function SectionHeading({
  index,
  children,
}: {
  index: string;
  children: React.ReactNode;
}) {
  return (
    <h4 className="sgm-section-heading">
      <span aria-hidden="true">{index}</span>
      {children}
    </h4>
  );
}

function GuideBook({
  onClose,
  season,
  marks,
  sessionOnly,
  onToggle,
  onSelectPoi,
}: GuideBookProps) {
  const titleId = React.useId();
  const descriptionId = React.useId();
  const readerTitleId = React.useId();

  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const articleRef = React.useRef<HTMLElement>(null);
  const activeRowRef = React.useRef<HTMLButtonElement>(null);
  const backRef = React.useRef<HTMLButtonElement>(null);
  const overlayPointerDown = React.useRef(false);

  const [activeSeason, setActiveSeason] = React.useState<Season>(season);
  const [filters, setFilters] = React.useState<GuideFilters>(INITIAL_FILTERS);
  const [selection, setSelection] = React.useState<GuideSelection | null>(null);
  const [budgetExpanded, setBudgetExpanded] = React.useState(false);

  React.useEffect(() => {
    setActiveSeason(season);
  }, [season]);

  React.useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog || typeof document === 'undefined') {
      return;
    }

    const previouslyFocused = document.activeElement;
    const documentRoot = document.documentElement;
    const body = document.body;
    const previousBodyOverflow = body.style.overflowY;
    const previousRootOverflow = documentRoot.style.overflowY;

    documentRoot.style.overflowY = 'hidden';
    body.style.overflowY = 'hidden';

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') {
        try {
          dialog.showModal();
        } catch {
          dialog.setAttribute('open', '');
        }
      } else {
        dialog.setAttribute('open', '');
      }
    }

    closeRef.current?.focus({ preventScroll: true });

    return () => {
      if (dialog.open && typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }

      body.style.overflowY = previousBodyOverflow;
      documentRoot.style.overflowY = previousRootOverflow;

      if (
        previouslyFocused instanceof HTMLElement &&
        previouslyFocused.isConnected
      ) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, []);

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const dialog = dialogRef.current;

      if (!dialog || event.defaultPrevented || event.isComposing) {
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const focusableElements = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]',
        ),
      ).filter(
        (element) =>
          element.getClientRects().length > 0 &&
          element.getAttribute('aria-hidden') !== 'true',
      );

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];

      if (!first || !last) {
        return;
      }

      const focused = document.activeElement;

      if (event.shiftKey && (focused === first || !dialog.contains(focused))) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (focused === last || !dialog.contains(focused))
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [onClose]);

  const budget = React.useMemo(
    () => calculateBudget(marks, activeSeason),
    [marks, activeSeason],
  );

  const matchingRows = React.useMemo(() => {
    const terms = filters.keyword
      .trim()
      .split(/[\s,，、]+/)
      .map(normalizeSearchText)
      .filter(Boolean);

    return GUIDE_ROWS.filter(({ shop, searchText }) => {
      if (filters.region !== 'all' && shop.region !== filters.region) {
        return false;
      }

      if (
        filters.category !== 'all' &&
        shop.dishCategory !== filters.category
      ) {
        return false;
      }

      if (filters.seasonalOnly && shop.bestSeason !== activeSeason) {
        return false;
      }

      return terms.every((term) => searchText.includes(term));
    });
  }, [
    activeSeason,
    filters.category,
    filters.keyword,
    filters.region,
    filters.seasonalOnly,
  ]);

  const rows = React.useMemo(
    () =>
      matchingRows.filter(
        ({ shop }) =>
          filters.scope === 'all' || marks[shop.id] === filters.scope,
      ),
    [matchingRows, filters.scope, marks],
  );

  const scopeCounts = React.useMemo<Record<GourmetScope, number>>(
    () => ({
      all: matchingRows.length,
      want: matchingRows.filter(({ shop }) => marks[shop.id] === 'want').length,
      visited: matchingRows.filter(({ shop }) => marks[shop.id] === 'visited')
        .length,
    }),
    [matchingRows, marks],
  );

  const selectedRow =
    rows.find(({ shop }) => shop.id === selection?.id) ?? rows[0];

  const selectedShop = selectedRow?.shop;
  const selectedIndex = selectedRow ? rows.indexOf(selectedRow) : -1;

  const currentMeal = selectedShop
    ? getGourmetSeasonalPick(selectedShop, activeSeason)
    : null;

  const isReading =
    selection !== null &&
    selection.reading &&
    selection.id === selectedShop?.id;

  const isFiltered =
    filters.category !== 'all' ||
    filters.region !== 'all' ||
    filters.scope !== 'all' ||
    filters.keyword.trim().length > 0 ||
    filters.seasonalOnly;

  React.useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  }, [
    filters.category,
    filters.region,
    filters.keyword,
    filters.scope,
    filters.seasonalOnly,
  ]);

  React.useEffect(() => {
    if (!selection) {
      return;
    }

    if (selection.reading) {
      if (
        backRef.current &&
        backRef.current.getClientRects().length > 0
      ) {
        backRef.current.focus({ preventScroll: true });
      } else {
        activeRowRef.current?.scrollIntoView?.({ block: 'nearest' });
        articleRef.current?.focus({ preventScroll: true });
      }
    } else {
      const target = activeRowRef.current ?? searchRef.current;

      target?.focus({ preventScroll: true });
      target?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [selection]);

  const changeFilters = (patch: Partial<GuideFilters>) => {
    setFilters((previous) => ({ ...previous, ...patch }));
    setSelection(null);
  };

  const resetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setSelection(null);
    searchRef.current?.focus({ preventScroll: true });
  };

  const openShop = (row: GuideRow | undefined) => {
    if (!row) {
      return;
    }

    setSelection({ id: row.shop.id, reading: true });

    if (articleRef.current) {
      articleRef.current.scrollTop = 0;
    }
  };

  const returnToList = () => {
    setSelection({
      id: selectedShop?.id ?? '',
      reading: false,
    });
  };

  const changeMark = (shopId: string, mark: GourmetMark) => {
    if (
      filters.scope !== 'all' &&
      marks[shopId] === filters.scope &&
      shopId === selectedShop?.id
    ) {
      const nextRow = rows[selectedIndex + 1] ?? rows[selectedIndex - 1];

      setSelection({
        id: nextRow?.shop.id ?? '',
        reading: false,
      });
    }

    onToggle(shopId, mark);
  };

  const switchSeason = (nextSeason: Season) => {
    setActiveSeason(nextSeason);

    if (
      filters.seasonalOnly &&
      selectedShop?.bestSeason !== nextSeason
    ) {
      setSelection(null);
    }
  };

  const visitedProgress =
    GOURMET_GUIDE_LIST.length > 0
      ? (budget.visitedCount / GOURMET_GUIDE_LIST.length) * 100
      : 0;

  return (
    <dialog
      ref={dialogRef}
      className="seichi-gourmet-modal"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      data-season={activeSeason}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        overlayPointerDown.current = event.target === event.currentTarget;
      }}
      onPointerCancel={() => {
        overlayPointerDown.current = false;
      }}
      onClick={(event) => {
        const clickedBackdrop = event.target === event.currentTarget;

        if (
          clickedBackdrop &&
          (overlayPointerDown.current || event.detail === 0)
        ) {
          onClose();
        }

        overlayPointerDown.current = false;
      }}
    >
      <style>{GOURMET_GUIDE_STYLES}</style>

      <div className="sgm-window" data-reading={isReading ? 'true' : 'false'}>
        <header className="sgm-masthead">
          <div className="sgm-brand">
            <span className="sgm-seal" aria-hidden="true">
              食
            </span>
            <div className="sgm-brand-copy">
              <div className="sgm-kicker">
                JAPAN FOOD JOURNAL · {GOURMET_GUIDE_LIST.length}
              </div>
              <h2 id={titleId}>日本风物食志</h2>
            </div>
          </div>

          <div className="sgm-head-actions">
            <div
              className="sgm-season-switch"
              role="group"
              aria-label="切换当季推荐"
            >
              {(['winter', 'summer'] as const).map((choice) => (
                <button
                  type="button"
                  key={choice}
                  aria-pressed={activeSeason === choice}
                  aria-label={`${SEASON_NAMES[choice]}推荐`}
                  onClick={() => switchSeason(choice)}
                >
                  <GuideIcon
                    name={choice === 'winter' ? 'snow' : 'sun'}
                    size={16}
                  />
                  <span>{SEASON_NAMES[choice]}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              ref={closeRef}
              className="sgm-icon-button sgm-close"
              aria-label="关闭日本风物食志"
              title="关闭（Esc）"
              onClick={onClose}
            >
              <GuideIcon name="close" size={23} />
            </button>
          </div>
        </header>

        <p id={descriptionId} className="sgm-sr-only">
          收录日本十八家名物料理店。可按地区、料理、季节和打卡状态筛选，
          查看单人含税预算、排队时间、菜单与地图。按Escape关闭。
        </p>

        <div className="sgm-workspace">
          <section className="sgm-catalog" aria-label="美食店铺目录">
            <div className="sgm-controls">
              <div className="sgm-search">
                <GuideIcon name="search" size={19} />
                <label className="sgm-search-body">
                  <span className="sgm-sr-only">
                    搜索店名、城市、料理或取号方式
                  </span>
                  {!filters.keyword && (
                    <span className="sgm-search-hint" aria-hidden="true">
                      搜店名、城市、料理、取号方式
                    </span>
                  )}
                  <input
                    ref={searchRef}
                    type="search"
                    autoComplete="off"
                    value={filters.keyword}
                    aria-label="搜索店名、城市、料理或取号方式"
                    onChange={(event) =>
                      changeFilters({ keyword: event.currentTarget.value })
                    }
                  />
                </label>
                {filters.keyword && (
                  <button
                    type="button"
                    className="sgm-clear-search"
                    aria-label="清空搜索"
                    onClick={() => {
                      changeFilters({ keyword: '' });
                      searchRef.current?.focus();
                    }}
                  >
                    <GuideIcon name="close" size={17} />
                  </button>
                )}
              </div>

              <div className="sgm-select-grid">
                <label className="sgm-select">
                  <span className="sgm-sr-only">筛选区域</span>
                  <select
                    value={filters.region}
                    aria-label="筛选区域"
                    onChange={(event) =>
                      changeFilters({
                        region: event.currentTarget.value as GuideFilters['region'],
                      })
                    }
                  >
                    <option value="all">全部区域</option>
                    {REGIONS.map((region) => (
                      <option value={region} key={region}>
                        {REGION_META[region].nameZh}
                      </option>
                    ))}
                  </select>
                  <GuideIcon name="chevron" size={15} />
                </label>

                <label className="sgm-select">
                  <span className="sgm-sr-only">筛选料理流派</span>
                  <select
                    value={filters.category}
                    aria-label="筛选料理流派"
                    onChange={(event) =>
                      changeFilters({
                        category: event.currentTarget
                          .value as GuideFilters['category'],
                      })
                    }
                  >
                    <option value="all">全部料理</option>
                    {GOURMET_DISH_ORDER.map((category) => (
                      <option value={category} key={category}>
                        {GOURMET_DISH_LABELS[category]}
                      </option>
                    ))}
                  </select>
                  <GuideIcon name="chevron" size={15} />
                </label>
              </div>

              <div
                className="sgm-scope"
                role="group"
                aria-label="按打卡状态筛选"
              >
                {STATUS_OPTIONS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={filters.scope === value}
                    onClick={() => changeFilters({ scope: value })}
                  >
                    <span>{label}</span>
                    <span className="sgm-scope-count">
                      {scopeCounts[value]}
                    </span>
                  </button>
                ))}
              </div>

              <div className="sgm-filter-bottom">
                <button
                  type="button"
                  className="sgm-season-filter"
                  aria-pressed={filters.seasonalOnly}
                  onClick={() =>
                    changeFilters({ seasonalOnly: !filters.seasonalOnly })
                  }
                >
                  <span className="sgm-tiny-check" aria-hidden="true">
                    {filters.seasonalOnly ? '✓' : ''}
                  </span>
                  只看{SEASON_NAMES[activeSeason]}推荐
                </button>

                <div className="sgm-result-actions">
                  <span aria-live="polite" aria-atomic="true">
                    {rows.length} 家
                  </span>
                  {isFiltered && (
                    <button
                      type="button"
                      className="sgm-reset"
                      onClick={resetFilters}
                    >
                      <GuideIcon name="reset" size={13} />
                      重置
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div ref={listRef} className="sgm-list-scroll">
              {rows.length > 0 ? (
                <ol className="sgm-list">
                  {rows.map((row) => {
                    const { shop, serial } = row;
                    const active = shop.id === selectedShop?.id;
                    const peak = shop.bestSeason === activeSeason;
                    const meal = getGourmetSeasonalPick(shop, activeSeason);

                    return (
                      <li
                        key={shop.id}
                        className="sgm-row"
                        data-current={active ? 'true' : 'false'}
                        data-peak={peak ? 'true' : 'false'}
                      >
                        <button
                          type="button"
                          className="sgm-row-open"
                          ref={active ? activeRowRef : undefined}
                          aria-current={active ? 'true' : undefined}
                          aria-label={`查看${shop.nameZh}详情`}
                          onClick={() => openShop(row)}
                        >
                          <span className="sgm-row-meta">
                            <span className="sgm-row-location">
                              <span className="sgm-row-number">{serial}</span>
                              <span>{shop.city}</span>
                            </span>
                            <span
                              className="sgm-season-label"
                              data-peak={peak ? 'true' : 'false'}
                            >
                              {peak && (
                                <GuideIcon
                                  name={
                                    activeSeason === 'winter' ? 'snow' : 'sun'
                                  }
                                  size={13}
                                />
                              )}
                              {getSeasonLabel(shop, activeSeason)}
                            </span>
                          </span>

                          <span className="sgm-row-title">
                            <span>{shop.nameZh}</span>
                            <GuideIcon name="right" size={16} />
                          </span>

                          <span className="sgm-row-dish">
                            {meal.signatureDish}
                          </span>
                        </button>

                        <div className="sgm-row-bottom">
                          <span className="sgm-row-price">
                            {formatYen(meal.estimate)}
                            <small> / 人</small>
                          </span>

                          <MarkButtons
                            shop={shop}
                            value={marks[shop.id]}
                            onToggle={changeMark}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="sgm-empty">
                  <GuideIcon name="filter" size={32} />
                  <h3>这页暂时空着</h3>
                  <p>
                    {filters.scope === 'want'
                      ? '当前条件下还没有想吃的店。试试其他区域，或先把喜欢的店加入清单。'
                      : filters.scope === 'visited'
                        ? '当前条件下还没有打卡记录。吃过之后，点一下「已打卡」就能收进这里。'
                        : '换个关键词，或放宽区域和料理条件。'}
                  </p>
                  <button
                    type="button"
                    className="sgm-reset-all"
                    onClick={resetFilters}
                  >
                    查看全部18家
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="sgm-reader" aria-label="店铺详情">
            {selectedShop && selectedRow && currentMeal ? (
              <>
                <nav className="sgm-reader-nav" aria-label="店铺翻页">
                  <button
                    ref={backRef}
                    type="button"
                    className="sgm-back"
                    onClick={returnToList}
                  >
                    <GuideIcon name="left" size={16} />
                    返回目录
                  </button>

                  <div className="sgm-reader-crumb">
                    <GuideIcon name="book" size={16} />
                    <span>{REGION_META[selectedShop.region].nameZh}</span>
                    <span aria-hidden="true">/</span>
                    <span>{selectedShop.city}</span>
                  </div>

                  <div className="sgm-page-controls">
                    <button
                      type="button"
                      className="sgm-icon-button"
                      disabled={selectedIndex <= 0}
                      aria-label="上一家店"
                      onClick={() => openShop(rows[selectedIndex - 1])}
                    >
                      <GuideIcon name="left" size={17} />
                    </button>

                    <span className="sgm-page-index">
                      {selectedIndex + 1} / {rows.length}
                    </span>

                    <button
                      type="button"
                      className="sgm-icon-button"
                      disabled={selectedIndex >= rows.length - 1}
                      aria-label="下一家店"
                      onClick={() => openShop(rows[selectedIndex + 1])}
                    >
                      <GuideIcon name="right" size={17} />
                    </button>
                  </div>
                </nav>

                <article
                  ref={articleRef}
                  key={selectedShop.id}
                  className="sgm-article"
                  aria-labelledby={readerTitleId}
                  tabIndex={-1}
                >
                  <div className="sgm-article-inner">
                    <header className="sgm-feature">
                      <div className="sgm-feature-main">
                        <div className="sgm-feature-overline">
                          <span className="sgm-feature-serial">
                            NO. {selectedRow.serial}
                          </span>
                          <span>{GOURMET_DISH_LABELS[selectedShop.dishCategory]}</span>
                          <span
                            className="sgm-season-label"
                            data-peak={
                              selectedShop.bestSeason === activeSeason
                                ? 'true'
                                : 'false'
                            }
                          >
                            {getSeasonLabel(selectedShop, activeSeason)}
                          </span>
                        </div>

                        <h3 id={readerTitleId}>{selectedShop.nameZh}</h3>
                        <p className="sgm-ja" lang="ja">
                          {selectedShop.nameJa}
                        </p>
                      </div>

                      <DishIllustration category={selectedShop.dishCategory} />
                    </header>

                    <div className="sgm-signature">
                      <span className="sgm-signature-label">招牌一味</span>
                      <strong>{currentMeal.signatureDish}</strong>
                    </div>

                    <div className="sgm-feature-actions">
                      <div className="sgm-feature-budget">
                        <strong>{formatYen(currentMeal.estimate)}</strong>
                        <span>一位成人 · 含税估算</span>
                      </div>
                      <MarkButtons
                        shop={selectedShop}
                        value={marks[selectedShop.id]}
                        onToggle={changeMark}
                      />
                    </div>

                    <div className="sgm-jump-grid">
                      <ExternalLink
                        href={selectedShop.googleMapsUrl}
                        className="sgm-jump sgm-jump-primary"
                      >
                        <GuideIcon name="pin" size={17} />
                        <span>Google Maps</span>
                      </ExternalLink>

                      <ExternalLink
                        href={selectedShop.tabelogSearchUrl}
                        className="sgm-jump"
                      >
                        <span>食べログ搜索</span>
                      </ExternalLink>
                    </div>

                    <div className="sgm-address">
                      <GuideIcon name="pin" size={16} />
                      <span lang="ja">{selectedShop.address}</span>
                    </div>

                    <a
                      className="sgm-phone"
                      href={`tel:+81${selectedShop.phone.replace(/\D/g, '').replace(/^0/, '')}`}
                    >
                      <GuideIcon name="phone" size={15} />
                      <span>{selectedShop.phone}</span>
                      <span className="sgm-muted">门店电话</span>
                    </a>

                    <div className="sgm-season-note">
                      <GuideIcon
                        name={activeSeason === 'winter' ? 'snow' : 'sun'}
                        size={19}
                      />
                      <div>
                        <strong>{SEASON_NAMES[activeSeason]}行前提醒</strong>
                        <p>{selectedShop.seasonalWarning}</p>
                      </div>
                    </div>

                    {selectedShop.holidayNotice && (
                      <div className="sgm-warning sgm-holiday">
                        <GuideIcon name="alert" size={18} />
                        <div>
                          <strong>2026–2027 跨年营业变更</strong>
                          <p>{selectedShop.holidayNotice}</p>
                        </div>
                      </div>
                    )}

                    <section className="sgm-section">
                      <SectionHeading index="01">排队与取号</SectionHeading>

                      <ol className="sgm-timeline" aria-label="到店时段建议">
                        {selectedShop.queueTimeline.map(
                          ([time, description], index) => (
                            <li key={`${time}-${index}`}>
                              <span className="sgm-time">{time}</span>
                              <span className="sgm-timeline-track">
                                <span />
                              </span>
                              <span className="sgm-time-label">
                                {description}
                              </span>
                            </li>
                          ),
                        )}
                      </ol>

                      <p className="sgm-prose">{selectedShop.queueStrategy}</p>

                      <dl className="sgm-facts">
                        <div>
                          <dt>
                            <GuideIcon name="clock" size={15} />
                            营业时间
                          </dt>
                          <dd>{selectedShop.openingHours}</dd>
                        </div>
                        <div>
                          <dt>定休日</dt>
                          <dd>{selectedShop.closedDays}</dd>
                        </div>
                      </dl>

                      <p className="sgm-caption">
                        日本当地时间。建议到店时刻用于避峰，实际叫号与候位进度以现场为准。
                      </p>
                    </section>

                    <section className="sgm-section">
                      <SectionHeading index="02">这一餐怎么吃</SectionHeading>

                      <ol className="sgm-steps">
                        {selectedShop.howToEatGuide.map((step, index) => (
                          <li key={`${selectedShop.id}-step-${index}`}>
                            <span className="sgm-step-number" aria-hidden="true">
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            <p>{step}</p>
                          </li>
                        ))}
                      </ol>
                    </section>

                    <section className="sgm-section">
                      <SectionHeading index="03">一人份账单</SectionHeading>

                      <div className="sgm-price-sheet">
                        <div className="sgm-price-heading">
                          <span>单人含税消费区间</span>
                          <strong>
                            {formatRange(
                              selectedShop.budgetPerPersonJpy.min,
                              selectedShop.budgetPerPersonJpy.max,
                            )}
                          </strong>
                        </div>

                        <p>{selectedShop.budgetPerPersonJpy.basis}</p>

                        <div className="sgm-price-total">
                          <span>计入{SEASON_NAMES[activeSeason]}清单</span>
                          <strong>{formatYen(currentMeal.estimate)}</strong>
                        </div>
                      </div>

                      <div className="sgm-warning">
                        <GuideIcon name="wallet" size={19} />
                        <div>
                          <strong>付款与用餐须知</strong>
                          <p>{selectedShop.paymentNote}</p>
                        </div>
                      </div>
                    </section>

                    <section className="sgm-section">
                      <SectionHeading index="04">与巡礼顺路</SectionHeading>
                      <p className="sgm-prose">{selectedShop.routeNote}</p>

                      {onSelectPoi && selectedShop.nearbyPoiIds.length > 0 && (
                        <div className="sgm-nearby">
                          {selectedShop.nearbyPoiIds.map((poiId, index) => (
                            <button
                              key={poiId}
                              type="button"
                              onClick={() => {
                                onSelectPoi(poiId);
                                onClose();
                              }}
                            >
                              <GuideIcon name="pin" size={16} />
                              查看附近景点 {index + 1}
                            </button>
                          ))}
                        </div>
                      )}
                    </section>

                    <section className="sgm-sources">
                      <div className="sgm-source-heading">
                        <span>门店资料与核验来源</span>
                        <time dateTime={GOURMET_REVIEWED_ON}>
                          {GOURMET_REVIEWED_ON}
                        </time>
                      </div>
                      <div className="sgm-source-links">
                        {selectedShop.sources.map((source) => (
                          <ExternalLink
                            key={source.url}
                            href={source.url}
                            className="sgm-source-link"
                          >
                            <span>{source.label}</span>
                          </ExternalLink>
                        ))}
                      </div>
                      <p className="sgm-caption">
                        营业规则优先采用门店公告。消费金额按单人堂食菜单或近期账单估算。
                        2027年仅列已公布的调整，出发前可通过上方链接确认当日安排。
                      </p>
                    </section>

                    <div className="sgm-article-end">
                      <span aria-hidden="true">◆</span>
                      <span>一城一味</span>
                      <span aria-hidden="true">◆</span>
                    </div>
                  </div>
                </article>
              </>
            ) : (
              <div className="sgm-empty sgm-reader-empty">
                <GuideIcon name="book" size={37} />
                <h3>暂时没有匹配的店铺</h3>
                <p>调整目录中的筛选条件，继续寻找下一餐。</p>
                <button
                  type="button"
                  className="sgm-reset-all"
                  onClick={resetFilters}
                >
                  重置筛选
                </button>
              </div>
            )}
          </section>
        </div>

        <footer className="sgm-ledger">
          <div
            className="sgm-progress"
            role="progressbar"
            aria-label="已打卡店铺进度"
            aria-valuemin={0}
            aria-valuemax={GOURMET_GUIDE_LIST.length}
            aria-valuenow={budget.visitedCount}
          >
            <span style={{ width: `${visitedProgress}%` }} />
          </div>

          <div className="sgm-ledger-main">
            <button
              type="button"
              className="sgm-budget-toggle"
              aria-expanded={budgetExpanded}
              onClick={() => setBudgetExpanded((previous) => !previous)}
            >
              <span className="sgm-ledger-label">
                吃货打卡清单
                <span className="sgm-menu-arrow">
                  <GuideIcon name="chevron" size={14} />
                </span>
              </span>
              <strong className="sgm-total-price">
                {formatYen(budget.estimated)}
              </strong>
              <span className="sgm-ledger-unit">单人含税总估算</span>
            </button>

            <div className="sgm-ledger-breakdown" aria-live="polite">
              <div>
                <span className="sgm-ledger-label">
                  <GuideIcon name="heart" size={14} />
                  想吃 {budget.wantedCount}
                </span>
                <strong>{formatYen(budget.wantedEstimate)}</strong>
              </div>
              <div>
                <span className="sgm-ledger-label">
                  <GuideIcon name="check" size={14} />
                  已打卡 {budget.visitedCount}
                </span>
                <strong>{formatYen(budget.visitedEstimate)}</strong>
              </div>
            </div>
          </div>

          {budgetExpanded && (
            <div className="sgm-ledger-expanded">
              <strong>
                共选 {budget.count} 家 · 打卡 {budget.visitedCount} /{' '}
                {GOURMET_GUIDE_LIST.length}
              </strong>
              <span>
                含税预算区间 {formatRange(budget.minimum, budget.maximum)}
              </span>
              <p>
                每店只计一次，按当前季节推荐餐品汇总。想吃与已打卡可以相互切换，
                再点一次可取消。筛选结果不影响整份清单，已打卡金额仍为估算值。
              </p>
            </div>
          )}

          {sessionOnly && (
            <p className="sgm-storage-warning" role="status">
              当前浏览器未能写入本地存储，标记暂时保留在本页面中。
            </p>
          )}
        </footer>
      </div>
    </dialog>
  );
}

export function GourmetGuideModal({
  isOpen,
  onClose,
  season,
  onSelectPoi,
}: GourmetGuideModalProps) {
  const { marks, sessionOnly, toggleMark } = useGourmetChecklist(isOpen);

  if (!isOpen) {
    return null;
  }

  return (
    <GuideBook
      isOpen={isOpen}
      onClose={onClose}
      season={season}
      marks={marks}
      sessionOnly={sessionOnly}
      onToggle={toggleMark}
      {...(onSelectPoi ? { onSelectPoi } : {})}
    />
  );
}

export default GourmetGuideModal;

/*
 * 样式限定在原生 dialog 内，继承宿主页面的季节及昼夜主题变量。
 * 本版本按内联类型契约和响应式尺寸静态核对，未在本机执行编译或浏览器实测。
 */
const GOURMET_GUIDE_STYLES = `
.seichi-gourmet-modal {
  --sgm-paper: var(--bg-surface, Canvas);
  --sgm-ink: var(--text-primary, CanvasText);
  --sgm-accent: var(--accent-primary, LinkText);
  --sgm-muted: var(--text-secondary, var(--sgm-ink));
  --sgm-line: var(--border-color, currentColor);
  --sgm-pale: var(--bg-secondary, var(--sgm-paper));
  --sgm-soft: var(--bg-secondary, var(--sgm-paper));
  --sgm-accent-ink: var(--sgm-accent);
  --sgm-red: var(--text-danger, #c74049);
  --sgm-red-soft: var(--sgm-pale);
  --sgm-red-line: var(--sgm-red);
  --sgm-green: var(--success-color, var(--sgm-accent));
  --sgm-serif: "Noto Serif SC", "Source Han Serif SC", "Songti SC",
    "STSong", "SimSun", "Yu Mincho", serif;
  --sgm-sans: "Noto Sans SC", "PingFang SC", "Microsoft YaHei",
    "Hiragino Sans GB", system-ui, sans-serif;
  --sgm-numbers: "SFMono-Regular", Consolas, "Liberation Mono", monospace;
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  max-width: none;
  max-height: none;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 22px;
  padding-top: max(22px, env(safe-area-inset-top));
  padding-right: max(22px, env(safe-area-inset-right));
  padding-bottom: max(22px, env(safe-area-inset-bottom));
  padding-left: max(22px, env(safe-area-inset-left));
  border: 0;
  overflow: hidden;
  background: rgb(9 15 22 / 0.53);
  color: var(--sgm-ink);
  font-family: var(--sgm-sans);
  font-size: 14px;
  line-height: 1.65;
  text-align: left;
  box-sizing: border-box;
  isolation: isolate;
  overscroll-behavior: contain;
  -webkit-text-size-adjust: 100%;
}

@supports (color: color-mix(in srgb, red 50%, blue)) {
  .seichi-gourmet-modal {
    --sgm-muted: color-mix(in srgb, var(--sgm-ink) 72%, var(--sgm-paper));
    --sgm-line: color-mix(in srgb, var(--sgm-ink) 15%, var(--sgm-paper));
    --sgm-pale: color-mix(in srgb, var(--sgm-ink) 3.6%, var(--sgm-paper));
    --sgm-soft: color-mix(in srgb, var(--sgm-accent) 9%, var(--sgm-paper));
    --sgm-accent-ink: color-mix(in srgb, var(--sgm-accent) 72%, var(--sgm-ink));
    --sgm-red: color-mix(in srgb, #db3945 72%, var(--sgm-ink));
    --sgm-red-soft: color-mix(in srgb, var(--sgm-red) 7%, var(--sgm-paper));
    --sgm-red-line: color-mix(in srgb, var(--sgm-red) 27%, var(--sgm-paper));
    --sgm-green: color-mix(in srgb, #188660 70%, var(--sgm-ink));
    background: color-mix(in srgb, #10181f 55%, transparent);
  }
}

.seichi-gourmet-modal[open] {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  place-items: center;
}

.seichi-gourmet-modal:not([open]) {
  display: none;
}

.seichi-gourmet-modal::backdrop {
  background: transparent;
}

.seichi-gourmet-modal *,
.seichi-gourmet-modal *::before,
.seichi-gourmet-modal *::after {
  box-sizing: border-box;
}

.seichi-gourmet-modal :where(h2, h3, h4, p, ol, ul, dl, dt, dd) {
  margin: 0;
  padding: 0;
}

.seichi-gourmet-modal :where(button, input, select) {
  min-width: 0;
  margin: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  text-transform: none;
}

.seichi-gourmet-modal button {
  padding: 0;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.seichi-gourmet-modal button:disabled {
  cursor: default;
  opacity: 0.32;
}

.seichi-gourmet-modal a {
  color: inherit;
  text-decoration: none;
  -webkit-tap-highlight-color: transparent;
}

.seichi-gourmet-modal :where(button, a, input, select):focus-visible {
  outline: 2px solid var(--sgm-accent);
  outline-offset: 3px;
}

.seichi-gourmet-modal svg {
  display: inline-block;
  flex: 0 0 auto;
  vertical-align: middle;
}

.seichi-gourmet-modal .sgm-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.seichi-gourmet-modal .sgm-window {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr) auto;
  width: min(1140px, 100%);
  height: min(900px, 100%);
  min-width: 0;
  min-height: 0;
  max-width: 100%;
  max-height: 100%;
  overflow: hidden;
  border: 1px solid var(--sgm-line);
  border-radius: 22px;
  background: var(--sgm-paper);
  box-shadow: 0 30px 100px rgb(0 0 0 / 0.25),
    0 4px 20px rgb(0 0 0 / 0.10);
  animation: sgm-window-enter 180ms ease-out both;
}

@keyframes sgm-window-enter {
  from {
    opacity: 0;
    transform: translateY(7px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.seichi-gourmet-modal .sgm-masthead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  min-width: 0;
  padding: 20px 27px 19px;
  border-bottom: 1px solid var(--sgm-line);
  background: var(--sgm-paper);
}

.seichi-gourmet-modal .sgm-brand,
.seichi-gourmet-modal .sgm-head-actions {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.seichi-gourmet-modal .sgm-head-actions {
  flex: 0 0 auto;
}

.seichi-gourmet-modal .sgm-brand-copy {
  min-width: 0;
}

.seichi-gourmet-modal .sgm-seal {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 45px;
  height: 48px;
  border: 2px solid var(--sgm-red);
  border-radius: 5px 7px 5px 8px;
  color: var(--sgm-red);
  font-family: var(--sgm-serif);
  font-size: 27px;
  font-weight: 800;
  line-height: 1;
  transform: rotate(-4deg);
  box-shadow: inset 0 0 0 2px var(--sgm-paper),
    inset 0 0 0 3px var(--sgm-red-line);
}

.seichi-gourmet-modal .sgm-kicker {
  margin-bottom: 2px;
  color: var(--sgm-muted);
  font-family: var(--sgm-numbers);
  font-size: 10px;
  line-height: 1.3;
  letter-spacing: 0.17em;
}

.seichi-gourmet-modal .sgm-brand h2 {
  color: var(--sgm-ink);
  font-family: var(--sgm-serif);
  font-size: 29px;
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: 0.13em;
}

.seichi-gourmet-modal .sgm-season-switch {
  display: flex;
  align-items: center;
  gap: 3px;
  min-width: 0;
  padding: 3px;
  border: 1px solid var(--sgm-line);
  border-radius: 100px;
  background: var(--sgm-pale);
}

.seichi-gourmet-modal .sgm-season-switch button,
.seichi-gourmet-modal .sgm-icon-button,
.seichi-gourmet-modal .sgm-mark,
.seichi-gourmet-modal .sgm-jump,
.seichi-gourmet-modal .sgm-back,
.seichi-gourmet-modal .sgm-reset,
.seichi-gourmet-modal .sgm-reset-all,
.seichi-gourmet-modal .sgm-nearby button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-weight: 550;
  line-height: 1.35;
  transition: color 140ms ease, background-color 140ms ease,
    border-color 140ms ease;
}

.seichi-gourmet-modal .sgm-season-switch button {
  min-height: 35px;
  padding: 6px 13px;
  border-radius: 100px;
  color: var(--sgm-muted);
  font-size: 13px;
  white-space: nowrap;
}

.seichi-gourmet-modal .sgm-season-switch button[aria-pressed="true"] {
  background: var(--sgm-paper);
  color: var(--sgm-accent-ink);
  box-shadow: 0 1px 5px rgb(0 0 0 / 0.09);
  font-weight: 750;
}

.seichi-gourmet-modal .sgm-icon-button {
  flex: 0 0 auto;
  width: 35px;
  height: 35px;
  border-radius: 50%;
  color: var(--sgm-muted);
}

.seichi-gourmet-modal .sgm-close {
  width: 42px;
  height: 42px;
  border: 1px solid var(--sgm-line);
  color: var(--sgm-ink);
}

.seichi-gourmet-modal .sgm-workspace {
  display: grid;
  grid-template-columns: clamp(335px, 35%, 405px) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.seichi-gourmet-modal .sgm-catalog,
.seichi-gourmet-modal .sgm-reader {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.seichi-gourmet-modal .sgm-catalog {
  border-right: 1px solid var(--sgm-line);
  background: var(--sgm-pale);
}

.seichi-gourmet-modal .sgm-controls {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  min-width: 0;
  padding: 17px 19px 10px;
  border-bottom: 1px solid var(--sgm-line);
  background: var(--sgm-paper);
}

.seichi-gourmet-modal .sgm-search {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  min-height: 43px;
  padding: 0 11px;
  border: 1px solid var(--sgm-line);
  border-radius: 10px;
  background: var(--sgm-pale);
  color: var(--sgm-muted);
}

.seichi-gourmet-modal .sgm-search:focus-within {
  border-color: var(--sgm-accent);
  box-shadow: 0 0 0 3px var(--sgm-soft);
}

.seichi-gourmet-modal .sgm-search-body {
  position: relative;
  display: grid;
  flex: 1 1 auto;
  min-width: 0;
  align-items: center;
}

.seichi-gourmet-modal .sgm-search-hint {
  position: absolute;
  inset-inline: 0;
  overflow: hidden;
  color: var(--sgm-muted);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
  pointer-events: none;
}

.seichi-gourmet-modal .sgm-search-body:focus-within .sgm-search-hint {
  visibility: hidden;
}

.seichi-gourmet-modal .sgm-search input {
  width: 100%;
  height: 41px;
  min-width: 0;
  padding: 0;
  appearance: none;
  background: transparent;
  color: var(--sgm-ink);
  outline: none;
  font-size: 16px;
}

.seichi-gourmet-modal .sgm-search input::-webkit-search-cancel-button {
  appearance: none;
}

.seichi-gourmet-modal .sgm-clear-search {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 28px;
  height: 30px;
  border-radius: 50%;
  color: var(--sgm-muted);
}

.seichi-gourmet-modal .sgm-select-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  min-width: 0;
}

.seichi-gourmet-modal .sgm-select {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
}

.seichi-gourmet-modal .sgm-select select {
  display: block;
  width: 100%;
  height: 40px;
  min-width: 0;
  max-width: 100%;
  padding: 0 28px 0 11px;
  overflow: hidden;
  appearance: none;
  border: 1px solid var(--sgm-line);
  border-radius: 9px;
  background: var(--sgm-paper);
  color: var(--sgm-ink);
  font-size: 13px;
  text-overflow: ellipsis;
  cursor: pointer;
}

.seichi-gourmet-modal .sgm-select select option {
  background: var(--sgm-paper);
  color: var(--sgm-ink);
}

.seichi-gourmet-modal .sgm-select > svg {
  position: absolute;
  right: 9px;
  color: var(--sgm-muted);
  pointer-events: none;
}

.seichi-gourmet-modal .sgm-scope {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  min-width: 0;
  padding: 3px;
  border-radius: 10px;
  background: var(--sgm-pale);
}

.seichi-gourmet-modal .sgm-scope button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 34px;
  padding: 5px 3px;
  border: 1px solid transparent;
  border-radius: 8px;
  color: var(--sgm-muted);
  font-size: 13px;
  white-space: nowrap;
}

.seichi-gourmet-modal .sgm-scope button[aria-pressed="true"] {
  border-color: var(--sgm-line);
  background: var(--sgm-paper);
  color: var(--sgm-accent-ink);
  font-weight: 700;
}

.seichi-gourmet-modal .sgm-scope-count,
.seichi-gourmet-modal .sgm-page-index,
.seichi-gourmet-modal .sgm-row-number,
.seichi-gourmet-modal .sgm-feature-serial {
  font-family: var(--sgm-numbers);
  font-variant-numeric: tabular-nums;
}

.seichi-gourmet-modal .sgm-scope-count {
  font-size: 11px;
}

.seichi-gourmet-modal .sgm-filter-bottom,
.seichi-gourmet-modal .sgm-result-actions,
.seichi-gourmet-modal .sgm-season-filter {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 8px;
  color: var(--sgm-muted);
  font-size: 12px;
}

.seichi-gourmet-modal .sgm-filter-bottom {
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 8px;
}

.seichi-gourmet-modal .sgm-season-filter {
  min-height: 30px;
}

.seichi-gourmet-modal .sgm-season-filter[aria-pressed="true"] {
  color: var(--sgm-accent-ink);
  font-weight: 650;
}

.seichi-gourmet-modal .sgm-tiny-check {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 15px;
  height: 15px;
  border: 1px solid var(--sgm-line);
  border-radius: 4px;
  font-size: 12px;
  line-height: 1;
}

.seichi-gourmet-modal .sgm-season-filter[aria-pressed="true"] .sgm-tiny-check {
  border-color: var(--sgm-accent);
  background: var(--sgm-soft);
}

.seichi-gourmet-modal .sgm-reset {
  min-height: 28px;
  color: var(--sgm-accent-ink);
  font-size: 12px;
}

.seichi-gourmet-modal .sgm-list-scroll,
.seichi-gourmet-modal .sgm-article {
  min-width: 0;
  min-height: 0;
  max-width: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--sgm-line) transparent;
  -webkit-overflow-scrolling: touch;
}

.seichi-gourmet-modal .sgm-list-scroll::-webkit-scrollbar,
.seichi-gourmet-modal .sgm-article::-webkit-scrollbar {
  width: 6px;
}

.seichi-gourmet-modal .sgm-list-scroll::-webkit-scrollbar-thumb,
.seichi-gourmet-modal .sgm-article::-webkit-scrollbar-thumb {
  border-radius: 8px;
  background: var(--sgm-line);
}

.seichi-gourmet-modal .sgm-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 9px;
  padding: 12px;
  list-style: none;
}

.seichi-gourmet-modal .sgm-row {
  position: relative;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--sgm-line);
  border-radius: 13px;
  background: var(--sgm-paper);
  transition: border-color 150ms ease, background-color 150ms ease;
}

.seichi-gourmet-modal .sgm-row[data-current="true"] {
  border-color: var(--sgm-accent);
  background: var(--sgm-soft);
}

.seichi-gourmet-modal .sgm-row[data-current="true"]::before {
  position: absolute;
  top: 14px;
  bottom: 14px;
  left: 0;
  width: 3px;
  border-radius: 0 4px 4px 0;
  background: var(--sgm-accent);
  content: "";
}

.seichi-gourmet-modal .sgm-row-open {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 5px;
  width: 100%;
  min-width: 0;
  padding: 13px 15px 8px;
  text-align: left;
}

.seichi-gourmet-modal .sgm-row-open:focus-visible {
  outline-offset: -3px;
  border-radius: 12px;
}

.seichi-gourmet-modal .sgm-row-meta,
.seichi-gourmet-modal .sgm-row-title,
.seichi-gourmet-modal .sgm-row-bottom,
.seichi-gourmet-modal .sgm-row-location,
.seichi-gourmet-modal .sgm-season-label {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 7px;
}

.seichi-gourmet-modal .sgm-row-meta,
.seichi-gourmet-modal .sgm-row-title,
.seichi-gourmet-modal .sgm-row-bottom {
  justify-content: space-between;
}

.seichi-gourmet-modal .sgm-row-location {
  color: var(--sgm-muted);
  font-size: 12px;
}

.seichi-gourmet-modal .sgm-row-number {
  color: var(--sgm-accent-ink);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.seichi-gourmet-modal .sgm-season-label {
  flex: 0 0 auto;
  gap: 4px;
  padding: 3px 7px;
  border: 1px solid var(--sgm-line);
  border-radius: 50px;
  color: var(--sgm-muted);
  font-size: 11px;
  line-height: 1.4;
  white-space: nowrap;
}

.seichi-gourmet-modal .sgm-season-label[data-peak="true"] {
  border-color: var(--sgm-accent);
  background: var(--sgm-soft);
  color: var(--sgm-accent-ink);
  font-weight: 700;
}

.seichi-gourmet-modal .sgm-row-title {
  color: var(--sgm-ink);
  font-family: var(--sgm-serif);
  font-size: 18px;
  font-weight: 700;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.seichi-gourmet-modal .sgm-row-title svg {
  color: var(--sgm-muted);
}

.seichi-gourmet-modal .sgm-row-dish {
  color: var(--sgm-muted);
  font-size: 12px;
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.seichi-gourmet-modal .sgm-row-bottom {
  flex-wrap: wrap;
  gap: 7px;
  padding: 0 15px 12px;
}

.seichi-gourmet-modal .sgm-row-price {
  min-width: 0;
  color: var(--sgm-ink);
  font-size: 15px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.seichi-gourmet-modal .sgm-row-price small {
  color: var(--sgm-muted);
  font-size: 11px;
  font-weight: 400;
}

.seichi-gourmet-modal .sgm-marks {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.seichi-gourmet-modal .sgm-mark {
  gap: 4px;
  min-height: 33px;
  padding: 6px 9px;
  border: 1px solid var(--sgm-line);
  border-radius: 8px;
  background: var(--sgm-paper);
  color: var(--sgm-muted);
  font-size: 12px;
  white-space: nowrap;
}

.seichi-gourmet-modal .sgm-mark-want[aria-pressed="true"] {
  border-color: var(--sgm-red-line);
  background: var(--sgm-red-soft);
  color: var(--sgm-red);
  font-weight: 700;
}

.seichi-gourmet-modal .sgm-mark-want[aria-pressed="true"] svg {
  fill: currentColor;
}

.seichi-gourmet-modal .sgm-mark-visited[aria-pressed="true"] {
  border-color: var(--sgm-green);
  background: var(--sgm-pale);
  color: var(--sgm-green);
  font-weight: 700;
}

.seichi-gourmet-modal .sgm-reader {
  background: var(--sgm-paper);
}

.seichi-gourmet-modal .sgm-reader-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
  min-height: 51px;
  padding: 8px 26px;
  border-bottom: 1px solid var(--sgm-line);
}

.seichi-gourmet-modal .sgm-reader-crumb,
.seichi-gourmet-modal .sgm-page-controls {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  color: var(--sgm-muted);
  font-size: 12px;
}

.seichi-gourmet-modal .sgm-page-controls {
  flex: 0 0 auto;
  gap: 3px;
}

.seichi-gourmet-modal .sgm-page-index {
  min-width: 55px;
  text-align: center;
  white-space: nowrap;
}

.seichi-gourmet-modal .sgm-back {
  display: none;
  min-height: 34px;
  color: var(--sgm-accent-ink);
  font-size: 13px;
}

.seichi-gourmet-modal .sgm-article {
  outline: none;
  overflow-wrap: anywhere;
}

.seichi-gourmet-modal .sgm-article-inner {
  width: 100%;
  max-width: 765px;
  min-width: 0;
  margin: 0 auto;
  padding: 29px clamp(23px, 3vw, 45px) 25px;
}

.seichi-gourmet-modal .sgm-feature {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  min-width: 0;
}

.seichi-gourmet-modal .sgm-feature-main {
  flex: 1 1 auto;
  min-width: 0;
}

.seichi-gourmet-modal .sgm-feature-overline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  margin-bottom: 9px;
  color: var(--sgm-muted);
  font-size: 12px;
}

.seichi-gourmet-modal .sgm-feature-serial {
  color: var(--sgm-accent-ink);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.seichi-gourmet-modal .sgm-feature h3 {
  color: var(--sgm-ink);
  font-family: var(--sgm-serif);
  font-size: clamp(26px, 2.65vw, 36px);
  font-weight: 700;
  line-height: 1.38;
  letter-spacing: 0.035em;
  overflow-wrap: anywhere;
}

.seichi-gourmet-modal .sgm-ja {
  margin-top: 6px;
  color: var(--sgm-muted);
  font-family: var(--sgm-serif);
  font-size: 14px;
  line-height: 1.65;
  letter-spacing: 0.045em;
}

.seichi-gourmet-modal .sgm-art {
  flex: 0 0 auto;
  width: clamp(84px, 10vw, 132px);
  height: auto;
  color: var(--sgm-accent-ink);
  opacity: 0.85;
  transform: rotate(-5deg);
}

.seichi-gourmet-modal .sgm-signature {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 12px;
  min-width: 0;
  margin-top: 21px;
  padding-left: 13px;
  border-left: 3px solid var(--sgm-accent);
}

.seichi-gourmet-modal .sgm-signature-label {
  flex: 0 0 auto;
  color: var(--sgm-accent-ink);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.10em;
}

.seichi-gourmet-modal .sgm-signature strong {
  min-width: 0;
  color: var(--sgm-ink);
  font-family: var(--sgm-serif);
  font-size: 18px;
  font-weight: 700;
  line-height: 1.65;
}

.seichi-gourmet-modal .sgm-feature-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
  margin-top: 20px;
}

.seichi-gourmet-modal .sgm-feature-budget {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 5px 10px;
  min-width: 0;
}

.seichi-gourmet-modal .sgm-feature-budget strong {
  color: var(--sgm-accent-ink);
  font-size: 25px;
  font-weight: 720;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
}

.seichi-gourmet-modal .sgm-feature-budget > span {
  color: var(--sgm-muted);
  font-size: 12px;
}

.seichi-gourmet-modal .sgm-feature-actions .sgm-mark {
  min-height: 40px;
  padding: 7px 13px;
  font-size: 13px;
}

.seichi-gourmet-modal .sgm-jump-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  min-width: 0;
  margin-top: 18px;
}

.seichi-gourmet-modal .sgm-jump {
  min-width: 0;
  min-height: 44px;
  padding: 10px;
  border: 1px solid var(--sgm-line);
  border-radius: 10px;
  background: var(--sgm-pale);
  color: var(--sgm-ink);
  font-size: 13px;
  text-align: center;
}

.seichi-gourmet-modal .sgm-jump span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.seichi-gourmet-modal .sgm-jump-primary {
  border-color: var(--sgm-accent);
  background: var(--sgm-soft);
  color: var(--sgm-accent-ink);
}

.seichi-gourmet-modal .sgm-address,
.seichi-gourmet-modal .sgm-phone {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  color: var(--sgm-muted);
  font-size: 13px;
  line-height: 1.7;
}

.seichi-gourmet-modal .sgm-address {
  margin-top: 15px;
}

.seichi-gourmet-modal .sgm-address svg {
  margin-top: 3px;
}

.seichi-gourmet-modal .sgm-phone {
  align-items: center;
  flex-wrap: wrap;
  width: fit-content;
  max-width: 100%;
  margin-top: 5px;
  padding: 3px 0;
  color: var(--sgm-accent-ink);
  font-variant-numeric: tabular-nums;
}

.seichi-gourmet-modal .sgm-muted {
  color: var(--sgm-muted);
  font-size: 12px;
}

.seichi-gourmet-modal .sgm-season-note,
.seichi-gourmet-modal .sgm-warning {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: 10px;
  min-width: 0;
  margin-top: 18px;
  padding: 14px 16px;
  border: 1px solid var(--sgm-line);
  border-radius: 12px;
  background: var(--sgm-soft);
  color: var(--sgm-accent-ink);
}

.seichi-gourmet-modal .sgm-warning {
  border-color: var(--sgm-red-line);
  background: var(--sgm-red-soft);
  color: var(--sgm-red);
}

.seichi-gourmet-modal .sgm-season-note > svg,
.seichi-gourmet-modal .sgm-warning > svg {
  margin-top: 3px;
}

.seichi-gourmet-modal .sgm-season-note strong,
.seichi-gourmet-modal .sgm-warning strong {
  display: block;
  margin-bottom: 4px;
  font-size: 14px;
  font-weight: 700;
}

.seichi-gourmet-modal .sgm-season-note p,
.seichi-gourmet-modal .sgm-warning p {
  font-size: 13px;
  line-height: 1.85;
  overflow-wrap: anywhere;
}

.seichi-gourmet-modal .sgm-season-note p {
  color: var(--sgm-ink);
}

.seichi-gourmet-modal .sgm-holiday {
  margin-top: 10px;
}

.seichi-gourmet-modal .sgm-section {
  min-width: 0;
  margin-top: 30px;
}

.seichi-gourmet-modal .sgm-section-heading {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
  margin-bottom: 14px;
  color: var(--sgm-ink);
  font-family: var(--sgm-serif);
  font-size: 21px;
  font-weight: 700;
  line-height: 1.5;
  letter-spacing: 0.055em;
}

.seichi-gourmet-modal .sgm-section-heading::after {
  flex: 1 1 0;
  height: 1px;
  background: var(--sgm-line);
  content: "";
}

.seichi-gourmet-modal .sgm-section-heading > span {
  color: var(--sgm-accent-ink);
  font-family: var(--sgm-numbers);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
}

.seichi-gourmet-modal .sgm-prose,
.seichi-gourmet-modal .sgm-steps p,
.seichi-gourmet-modal .sgm-price-sheet p {
  color: var(--sgm-ink);
  font-size: 14px;
  line-height: 1.95;
  overflow-wrap: anywhere;
}

.seichi-gourmet-modal .sgm-timeline {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  min-width: 0;
  margin-bottom: 18px;
  padding: 17px 7px 15px;
  border: 1px solid var(--sgm-line);
  border-radius: 12px;
  background: var(--sgm-pale);
  list-style: none;
}

.seichi-gourmet-modal .sgm-timeline li {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 6px;
  min-width: 0;
  text-align: center;
}

.seichi-gourmet-modal .sgm-time {
  color: var(--sgm-accent-ink);
  font-family: var(--sgm-numbers);
  font-size: 19px;
  font-weight: 700;
  line-height: 1.35;
  font-variant-numeric: tabular-nums;
}

.seichi-gourmet-modal .sgm-timeline-track {
  position: relative;
  display: grid;
  place-items: center;
  height: 12px;
}

.seichi-gourmet-modal .sgm-timeline-track::before {
  position: absolute;
  top: 50%;
  right: 0;
  left: 0;
  height: 1px;
  background: var(--sgm-accent);
  content: "";
  opacity: 0.48;
}

.seichi-gourmet-modal .sgm-timeline li:first-child .sgm-timeline-track::before {
  left: 50%;
}

.seichi-gourmet-modal .sgm-timeline li:last-child .sgm-timeline-track::before {
  right: 50%;
}

.seichi-gourmet-modal .sgm-timeline-track > span {
  position: relative;
  width: 10px;
  height: 10px;
  border: 2px solid var(--sgm-accent);
  border-radius: 50%;
  background: var(--sgm-paper);
}

.seichi-gourmet-modal .sgm-timeline li:first-child .sgm-timeline-track > span {
  background: var(--sgm-accent);
}

.seichi-gourmet-modal .sgm-time-label {
  min-width: 0;
  padding: 0 4px;
  color: var(--sgm-muted);
  font-size: 12px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.seichi-gourmet-modal .sgm-facts {
  min-width: 0;
  margin-top: 16px;
  border-top: 1px solid var(--sgm-line);
}

.seichi-gourmet-modal .sgm-facts > div {
  display: grid;
  grid-template-columns: 94px minmax(0, 1fr);
  gap: 12px;
  min-width: 0;
  padding: 11px 0;
  border-bottom: 1px solid var(--sgm-line);
}

.seichi-gourmet-modal .sgm-facts dt {
  display: flex;
  align-items: baseline;
  gap: 5px;
  min-width: 0;
  color: var(--sgm-muted);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.8;
}

.seichi-gourmet-modal .sgm-facts dt > svg {
  align-self: flex-start;
  margin-top: 4px;
}

.seichi-gourmet-modal .sgm-facts dd {
  min-width: 0;
  color: var(--sgm-ink);
  font-size: 13px;
  line-height: 1.85;
  overflow-wrap: anywhere;
}

.seichi-gourmet-modal .sgm-caption {
  margin-top: 11px;
  color: var(--sgm-muted);
  font-size: 12px;
  line-height: 1.8;
}

.seichi-gourmet-modal .sgm-steps {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 15px;
  min-width: 0;
  list-style: none;
}

.seichi-gourmet-modal .sgm-steps li {
  position: relative;
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  align-items: start;
  gap: 12px;
  min-width: 0;
}

.seichi-gourmet-modal .sgm-steps li:not(:last-child)::before {
  position: absolute;
  top: 36px;
  bottom: -12px;
  left: 16px;
  width: 1px;
  background: var(--sgm-line);
  content: "";
}

.seichi-gourmet-modal .sgm-step-number {
  display: grid;
  place-items: center;
  width: 33px;
  height: 33px;
  border: 1px solid var(--sgm-line);
  border-radius: 50%;
  background: var(--sgm-soft);
  color: var(--sgm-accent-ink);
  font-family: var(--sgm-numbers);
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
}

.seichi-gourmet-modal .sgm-price-sheet {
  min-width: 0;
  padding: 17px 19px;
  border: 1px solid var(--sgm-line);
  border-radius: 12px;
  background: var(--sgm-pale);
}

.seichi-gourmet-modal .sgm-price-heading,
.seichi-gourmet-modal .sgm-price-total {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 5px 12px;
  min-width: 0;
}

.seichi-gourmet-modal .sgm-price-heading {
  margin-bottom: 9px;
  color: var(--sgm-muted);
  font-size: 13px;
}

.seichi-gourmet-modal .sgm-price-heading strong {
  color: var(--sgm-ink);
  font-size: 16px;
  font-variant-numeric: tabular-nums;
}

.seichi-gourmet-modal .sgm-price-sheet p {
  font-size: 13px;
}

.seichi-gourmet-modal .sgm-price-total {
  margin-top: 13px;
  padding-top: 11px;
  border-top: 1px dashed var(--sgm-line);
  color: var(--sgm-accent-ink);
  font-size: 13px;
  font-weight: 650;
}

.seichi-gourmet-modal .sgm-price-total strong {
  font-size: 20px;
  font-variant-numeric: tabular-nums;
}

.seichi-gourmet-modal .sgm-nearby {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
  margin-top: 14px;
}

.seichi-gourmet-modal .sgm-nearby button,
.seichi-gourmet-modal .sgm-reset-all {
  min-height: 42px;
  padding: 9px 15px;
  border: 1px solid var(--sgm-accent);
  border-radius: 10px;
  background: var(--sgm-soft);
  color: var(--sgm-accent-ink);
  font-size: 13px;
}

.seichi-gourmet-modal .sgm-sources {
  min-width: 0;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid var(--sgm-line);
}

.seichi-gourmet-modal .sgm-source-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 12px;
  color: var(--sgm-muted);
  font-size: 12px;
  font-weight: 600;
}

.seichi-gourmet-modal .sgm-source-heading time {
  font-family: var(--sgm-numbers);
  font-size: 11px;
  font-weight: 400;
}

.seichi-gourmet-modal .sgm-source-links {
  display: flex;
  flex-wrap: wrap;
  gap: 7px 10px;
  min-width: 0;
  margin-top: 12px;
}

.seichi-gourmet-modal .sgm-source-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 100%;
  padding: 5px 9px;
  border: 1px solid var(--sgm-line);
  border-radius: 7px;
  background: var(--sgm-pale);
  color: var(--sgm-accent-ink);
  font-size: 12px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.seichi-gourmet-modal .sgm-source-link > span {
  min-width: 0;
}

.seichi-gourmet-modal .sgm-article-end {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 13px;
  margin-top: 28px;
  color: var(--sgm-muted);
  font-family: var(--sgm-serif);
  font-size: 12px;
  letter-spacing: 0.18em;
}

.seichi-gourmet-modal .sgm-article-end > span:first-child,
.seichi-gourmet-modal .sgm-article-end > span:last-child {
  color: var(--sgm-accent-ink);
  font-size: 7px;
}

.seichi-gourmet-modal .sgm-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 13px;
  min-width: 0;
  min-height: 210px;
  padding: 28px 24px;
  color: var(--sgm-muted);
  text-align: center;
}

.seichi-gourmet-modal .sgm-empty > svg {
  color: var(--sgm-accent-ink);
}

.seichi-gourmet-modal .sgm-empty h3 {
  color: var(--sgm-ink);
  font-family: var(--sgm-serif);
  font-size: 20px;
  line-height: 1.45;
}

.seichi-gourmet-modal .sgm-empty p {
  max-width: 290px;
  font-size: 13px;
  line-height: 1.85;
}

.seichi-gourmet-modal .sgm-reader-empty {
  grid-row: 1 / -1;
  min-height: 0;
}

.seichi-gourmet-modal .sgm-ledger {
  position: relative;
  min-width: 0;
  max-height: 35vh;
  max-height: 35dvh;
  overflow-x: hidden;
  overflow-y: auto;
  border-top: 1px solid var(--sgm-line);
  background: var(--sgm-paper);
  scrollbar-width: thin;
  overscroll-behavior: contain;
}

.seichi-gourmet-modal .sgm-progress {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 3px;
  background: var(--sgm-pale);
  pointer-events: none;
}

.seichi-gourmet-modal .sgm-progress span {
  display: block;
  height: 100%;
  border-radius: 0 3px 3px 0;
  background: var(--sgm-accent);
  transition: width 180ms ease;
}

.seichi-gourmet-modal .sgm-ledger-main {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 2fr);
  align-items: center;
  gap: 18px;
  min-width: 0;
  padding: 15px 27px 13px;
}

.seichi-gourmet-modal .sgm-budget-toggle {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: baseline;
  justify-content: start;
  gap: 0 9px;
  min-width: 0;
  text-align: left;
}

.seichi-gourmet-modal .sgm-budget-toggle .sgm-ledger-label {
  grid-column: 1 / -1;
}

.seichi-gourmet-modal .sgm-ledger-label {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  min-width: 0;
  color: var(--sgm-muted);
  font-size: 12px;
  font-weight: 550;
  line-height: 1.5;
}

.seichi-gourmet-modal .sgm-menu-arrow {
  display: inline-flex;
  align-items: center;
  transition: transform 140ms ease;
}

.seichi-gourmet-modal .sgm-budget-toggle[aria-expanded="true"] .sgm-menu-arrow {
  transform: rotate(180deg);
}

.seichi-gourmet-modal .sgm-total-price {
  min-width: 0;
  color: var(--sgm-accent-ink);
  font-size: 25px;
  font-weight: 750;
  line-height: 1.4;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.seichi-gourmet-modal .sgm-ledger-unit {
  color: var(--sgm-muted);
  font-size: 11px;
  line-height: 1.5;
}

.seichi-gourmet-modal .sgm-ledger-breakdown {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  min-width: 0;
}

.seichi-gourmet-modal .sgm-ledger-breakdown > div {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: center;
  gap: 3px;
  min-width: 0;
  padding-left: clamp(15px, 3vw, 36px);
  border-left: 1px solid var(--sgm-line);
}

.seichi-gourmet-modal .sgm-ledger-breakdown strong {
  min-width: 0;
  color: var(--sgm-ink);
  font-size: 18px;
  font-weight: 700;
  line-height: 1.45;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.seichi-gourmet-modal .sgm-ledger-breakdown > div:first-child svg {
  color: var(--sgm-red);
}

.seichi-gourmet-modal .sgm-ledger-breakdown > div:last-child svg {
  color: var(--sgm-green);
}

.seichi-gourmet-modal .sgm-ledger-expanded {
  display: flex;
  flex-wrap: wrap;
  gap: 5px 22px;
  min-width: 0;
  padding: 11px 27px 15px;
  border-top: 1px dashed var(--sgm-line);
  color: var(--sgm-muted);
  font-size: 12px;
  line-height: 1.75;
  overflow-wrap: anywhere;
}

.seichi-gourmet-modal .sgm-ledger-expanded strong {
  color: var(--sgm-ink);
}

.seichi-gourmet-modal .sgm-ledger-expanded p {
  flex-basis: 100%;
}

.seichi-gourmet-modal .sgm-storage-warning {
  padding: 7px 24px;
  background: var(--sgm-red-soft);
  color: var(--sgm-red);
  font-size: 12px;
  text-align: center;
  overflow-wrap: anywhere;
}

@media (hover: hover) {
  .seichi-gourmet-modal .sgm-icon-button:not(:disabled):hover,
  .seichi-gourmet-modal .sgm-clear-search:hover,
  .seichi-gourmet-modal .sgm-season-switch button:hover {
    background: var(--sgm-soft);
    color: var(--sgm-accent-ink);
  }

  .seichi-gourmet-modal .sgm-row:hover,
  .seichi-gourmet-modal .sgm-jump:hover,
  .seichi-gourmet-modal .sgm-source-link:hover,
  .seichi-gourmet-modal .sgm-select select:hover {
    border-color: var(--sgm-accent);
  }

  .seichi-gourmet-modal .sgm-mark:hover {
    border-color: var(--sgm-accent);
    color: var(--sgm-accent-ink);
  }

  .seichi-gourmet-modal .sgm-reset:hover,
  .seichi-gourmet-modal .sgm-phone:hover,
  .seichi-gourmet-modal .sgm-back:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
}

@media (max-width: 960px) and (min-width: 821px) {
  .seichi-gourmet-modal {
    padding: 13px;
  }

  .seichi-gourmet-modal .sgm-workspace {
    grid-template-columns: 324px minmax(0, 1fr);
  }

  .seichi-gourmet-modal .sgm-masthead {
    padding: 15px 20px;
  }

  .seichi-gourmet-modal .sgm-controls {
    padding-right: 14px;
    padding-left: 14px;
  }

  .seichi-gourmet-modal .sgm-reader-nav {
    padding-right: 17px;
    padding-left: 17px;
  }

  .seichi-gourmet-modal .sgm-article-inner {
    padding: 23px 21px;
  }

  .seichi-gourmet-modal .sgm-art {
    width: 78px;
  }

  .seichi-gourmet-modal .sgm-feature h3 {
    font-size: 26px;
  }

  .seichi-gourmet-modal .sgm-row-open {
    padding-right: 12px;
    padding-left: 12px;
  }

  .seichi-gourmet-modal .sgm-row-bottom {
    padding-right: 12px;
    padding-left: 12px;
  }

  .seichi-gourmet-modal .sgm-mark {
    padding-inline: 7px;
  }
}

@media (max-width: 820px) {
  .seichi-gourmet-modal {
    padding: 9px;
    padding-top: max(9px, env(safe-area-inset-top));
    padding-right: max(9px, env(safe-area-inset-right));
    padding-bottom: max(9px, env(safe-area-inset-bottom));
    padding-left: max(9px, env(safe-area-inset-left));
  }

  .seichi-gourmet-modal .sgm-window {
    width: min(650px, 100%);
    height: 100%;
    border-radius: 17px;
  }

  .seichi-gourmet-modal .sgm-masthead {
    gap: 12px;
    padding: 15px 18px;
  }

  .seichi-gourmet-modal .sgm-brand,
  .seichi-gourmet-modal .sgm-head-actions {
    gap: 10px;
  }

  .seichi-gourmet-modal .sgm-seal {
    width: 38px;
    height: 40px;
    font-size: 23px;
  }

  .seichi-gourmet-modal .sgm-brand h2 {
    font-size: 24px;
    letter-spacing: 0.08em;
  }

  .seichi-gourmet-modal .sgm-kicker {
    font-size: 9px;
  }

  .seichi-gourmet-modal .sgm-workspace {
    grid-template-columns: minmax(0, 1fr);
  }

  .seichi-gourmet-modal .sgm-catalog,
  .seichi-gourmet-modal .sgm-reader {
    grid-area: 1 / 1;
    min-width: 0;
    border-right: 0;
  }

  .seichi-gourmet-modal .sgm-window[data-reading="false"] .sgm-reader {
    display: none;
  }

  .seichi-gourmet-modal .sgm-window[data-reading="true"] .sgm-catalog {
    display: none;
  }

  .seichi-gourmet-modal .sgm-controls {
    padding: 14px 16px 10px;
  }

  .seichi-gourmet-modal .sgm-list {
    padding: 12px 14px;
  }

  .seichi-gourmet-modal .sgm-row[data-current="true"] {
    border-color: var(--sgm-line);
    background: var(--sgm-paper);
  }

  .seichi-gourmet-modal .sgm-row[data-current="true"]::before {
    display: none;
  }

  .seichi-gourmet-modal .sgm-row-open {
    gap: 6px;
    padding: 15px 16px 9px;
  }

  .seichi-gourmet-modal .sgm-row-bottom {
    padding: 0 16px 14px;
  }

  .seichi-gourmet-modal .sgm-mark {
    min-height: 38px;
    padding: 7px 11px;
  }

  .seichi-gourmet-modal .sgm-reader-nav {
    min-height: 46px;
    padding: 6px 15px;
  }

  .seichi-gourmet-modal .sgm-back {
    display: inline-flex;
  }

  .seichi-gourmet-modal .sgm-reader-crumb {
    display: none;
  }

  .seichi-gourmet-modal .sgm-article-inner {
    padding: 24px 22px;
  }

  .seichi-gourmet-modal .sgm-feature h3 {
    font-size: 29px;
  }

  .seichi-gourmet-modal .sgm-art {
    width: 98px;
  }

  .seichi-gourmet-modal .sgm-ledger-main {
    gap: 12px;
    padding: 13px 18px 11px;
  }

  .seichi-gourmet-modal .sgm-ledger-breakdown > div {
    padding-left: 16px;
  }

  .seichi-gourmet-modal .sgm-ledger-expanded {
    padding: 11px 18px 13px;
  }

  .seichi-gourmet-modal .sgm-budget-toggle {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 480px) {
  .seichi-gourmet-modal {
    padding: 6px;
    padding-top: max(6px, env(safe-area-inset-top));
    padding-right: max(6px, env(safe-area-inset-right));
    padding-bottom: max(6px, env(safe-area-inset-bottom));
    padding-left: max(6px, env(safe-area-inset-left));
  }

  .seichi-gourmet-modal .sgm-window {
    border-radius: 15px;
  }

  .seichi-gourmet-modal .sgm-masthead {
    gap: 8px;
    padding: 13px 12px;
  }

  .seichi-gourmet-modal .sgm-brand {
    gap: 8px;
  }

  .seichi-gourmet-modal .sgm-head-actions {
    gap: 6px;
  }

  .seichi-gourmet-modal .sgm-seal {
    width: 32px;
    height: 35px;
    font-size: 20px;
  }

  .seichi-gourmet-modal .sgm-brand h2 {
    font-size: 20px;
    line-height: 1.35;
    letter-spacing: 0.045em;
    white-space: nowrap;
  }

  .seichi-gourmet-modal .sgm-kicker {
    margin-bottom: 1px;
    font-size: 8px;
    letter-spacing: 0.045em;
    white-space: nowrap;
  }

  .seichi-gourmet-modal .sgm-season-switch {
    gap: 1px;
    padding: 2px;
  }

  .seichi-gourmet-modal .sgm-season-switch button {
    gap: 3px;
    min-height: 33px;
    padding: 5px 7px;
    font-size: 12px;
  }

  .seichi-gourmet-modal .sgm-season-switch button > svg {
    width: 14px;
    height: 14px;
  }

  .seichi-gourmet-modal .sgm-close {
    width: 37px;
    height: 37px;
  }

  .seichi-gourmet-modal .sgm-close svg {
    width: 20px;
    height: 20px;
  }

  .seichi-gourmet-modal .sgm-controls {
    gap: 8px;
    padding: 12px 13px 8px;
  }

  .seichi-gourmet-modal .sgm-list {
    gap: 9px;
    padding: 10px 11px 14px;
  }

  .seichi-gourmet-modal .sgm-row-open {
    padding: 13px 13px 8px;
  }

  .seichi-gourmet-modal .sgm-row-bottom {
    padding: 0 13px 12px;
  }

  .seichi-gourmet-modal .sgm-row-title {
    font-size: 18px;
  }

  .seichi-gourmet-modal .sgm-row-dish {
    font-size: 13px;
  }

  .seichi-gourmet-modal .sgm-mark {
    gap: 4px;
    padding: 7px 10px;
    font-size: 12px;
  }

  .seichi-gourmet-modal .sgm-reader-nav {
    padding: 5px 13px;
  }

  .seichi-gourmet-modal .sgm-article-inner {
    padding: 20px 16px 23px;
  }

  .seichi-gourmet-modal .sgm-feature {
    gap: 7px;
  }

  .seichi-gourmet-modal .sgm-feature h3 {
    font-size: 25px;
    line-height: 1.45;
  }

  .seichi-gourmet-modal .sgm-feature-overline {
    gap: 5px 7px;
    margin-bottom: 7px;
    font-size: 11px;
  }

  .seichi-gourmet-modal .sgm-feature-serial {
    font-size: 10px;
  }

  .seichi-gourmet-modal .sgm-art {
    width: 73px;
  }

  .seichi-gourmet-modal .sgm-ja {
    font-size: 13px;
  }

  .seichi-gourmet-modal .sgm-signature {
    gap: 4px 10px;
    margin-top: 17px;
    padding-left: 10px;
  }

  .seichi-gourmet-modal .sgm-signature strong {
    font-size: 17px;
  }

  .seichi-gourmet-modal .sgm-feature-actions {
    gap: 9px;
    margin-top: 15px;
  }

  .seichi-gourmet-modal .sgm-feature-budget {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }

  .seichi-gourmet-modal .sgm-feature-budget strong {
    font-size: 22px;
  }

  .seichi-gourmet-modal .sgm-feature-budget > span {
    font-size: 11px;
  }

  .seichi-gourmet-modal .sgm-feature-actions .sgm-mark {
    min-height: 40px;
    padding: 7px 10px;
    font-size: 12px;
  }

  .seichi-gourmet-modal .sgm-jump-grid {
    gap: 8px;
    margin-top: 15px;
  }

  .seichi-gourmet-modal .sgm-jump {
    gap: 5px;
    min-height: 44px;
    padding: 8px 6px;
    font-size: 12px;
  }

  .seichi-gourmet-modal .sgm-season-note,
  .seichi-gourmet-modal .sgm-warning {
    gap: 8px;
    padding: 12px;
  }

  .seichi-gourmet-modal .sgm-section {
    margin-top: 25px;
  }

  .seichi-gourmet-modal .sgm-section-heading {
    margin-bottom: 12px;
    font-size: 19px;
  }

  .seichi-gourmet-modal .sgm-timeline {
    margin-bottom: 14px;
    padding: 14px 4px;
  }

  .seichi-gourmet-modal .sgm-time {
    font-size: 17px;
  }

  .seichi-gourmet-modal .sgm-time-label {
    font-size: 11px;
  }

  .seichi-gourmet-modal .sgm-facts > div {
    grid-template-columns: 76px minmax(0, 1fr);
    gap: 9px;
  }

  .seichi-gourmet-modal .sgm-facts dt,
  .seichi-gourmet-modal .sgm-facts dd {
    font-size: 12px;
  }

  .seichi-gourmet-modal .sgm-steps li {
    grid-template-columns: 29px minmax(0, 1fr);
    gap: 10px;
  }

  .seichi-gourmet-modal .sgm-step-number {
    width: 29px;
    height: 29px;
    font-size: 11px;
  }

  .seichi-gourmet-modal .sgm-steps li:not(:last-child)::before {
    top: 32px;
    left: 14px;
  }

  .seichi-gourmet-modal .sgm-price-sheet {
    padding: 14px;
  }

  .seichi-gourmet-modal .sgm-price-heading strong {
    font-size: 15px;
  }

  .seichi-gourmet-modal .sgm-price-total strong {
    font-size: 18px;
  }

  .seichi-gourmet-modal .sgm-ledger-main {
    grid-template-columns: minmax(0, 1.16fr) minmax(0, 1.9fr);
    gap: 8px;
    padding: 12px 13px 10px;
  }

  .seichi-gourmet-modal .sgm-ledger-label {
    gap: 4px;
    font-size: 11px;
  }

  .seichi-gourmet-modal .sgm-ledger-label svg {
    width: 13px;
    height: 13px;
  }

  .seichi-gourmet-modal .sgm-total-price {
    font-size: 21px;
  }

  .seichi-gourmet-modal .sgm-ledger-unit {
    font-size: 10px;
  }

  .seichi-gourmet-modal .sgm-ledger-breakdown > div {
    gap: 4px;
    padding-left: 11px;
  }

  .seichi-gourmet-modal .sgm-ledger-breakdown strong {
    font-size: 16px;
  }

  .seichi-gourmet-modal .sgm-ledger-expanded {
    gap: 4px 12px;
    padding: 10px 13px 12px;
    font-size: 11px;
  }

  .seichi-gourmet-modal .sgm-storage-warning {
    padding: 6px 13px;
    font-size: 11px;
  }
}

@media (max-width: 355px) {
  .seichi-gourmet-modal .sgm-seal,
  .seichi-gourmet-modal .sgm-art {
    display: none;
  }

  .seichi-gourmet-modal .sgm-brand h2 {
    font-size: 18px;
  }

  .seichi-gourmet-modal .sgm-kicker {
    font-size: 7px;
  }

  .seichi-gourmet-modal .sgm-season-switch button {
    padding-inline: 6px;
  }

  .seichi-gourmet-modal .sgm-season-switch button svg {
    display: none;
  }

  .seichi-gourmet-modal .sgm-feature-actions {
    align-items: flex-start;
  }

  .seichi-gourmet-modal .sgm-row-bottom {
    padding-inline: 11px;
  }

  .seichi-gourmet-modal .sgm-mark {
    padding-inline: 7px;
  }

  .seichi-gourmet-modal .sgm-jump {
    font-size: 11px;
  }

  .seichi-gourmet-modal .sgm-jump-primary > svg:first-child {
    display: none;
  }

  .seichi-gourmet-modal .sgm-ledger-main {
    gap: 6px;
    padding-inline: 10px;
  }

  .seichi-gourmet-modal .sgm-ledger-breakdown > div {
    padding-left: 7px;
  }

  .seichi-gourmet-modal .sgm-ledger-breakdown strong {
    font-size: 14px;
  }

  .seichi-gourmet-modal .sgm-total-price {
    font-size: 18px;
  }

  .seichi-gourmet-modal .sgm-ledger-label {
    gap: 3px;
    font-size: 10px;
  }
}

@media (max-height: 630px) {
  .seichi-gourmet-modal .sgm-masthead {
    padding-block: 10px;
  }

  .seichi-gourmet-modal .sgm-catalog {
    display: block;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
  }

  .seichi-gourmet-modal .sgm-window[data-reading="true"] .sgm-catalog {
    min-height: 0;
  }

  .seichi-gourmet-modal .sgm-list-scroll {
    overflow: visible;
  }

  .seichi-gourmet-modal .sgm-controls {
    gap: 7px;
    padding-block: 10px 6px;
  }

  .seichi-gourmet-modal .sgm-ledger-main {
    padding-block: 9px 7px;
  }

  .seichi-gourmet-modal .sgm-article-inner {
    padding-top: 16px;
  }
}

@media (max-width: 820px) and (max-height: 630px) {
  .seichi-gourmet-modal .sgm-window[data-reading="true"] .sgm-catalog {
    display: none;
  }
}

@media (max-height: 440px) {
  .seichi-gourmet-modal {
    padding-block: 4px;
  }

  .seichi-gourmet-modal .sgm-masthead {
    padding-block: 6px;
  }

  .seichi-gourmet-modal .sgm-seal,
  .seichi-gourmet-modal .sgm-kicker,
  .seichi-gourmet-modal .sgm-ledger-unit {
    display: none;
  }

  .seichi-gourmet-modal .sgm-brand h2 {
    font-size: 19px;
  }

  .seichi-gourmet-modal .sgm-ledger-main {
    padding-block: 7px;
  }

  .seichi-gourmet-modal .sgm-total-price {
    font-size: 18px;
  }

  .seichi-gourmet-modal .sgm-ledger-breakdown strong {
    font-size: 15px;
  }

  .seichi-gourmet-modal .sgm-reader-nav {
    min-height: 38px;
    padding-block: 2px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .seichi-gourmet-modal *,
  .seichi-gourmet-modal *::before,
  .seichi-gourmet-modal *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
}

@media (forced-colors: active) {
  .seichi-gourmet-modal .sgm-row[data-current="true"],
  .seichi-gourmet-modal button[aria-pressed="true"],
  .seichi-gourmet-modal .sgm-season-label[data-peak="true"] {
    outline: 2px solid Highlight;
    outline-offset: -3px;
  }

  .seichi-gourmet-modal .sgm-progress span {
    background: Highlight;
  }
}
`;
