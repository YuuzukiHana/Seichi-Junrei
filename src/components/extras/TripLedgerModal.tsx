import * as React from 'react';
import { isAndroidNativeApp, saveAndroidFile } from '../../utils/nativeBridge';
import type { Season } from '../../types/travel';

export interface TripLedgerModalProps {
  isOpen: boolean;
  onClose: () => void;
  season: Season;
  defaultDay?: number;
  plannedTotalBudgetJpy: number;
  plannedBreakdown?: {
    category: string;
    label: string;
    amountJpy: number;
  }[];
}

const STORAGE_KEY = 'seichi-trip-ledger-v1';
const DEFAULT_RATE = 0.048;
const MIN_RATE = 0.000001;
const MAX_RATE = 1;
const DAYS = Array.from({ length: 30 }, (_, index) => index + 1);
const MAX_AMOUNT = 999_999_999;
const MAX_ENTRIES = 10_000;
const MAX_NOTE_LENGTH = 80;
const MAX_JSON_LENGTH = 4 * 1024 * 1024;
const MAX_FILE_SIZE = MAX_JSON_LENGTH * 3 + 3;
const MAX_TIMESTAMP = 8_640_000_000_000_000;
const PAGE_SIZE = 30;

const SEASONS: readonly Season[] = ['winter', 'summer'];

const SEASON_NAMES: Record<Season, string> = {
  winter: '冬季',
  summer: '夏季',
};

const CATEGORIES = {
  'rail-ferry': { label: '交通票务', color: '#528bc8' },
  'daily-hotel': { label: '日常住宿', color: '#9277c9' },
  'private-onsen': { label: '私汤温泉', color: '#d96f90' },
  'food-sweets': { label: '餐饮甜品', color: '#d89a32' },
  'tickets-misc': { label: '门票杂费', color: '#29998f' },
  'shopping-anime': { label: '谷子唱片书籍', color: '#bc7958' },
} as const;

const PAYMENTS = {
  cash: '现金',
  'suica-icoca': 'Suica-ICOCA',
  'credit-card': '信用卡',
} as const;

type Category = keyof typeof CATEGORIES;
type Payment = keyof typeof PAYMENTS;
type Page = 'entry' | 'history' | 'budget' | 'backup';

const CATEGORY_IDS = Object.keys(CATEGORIES) as Category[];
const PAYMENT_IDS = Object.keys(PAYMENTS) as Payment[];

const ICONS = {
  ledger:
    'M6 3h13a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z M7 3v18 M11 8h6 M11 12h6 M11 16h3',
  close: 'M6 6l12 12 M18 6 6 18',
  winter:
    'M12 2v20 M3.34 7l17.32 10 M3.34 17 20.66 7 M9 5l3 3 3-3 M9 19l3-3 3 3 M4 11l4-1-1-4 M20 13l-4 1 1 4 M4 13l4 1-1 4 M20 11l-4-1 1-4',
  summer:
    'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M4.93 4.93l1.42 1.42 M17.65 17.65l1.42 1.42 M4.93 19.07l1.42-1.42 M17.65 6.35l1.42-1.42',
  'rail-ferry':
    'M7 3h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z M4 11h16 M12 4v7 M8 15h.01 M16 15h.01 M8 19l-3 3 M16 19l3 3',
  'daily-hotel':
    'M3 5v15 M21 20v-7a3 3 0 0 0-3-3h-7v6 M3 16h18 M3 10h5a3 3 0 0 1 3 3v3 M6 8h2',
  'private-onsen':
    'M3 14h18 M4 14a8 8 0 0 0 16 0 M7 11c-3-3 3-4 0-8 M12 11c-3-3 3-4 0-8 M17 11c-3-3 3-4 0-8',
  'food-sweets':
    'M3 12h18a9 9 0 0 1-18 0Z M8 21h8 M6 9l11-6 M11 9l9-5 M5 12c0-2 2-3 4-3h6c2 0 4 1 4 3',
  'tickets-misc':
    'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4V5Z M15 5v3 M15 11v2 M15 16v3',
  'shopping-anime':
    'M5 7h14l2 14H3L5 7Z M8 9V6a4 4 0 0 1 8 0v3 M12 11l1.2 2.4 2.8.4-2 2 .5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-2 2.8-.4L12 11Z',
  entry: 'M12 5v14 M5 12h14 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  history:
    'M5 3h14v18l-3-2-4 2-4-2-3 2V3Z M8 8h8 M8 12h8 M8 16h4',
  budget:
    'M10 3a9 9 0 1 0 11 11H10V3Z M14 3a8 8 0 0 1 7 7h-7V3Z',
  backup:
    'M12 3v12 M7 10l5 5 5-5 M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  upload:
    'M12 16V3 M7 8l5-5 5 5 M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  edit:
    'M15 5l4 4 M4 20l4-1L21 6l-4-4L4 15l-1 5h1Z M13 20h8',
  trash:
    'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
  check: 'M5 12l4 4L19 6',
  previous: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  reset:
    'M3 11a9 9 0 1 1 2 7 M3 4v7h7',
  alert:
    'M12 3 2 21h20L12 3Z M12 9v5 M12 17h.01',
  info:
    'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z M12 11v5 M12 7h.01',
  wallet:
    'M20 8H6a3 3 0 0 1 0-6h12v6 M3 5v13a3 3 0 0 0 3 3h14V8 M21 12h-5a2 2 0 0 0 0 4h5v-4Z',
  trend:
    'M3 3v18h18 M6 15l5-5 4 3 6-8 M16 5h5v5',
  file:
    'M5 3h9l5 5v13H5V3Z M14 3v5h5 M8 12h8 M8 16h8',
  clear:
    'M9 5h12v14H9l-7-7 7-7Z M12 9l6 6 M18 9l-6 6',
} as const;

type IconName = keyof typeof ICONS;

const NAV_ITEMS: readonly { id: Page; label: string }[] = [
  { id: 'entry', label: '记一笔' },
  { id: 'history', label: '流水' },
  { id: 'budget', label: '预算对比' },
  { id: 'backup', label: '导入导出' },
];

interface LedgerEntry {
  id: string;
  season: Season;
  day: number;
  category: Category;
  payment: Payment;
  amountJpy: number;
  note: string;
  createdAt: number;
  updatedAt: number;
}

interface Ledger {
  version: 1;
  exchangeRate: number;
  entries: LedgerEntry[];
}

interface Snapshot {
  status: 'ready' | 'corrupt' | 'unavailable';
  book: Ledger;
  raw: string | null;
  detail: string;
}

interface Draft {
  season: Season;
  day: number;
  category: Category;
  payment: Payment;
  amount: string;
  note: string;
}

interface EditSession {
  original: LedgerEntry;
  previous: Draft;
}

interface Notice {
  message: string;
  error: boolean;
}

interface HistoryFilter {
  day: number;
  category: Category | '';
}

interface SeasonSummary {
  entries: LedgerEntry[];
  total: number;
  daily: number[];
  byCategory: Record<Category, number>;
  byPayment: Record<Payment, number>;
  peak: number;
  peakDay: number;
}

interface ComparisonRow {
  id: string;
  label: string;
  planLabel: string;
  planned: number | null;
  actual: number | null;
  color: string;
}

type Notify = (message: string, error?: boolean) => void;
type Commit = (book: Ledger, allowRecovery?: boolean) => boolean;

const ENTRY_FIELDS = [
  'id',
  'season',
  'day',
  'category',
  'payment',
  'amountJpy',
  'note',
  'createdAt',
  'updatedAt',
] as const;

const BOOK_FIELDS = ['version', 'exchangeRate', 'entries'] as const;

const JPY_FORMAT = new Intl.NumberFormat('zh-CN', {
  maximumFractionDigits: 0,
});

const CNY_FORMAT = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function Icon({
  name,
  size = 20,
}: {
  name: IconName;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

function jpy(amount: number): string {
  return `${JPY_FORMAT.format(amount)} JPY`;
}

function convertCny(amountJpy: number, rate: number): number {
  const scaledRate = Math.round(rate * 1_000_000);
  const high = Math.floor(amountJpy / 10_000);
  const low = amountJpy % 10_000;
  const cents = high * scaledRate + Math.round((low * scaledRate) / 10_000);
  return cents / 100;
}

function cny(amountJpy: number, rate: number): string {
  return `${CNY_FORMAT.format(convertCny(amountJpy, rate))} CNY`;
}

function percentLabel(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0%';
  if (value < 0.1) return '<0.1%';
  if (value > 100 && value < 100.1) return '>100%';
  if (value > 85 && value < 85.1) return '>85%';
  if (value < 100 && value > 99.9) return '>99.9%';
  return `${Number(value.toFixed(1))}%`;
}

function budgetAmount(value: unknown): number | null {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > MAX_AMOUNT * MAX_ENTRIES
  ) {
    return null;
  }
  return Math.round(value);
}

function safeDay(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(30, Math.trunc(value)));
}

function blankLedger(): Ledger {
  return { version: 1, exchangeRate: DEFAULT_RATE, entries: [] };
}

function newDraft(season: Season, day: number): Draft {
  return {
    season,
    day,
    category: 'food-sweets',
    payment: 'cash',
    amount: '',
    note: '',
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactFields(
  value: Record<string, unknown>,
  fields: readonly string[],
): boolean {
  return (
    Object.keys(value).length === fields.length &&
    fields.every((key) => Object.prototype.hasOwnProperty.call(value, key))
  );
}

function isCategory(value: unknown): value is Category {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(CATEGORIES, value)
  );
}

function isPayment(value: unknown): value is Payment {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(PAYMENTS, value)
  );
}

function isIntegerInRange(
  value: unknown,
  min: number,
  max: number,
): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= min &&
    value <= max
  );
}

function isRate(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= MIN_RATE &&
    value <= MAX_RATE &&
    Number(value.toFixed(6)) === value
  );
}

function parseRate(text: string): number | null {
  const normalized = text.trim().normalize('NFKC').replace(',', '.');
  if (!/^(?:\d+(?:\.\d{0,6})?|\.\d{1,6})$/.test(normalized)) return null;
  const value = Number(normalized);
  return isRate(value) ? value : null;
}

function parseAmount(text: string): number | null {
  const normalized = text.trim().normalize('NFKC');
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(normalized)) return null;
  const amount = Number(normalized.replace(/,/g, ''));
  return isIntegerInRange(amount, 1, MAX_AMOUNT) ? amount : null;
}

function isNote(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > MAX_NOTE_LENGTH) {
    return false;
  }
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 32 || code === 127 || code === 0x2028 || code === 0x2029) {
      return false;
    }
  }
  return true;
}

function isEntry(value: unknown): value is LedgerEntry {
  if (!isObject(value) || !hasExactFields(value, ENTRY_FIELDS)) return false;
  return (
    typeof value.id === 'string' &&
    /^[a-zA-Z0-9_-]{1,80}$/.test(value.id) &&
    (value.season === 'winter' || value.season === 'summer') &&
    isIntegerInRange(value.day, 1, 30) &&
    isCategory(value.category) &&
    isPayment(value.payment) &&
    isIntegerInRange(value.amountJpy, 1, MAX_AMOUNT) &&
    isNote(value.note) &&
    isIntegerInRange(value.createdAt, 0, MAX_TIMESTAMP) &&
    isIntegerInRange(value.updatedAt, value.createdAt, MAX_TIMESTAMP)
  );
}

function validateLedger(value: unknown): Ledger {
  if (
    !isObject(value) ||
    !hasExactFields(value, BOOK_FIELDS) ||
    value.version !== 1 ||
    !isRate(value.exchangeRate) ||
    !Array.isArray(value.entries)
  ) {
    throw new Error('账本版本、汇率或数据结构不符合要求。');
  }

  const rows: unknown[] = value.entries;
  if (rows.length > MAX_ENTRIES) {
    throw new Error(`账本超过 ${JPY_FORMAT.format(MAX_ENTRIES)} 笔上限。`);
  }

  const ids = new Set<string>();
  const entries: LedgerEntry[] = [];

  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    if (!isEntry(row)) {
      throw new Error(`第 ${index + 1} 笔记录的字段或数值无效。`);
    }
    if (ids.has(row.id)) {
      throw new Error(`第 ${index + 1} 笔记录的 ID 重复。`);
    }
    ids.add(row.id);
    entries.push(row);
  }

  return {
    version: 1,
    exchangeRate: value.exchangeRate,
    entries,
  };
}

function decodeLedger(raw: string): Ledger {
  if (raw.length > MAX_JSON_LENGTH) {
    throw new Error('账本文件过大，无法安全读取。');
  }
  let decoded: unknown;
  try {
    decoded = JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('JSON 内容无法解析，请检查备份文件。');
  }
  return validateLedger(decoded);
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function readSnapshot(previous?: Snapshot): Snapshot {
  let raw: string | null;

  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return {
      status: 'unavailable',
      book: previous?.book ?? blankLedger(),
      raw: previous?.raw ?? null,
      detail: '无法访问本机存储。请检查应用的存储权限或浏览器隐私设置。',
    };
  }

  if (
    previous &&
    previous.status !== 'unavailable' &&
    previous.raw === raw
  ) {
    return previous;
  }

  if (raw === null) {
    return {
      status: 'ready',
      raw: null,
      book: blankLedger(),
      detail: '',
    };
  }

  try {
    return {
      status: 'ready',
      raw,
      book: decodeLedger(raw),
      detail: '',
    };
  } catch (error) {
    return {
      status: 'corrupt',
      raw,
      book: blankLedger(),
      detail: errorMessage(error, '账本数据损坏。'),
    };
  }
}

function createEntryId(entries: readonly LedgerEntry[]): string {
  const ids = new Set(entries.map((entry) => entry.id));
  let token: string;

  try {
    const values = new Uint32Array(4);
    window.crypto.getRandomValues(values);
    token = Array.from(values, (value) => value.toString(36)).join('-');
  } catch {
    token = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }

  const base = `tl-${token}`;
  let id = base;
  let suffix = 0;
  while (ids.has(id)) {
    suffix += 1;
    id = `${base}-${suffix}`;
  }
  return id;
}

function sameEntry(left: LedgerEntry, right: LedgerEntry): boolean {
  return ENTRY_FIELDS.every((field) => left[field] === right[field]);
}

function summarize(entries: readonly LedgerEntry[], season: Season): SeasonSummary {
  const selected: LedgerEntry[] = [];
  const daily = DAYS.map(() => 0);

  const byCategory: Record<Category, number> = {
    'rail-ferry': 0,
    'daily-hotel': 0,
    'private-onsen': 0,
    'food-sweets': 0,
    'tickets-misc': 0,
    'shopping-anime': 0,
  };

  const byPayment: Record<Payment, number> = {
    cash: 0,
    'suica-icoca': 0,
    'credit-card': 0,
  };

  let total = 0;

  for (const entry of entries) {
    if (entry.season !== season) continue;
    selected.push(entry);
    total += entry.amountJpy;
    byCategory[entry.category] += entry.amountJpy;
    byPayment[entry.payment] += entry.amountJpy;

    const index = entry.day - 1;
    daily[index] = (daily[index] ?? 0) + entry.amountJpy;
  }

  const peak = Math.max(...daily);

  return {
    entries: selected,
    total,
    daily,
    byCategory,
    byPayment,
    peak,
    peakDay: daily.indexOf(peak) + 1,
  };
}

function buildComparison(
  summary: SeasonSummary,
  breakdown: TripLedgerModalProps['plannedBreakdown'],
): ComparisonRow[] {
  const plans = new Map<string, { label: string; amount: number }>();

  for (const item of breakdown ?? []) {
    if (!item || typeof item.category !== 'string') continue;
    const id = item.category.trim();
    const amount = budgetAmount(item.amountJpy);
    if (!id || amount === null) continue;

    const old = plans.get(id);
    const label =
      typeof item.label === 'string' && item.label.trim()
        ? item.label.trim()
        : id;
    const combined = (old?.amount ?? 0) + amount;

    if (budgetAmount(combined) === null) continue;
    plans.set(id, { label: old?.label ?? label, amount: combined });
  }

  const rows: ComparisonRow[] = CATEGORY_IDS.map((id) => {
    const plan = plans.get(id);
    const category = CATEGORIES[id];

    return {
      id,
      label: category.label,
      planLabel:
        plan && plan.label !== category.label && plan.label !== id
          ? plan.label
          : '',
      planned: plan?.amount ?? null,
      actual: summary.byCategory[id],
      color: category.color,
    };
  });

  plans.forEach((plan, id) => {
    if (isCategory(id)) return;
    rows.push({
      id,
      label: plan.label,
      planLabel: '',
      planned: plan.amount,
      actual: null,
      color: 'var(--stl-accent)',
    });
  });

  return rows;
}

function csvCell(value: string | number): string {
  let text = String(value);

  if (
    typeof value === 'string' &&
    /^[\s\u200B-\u200F\uFEFF]*[=+\-@＝＋－＠]/u.test(text)
  ) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

function makeCsv(book: Ledger): string {
  const rows: (string | number)[][] = [
    [
      '记录 ID',
      '季节',
      '行程日',
      '消费分类',
      '支付方式',
      '金额 (JPY)',
      '汇率 (CNY/JPY)',
      '折合金额 (CNY)',
      '备注',
      '创建时间 (UTC)',
      '更新时间 (UTC)',
    ],
  ];

  const ordered = [...book.entries].sort((a, b) => {
    if (a.season !== b.season) return a.season === 'winter' ? -1 : 1;
    return a.day - b.day || a.createdAt - b.createdAt;
  });

  for (const entry of ordered) {
    rows.push([
      entry.id,
      SEASON_NAMES[entry.season],
      entry.day,
      CATEGORIES[entry.category].label,
      PAYMENTS[entry.payment],
      entry.amountJpy,
      book.exchangeRate,
      convertCny(entry.amountJpy, book.exchangeRate).toFixed(2),
      entry.note,
      new Date(entry.createdAt).toISOString(),
      new Date(entry.updatedAt).toISOString(),
    ]);
  }

  return `\uFEFF${rows
    .map((row) => row.map(csvCell).join(','))
    .join('\r\n')}\r\n`;
}

function fileDate(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    '-',
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');
}

function downloadText(
  contents: string,
  filename: string,
  mime: string,
): boolean {
  let url: string | null = null;
  let link: HTMLAnchorElement | null = null;

  try {
    link = document.createElement('a');
    if (!('download' in link)) return false;

    const blob = new Blob([contents], { type: mime });
    url = URL.createObjectURL(blob);

    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    return true;
  } catch {
    return false;
  } finally {
    link?.remove();
    if (url !== null) {
      const objectUrl = url;
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15_000);
    }
  }
}

function useLocalLedger(notify: Notify) {
  const [snapshot, setSnapshot] = React.useState<Snapshot>(() => readSnapshot());
  const latest = React.useRef(snapshot);
  const [revision, setRevision] = React.useState(0);

  const reload = React.useCallback(
    (manual = false) => {
      const previous = latest.current;
      const next = readSnapshot(previous);

      if (
        !manual &&
        next.status === previous.status &&
        next.raw === previous.raw
      ) {
        return;
      }

      latest.current = next;
      setSnapshot(next);
      setRevision((value) => value + 1);

      if (next.status === 'ready') {
        notify(manual ? '已重新读取本机账本。' : '已同步其他页面的账本更新。');
      } else {
        notify(next.detail, true);
      }
    },
    [notify],
  );

  React.useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) reload();
    };

    const onResume = () => reload();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') reload();
    };

    reload();
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', onResume);
    window.addEventListener('pageshow', onResume);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onResume);
      window.removeEventListener('pageshow', onResume);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [reload]);

  const commit = React.useCallback<Commit>(
    (book, allowRecovery = false) => {
      if (latest.current !== snapshot) {
        notify('账本刚刚更新，请核对当前内容后再保存。', true);
        return false;
      }

      if (
        snapshot.status === 'unavailable' ||
        (snapshot.status === 'corrupt' && !allowRecovery)
      ) {
        notify('本机账本尚未恢复，当前内容没有写入。', true);
        return false;
      }

      let serialized: string;
      let validated: Ledger;

      try {
        if (
          book.entries === snapshot.book.entries &&
          book.version === 1 &&
          isRate(book.exchangeRate)
        ) {
          validated = book;
        } else {
          validated = validateLedger(book);
        }

        serialized = JSON.stringify(validated);

        if (serialized.length > MAX_JSON_LENGTH) {
          throw new Error('账本容量已满，请先导出备份并整理历史记录。');
        }
      } catch (error) {
        notify(errorMessage(error, '账本校验失败，未写入数据。'), true);
        return false;
      }

      try {
        const storage = window.localStorage;
        const currentRaw = storage.getItem(STORAGE_KEY);

        if (currentRaw !== snapshot.raw) {
          reload(true);
          notify('检测到其他页面的修改，已重新读取。请核对后重试。', true);
          return false;
        }

        storage.setItem(STORAGE_KEY, serialized);
      } catch {
        notify('本机存储写入失败。请检查剩余空间和存储权限，当前操作尚未保存。', true);
        return false;
      }

      const next: Snapshot = {
        status: 'ready',
        raw: serialized,
        book: validated,
        detail: '',
      };

      latest.current = next;
      setSnapshot(next);
      return true;
    },
    [notify, reload, snapshot],
  );

  return { snapshot, commit, reload, revision };
}

function useModalBehavior(onRequestClose: () => void) {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const bodyOverflow = document.body.style.overflow;
    const rootOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    try {
      if (typeof dialog.showModal === 'function' && !dialog.open) {
        dialog.showModal();
      }
    } catch {
      dialog.setAttribute('open', '');
    }

    if (!dialog.hasAttribute('open')) dialog.setAttribute('open', '');

    const viewport = window.visualViewport;

    const syncViewport = () => {
      if (viewport && Math.abs(viewport.scale - 1) < 0.02) {
        dialog.style.setProperty('--stl-vh', `${Math.round(viewport.height)}px`);
        dialog.style.setProperty('--stl-top', `${Math.round(viewport.offsetTop)}px`);
      } else {
        dialog.style.removeProperty('--stl-vh');
        dialog.style.removeProperty('--stl-top');
      }
    };

    syncViewport();
    viewport?.addEventListener('resize', syncViewport);
    viewport?.addEventListener('scroll', syncViewport);

    closeRef.current?.focus({ preventScroll: true });

    return () => {
      viewport?.removeEventListener('resize', syncViewport);
      viewport?.removeEventListener('scroll', syncViewport);

      if (dialog.open && typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }

      if (document.body.style.overflow === 'hidden') {
        document.body.style.overflow = bodyOverflow;
      }
      if (document.documentElement.style.overflow === 'hidden') {
        document.documentElement.style.overflow = rootOverflow;
      }

      if (previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const dialog = dialogRef.current;
      if (!dialog || event.defaultPrevented || event.isComposing) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onRequestClose();
        return;
      }

      if (event.key !== 'Tab') return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), a[href], summary, [tabindex="0"]',
        ),
      ).filter(
        (element) =>
          !element.hidden &&
          element.getClientRects().length > 0 &&
          element.getAttribute('aria-hidden') !== 'true',
      );

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;

      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (active === last || !dialog.contains(active))
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onRequestClose]);

  return { dialogRef, closeRef };
}

function Money({
  amount,
  rate,
  prominent = false,
}: {
  amount: number;
  rate: number;
  prominent?: boolean;
}) {
  return (
    <span className={`stl-money${prominent ? ' stl-money-large' : ''}`}>
      <strong>{jpy(amount)}</strong>
      <small>≈ {cny(amount, rate)}</small>
    </span>
  );
}

function RateControl({
  rate,
  savedRate,
  disabled,
  onPreview,
  onApply,
}: {
  rate: number;
  savedRate: number;
  disabled: boolean;
  onPreview: (rate: number) => void;
  onApply: (rate: number) => boolean;
}) {
  const [text, setText] = React.useState<string | null>(null);
  const dragging = React.useRef(false);
  const inputId = React.useId();
  const helpId = React.useId();

  const invalid = text !== null && parseRate(text) === null;

  const finishDrag = (event: React.SyntheticEvent<HTMLInputElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    onApply(Number(event.currentTarget.value));
  };

  return (
    <div className="stl-rate-wrap">
      <div className="stl-rate">
        <label htmlFor={inputId}>1 JPY =</label>
        <input
          id={inputId}
          className="stl-rate-number"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          value={text ?? String(rate)}
          aria-label="日元兑人民币汇率"
          aria-invalid={invalid}
          aria-describedby={invalid ? helpId : undefined}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            const value = event.currentTarget.value;
            setText(value);
            const next = parseRate(value);
            if (next !== null && !onApply(next)) setText(null);
          }}
          onBlur={() => setText(null)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
        />
        <span>CNY</span>
        <input
          type="range"
          min={MIN_RATE}
          max={Math.max(0.1, savedRate)}
          step={0.000001}
          value={rate}
          disabled={disabled}
          aria-label="调整日元兑人民币汇率"
          aria-valuetext={`1 日元折合 ${rate} 元人民币`}
          onPointerDown={() => {
            dragging.current = true;
            setText(null);
          }}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onLostPointerCapture={finishDrag}
          onBlur={finishDrag}
          onChange={(event) => {
            const next = Number(event.currentTarget.value);
            if (!isRate(next)) return;
            if (dragging.current) {
              onPreview(next);
            } else {
              onApply(next);
            }
          }}
        />
        <button
          type="button"
          className="stl-icon-button"
          aria-label="恢复默认汇率 0.048"
          title="恢复默认汇率 0.048"
          disabled={disabled}
          onClick={() => {
            setText(null);
            dragging.current = false;
            onApply(DEFAULT_RATE);
          }}
        >
          <Icon name="reset" size={18} />
        </button>
      </div>
      {invalid && (
        <div id={helpId} className="stl-rate-error" role="alert">
          汇率范围为 0.000001 至 1，最多 6 位小数。当前按 {savedRate} 换算。
        </div>
      )}
    </div>
  );
}

function EntryForm({
  draft,
  editing,
  dayTotal,
  rate,
  disabled,
  onChange,
  onSave,
  onCancelEdit,
}: {
  draft: Draft;
  editing: boolean;
  dayTotal: number;
  rate: number;
  disabled: boolean;
  onChange: (patch: Partial<Draft>) => void;
  onSave: (amount: number, note: string) => boolean;
  onCancelEdit: () => void;
}) {
  const amountRef = React.useRef<HTMLInputElement>(null);
  const noteRef = React.useRef<HTMLInputElement>(null);
  const [attempted, setAttempted] = React.useState(false);
  const amountId = React.useId();
  const amountErrorId = React.useId();
  const noteId = React.useId();

  const amount = parseAmount(draft.amount);
  const invalidAmount = amount === null && (attempted || draft.amount.trim() !== '');
  const validNote = isNote(draft.note);
  const baseAmount =
    amount ?? (/^0*$/.test(draft.amount.trim().normalize('NFKC')) ? 0 : null);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disabled) return;

    setAttempted(true);

    if (amount === null) {
      amountRef.current?.focus();
      return;
    }

    if (!validNote) {
      noteRef.current?.focus();
      return;
    }

    if (onSave(amount, draft.note.trim())) {
      setAttempted(false);
      amountRef.current?.blur();
      noteRef.current?.blur();
    }
  };

  return (
    <form
      className="stl-card stl-form"
      onSubmit={submit}
      noValidate
      autoComplete="off"
    >
      <div className="stl-day-row">
        <div>
          <h3>{editing ? '编辑支出' : '记一笔'}</h3>
          <small className="stl-muted">本日已花 {jpy(dayTotal)}</small>
        </div>
        <div className="stl-day-stepper">
          <button
            type="button"
            className="stl-icon-button"
            aria-label="前一天"
            disabled={draft.day <= 1}
            onClick={() => onChange({ day: draft.day - 1 })}
          >
            <Icon name="previous" size={17} />
          </button>
          <select
            aria-label="选择行程日"
            value={draft.day}
            onChange={(event) =>
              onChange({ day: safeDay(Number(event.currentTarget.value)) })
            }
          >
            {DAYS.map((day) => (
              <option value={day} key={day}>
                第 {day} 天
              </option>
            ))}
          </select>
          <button
            type="button"
            className="stl-icon-button"
            aria-label="后一天"
            disabled={draft.day >= 30}
            onClick={() => onChange({ day: draft.day + 1 })}
          >
            <Icon name="next" size={17} />
          </button>
        </div>
      </div>

      <div className={`stl-amount-box${invalidAmount ? ' stl-invalid' : ''}`}>
        <div className="stl-amount-caption">
          <label htmlFor={amountId}>金额 · JPY</label>
          <span aria-live="polite">
            ≈ {cny(amount ?? 0, rate)}
          </span>
        </div>
        <div className="stl-amount-line">
          <span aria-hidden="true">¥</span>
          <div className="stl-amount-input">
            {draft.amount === '' && (
              <span className="stl-zero" aria-hidden="true">
                0
              </span>
            )}
            <input
              ref={amountRef}
              id={amountId}
              type="text"
              inputMode="numeric"
              enterKeyHint="done"
              value={draft.amount}
              aria-label="支出金额，单位日元"
              aria-invalid={invalidAmount}
              aria-describedby={invalidAmount ? amountErrorId : undefined}
              onChange={(event) => {
                setAttempted(false);
                onChange({ amount: event.currentTarget.value });
              }}
            />
          </div>
          <button
            type="button"
            className="stl-icon-button"
            aria-label="清空金额"
            disabled={draft.amount === ''}
            onClick={() => {
              setAttempted(false);
              onChange({ amount: '' });
              amountRef.current?.focus();
            }}
          >
            <Icon name="clear" />
          </button>
        </div>
      </div>

      {invalidAmount && (
        <p className="stl-error" id={amountErrorId} role="alert">
          请输入 1 至 {JPY_FORMAT.format(MAX_AMOUNT)} 之间的整数日元。
        </p>
      )}

      <div className="stl-quick-amounts" role="group" aria-label="快速增加金额">
        {[100, 500, 1000, 5000].map((increment) => (
          <button
            key={increment}
            type="button"
            disabled={baseAmount === null || baseAmount + increment > MAX_AMOUNT}
            onClick={() => {
              if (baseAmount === null) return;
              setAttempted(false);
              onChange({ amount: String(baseAmount + increment) });
            }}
          >
            +{JPY_FORMAT.format(increment)}
          </button>
        ))}
      </div>

      <fieldset>
        <legend>消费分类</legend>
        <div className="stl-category-grid">
          {CATEGORY_IDS.map((id) => (
            <button
              type="button"
              key={id}
              className="stl-category-button"
              aria-pressed={draft.category === id}
              onClick={() => onChange({ category: id })}
            >
              <span style={{ color: CATEGORIES[id].color }}>
                <Icon name={id} size={22} />
              </span>
              <span>{CATEGORIES[id].label}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>支付方式</legend>
        <div className="stl-payment-grid">
          {PAYMENT_IDS.map((id) => (
            <button
              type="button"
              key={id}
              aria-pressed={draft.payment === id}
              onClick={() => onChange({ payment: id })}
            >
              {PAYMENTS[id]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="stl-note-row">
        <label htmlFor={noteId}>
          备注
          <small>选填</small>
        </label>
        <input
          ref={noteRef}
          type="text"
          id={noteId}
          value={draft.note}
          maxLength={MAX_NOTE_LENGTH}
          enterKeyHint="done"
          aria-invalid={!validNote}
          onChange={(event) => onChange({ note: event.currentTarget.value })}
        />
      </div>

      {!validNote && (
        <p className="stl-error" role="alert">
          备注限 {MAX_NOTE_LENGTH} 个字符，请使用单行文本。
        </p>
      )}

      <div className="stl-form-actions">
        {editing && (
          <button type="button" onClick={onCancelEdit}>
            取消编辑
          </button>
        )}
        <button
          type="submit"
          className="stl-primary stl-save"
          disabled={disabled}
        >
          <Icon name="check" />
          {editing ? '保存修改' : '确认入账'}
        </button>
      </div>
    </form>
  );
}

function HistoryPanel({
  summary,
  season,
  filter,
  rate,
  disabled,
  editingId,
  onFilter,
  onEdit,
  onDelete,
  onAdd,
}: {
  summary: SeasonSummary;
  season: Season;
  filter: HistoryFilter;
  rate: number;
  disabled: boolean;
  editingId: string | null;
  onFilter: (filter: HistoryFilter) => void;
  onEdit: (entry: LedgerEntry) => void;
  onDelete: (entry: LedgerEntry) => boolean;
  onAdd: () => void;
}) {
  const [visibleCount, setVisibleCount] = React.useState(PAGE_SIZE);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const rows = React.useMemo(
    () =>
      summary.entries
        .filter(
          (entry) =>
            (filter.day === 0 || entry.day === filter.day) &&
            (!filter.category || entry.category === filter.category),
        )
        .sort(
          (a, b) =>
            b.day - a.day ||
            b.createdAt - a.createdAt ||
            b.id.localeCompare(a.id),
        ),
    [filter.category, filter.day, summary.entries],
  );

  const total = React.useMemo(
    () => rows.reduce((sum, entry) => sum + entry.amountJpy, 0),
    [rows],
  );

  const changeFilter = (next: HistoryFilter) => {
    setVisibleCount(PAGE_SIZE);
    setDeletingId(null);
    onFilter(next);
  };

  return (
    <section className="stl-card stl-history" aria-label="消费流水">
      <div className="stl-section-head">
        <div>
          <h3>{SEASON_NAMES[season]}流水</h3>
          <small className="stl-muted">当前筛选共 {rows.length} 笔</small>
        </div>
        <Money amount={total} rate={rate} />
      </div>

      <div className="stl-filter-grid">
        <select
          aria-label="筛选行程日"
          value={filter.day}
          onChange={(event) =>
            changeFilter({ ...filter, day: Number(event.currentTarget.value) })
          }
        >
          <option value={0}>全部 30 天</option>
          {DAYS.map((day) => (
            <option key={day} value={day}>
              第 {day} 天
            </option>
          ))}
        </select>
        <select
          aria-label="筛选消费分类"
          value={filter.category}
          onChange={(event) => {
            const value = event.currentTarget.value;
            changeFilter({ ...filter, category: isCategory(value) ? value : '' });
          }}
        >
          <option value="">全部分类</option>
          {CATEGORY_IDS.map((id) => (
            <option key={id} value={id}>
              {CATEGORIES[id].label}
            </option>
          ))}
        </select>
      </div>

      {rows.length === 0 ? (
        <div className="stl-empty">
          <Icon name="history" size={36} />
          <strong>
            {summary.entries.length === 0
              ? '这一季还没有支出'
              : '当前筛选没有记录'}
          </strong>
          {summary.entries.length > 0 ? (
            <button
              type="button"
              onClick={() => changeFilter({ day: 0, category: '' })}
            >
              查看全部流水
            </button>
          ) : (
            <button type="button" className="stl-primary" onClick={onAdd}>
              记第一笔
            </button>
          )}
        </div>
      ) : (
        <ul className="stl-records">
          {rows.slice(0, visibleCount).map((entry) => {
            const category = CATEGORIES[entry.category];
            const deleting = deletingId === entry.id;
            const editing = editingId === entry.id;

            return (
              <li key={entry.id} className="stl-record">
                <div className="stl-record-top">
                  <span
                    className="stl-record-icon"
                    style={{ color: category.color }}
                  >
                    <Icon name={entry.category} size={23} />
                  </span>
                  <div className="stl-record-text">
                    <strong>{entry.note || category.label}</strong>
                    <small>
                      第 {entry.day} 天 · {PAYMENTS[entry.payment]}
                    </small>
                  </div>
                  <Money amount={entry.amountJpy} rate={rate} />
                </div>

                <div className="stl-record-actions">
                  <span className="stl-record-tag">
                    <span
                      className="stl-dot"
                      style={{ backgroundColor: category.color }}
                    />
                    {category.label}
                    {editing && <span className="stl-editing">编辑中</span>}
                  </span>

                  <button
                    type="button"
                    className="stl-icon-button"
                    aria-label={`编辑第 ${entry.day} 天的${category.label}，${jpy(entry.amountJpy)}`}
                    title="编辑"
                    disabled={disabled}
                    onClick={() => {
                      setDeletingId(null);
                      onEdit(entry);
                    }}
                  >
                    <Icon name="edit" size={18} />
                  </button>
                  <button
                    type="button"
                    className="stl-icon-button stl-danger-text"
                    aria-label={`删除第 ${entry.day} 天的${category.label}，${jpy(entry.amountJpy)}`}
                    title="删除"
                    disabled={disabled}
                    aria-expanded={deleting}
                    onClick={() => setDeletingId(deleting ? null : entry.id)}
                  >
                    <Icon name="trash" size={18} />
                  </button>
                </div>

                {deleting && (
                  <div className="stl-confirm" role="alert">
                    <p>删除这笔 {jpy(entry.amountJpy)} 的支出？</p>
                    <div className="stl-two-buttons">
                      <button type="button" onClick={() => setDeletingId(null)}>
                        取消
                      </button>
                      <button
                        type="button"
                        className="stl-danger-button"
                        disabled={disabled}
                        onClick={() => {
                          if (onDelete(entry)) setDeletingId(null);
                        }}
                      >
                        确认删除
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {visibleCount < rows.length && (
        <button
          type="button"
          className="stl-full-button"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
        >
          继续查看 · 还有 {rows.length - visibleCount} 笔
        </button>
      )}
    </section>
  );
}

function BudgetSummary({
  summary,
  season,
  planSeason,
  plannedTotal,
  rate,
}: {
  summary: SeasonSummary;
  season: Season;
  planSeason: Season;
  plannedTotal: number;
  rate: number;
}) {
  const planned = budgetAmount(plannedTotal);
  const spent = summary.total;
  const hasRatio = planned !== null && planned > 0;
  const ratio = hasRatio ? (spent / planned) * 100 : 0;
  const over = planned !== null && spent > planned;
  const warning = planned !== null && spent > planned * 0.85 && !over;
  const fill = hasRatio ? Math.min(ratio, 100) : over ? 100 : 0;

  const tone = over ? 'over' : warning ? 'warning' : 'normal';

  const status = over
    ? '已超预算'
    : planned === null
      ? '预算未设置'
      : planned === 0
        ? '预算为零'
        : spent === planned
          ? '预算已用完'
          : warning
            ? '已超过 85%'
            : '预算内';

  const progressText = hasRatio
    ? percentLabel(ratio)
    : planned === 0
      ? over
        ? '超支'
        : '0 JPY'
      : '—';

  const progressDescription =
    planned === null
      ? `本季已花 ${jpy(spent)}，尚无可用总预算`
      : `已花 ${jpy(spent)}，计划 ${jpy(planned)}，${status}，${progressText}`;

  return (
    <section
      className="stl-card stl-budget-summary"
      data-tone={tone}
      aria-label="全季预算进度"
    >
      <div className="stl-section-head">
        <div>
          <h3>{SEASON_NAMES[season]}实耗</h3>
          <small className="stl-muted">
            30 天 · {summary.entries.length} 笔支出
          </small>
        </div>
        <span className="stl-budget-badge">{status}</span>
      </div>

      <div className="stl-spent-line">
        <Money amount={spent} rate={rate} prominent />
        <strong className="stl-progress-number">{progressText}</strong>
      </div>

      <svg
        className="stl-progress-svg"
        viewBox="0 0 320 14"
        preserveAspectRatio="none"
        role="progressbar"
        aria-label="全季预算使用进度"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={planned === null ? undefined : Number(fill.toFixed(2))}
        aria-valuetext={progressDescription}
      >
        <rect x={0} y={2} width={320} height={10} rx={5} fill="var(--stl-track)" />
        {fill > 0 && (
          <rect
            x={0}
            y={2}
            width={fill * 3.2}
            height={10}
            rx={Math.min(5, fill * 1.6)}
            fill="var(--stl-progress)"
          />
        )}
        {hasRatio && (
          <line
            x1={272}
            x2={272}
            y1={0}
            y2={14}
            stroke="var(--stl-ink)"
            strokeOpacity={0.45}
            strokeWidth={1.5}
          />
        )}
      </svg>

      <div className="stl-budget-numbers">
        <div>
          <span>全季计划</span>
          {planned === null ? (
            <strong>未设置</strong>
          ) : (
            <Money amount={planned} rate={rate} />
          )}
        </div>
        <div className={over ? 'stl-danger-text' : ''}>
          <span>{over ? '超支金额' : '剩余预算'}</span>
          {planned === null ? (
            <strong>—</strong>
          ) : (
            <Money amount={Math.abs(planned - spent)} rate={rate} />
          )}
        </div>
      </div>

      <div className="stl-budget-basis">
        <Icon name="info" size={16} />
        <div>
          <strong>1 人单人巡礼・整间房全包口径</strong>
          {season !== planSeason && (
            <p>
              当前以{SEASON_NAMES[planSeason]}计划对照
              {SEASON_NAMES[season]}实耗。
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function SpendingDonut({
  summary,
  rate,
}: {
  summary: SeasonSummary;
  rate: number;
}) {
  let offset = 0;

  const slices = CATEGORY_IDS.map((id) => {
    const amount = summary.byCategory[id];
    const share = summary.total > 0 ? (amount / summary.total) * 100 : 0;
    const start = offset;
    offset += share;
    return { id, amount, share, start };
  });

  const description = slices
    .map(
      ({ id, amount, share }) =>
        `${CATEGORIES[id].label} ${jpy(amount)}，占 ${percentLabel(share)}`,
    )
    .join('；');

  return (
    <section className="stl-card stl-graph">
      <div className="stl-section-head">
        <h3>消费组成</h3>
        <small className="stl-muted">实际支出占比</small>
      </div>

      <div className="stl-donut-layout">
        <svg
          className="stl-donut"
          viewBox="0 0 128 128"
          role="img"
          aria-label={description}
        >
          <circle
            cx={64}
            cy={64}
            r={51}
            fill="none"
            stroke="var(--stl-track)"
            strokeWidth={15}
          />
          <g transform="rotate(-90 64 64)" fill="none">
            {slices.map(({ id, amount, share, start }) =>
              share > 0 ? (
                <circle
                  key={id}
                  cx={64}
                  cy={64}
                  r={51}
                  pathLength={100}
                  stroke={CATEGORIES[id].color}
                  strokeWidth={15}
                  strokeDasharray={`${share} ${Math.max(0, 100 - share)}`}
                  strokeDashoffset={-start}
                  strokeLinecap="butt"
                >
                  <title>
                    {CATEGORIES[id].label} · {jpy(amount)} · {cny(amount, rate)} ·{' '}
                    {percentLabel(share)}
                  </title>
                </circle>
              ) : null,
            )}
          </g>
          <text
            x={64}
            y={63}
            fontSize={summary.entries.length > 999 ? 19 : 24}
            fontWeight={750}
            textAnchor="middle"
            fill="var(--stl-ink)"
          >
            {summary.entries.length}
          </text>
          <text
            x={64}
            y={81}
            fontSize={11}
            textAnchor="middle"
            fill="var(--stl-muted)"
          >
            笔支出
          </text>
        </svg>

        <ul className="stl-donut-legend">
          {slices.map(({ id, amount, share }) => (
            <li key={id} title={`${jpy(amount)} · ${cny(amount, rate)}`}>
              <span
                className="stl-dot"
                style={{ backgroundColor: CATEGORIES[id].color }}
              />
              <span>{CATEGORIES[id].label}</span>
              <strong>{percentLabel(share)}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function DailyTrend({
  summary,
  selectedDay,
  rate,
  onInspectDay,
}: {
  summary: SeasonSummary;
  selectedDay: number;
  rate: number;
  onInspectDay: (day: number) => void;
}) {
  const [cursor, setCursor] = React.useState<number | null>(null);
  const focusDay = cursor ?? (summary.peak > 0 ? summary.peakDay : selectedDay);
  const focusAmount = summary.daily[focusDay - 1] ?? 0;
  const maximum = Math.max(1, summary.peak);

  const x = (day: number) => 12 + ((day - 1) * 296) / 29;
  const y = (amount: number) => 86 - (amount / maximum) * 69;

  const points = DAYS.map(
    (day) => `${x(day).toFixed(2)},${y(summary.daily[day - 1] ?? 0).toFixed(2)}`,
  ).join(' ');

  const peakCount = summary.peak > 0
    ? summary.daily.filter((value) => value === summary.peak).length
    : 0;

  const description = DAYS.map(
    (day) => `第 ${day} 天 ${jpy(summary.daily[day - 1] ?? 0)}`,
  ).join('，');

  return (
    <section className="stl-card stl-graph">
      <div className="stl-section-head">
        <div>
          <h3>30 天支出趋势</h3>
          <small className="stl-muted">
            {summary.peak > 0
              ? `峰值在第 ${summary.peakDay} 天${peakCount > 1 ? `等 ${peakCount} 天` : ''}`
              : '尚无支出'}
          </small>
        </div>
        <Money amount={summary.peak} rate={rate} />
      </div>

      <svg
        className="stl-trend"
        viewBox="0 0 320 110"
        role="img"
        aria-label={description}
      >
        {[17, 51.5, 86].map((lineY) => (
          <line
            key={lineY}
            x1={12}
            x2={308}
            y1={lineY}
            y2={lineY}
            stroke="var(--stl-line)"
            strokeDasharray={lineY === 86 ? undefined : '3 4'}
          />
        ))}

        <polygon
          points={`12,86 ${points} 308,86`}
          fill="var(--stl-accent)"
          fillOpacity={0.12}
        />

        <polyline
          points={points}
          fill="none"
          stroke="var(--stl-accent)"
          strokeWidth={2.5}
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <line
          x1={x(focusDay)}
          x2={x(focusDay)}
          y1={8}
          y2={86}
          stroke="var(--stl-muted)"
          strokeWidth={1}
          strokeDasharray="3 3"
        />

        {DAYS.map((day) => {
          const amount = summary.daily[day - 1] ?? 0;
          const peak = amount === summary.peak && amount > 0;
          const selected = day === focusDay;

          return (
            <circle
              key={day}
              cx={x(day)}
              cy={y(amount)}
              r={selected ? 4.5 : peak ? 3.6 : amount > 0 ? 2.2 : 1.3}
              fill={
                peak
                  ? 'var(--stl-gold)'
                  : selected
                    ? 'var(--stl-accent)'
                    : 'var(--stl-paper)'
              }
              stroke={peak ? 'var(--stl-gold)' : 'var(--stl-accent)'}
              strokeWidth={selected ? 2 : 1.3}
            >
              <title>
                第 {day} 天 · {jpy(amount)} · {cny(amount, rate)}
              </title>
            </circle>
          );
        })}

        {[1, 5, 10, 15, 20, 25, 30].map((day) => (
          <text
            key={day}
            x={x(day)}
            y={104}
            textAnchor="middle"
            fontSize={10.5}
            fill="var(--stl-muted)"
          >
            {day}
          </text>
        ))}
      </svg>

      <input
        className="stl-trend-range"
        type="range"
        min={1}
        max={30}
        step={1}
        value={focusDay}
        aria-label="逐日查看支出"
        aria-valuetext={`第 ${focusDay} 天，${jpy(focusAmount)}`}
        onChange={(event) => setCursor(Number(event.currentTarget.value))}
      />

      <div className="stl-trend-detail">
        <div>
          <strong>第 {focusDay} 天</strong>
          <Money amount={focusAmount} rate={rate} />
        </div>
        <button type="button" onClick={() => onInspectDay(focusDay)}>
          当日流水
          <Icon name="next" size={16} />
        </button>
      </div>
    </section>
  );
}

function CategoryComparison({
  summary,
  breakdown,
  rate,
}: {
  summary: SeasonSummary;
  breakdown: TripLedgerModalProps['plannedBreakdown'];
  rate: number;
}) {
  const rows = React.useMemo(
    () => buildComparison(summary, breakdown),
    [summary, breakdown],
  );

  const maximum = rows.reduce(
    (max, row) => Math.max(max, row.planned ?? 0, row.actual ?? 0),
    1,
  );

  const hasPlans = rows.some((row) => row.planned !== null);

  return (
    <section className="stl-card stl-comparison">
      <div className="stl-section-head">
        <h3>分类预算对比</h3>
        <div className="stl-bar-key" aria-label="图例">
          <span>
            <i className="stl-plan-swatch" />
            计划
          </span>
          <span>
            <i className="stl-actual-swatch" />
            实耗
          </span>
        </div>
      </div>
      <p className="stl-muted stl-caption">
        {hasPlans
          ? '各分类使用同一金额刻度，未单列预算的支出计入全季实耗。'
          : '当前仅有总预算，以下展示各分类的实际支出。'}
      </p>

      <div className="stl-comparison-list">
        {rows.map((row) => {
          const actual = row.actual;
          const planned = row.planned;
          const difference =
            actual !== null && planned !== null ? actual - planned : null;
          const over = difference !== null && difference > 0;

          const planText = planned === null ? '未单列' : jpy(planned);
          const actualText = actual === null ? '无对应分类' : jpy(actual);

          return (
            <div className="stl-comparison-row" key={row.id}>
              <div className="stl-comparison-title">
                <div>
                  <strong>{row.label}</strong>
                  {row.planLabel && (
                    <small className="stl-muted">{row.planLabel}</small>
                  )}
                </div>
                {difference !== null && (
                  <span className={over ? 'stl-danger-text' : 'stl-muted'}>
                    {difference > 0
                      ? `超出 ${jpy(difference)}`
                      : difference < 0
                        ? `剩余 ${jpy(-difference)}`
                        : '正好持平'}
                  </span>
                )}
              </div>

              <svg
                className="stl-bars"
                viewBox="0 0 300 24"
                preserveAspectRatio="none"
                role="img"
                aria-label={`${row.label}，计划 ${planText}，实耗 ${actualText}`}
              >
                <rect
                  x={0}
                  y={1}
                  width={300}
                  height={8}
                  rx={4}
                  fill="var(--stl-track)"
                />
                <rect
                  x={0}
                  y={14}
                  width={300}
                  height={8}
                  rx={4}
                  fill="var(--stl-track)"
                />
                {planned !== null && planned > 0 && (
                  <rect
                    x={0}
                    y={1}
                    width={(planned / maximum) * 300}
                    height={8}
                    rx={Math.min(4, (planned / maximum) * 150)}
                    fill="var(--stl-plan)"
                  />
                )}
                {actual !== null && actual > 0 && (
                  <rect
                    x={0}
                    y={14}
                    width={(actual / maximum) * 300}
                    height={8}
                    rx={Math.min(4, (actual / maximum) * 150)}
                    fill={over ? 'var(--stl-red)' : row.color}
                  />
                )}
              </svg>

              <div className="stl-bar-values">
                <div>
                  <span>计划</span>
                  {planned === null ? (
                    <strong>{planText}</strong>
                  ) : (
                    <Money amount={planned} rate={rate} />
                  )}
                </div>
                <div>
                  <span>实耗</span>
                  {actual === null ? (
                    <strong>{actualText}</strong>
                  ) : (
                    <Money amount={actual} rate={rate} />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function PaymentSummary({
  summary,
  rate,
}: {
  summary: SeasonSummary;
  rate: number;
}) {
  return (
    <section className="stl-card">
      <div className="stl-section-head">
        <h3>支付方式汇总</h3>
        <Icon name="wallet" />
      </div>
      <dl className="stl-payment-summary">
        {PAYMENT_IDS.map((id) => (
          <div key={id}>
            <dt>{PAYMENTS[id]}</dt>
            <dd>
              <Money amount={summary.byPayment[id]} rate={rate} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function BookFigures({ book }: { book: Ledger }) {
  const figures = React.useMemo(
    () =>
      SEASONS.map((season) => {
        let amount = 0;
        let count = 0;
        for (const entry of book.entries) {
          if (entry.season !== season) continue;
          count += 1;
          amount += entry.amountJpy;
        }
        return { season, amount, count };
      }),
    [book.entries],
  );

  return (
    <div className="stl-book-figures">
      {figures.map(({ season, amount, count }) => (
        <div key={season}>
          <span>
            <Icon name={season} size={16} />
            {SEASON_NAMES[season]} · {count} 笔
          </span>
          <Money amount={amount} rate={book.exchangeRate} />
        </div>
      ))}
    </div>
  );
}

function BackupPanel({
  snapshot,
  notify,
  onWrite,
}: {
  snapshot: Snapshot;
  notify: Notify;
  onWrite: (book: Ledger, replace: boolean) => boolean;
}) {
  const { book, status } = snapshot;
  const [incoming, setIncoming] = React.useState<{
    name: string;
    book: Ledger;
  } | null>(null);
  const [confirmation, setConfirmation] = React.useState<
    'replace' | 'reset' | null
  >(null);
  const [reading, setReading] = React.useState(false);
  const [manualText, setManualText] = React.useState('');
  const [manualOpen, setManualOpen] = React.useState(false);
  const [exportText, setExportText] = React.useState<string | null>(null);

  const fileInput = React.useRef<HTMLInputElement>(null);
  const readerRef = React.useRef<FileReader | null>(null);
  const exportRef = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(
    () => () => {
      const reader = readerRef.current;
      readerRef.current = null;
      if (reader?.readyState === FileReader.LOADING) reader.abort();
    },
    [],
  );

  const mergeInfo = React.useMemo(() => {
    if (!incoming) return { additions: [] as LedgerEntry[], conflicts: 0 };

    const local = new Map(book.entries.map((entry) => [entry.id, entry]));
    const additions: LedgerEntry[] = [];
    let conflicts = 0;

    for (const entry of incoming.book.entries) {
      const previous = local.get(entry.id);
      if (!previous) additions.push(entry);
      else if (!sameEntry(previous, entry)) conflicts += 1;
    }

    return { additions, conflicts };
  }, [book.entries, incoming]);

  const canExport =
    status === 'ready' ||
    (status === 'unavailable' && book.entries.length > 0);

  const sendFile = async (kind: 'csv' | 'json' | 'recovery') => {
    const suffix = fileDate();
    let text: string;
    let mime: string;
    let filename: string;

    if (kind === 'recovery') {
      if (snapshot.raw === null) return;
      text = snapshot.raw;
      mime = 'text/plain;charset=utf-8';
      filename = `seichi-trip-ledger-recovery-${suffix}.txt`;
    } else if (kind === 'csv') {
      text = makeCsv(book);
      mime = 'text/csv;charset=utf-8';
      filename = `seichi-trip-ledger-${suffix}.csv`;
    } else {
      text = JSON.stringify(book);
      mime = 'application/json;charset=utf-8';
      filename = `seichi-trip-ledger-v1-${suffix}.json`;
    }

    setExportText(null);

    if (isAndroidNativeApp()) {
      try {
        notify(await saveAndroidFile(filename, new Blob([text], { type: mime })));
      } catch (error) {
        setExportText(text);
        notify(error instanceof Error ? error.message : '未能保存文件，可在下方复制完整内容。', true);
      }
      return;
    }

    if (downloadText(text, filename, mime)) {
      notify(`已发起下载，文件名为 ${filename}`);
    } else {
      setExportText(text);
      notify('当前应用未能下载文件，可在下方选中并复制完整内容。', true);
    }
  };

  const review = (text: string, name: string) => {
    setIncoming(null);
    setConfirmation(null);

    try {
      const imported = decodeLedger(text);
      setIncoming({ name, book: imported });
      notify(`校验通过，共 ${imported.entries.length} 笔。请选择导入方式。`);
    } catch (error) {
      notify(errorMessage(error, '无法读取账本，原记录保持不变。'), true);
    }
  };

  const selectFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file || reading) return;

    setIncoming(null);
    setConfirmation(null);

    if (file.size < 1 || file.size > MAX_FILE_SIZE) {
      notify('备份文件为空或超过允许的文件大小。', true);
      return;
    }

    try {
      const reader = new FileReader();
      readerRef.current = reader;
      setReading(true);

      reader.onload = () => {
        if (readerRef.current !== reader) return;
        readerRef.current = null;
        setReading(false);

        if (typeof reader.result !== 'string') {
          notify('文件没有可读取的文本内容。', true);
          return;
        }

        review(reader.result, file.name);
      };

      reader.onerror = () => {
        if (readerRef.current !== reader) return;
        readerRef.current = null;
        setReading(false);
        notify('文件读取失败，请检查文件权限或改用文本导入。', true);
      };

      reader.onabort = () => {
        if (readerRef.current !== reader) return;
        readerRef.current = null;
        setReading(false);
      };

      reader.readAsText(file, 'UTF-8');
    } catch {
      readerRef.current = null;
      setReading(false);
      notify('当前应用无法读取文件，可改用文本导入。', true);
    }
  };

  const finishImport = (next: Ledger, replace: boolean) => {
    if (!onWrite(next, replace)) return;

    setIncoming(null);
    setConfirmation(null);
    setManualText('');
    setManualOpen(false);
    setExportText(null);

    notify(
      replace
        ? `已恢复账本，现有 ${next.entries.length} 笔支出。`
        : `已新增 ${mergeInfo.additions.length} 笔支出，保留本机汇率。`,
    );
  };

  return (
    <div className="stl-stack">
      {status === 'corrupt' && (
        <section className="stl-card stl-recovery">
          <div className="stl-section-head">
            <h3>恢复本机账本</h3>
            <Icon name="alert" />
          </div>
          <p>{snapshot.detail}</p>
          <p className="stl-muted">
            原内容仍在本机。可以先下载原始文件，再导入有效备份或建立空账本。
          </p>
          <button
            type="button"
            className="stl-full-button"
            onClick={() => sendFile('recovery')}
          >
            <Icon name="backup" size={18} />
            下载原始内容
          </button>
          {confirmation === 'reset' ? (
            <div className="stl-confirm" role="alert">
              <p>建立空账本会覆盖损坏的原始内容，操作无法撤销。</p>
              <div className="stl-two-buttons">
                <button type="button" onClick={() => setConfirmation(null)}>
                  取消
                </button>
                <button
                  type="button"
                  className="stl-danger-button"
                  onClick={() => finishImport(blankLedger(), true)}
                >
                  确认新建
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="stl-full-button stl-danger-text"
              onClick={() => setConfirmation('reset')}
            >
              建立空账本
            </button>
          )}
        </section>
      )}

      {canExport && (
        <section className="stl-card stl-transfer">
          <div className="stl-section-head">
            <h3>冬夏两季账本</h3>
            <small className="stl-muted">{book.entries.length} 笔</small>
          </div>
          <BookFigures book={book} />
          <p className="stl-muted">
            记录与手动汇率只保存在当前设备。更换手机、清除应用数据前，请先保存 JSON 备份。
          </p>
          <div className="stl-two-buttons">
            <button type="button" onClick={() => sendFile('csv')}>
              <Icon name="file" size={18} />
              导出 CSV
            </button>
            <button
              type="button"
              className="stl-primary"
              onClick={() => sendFile('json')}
            >
              <Icon name="backup" size={18} />
              备份 JSON
            </button>
          </div>
          <small className="stl-muted">
            CSV 使用 UTF-8 BOM，便于 Excel 打开。JSON 包含两季的记录与汇率，可完整恢复。
          </small>
          <small className="stl-muted">
            所有人民币金额均按当前汇率重新换算。预算口径为 1 人单人巡礼・整间房全包口径。
          </small>
        </section>
      )}

      {exportText !== null && (
        <section className="stl-card stl-transfer">
          <h3>复制导出内容</h3>
          <textarea
            ref={exportRef}
            readOnly
            value={exportText}
            aria-label="完整导出内容"
            rows={5}
            onFocus={(event) => event.currentTarget.select()}
          />
          <div className="stl-two-buttons">
            <button
              type="button"
              onClick={() => {
                exportRef.current?.focus();
                exportRef.current?.select();
              }}
            >
              全选内容
            </button>
            <button type="button" onClick={() => setExportText(null)}>
              收起
            </button>
          </div>
        </section>
      )}

      <section className="stl-card stl-transfer">
        <div className="stl-section-head">
          <h3>导入 JSON 备份</h3>
          <Icon name="upload" />
        </div>

        <p className="stl-muted">
          文件先在本机校验。确认导入前，现有账本不会发生变化。
        </p>

        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={selectFile}
          aria-label="选择 JSON 账本文件"
        />

        <button
          type="button"
          className="stl-full-button"
          disabled={reading || status === 'unavailable'}
          onClick={() => fileInput.current?.click()}
        >
          <Icon name="upload" size={18} />
          {reading ? '正在读取文件' : '选择 JSON 文件'}
        </button>

        <button
          type="button"
          className="stl-full-button stl-text-button"
          aria-expanded={manualOpen}
          onClick={() => setManualOpen((open) => !open)}
        >
          {manualOpen ? '收起文本传输' : '通过文本备份或导入'}
        </button>

        {manualOpen && (
          <div className="stl-manual-transfer">
            <p className="stl-muted">
              应用无法下载或选择文件时，可在这里复制或粘贴完整的 JSON 内容。
            </p>
            {canExport && (
              <button
                type="button"
                className="stl-full-button"
                onClick={() => setExportText(JSON.stringify(book))}
              >
                显示本机 JSON
              </button>
            )}
            <label>
              粘贴备份文本
              <textarea
                rows={5}
                value={manualText}
                spellCheck={false}
                autoComplete="off"
                onChange={(event) => setManualText(event.currentTarget.value)}
              />
            </label>
            <button
              type="button"
              className="stl-full-button"
              disabled={
                !manualText.trim() ||
                reading ||
                status === 'unavailable'
              }
              onClick={() => review(manualText, '粘贴的 JSON 账本')}
            >
              校验备份文本
            </button>
          </div>
        )}

        {incoming && (
          <div className="stl-import-review">
            <strong>{incoming.name}</strong>
            <small className="stl-muted">
              校验通过 · 1 JPY = {incoming.book.exchangeRate} CNY
            </small>
            <BookFigures book={incoming.book} />

            {status === 'ready' && (
              <>
                <p className="stl-muted">
                  可新增 {mergeInfo.additions.length} 笔，已有 ID 的{' '}
                  {incoming.book.entries.length - mergeInfo.additions.length}{' '}
                  笔保留本机版本。
                  {mergeInfo.conflicts > 0 &&
                    `其中 ${mergeInfo.conflicts} 笔内容存在差异。`}
                </p>
                <button
                  type="button"
                  className="stl-primary stl-full-button"
                  disabled={mergeInfo.additions.length === 0 || reading}
                  onClick={() =>
                    finishImport(
                      {
                        version: 1,
                        exchangeRate: book.exchangeRate,
                        entries: [...book.entries, ...mergeInfo.additions],
                      },
                      false,
                    )
                  }
                >
                  合并新增 {mergeInfo.additions.length} 笔
                </button>
              </>
            )}

            {confirmation === 'replace' ? (
              <div className="stl-confirm" role="alert">
                <p>
                  将用备份覆盖本机冬夏两季的所有记录和汇率，并结束当前编辑。此操作无法撤销。
                </p>
                <div className="stl-two-buttons">
                  <button type="button" onClick={() => setConfirmation(null)}>
                    取消
                  </button>
                  <button
                    type="button"
                    className="stl-danger-button"
                    disabled={status === 'unavailable' || reading}
                    onClick={() => finishImport(incoming.book, true)}
                  >
                    确认覆盖
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="stl-full-button stl-danger-text"
                disabled={status === 'unavailable' || reading}
                onClick={() => setConfirmation('replace')}
              >
                全量恢复备份
              </button>
            )}

            <button
              type="button"
              className="stl-full-button stl-text-button"
              onClick={() => {
                setIncoming(null);
                setConfirmation(null);
              }}
            >
              取消导入
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function LedgerSession({
  onClose,
  season,
  defaultDay,
  plannedTotalBudgetJpy,
  plannedBreakdown,
}: TripLedgerModalProps) {
  const [notice, setNotice] = React.useState<Notice | null>(null);

  const notify = React.useCallback<Notify>((message, error = false) => {
    setNotice({ message, error });
  }, []);

  const { snapshot, commit, reload, revision } = useLocalLedger(notify);

  const [page, setPage] = React.useState<Page>(() =>
    snapshot.status === 'corrupt' ? 'backup' : 'entry',
  );

  const [draft, setDraft] = React.useState<Draft>(() =>
    newDraft(season, safeDay(defaultDay)),
  );
  const [editing, setEditing] = React.useState<EditSession | null>(null);
  const [filter, setFilter] = React.useState<HistoryFilter>({
    day: 0,
    category: '',
  });
  const [previewRate, setPreviewRate] = React.useState<number | null>(null);

  const bodyRef = React.useRef<HTMLDivElement>(null);
  const headerId = React.useId();
  const initialContext = React.useRef({ season, day: safeDay(defaultDay) });
  const backdropStart = React.useRef(true);

  const book = snapshot.book;
  const rate = previewRate ?? book.exchangeRate;
  const ready = snapshot.status === 'ready';

  const summary = React.useMemo(
    () => summarize(book.entries, draft.season),
    [book.entries, draft.season],
  );

  React.useEffect(() => {
    if (!notice || notice.error) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  React.useEffect(() => {
    setPreviewRate(null);
  }, [revision]);

  React.useEffect(() => {
    const day = safeDay(defaultDay);
    const prior = initialContext.current;

    if (prior.season === season && prior.day === day) return;
    initialContext.current = { season, day };

    if (!editing) {
      setDraft((current) =>
        current.amount.trim() || current.note.trim()
          ? current
          : { ...current, season, day },
      );
      setFilter({ day: 0, category: '' });
    }
  }, [defaultDay, editing, season]);

  const applyRate = React.useCallback(
    (next: number): boolean => {
      setPreviewRate(null);
      if (!isRate(next)) return false;
      if (next === book.exchangeRate) return true;
      return commit({ ...book, exchangeRate: next });
    },
    [book, commit],
  );

  const requestClose = React.useCallback(() => {
    if (previewRate !== null && previewRate !== book.exchangeRate) {
      applyRate(previewRate);
    }
    onClose();
  }, [applyRate, book.exchangeRate, onClose, previewRate]);

  const { dialogRef, closeRef } = useModalBehavior(requestClose);

  const go = (next: Page) => {
    setPage(next);
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  };

  const inspectDay = (day: number) => {
    setFilter({ day, category: '' });
    go('history');
  };

  const changeSeason = (next: Season) => {
    if (draft.season === next) return;
    setDraft((current) => ({ ...current, season: next }));
    setFilter({ day: 0, category: '' });
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  };

  const beginEdit = (entry: LedgerEntry) => {
    if (editing) {
      if (editing.original.id !== entry.id) {
        notify('请先保存或取消正在编辑的支出。', true);
      }
      go('entry');
      return;
    }

    setEditing({ original: entry, previous: draft });
    setDraft({
      season: entry.season,
      day: entry.day,
      category: entry.category,
      payment: entry.payment,
      amount: String(entry.amountJpy),
      note: entry.note,
    });
    setNotice(null);
    go('entry');
  };

  const cancelEdit = () => {
    if (editing) setDraft(editing.previous);
    setEditing(null);
    setNotice(null);
    go('history');
  };

  const saveEntry = (amountJpy: number, note: string): boolean => {
    if (!ready) return false;

    const original = editing?.original;

    if (original) {
      const current = book.entries.find((entry) => entry.id === original.id);
      if (!current || !sameEntry(current, original)) {
        notify('原记录已被其他页面修改或删除，请取消编辑并重新选择。', true);
        return false;
      }
    }

    if (!original && book.entries.length >= MAX_ENTRIES) {
      notify('已达到记录上限，请先导出备份并整理历史记录。', true);
      return false;
    }

    const now = Date.now();
    const entry: LedgerEntry = {
      id: original?.id ?? createEntryId(book.entries),
      season: draft.season,
      day: draft.day,
      category: draft.category,
      payment: draft.payment,
      amountJpy,
      note,
      createdAt: original?.createdAt ?? now,
      updatedAt: Math.max(now, original?.updatedAt ?? 0),
    };

    if (!isEntry(entry)) {
      notify('记录内容不符合要求，请检查金额和备注。', true);
      return false;
    }

    const entries = original
      ? book.entries.map((item) => (item.id === entry.id ? entry : item))
      : [...book.entries, entry];

    if (!commit({ version: 1, exchangeRate: rate, entries })) return false;

    setPreviewRate(null);

    const cleared = { ...draft, amount: '', note: '' };

    if (editing) {
      const previous = editing.previous;
      const hasPreviousDraft = Boolean(
        previous.amount.trim() || previous.note.trim(),
      );

      setDraft(hasPreviousDraft ? previous : cleared);
      setEditing(null);
      setFilter({
        day: hasPreviousDraft && previous.season !== entry.season ? 0 : entry.day,
        category: '',
      });
      go('history');
    } else {
      setDraft(cleared);
    }

    notify(
      `${original ? '已修改' : '已入账'} · ${SEASON_NAMES[entry.season]}第 ${entry.day} 天 · ${jpy(amountJpy)}`,
    );

    return true;
  };

  const deleteEntry = (entry: LedgerEntry): boolean => {
    const current = book.entries.find((item) => item.id === entry.id);

    if (!current || !sameEntry(current, entry)) {
      notify('这笔记录已发生变化，请重新核对。', true);
      return false;
    }

    if (
      !commit({
        version: 1,
        exchangeRate: rate,
        entries: book.entries.filter((item) => item.id !== entry.id),
      })
    ) {
      return false;
    }

    if (editing?.original.id === entry.id) {
      setDraft(editing.previous);
      setEditing(null);
    }

    setPreviewRate(null);
    notify(`已删除 ${jpy(entry.amountJpy)} 的支出。`);
    return true;
  };

  const writeBackup = (next: Ledger, replace: boolean): boolean => {
    if (!commit(next, replace)) return false;

    setPreviewRate(null);
    setFilter({ day: 0, category: '' });

    if (replace) {
      if (editing) setDraft(editing.previous);
      setEditing(null);
    }

    return true;
  };

  return (
    <dialog
      ref={dialogRef}
      className="stl-dialog"
      aria-modal="true"
      aria-labelledby={headerId}
      data-ledger-season={draft.season}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onPointerDown={(event) => {
        backdropStart.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (
          event.target === event.currentTarget &&
          backdropStart.current
        ) {
          requestClose();
        }
        backdropStart.current = true;
      }}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <style>{LEDGER_STYLES}</style>

      <div className="stl-shell">
        <header className="stl-header">
          <div className="stl-brand">
            <span className="stl-brand-icon">
              <Icon name="ledger" size={23} />
            </span>
            <div>
              <h2 id={headerId}>旅途账本</h2>
              <small>冬夏 60 天 · 本机保存</small>
            </div>
          </div>

          <div className="stl-season" role="group" aria-label="选择旅行季节">
            {SEASONS.map((id) => (
              <button
                type="button"
                key={id}
                aria-pressed={draft.season === id}
                onClick={() => changeSeason(id)}
              >
                <Icon name={id} size={17} />
                {SEASON_NAMES[id]}
              </button>
            ))}
          </div>

          <button
            type="button"
            ref={closeRef}
            className="stl-icon-button stl-close"
            onClick={requestClose}
            aria-label="关闭旅途账本"
            title="关闭"
          >
            <Icon name="close" size={23} />
          </button>
        </header>

        <RateControl
          key={revision}
          rate={rate}
          savedRate={book.exchangeRate}
          disabled={!ready}
          onPreview={setPreviewRate}
          onApply={applyRate}
        />

        {!ready && (
          <div className="stl-storage-warning" role="alert">
            <Icon name="alert" size={19} />
            <div>
              <strong>
                {snapshot.status === 'corrupt'
                  ? '本机账本未通过校验'
                  : '本机存储不可用'}
              </strong>
              <span>
                {snapshot.status === 'corrupt'
                  ? '原内容已保留，请先恢复账本。'
                  : '当前无法写入记录。'}
              </span>
            </div>
            {snapshot.status === 'corrupt' ? (
              <button type="button" onClick={() => go('backup')}>
                恢复
              </button>
            ) : (
              <button type="button" onClick={() => reload(true)}>
                重试
              </button>
            )}
          </div>
        )}

        <div className="stl-body" ref={bodyRef}>
          <div className="stl-layout" data-page={page}>
            {page === 'entry' && (
              <div className="stl-stack">
                <EntryForm
                  key={editing?.original.id ?? 'new'}
                  draft={draft}
                  editing={editing !== null}
                  dayTotal={summary.daily[draft.day - 1] ?? 0}
                  rate={rate}
                  disabled={!ready}
                  onChange={(patch) =>
                    setDraft((current) => ({ ...current, ...patch }))
                  }
                  onSave={saveEntry}
                  onCancelEdit={cancelEdit}
                />
                {editing && editing.original.season !== draft.season && (
                  <div className="stl-inline-info">
                    保存后，这笔支出将从
                    {SEASON_NAMES[editing.original.season]}移至
                    {SEASON_NAMES[draft.season]}。
                  </div>
                )}
              </div>
            )}

            {page === 'history' && (
              <HistoryPanel
                key={`${draft.season}-${revision}`}
                summary={summary}
                season={draft.season}
                filter={filter}
                rate={rate}
                disabled={!ready}
                editingId={editing?.original.id ?? null}
                onFilter={setFilter}
                onEdit={beginEdit}
                onDelete={deleteEntry}
                onAdd={() => go('entry')}
              />
            )}

            {page === 'backup' && (
              <BackupPanel
                key={revision}
                snapshot={snapshot}
                notify={notify}
                onWrite={writeBackup}
              />
            )}

            {snapshot.status !== 'corrupt' && (
              <div
                className={`stl-stack stl-overview${
                  page !== 'budget' ? ' stl-preview' : ''
                }`}
              >
                <BudgetSummary
                  summary={summary}
                  season={draft.season}
                  planSeason={season}
                  plannedTotal={plannedTotalBudgetJpy}
                  rate={rate}
                />
                <SpendingDonut summary={summary} rate={rate} />
                <DailyTrend
                  key={draft.season}
                  summary={summary}
                  selectedDay={draft.day}
                  rate={rate}
                  onInspectDay={inspectDay}
                />
                {page !== 'budget' && (
                  <button
                    type="button"
                    className="stl-full-button stl-open-budget"
                    onClick={() => go('budget')}
                  >
                    <Icon name="trend" size={19} />
                    查看分类预算对比
                  </button>
                )}
              </div>
            )}

            {page === 'budget' && snapshot.status !== 'corrupt' && (
              <div className="stl-stack">
                <CategoryComparison
                  summary={summary}
                  breakdown={plannedBreakdown}
                  rate={rate}
                />
                <PaymentSummary summary={summary} rate={rate} />
              </div>
            )}

            {page === 'budget' && snapshot.status === 'corrupt' && (
              <section className="stl-card stl-empty">
                <Icon name="alert" size={36} />
                <strong>恢复账本后即可查看实耗统计</strong>
                <button
                  type="button"
                  className="stl-primary"
                  onClick={() => go('backup')}
                >
                  前往恢复
                </button>
              </section>
            )}
          </div>
        </div>

        {notice && (
          <div
            className={`stl-notice${notice.error ? ' stl-notice-error' : ''}`}
            role={notice.error ? 'alert' : 'status'}
            aria-live={notice.error ? 'assertive' : 'polite'}
          >
            <Icon name={notice.error ? 'alert' : 'check'} size={19} />
            <span>{notice.message}</span>
            <button
              type="button"
              className="stl-icon-button"
              onClick={() => setNotice(null)}
              aria-label="关闭提示"
            >
              <Icon name="close" size={17} />
            </button>
          </div>
        )}

        <nav className="stl-nav" aria-label="账本功能">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={page === item.id ? 'page' : undefined}
              onClick={() => {
                if (item.id === 'history' && page !== 'history') {
                  setFilter({ day: 0, category: '' });
                }
                go(item.id);
              }}
            >
              <span className="stl-nav-icon">
                <Icon name={item.id} size={21} />
                {item.id === 'history' && summary.entries.length > 0 && (
                  <span className="stl-count">
                    {summary.entries.length > 99 ? '99+' : summary.entries.length}
                  </span>
                )}
              </span>
              <span>{item.id === 'entry' && editing ? '编辑中' : item.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </dialog>
  );
}

export function TripLedgerModal(props: TripLedgerModalProps) {
  if (!props.isOpen) return null;
  return <LedgerSession {...props} />;
}

export default TripLedgerModal;

const LIGHT_TOKENS = `
  color-scheme: light;
  --stl-fallback-bg: #edf3f7;
  --stl-fallback-paper: #ffffff;
  --stl-fallback-ink: #20384b;
  --stl-fallback-muted: #5d7182;
  --stl-fallback-line: #d8e3eb;
  --stl-fallback-track: #e7eef3;
  --stl-fallback-plan: #a7b9c9;
  --stl-fallback-blue: #2c6d9e;
  --stl-fallback-green: #147a69;
  --stl-gold: #dc9b26;
  --stl-gold-ink: #885900;
  --stl-gold-soft: #fff3d8;
  --stl-red: #d84b54;
  --stl-red-ink: #ad293d;
  --stl-red-soft: #fff0f1;
  --stl-shadow: 0 20px 72px rgba(18, 39, 58, 0.23);
`;

const DARK_TOKENS = `
  color-scheme: dark;
  --stl-fallback-bg: #101c29;
  --stl-fallback-paper: #192b3a;
  --stl-fallback-ink: #edf5fa;
  --stl-fallback-muted: #aac0d0;
  --stl-fallback-line: #334b5d;
  --stl-fallback-track: #2b4053;
  --stl-fallback-plan: #718b9e;
  --stl-fallback-blue: #83bfe9;
  --stl-fallback-green: #73d2bc;
  --stl-gold: #efba51;
  --stl-gold-ink: #ffd481;
  --stl-gold-soft: #403524;
  --stl-red: #f16f77;
  --stl-red-ink: #ff9da4;
  --stl-red-soft: #442b35;
  --stl-shadow: 0 20px 76px rgba(0, 0, 0, 0.48);
`;

const LEDGER_STYLES = `
dialog.stl-dialog {
  ${LIGHT_TOKENS}
  --stl-season: var(--stl-fallback-blue);
  --stl-button: #255f89;
  --stl-soft: rgba(75, 142, 195, 0.13);
  --stl-bg: var(--bg-primary, var(--bg-base, var(--page-bg, var(--bg, var(--stl-fallback-bg)))));
  --stl-paper: var(--surface-card, var(--card-bg, var(--panel-bg, var(--surface, var(--stl-fallback-paper)))));
  --stl-ink: var(--text-primary, var(--text-main, var(--ink, var(--text, var(--stl-fallback-ink)))));
  --stl-muted: var(--text-secondary, var(--text-muted, var(--muted, var(--stl-fallback-muted))));
  --stl-line: var(--border-color, var(--line, var(--border, var(--stl-fallback-line))));
  --stl-accent: var(--accent-color, var(--accent, var(--primary, var(--stl-season))));
  --stl-track: var(--stl-fallback-track);
  --stl-plan: var(--stl-fallback-plan);
  --stl-selected: var(--stl-season);
  --stl-radius: 17px;

  position: fixed;
  inset: 0;
  top: var(--stl-top, 0px);
  bottom: auto;
  z-index: 2147483000;
  margin: 0;
  border: 0;
  border-radius: 0;
  padding: 18px;
  padding-top: max(18px, env(safe-area-inset-top, 0px));
  padding-right: max(18px, env(safe-area-inset-right, 0px));
  padding-bottom: max(18px, env(safe-area-inset-bottom, 0px));
  padding-left: max(18px, env(safe-area-inset-left, 0px));
  width: 100%;
  max-width: none;
  height: var(--stl-vh, 100vh);
  height: var(--stl-vh, 100dvh);
  max-height: none;
  min-width: 0;
  overflow: hidden;
  background: rgba(9, 23, 39, 0.54);
  color: var(--stl-ink);
  font-family: inherit;
  font-size: 14px;
  line-height: 1.5;
  text-align: left;
  font-variant-numeric: tabular-nums;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
  box-sizing: border-box;
  overscroll-behavior: contain;
}

dialog.stl-dialog:not([open]) {
  display: none;
}

dialog.stl-dialog[open] {
  display: flex;
  align-items: center;
  justify-content: center;
}

dialog.stl-dialog::backdrop {
  background: transparent;
}

@media (prefers-color-scheme: dark) {
  dialog.stl-dialog {
    ${DARK_TOKENS}
  }
}

:is(
  [data-theme*="day"],
  [data-theme*="light"],
  [data-mode="day"],
  [data-mode="light"],
  [data-time="day"],
  [data-color-mode="light"],
  [data-lighting="day"],
  .theme-day,
  .theme-light,
  .day-mode,
  .light
) dialog.stl-dialog {
  ${LIGHT_TOKENS}
}

:is(
  [data-theme*="night"],
  [data-theme*="dark"],
  [data-mode="night"],
  [data-mode="dark"],
  [data-time="night"],
  [data-color-mode="dark"],
  [data-lighting="night"],
  .theme-night,
  .theme-dark,
  .night-mode,
  .night,
  .dark,
  .is-night
) dialog.stl-dialog {
  ${DARK_TOKENS}
}

dialog.stl-dialog[data-ledger-season="summer"] {
  --stl-season: var(--stl-fallback-green);
  --stl-button: #126a59;
  --stl-soft: rgba(41, 161, 134, 0.14);
}

@supports (color: color-mix(in srgb, white 50%, black)) {
  dialog.stl-dialog {
    --stl-track: color-mix(in srgb, var(--stl-ink) 8%, var(--stl-paper));
    --stl-plan: color-mix(in srgb, var(--stl-muted) 63%, var(--stl-paper));
    --stl-soft: color-mix(in srgb, var(--stl-accent) 11%, var(--stl-paper));
    --stl-selected: color-mix(in srgb, var(--stl-season) 72%, var(--stl-ink));
    --stl-button: color-mix(in srgb, var(--stl-accent) 55%, #092639);
  }

  dialog.stl-dialog[data-ledger-season="summer"] {
    --stl-soft: color-mix(in srgb, var(--stl-season) 12%, var(--stl-paper));
    --stl-button: color-mix(in srgb, var(--stl-season) 57%, #07342d);
  }
}

.stl-dialog *,
.stl-dialog *::before,
.stl-dialog *::after {
  box-sizing: border-box;
}

.stl-dialog [hidden] {
  display: none !important;
}

.stl-shell {
  width: 100%;
  max-width: 980px;
  height: 100%;
  max-height: 910px;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--stl-line);
  border-radius: 25px;
  background-color: var(--stl-fallback-bg);
  background-image: none;
  color: var(--stl-ink);
  box-shadow: var(--stl-shadow);
  isolation: isolate;
  overflow-wrap: anywhere;
}

.stl-shell :is(h2, h3, p, ul, ol, dl, dd, dt, fieldset, legend) {
  margin: 0;
  padding: 0;
}

.stl-shell h2,
.stl-shell h3 {
  color: var(--stl-ink);
  font-family: inherit;
  font-style: normal;
  letter-spacing: 0;
  line-height: 1.35;
  text-transform: none;
}

.stl-shell h2 {
  font-size: 19px;
  font-weight: 800;
}

.stl-shell h3 {
  font-size: 16px;
  font-weight: 750;
}

.stl-shell small {
  font-size: 12px;
  line-height: 1.5;
}

.stl-shell strong {
  font-weight: 700;
}

.stl-shell :is(ul, ol) {
  list-style: none;
}

.stl-shell :is(button, input, select, textarea) {
  min-width: 0;
  max-width: 100%;
  margin: 0;
  border: 1px solid var(--stl-line);
  border-radius: 12px;
  background: var(--stl-paper);
  color: var(--stl-ink);
  font-family: inherit;
  font-style: normal;
  font-weight: 500;
  font-size: 16px;
  line-height: 1.3;
  letter-spacing: 0;
  font-variant-numeric: tabular-nums;
  text-transform: none;
  box-shadow: none;
  outline-offset: 3px;
  -webkit-tap-highlight-color: transparent;
}

.stl-shell :is(input, select, textarea) {
  width: 100%;
  min-height: 44px;
  padding: 9px 11px;
}

.stl-shell select {
  cursor: pointer;
  padding-right: 5px;
}

.stl-shell textarea {
  display: block;
  min-height: 112px;
  resize: vertical;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 14px;
}

.stl-shell button {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  min-width: 44px;
  min-height: 44px;
  height: auto;
  padding: 9px 12px;
  font-size: 14px;
  font-weight: 650;
  line-height: 1.35;
  text-align: center;
  cursor: pointer;
  touch-action: manipulation;
  appearance: none;
  user-select: none;
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease;
}

.stl-shell button:disabled,
.stl-shell input:disabled,
.stl-shell select:disabled {
  cursor: default;
  opacity: 0.48;
}

.stl-shell button:not(:disabled):active {
  transform: scale(0.975);
}

.stl-shell :is(button, input, select, textarea):focus-visible {
  outline: 3px solid var(--stl-accent);
}

.stl-shell button[aria-pressed="true"] {
  border-color: var(--stl-selected);
  background: var(--stl-soft);
  color: var(--stl-selected);
  font-weight: 750;
}

.stl-shell button.stl-icon-button {
  flex: 0 0 44px;
  width: 44px;
  height: 44px;
  padding: 0;
  border-color: transparent;
  background: transparent;
  color: var(--stl-muted);
}

.stl-shell button.stl-primary {
  border-color: var(--stl-button);
  background: var(--stl-button);
  color: #fff;
  font-weight: 750;
}

.stl-shell button.stl-danger-button {
  border-color: #b73546;
  background: #b73546;
  color: #fff;
}

.stl-shell button.stl-text-button {
  background: transparent;
  color: var(--stl-selected);
  border-color: transparent;
}

.stl-shell button.stl-full-button {
  width: 100%;
}

.stl-shell .stl-danger-text,
.stl-shell button.stl-danger-text {
  color: var(--stl-red-ink);
}

.stl-shell .stl-muted {
  color: var(--stl-muted);
}

.stl-shell .stl-error {
  color: var(--stl-red-ink);
  font-size: 13px;
}

.stl-shell svg {
  flex-shrink: 0;
  display: block;
  max-width: 100%;
}

.stl-shell input[type="range"] {
  appearance: auto;
  min-width: 44px;
  width: 100%;
  min-height: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  accent-color: var(--stl-accent);
  cursor: pointer;
  touch-action: pan-y;
}

.stl-header {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
  padding: 10px 17px;
  background: var(--stl-paper);
}

.stl-brand {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 10px;
  flex: 1;
}

.stl-brand > div {
  min-width: 0;
}

.stl-brand small {
  display: block;
  margin-top: 2px;
  color: var(--stl-muted);
}

.stl-brand-icon {
  display: grid;
  place-items: center;
  flex: 0 0 42px;
  width: 42px;
  height: 42px;
  border-radius: 14px;
  background: var(--stl-soft);
  color: var(--stl-selected);
}

.stl-season {
  display: flex;
  gap: 3px;
  flex: 0 0 auto;
  min-width: 0;
  padding: 3px;
  border-radius: 15px;
  background: var(--stl-track);
}

.stl-season button {
  min-width: 65px;
  padding: 7px 10px;
  border: 1px solid transparent;
  background: transparent;
  font-size: 13px;
  color: var(--stl-muted);
  white-space: nowrap;
}

.stl-season button[aria-pressed="true"] {
  background: var(--stl-paper);
  border-color: var(--stl-line);
  box-shadow: 0 2px 5px rgba(26, 53, 72, 0.07);
}

.stl-shell button.stl-close {
  color: var(--stl-ink);
}

.stl-rate-wrap {
  flex: 0 0 auto;
  min-width: 0;
  padding: 4px 17px;
  border-top: 1px solid var(--stl-line);
  border-bottom: 1px solid var(--stl-line);
  background: var(--stl-paper);
}

.stl-rate {
  display: grid;
  grid-template-columns: max-content minmax(76px, 105px) max-content minmax(44px, 1fr) 44px;
  align-items: center;
  gap: 10px;
  min-width: 0;
  color: var(--stl-muted);
  font-size: 13px;
  font-weight: 650;
  white-space: nowrap;
}

.stl-rate .stl-rate-number {
  min-height: 44px;
  height: 44px;
  padding: 5px;
  border-color: transparent;
  background: var(--stl-soft);
  color: var(--stl-selected);
  text-align: center;
  font-size: 16px;
  font-weight: 750;
}

.stl-rate .stl-rate-number[aria-invalid="true"] {
  border-color: var(--stl-red);
}

.stl-rate-error {
  padding: 2px 0 6px;
  color: var(--stl-red-ink);
  font-size: 12px;
}

.stl-body {
  position: relative;
  min-height: 0;
  min-width: 0;
  flex: 1 1 auto;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scroll-padding: 16px;
  scrollbar-width: thin;
  scrollbar-color: var(--stl-plan) transparent;
  -webkit-overflow-scrolling: touch;
  background: var(--stl-bg);
}

.stl-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: start;
  gap: 16px;
  width: 100%;
  min-width: 0;
  padding: 16px;
}

.stl-layout > *,
.stl-stack > *,
.stl-card > * {
  min-width: 0;
}

.stl-stack {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  min-width: 0;
  gap: 14px;
}

.stl-card {
  min-width: 0;
  max-width: 100%;
  padding: 17px;
  border: 1px solid var(--stl-line);
  border-radius: var(--stl-radius);
  background: var(--stl-paper);
  color: var(--stl-ink);
  box-shadow: 0 3px 12px rgba(30, 57, 75, 0.035);
}

.stl-section-head,
.stl-day-row,
.stl-spent-line,
.stl-comparison-title,
.stl-trend-detail,
.stl-record-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}

.stl-section-head > *,
.stl-day-row > *,
.stl-spent-line > *,
.stl-comparison-title > *,
.stl-trend-detail > * {
  min-width: 0;
}

.stl-section-head > div > small,
.stl-day-row > div > small {
  display: block;
  margin-top: 3px;
}

.stl-money {
  display: inline-flex;
  flex-direction: column;
  min-width: 0;
  max-width: 100%;
  gap: 1px;
  text-align: inherit;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.stl-money strong {
  font-size: 14px;
  font-weight: 750;
}

.stl-money small {
  color: var(--stl-muted);
  font-size: 12px;
}

.stl-money-large strong {
  font-size: clamp(20px, 3vw, 27px);
  font-weight: 800;
  letter-spacing: -0.5px;
}

.stl-money-large small {
  font-size: 14px;
}

.stl-section-head > .stl-money {
  text-align: right;
}

.stl-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 13px;
}

.stl-day-stepper {
  flex: 0 0 auto;
  display: grid;
  grid-template-columns: 44px 88px 44px;
  align-items: center;
  gap: 0;
  border: 1px solid var(--stl-line);
  border-radius: 13px;
  background: var(--stl-paper);
}

.stl-day-stepper select {
  height: 44px;
  padding: 4px 0 4px 4px;
  background: transparent;
  border: 0;
  border-radius: 5px;
  font-size: 14px;
  font-weight: 700;
  text-align: center;
  text-align-last: center;
}

.stl-day-stepper button.stl-icon-button {
  color: var(--stl-selected);
}

.stl-amount-box {
  padding: 12px 14px 8px;
  border-radius: 15px;
  border: 1px solid transparent;
  background: var(--stl-soft);
}

.stl-amount-box:focus-within {
  border-color: var(--stl-selected);
}

.stl-amount-box.stl-invalid {
  border-color: var(--stl-red);
}

.stl-amount-caption {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 4px 10px;
  color: var(--stl-selected);
  font-size: 13px;
  font-weight: 700;
}

.stl-amount-caption > span {
  font-size: 15px;
  overflow-wrap: anywhere;
}

.stl-amount-line {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  margin-top: 3px;
}

.stl-amount-line > span {
  font-size: 26px;
  font-weight: 700;
  color: var(--stl-selected);
}

.stl-amount-input {
  position: relative;
  flex: 1;
  min-width: 0;
}

.stl-amount-input input {
  position: relative;
  display: block;
  width: 100%;
  height: 50px;
  min-height: 50px;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--stl-ink);
  font-size: clamp(27px, 6vw, 35px);
  font-weight: 800;
  line-height: 50px;
  letter-spacing: -0.6px;
  caret-color: var(--stl-selected);
}

.stl-amount-input input:focus-visible {
  outline: none;
}

.stl-zero {
  position: absolute;
  inset: 0 auto 0 0;
  display: flex;
  align-items: center;
  color: var(--stl-muted);
  opacity: 0.58;
  font-size: clamp(27px, 6vw, 35px);
  font-weight: 800;
  line-height: 50px;
  pointer-events: none;
}

.stl-quick-amounts,
.stl-category-grid,
.stl-payment-grid,
.stl-filter-grid,
.stl-two-buttons,
.stl-book-figures {
  display: grid;
  min-width: 0;
  gap: 7px;
}

.stl-quick-amounts {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.stl-quick-amounts button {
  padding: 8px 3px;
  font-size: 14px;
  font-weight: 700;
  color: var(--stl-selected);
}

.stl-form fieldset {
  min-inline-size: 0;
  min-width: 0;
  width: 100%;
  border: 0;
}

.stl-form legend {
  display: block;
  margin: 0 0 7px;
  color: var(--stl-muted);
  font-size: 13px;
  font-weight: 700;
}

.stl-category-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.stl-category-grid button.stl-category-button {
  flex-direction: column;
  gap: 4px;
  min-height: 65px;
  padding: 8px 2px;
  font-size: 13px;
  line-height: 1.35;
}

.stl-category-button > span {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  max-width: 100%;
}

.stl-payment-grid {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.45fr) minmax(0, 1fr);
}

.stl-payment-grid button {
  padding: 8px 3px;
  font-size: 13px;
}

.stl-note-row {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  align-items: center;
  gap: 12px;
}

.stl-note-row label {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  font-weight: 700;
}

.stl-note-row label small {
  color: var(--stl-muted);
  font-weight: 400;
}

.stl-form-actions {
  display: flex;
  min-width: 0;
  gap: 8px;
}

.stl-form-actions > button:first-child:not(.stl-save) {
  flex: 0 0 auto;
}

.stl-form-actions button.stl-save {
  flex: 1;
  min-height: 52px;
  font-size: 16px;
  border-radius: 15px;
}

.stl-inline-info {
  display: flex;
  align-items: center;
  gap: 8px;
  border-radius: 13px;
  padding: 12px;
  background: var(--stl-soft);
  color: var(--stl-selected);
  font-size: 13px;
}

.stl-history {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
}

.stl-filter-grid,
.stl-two-buttons,
.stl-book-figures {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.stl-filter-grid select {
  font-size: 14px;
  font-weight: 600;
}

.stl-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  min-height: 185px;
  text-align: center;
  color: var(--stl-muted);
}

.stl-empty > strong {
  font-size: 15px;
}

.stl-records {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.stl-record {
  min-width: 0;
  padding: 13px 0 7px;
  border-top: 1px solid var(--stl-line);
}

.stl-record-top {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) minmax(0, 44%);
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.stl-record-icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  background: var(--stl-track);
  border-radius: 12px;
}

.stl-record-text {
  display: grid;
  gap: 4px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.stl-record-text > strong {
  font-size: 14px;
  line-height: 1.5;
  white-space: pre-wrap;
}

.stl-record-text > small {
  color: var(--stl-muted);
}

.stl-record-top > .stl-money {
  text-align: right;
}

.stl-record-actions {
  justify-content: flex-end;
  gap: 2px;
  margin-top: 4px;
}

.stl-record-tag {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  flex: 1;
  min-width: 0;
  color: var(--stl-muted);
  font-size: 12px;
}

.stl-editing {
  color: var(--stl-selected);
  font-weight: 700;
}

.stl-dot {
  display: inline-block;
  width: 9px;
  height: 9px;
  flex: 0 0 9px;
  border-radius: 50%;
}

.stl-confirm {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--stl-red);
  border-radius: 13px;
  background: var(--stl-red-soft);
  color: var(--stl-red-ink);
  font-size: 13px;
}

.stl-budget-summary {
  --stl-progress: var(--stl-accent);
  --stl-progress-text: var(--stl-selected);
  --stl-progress-soft: var(--stl-soft);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
}

.stl-budget-summary[data-tone="warning"] {
  --stl-progress: var(--stl-gold);
  --stl-progress-text: var(--stl-gold-ink);
  --stl-progress-soft: var(--stl-gold-soft);
}

.stl-budget-summary[data-tone="over"] {
  --stl-progress: var(--stl-red);
  --stl-progress-text: var(--stl-red-ink);
  --stl-progress-soft: var(--stl-red-soft);
}

.stl-budget-badge {
  flex: 0 0 auto;
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 750;
  color: var(--stl-progress-text);
  background: var(--stl-progress-soft);
}

.stl-spent-line {
  align-items: flex-end;
}

.stl-spent-line > .stl-money {
  flex: 1 1 auto;
}

.stl-progress-number {
  flex: 0 1 auto;
  max-width: 42%;
  color: var(--stl-progress-text);
  font-size: 21px;
  line-height: 1.3;
  text-align: right;
  overflow-wrap: anywhere;
}

.stl-progress-svg {
  width: 100%;
  height: 14px;
}

.stl-budget-numbers,
.stl-bar-values {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  min-width: 0;
}

.stl-budget-numbers > div,
.stl-bar-values > div {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  gap: 3px;
}

.stl-budget-numbers > div:last-child,
.stl-bar-values > div:last-child {
  align-items: flex-end;
  text-align: right;
}

.stl-budget-numbers > div > span:first-child,
.stl-bar-values > div > span:first-child {
  color: var(--stl-muted);
  font-size: 12px;
}

.stl-budget-numbers > div.stl-danger-text > span:first-child {
  color: var(--stl-red-ink);
}

.stl-budget-basis {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  border-top: 1px dashed var(--stl-line);
  padding-top: 11px;
  color: var(--stl-muted);
  font-size: 12px;
  line-height: 1.65;
}

.stl-budget-basis svg {
  margin-top: 2px;
}

.stl-budget-basis strong {
  font-weight: 600;
}

.stl-budget-basis p {
  margin-top: 3px;
  color: var(--stl-selected);
}

.stl-graph {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}

.stl-donut-layout {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.25fr);
  align-items: center;
  gap: 15px;
}

.stl-donut {
  width: 100%;
  height: auto;
  max-width: 175px;
  justify-self: center;
}

.stl-donut-legend {
  display: grid;
  gap: 8px;
  min-width: 0;
}

.stl-donut-legend li {
  display: grid;
  grid-template-columns: 9px minmax(0, 1fr) max-content;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: var(--stl-muted);
}

.stl-donut-legend li strong {
  color: var(--stl-ink);
  font-size: 12px;
  text-align: right;
}

.stl-trend {
  width: 100%;
  height: auto;
  overflow: visible;
}

.stl-graph input.stl-trend-range {
  margin: -8px 0;
}

.stl-trend-detail {
  border-top: 1px solid var(--stl-line);
  padding-top: 10px;
}

.stl-trend-detail > div {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 12px;
}

.stl-trend-detail > div > strong {
  color: var(--stl-selected);
}

.stl-trend-detail button {
  flex: 0 0 auto;
  padding: 8px 10px;
  font-size: 13px;
}

.stl-caption {
  margin-top: 9px !important;
  font-size: 12px;
  line-height: 1.65;
}

.stl-bar-key {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 12px;
  color: var(--stl-muted);
}

.stl-bar-key > span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.stl-bar-key i {
  display: inline-block;
  width: 15px;
  height: 7px;
  border-radius: 4px;
}

.stl-plan-swatch {
  background: var(--stl-plan);
}

.stl-actual-swatch {
  background: var(--stl-accent);
}

.stl-comparison-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  margin-top: 8px;
}

.stl-comparison-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  gap: 8px;
  padding: 15px 0;
  border-bottom: 1px solid var(--stl-line);
}

.stl-comparison-row:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.stl-comparison-title {
  align-items: flex-start;
  gap: 8px;
}

.stl-comparison-title > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stl-comparison-title > span {
  flex: 0 1 48%;
  text-align: right;
  font-size: 12px;
  font-weight: 650;
}

.stl-bars {
  width: 100%;
  height: 24px;
}

.stl-bar-values {
  gap: 10px;
}

.stl-bar-values strong {
  font-size: 13px;
}

.stl-bar-values .stl-money small {
  font-size: 11px;
}

.stl-payment-summary {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  margin-top: 10px !important;
}

.stl-payment-summary > div {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--stl-line);
}

.stl-payment-summary > div:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.stl-payment-summary dt {
  font-size: 13px;
  font-weight: 600;
  color: var(--stl-muted);
}

.stl-payment-summary dd {
  min-width: 0;
  text-align: right;
}

.stl-transfer,
.stl-recovery,
.stl-manual-transfer,
.stl-import-review {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  gap: 12px;
}

.stl-transfer p,
.stl-recovery p {
  font-size: 13px;
  line-height: 1.75;
}

.stl-recovery {
  border-color: var(--stl-red);
}

.stl-recovery .stl-section-head {
  color: var(--stl-red-ink);
}

.stl-book-figures > div {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 7px;
  padding: 12px 10px;
  min-width: 0;
  border-radius: 13px;
  background: var(--stl-soft);
}

.stl-book-figures > div > span:first-child {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  font-size: 12px;
  color: var(--stl-selected);
  font-weight: 650;
}

.stl-book-figures .stl-money strong {
  font-size: 14px;
}

.stl-two-buttons button {
  min-width: 44px;
  padding: 9px 5px;
  gap: 5px;
  font-size: 13px;
}

.stl-manual-transfer,
.stl-import-review {
  border-top: 1px dashed var(--stl-line);
  padding-top: 14px;
}

.stl-manual-transfer label {
  display: grid;
  gap: 7px;
  font-size: 13px;
  color: var(--stl-muted);
}

.stl-import-review > strong {
  overflow-wrap: anywhere;
}

.stl-storage-warning,
.stl-notice {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 10px;
  min-width: 0;
  max-height: 25%;
  overflow-y: auto;
  padding: 5px 14px;
  font-size: 13px;
  background: var(--stl-soft);
  color: var(--stl-selected);
  border-top: 1px solid var(--stl-line);
}

.stl-storage-warning {
  background: var(--stl-gold-soft);
  color: var(--stl-gold-ink);
}

.stl-storage-warning > div {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.stl-storage-warning > div > span {
  font-size: 12px;
}

.stl-storage-warning button {
  flex-shrink: 0;
}

.stl-notice > span {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.stl-notice.stl-notice-error {
  color: var(--stl-red-ink);
  background: var(--stl-red-soft);
}

.stl-notice button.stl-icon-button {
  color: inherit;
}

.stl-nav {
  flex: 0 0 auto;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  min-width: 0;
  gap: 6px;
  padding: 7px 13px;
  border-top: 1px solid var(--stl-line);
  background: var(--stl-paper);
}

.stl-nav button {
  flex-direction: row;
  gap: 8px;
  min-height: 52px;
  padding: 7px 4px;
  border: 1px solid transparent;
  border-radius: 14px;
  background: transparent;
  color: var(--stl-muted);
  font-size: 14px;
  font-weight: 600;
}

.stl-nav button[aria-current="page"] {
  background: var(--stl-soft);
  color: var(--stl-selected);
  font-weight: 750;
}

.stl-nav-icon {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stl-count {
  position: absolute;
  top: -7px;
  left: 13px;
  display: grid;
  place-items: center;
  min-width: 16px;
  min-height: 16px;
  padding: 1px 4px;
  border: 1px solid var(--stl-paper);
  border-radius: 999px;
  background: var(--stl-button);
  color: #fff;
  font-size: 9px;
  font-weight: 750;
  line-height: 1.15;
  white-space: nowrap;
}

@media (hover: hover) and (pointer: fine) {
  .stl-shell button:not(:disabled):not(.stl-primary):not(.stl-danger-button):hover {
    background: var(--stl-soft);
    border-color: var(--stl-selected);
  }

  .stl-shell button.stl-primary:not(:disabled):hover,
  .stl-shell button.stl-danger-button:not(:disabled):hover {
    filter: brightness(1.08);
  }
}

@media (max-width: 779px) {
  dialog.stl-dialog {
    padding: 0;
    padding-top: max(12px, env(safe-area-inset-top, 0px));
    padding-right: env(safe-area-inset-right, 0px);
    padding-left: env(safe-area-inset-left, 0px);
  }

  dialog.stl-dialog[open] {
    align-items: flex-end;
  }

  .stl-shell {
    max-height: none;
    border-width: 1px 0 0;
    border-radius: 23px 23px 0 0;
  }

  .stl-header {
    padding: 8px 12px;
    gap: 8px;
  }

  .stl-rate-wrap {
    padding: 3px 12px;
  }

  .stl-rate {
    grid-template-columns: max-content minmax(72px, 90px) max-content minmax(44px, 1fr) 44px;
    gap: 7px;
  }

  .stl-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
    padding: 12px;
  }

  .stl-stack {
    gap: 12px;
  }

  .stl-card {
    padding: 15px;
  }

  .stl-layout[data-page="history"] .stl-preview,
  .stl-layout[data-page="backup"] .stl-preview,
  .stl-preview .stl-graph {
    display: none;
  }

  .stl-form {
    gap: 12px;
  }

  .stl-nav {
    gap: 4px;
    padding: 6px 8px;
    padding-bottom: max(6px, env(safe-area-inset-bottom, 0px));
  }

  .stl-nav button {
    flex-direction: column;
    gap: 4px;
    min-height: 56px;
    padding: 6px 2px;
    font-size: 12px;
  }

  .stl-money-large strong {
    font-size: 23px;
  }

  .stl-progress-number {
    font-size: 20px;
  }

  .stl-open-budget {
    margin-top: -2px;
  }
}

@media (max-width: 460px) {
  .stl-header {
    gap: 6px;
    padding: 7px 10px 7px 14px;
  }

  .stl-brand {
    gap: 7px;
  }

  .stl-brand-icon {
    width: 35px;
    height: 35px;
    flex-basis: 35px;
    border-radius: 11px;
  }

  .stl-brand-icon svg {
    width: 21px;
    height: 21px;
  }

  .stl-brand h2 {
    font-size: 17px;
  }

  .stl-brand small {
    font-size: 10px;
    white-space: nowrap;
  }

  .stl-season {
    padding: 2px;
    gap: 2px;
  }

  .stl-season button {
    min-width: 59px;
    gap: 4px;
    padding: 7px 6px;
    font-size: 12px;
  }

  .stl-rate {
    gap: 6px;
    font-size: 12px;
  }

  .stl-rate-wrap {
    padding-right: 9px;
    padding-left: 14px;
  }

  .stl-form .stl-day-row {
    gap: 7px;
  }

  .stl-day-stepper {
    grid-template-columns: 44px 82px 44px;
  }

  .stl-form .stl-day-row small {
    font-size: 11px;
  }

  .stl-amount-box {
    padding: 10px 11px 7px;
  }

  .stl-amount-input input,
  .stl-zero {
    font-size: 31px;
  }

  .stl-category-grid button.stl-category-button {
    min-height: 61px;
    font-size: 12px;
  }

  .stl-donut-layout {
    gap: 10px;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.25fr);
  }

  .stl-donut-legend {
    gap: 7px;
  }

  .stl-donut-legend li {
    gap: 5px;
  }

  .stl-record-top .stl-money strong {
    font-size: 13px;
  }

  .stl-record-top .stl-money small {
    font-size: 11px;
  }

  .stl-book-figures {
    gap: 7px;
  }
}

@media (max-width: 359px) {
  .stl-header {
    padding-left: 10px;
    padding-right: 7px;
    gap: 4px;
  }

  .stl-brand-icon,
  .stl-brand small {
    display: none;
  }

  .stl-brand h2 {
    font-size: 16px;
    white-space: nowrap;
  }

  .stl-season button {
    min-width: 54px;
    padding: 6px 3px;
  }

  .stl-rate {
    grid-template-columns: max-content 73px max-content minmax(44px, 1fr) 44px;
    gap: 4px;
    font-size: 11px;
  }

  .stl-rate-wrap {
    padding-left: 10px;
    padding-right: 6px;
  }

  .stl-layout {
    padding: 9px;
    gap: 10px;
  }

  .stl-card {
    padding: 12px;
    border-radius: 15px;
  }

  .stl-day-stepper {
    grid-template-columns: 44px 73px 44px;
  }

  .stl-day-stepper select {
    font-size: 13px;
  }

  .stl-form .stl-day-row h3 {
    font-size: 15px;
  }

  .stl-category-grid,
  .stl-quick-amounts,
  .stl-payment-grid {
    gap: 5px;
  }

  .stl-quick-amounts button,
  .stl-payment-grid button {
    font-size: 12px;
  }

  .stl-category-grid button.stl-category-button {
    font-size: 11px;
  }

  .stl-donut-layout {
    gap: 8px;
    grid-template-columns: minmax(0, 0.78fr) minmax(0, 1.22fr);
  }

  .stl-donut-legend li,
  .stl-donut-legend li strong {
    font-size: 11px;
  }

  .stl-record-top {
    grid-template-columns: 34px minmax(0, 1fr) minmax(0, 42%);
    gap: 6px;
  }

  .stl-record-icon {
    width: 34px;
    height: 34px;
  }

  .stl-record-icon svg {
    width: 19px;
    height: 19px;
  }

  .stl-money-large strong {
    font-size: 20px;
  }

  .stl-progress-number {
    font-size: 18px;
  }

  .stl-book-figures .stl-money strong {
    font-size: 12px;
  }

  .stl-two-buttons button {
    font-size: 12px;
  }

  .stl-nav {
    padding-right: 5px;
    padding-left: 5px;
    gap: 2px;
  }
}

@media (max-height: 560px) {
  dialog.stl-dialog {
    padding-top: max(4px, env(safe-area-inset-top, 0px));
    padding-bottom: 0;
  }

  .stl-header {
    padding-top: 4px;
    padding-bottom: 4px;
  }

  .stl-brand small {
    display: none;
  }

  .stl-rate-wrap {
    padding-top: 1px;
    padding-bottom: 1px;
  }

  .stl-nav {
    padding-top: 3px;
    padding-bottom: max(3px, env(safe-area-inset-bottom, 0px));
  }

  .stl-nav button {
    min-height: 44px;
    padding-top: 5px;
    padding-bottom: 5px;
  }

  .stl-nav-icon {
    display: none;
  }

  .stl-notice,
  .stl-storage-warning {
    padding-top: 0;
    padding-bottom: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .stl-shell *,
  .stl-shell *::before,
  .stl-shell *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }

  .stl-shell button:not(:disabled):active {
    transform: none;
  }
}
`;
