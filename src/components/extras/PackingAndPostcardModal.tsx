import * as React from 'react';
import { isAndroidNativeApp, saveAndroidFile } from '../../utils/nativeBridge';
import {
  PACKING_CATEGORIES,
  SEASON_COMPARISON_RADAR,
  SUMMER_PACKING_LIST,
  WINTER_PACKING_LIST,
} from '../../data/packing-lists';
import type {
  PackingCategory,
  PackingItem,
  SeasonRadarDimension,
} from '../../data/packing-lists';
import {
  STAMP_DESIGN_CATALOG,
  STAMP_DESIGN_LIST,
} from '../../types/stamps';
import type { CollectedStamp, StampDesignId } from '../../types/stamps';
import type { Season, Spot } from '../../types/travel';

type ModalTab = 'packing' | 'radar' | 'postcard';

export interface PackingAndPostcardModalProps {
  open: boolean;
  initialTab?: 'packing' | 'radar' | 'postcard';
  season: Season;
  allPois: Spot[];
  collectedStamps: Record<string, CollectedStamp>;
  onClose: () => void;
}

const SEASON_NAMES: Record<Season, string> = {
  winter: '冬季',
  summer: '夏季',
};

const SEASONS: readonly Season[] = ['winter', 'summer'];

const TABS: ReadonlyArray<{
  id: ModalTab;
  label: string;
  fullLabel: string;
  english: string;
}> = [
  {
    id: 'packing',
    label: '30 天清单',
    fullLabel: '冬夏 30 天打包清单',
    english: 'PACKING',
  },
  {
    id: 'radar',
    label: '双季雷达',
    fullLabel: '冬 vs 夏 7 维全景对比雷达',
    english: 'SEASONS',
  },
  {
    id: 'postcard',
    label: '明信片工坊',
    fullLabel: '旅途明信片定制工坊',
    english: 'POSTCARD',
  },
];

type IconName =
  | 'close'
  | 'packing'
  | 'radar'
  | 'postcard'
  | 'reset'
  | 'plus'
  | 'trash'
  | 'download'
  | 'check'
  | 'snow'
  | 'sun';

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    close: <path d="M6 6l12 12M18 6L6 18" />,
    packing: (
      <>
        <rect x="4" y="6" width="16" height="15" rx="3" />
        <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M8 10v7m8-7v7M7 21v1m10-1v1" />
      </>
    ),
    radar: (
      <>
        <path d="M12 2l7.8 3.8 2 8.5-5.5 6.8H7.7l-5.5-6.8 2-8.5Z" />
        <path d="M12 6l5 3.3-1 6.2-5 1.5-4-4 2-5ZM12 2v4m9.8 8.3L16 15.5M7.7 21.1 11 17" />
      </>
    ),
    postcard: (
      <>
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="M12 7v10M5 10h4m-4 3h4m-4 3h3M15 7h4v4h-4zm0 8h4" />
      </>
    ),
    reset: (
      <>
        <path d="M3 11a9 9 0 1 1 2.6 7M3 4v7h7" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    trash: (
      <>
        <path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6m4-6v6" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />
      </>
    ),
    check: <path d="m4 12 5 5L20 6" />,
    snow: (
      <>
        <path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 4l3 3 3-3m-6 16 3-3 3 3M3.5 10.5l4-1-1-4m11 13-1-4 4-1m-17 0 4 1-1 4m11-13-1 4 4 1" />
      </>
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="4.5" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}

const PACKING_STORAGE_KEY = 'seichi-junrei-packing-v1';

const PACKING_LISTS: Record<Season, readonly PackingItem[]> = {
  winter: WINTER_PACKING_LIST,
  summer: SUMMER_PACKING_LIST,
};

interface PackingPage {
  checked: string[];
  custom: PackingItem[];
}

type PackingBook = Record<Season, PackingPage>;

interface PackingSnapshot {
  book: PackingBook;
  saved: boolean;
}

function emptyPage(): PackingPage {
  return { checked: [], custom: [] };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function decodePackingPage(value: unknown, season: Season): PackingPage {
  if (!isObject(value)) return emptyPage();

  const knownIds = new Set(PACKING_LISTS[season].map((item) => item.id));
  const custom: PackingItem[] = [];

  if (Array.isArray(value.custom)) {
    for (const entry of value.custom) {
      if (!isObject(entry)) continue;
      const category = PACKING_CATEGORIES.find((item) => item.id === entry.category);
      if (
        !category ||
        typeof entry.id !== 'string' ||
        !entry.id.startsWith(`custom-${season}-`) ||
        entry.id.length > 128 ||
        knownIds.has(entry.id) ||
        typeof entry.name !== 'string' ||
        !entry.name.trim()
      ) {
        continue;
      }

      knownIds.add(entry.id);
      custom.push({
        id: entry.id,
        name: entry.name.trim().slice(0, 48),
        category: category.id,
        note: '自定义物品',
        essential: entry.essential === true,
      });
    }
  }

  const checked = new Set<string>();
  if (Array.isArray(value.checked)) {
    for (const id of value.checked) {
      if (typeof id === 'string' && knownIds.has(id)) checked.add(id);
    }
  }

  return { checked: Array.from(checked), custom };
}

function loadPacking(): PackingSnapshot {
  const empty: PackingBook = { winter: emptyPage(), summer: emptyPage() };

  if (typeof window === 'undefined') {
    return { book: empty, saved: false };
  }

  try {
    const raw = window.localStorage.getItem(PACKING_STORAGE_KEY);
    if (raw === null) return { book: empty, saved: true };
    const value: unknown = JSON.parse(raw);

    if (!isObject(value)) return { book: empty, saved: false };

    return {
      book: {
        winter: decodePackingPage(value.winter, 'winter'),
        summer: decodePackingPage(value.summer, 'summer'),
      },
      saved: true,
    };
  } catch {
    return { book: empty, saved: false };
  }
}

function usePackingBook() {
  const [snapshot, setSnapshot] = React.useState<PackingSnapshot>(loadPacking);
  const current = React.useRef(snapshot);

  React.useEffect(() => {
    function synchronize(event: StorageEvent) {
      if (event.key !== PACKING_STORAGE_KEY && event.key !== null) return;
      if (!current.current.saved) return;
      const fresh = loadPacking();
      if (!fresh.saved) return;
      current.current = fresh;
      setSnapshot(fresh);
    }

    window.addEventListener('storage', synchronize);
    return () => window.removeEventListener('storage', synchronize);
  }, []);

  function update(season: Season, edit: (page: PackingPage) => PackingPage) {
    const previous = current.current;
    const fresh = previous.saved ? loadPacking() : previous;
    const source = fresh.saved ? fresh.book : previous.book;
    const book: PackingBook = {
      ...source,
      [season]: edit(source[season]),
    };

    let saved = true;
    try {
      window.localStorage.setItem(PACKING_STORAGE_KEY, JSON.stringify(book));
    } catch {
      saved = false;
    }

    const next = { book, saved };
    current.current = next;
    setSnapshot(next);
  }

  return { book: snapshot.book, saved: snapshot.saved, update };
}

function ProgressRing({
  completed,
  total,
  season,
}: {
  completed: number;
  total: number;
  season: Season;
}) {
  const ratio = total > 0 ? completed / total : 0;
  const percent = Math.round(ratio * 100);
  const radius = 39;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      className="sjx-ring"
      role="progressbar"
      aria-label="总打包完成度"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={completed}
      aria-valuetext={`${completed} / ${total}，已完成 ${percent}%`}
    >
      <svg viewBox="0 0 96 96" aria-hidden="true">
        <circle cx="48" cy="48" r={radius} fill="none" stroke="#dfe8e5" strokeWidth="7" />
        <circle
          className="sjx-ring-value"
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke={season === 'winter' ? '#387da8' : '#20836b'}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          transform="rotate(-90 48 48)"
        />
        <text x="48" y="48" textAnchor="middle" fontSize="21" fontWeight="750" fill="#233f46">
          {percent}%
        </text>
        <text x="48" y="64" textAnchor="middle" fontSize="10" fill="#53716f">
          已打包
        </text>
      </svg>
    </div>
  );
}

function PackingPanel({ initialSeason }: { initialSeason: Season }) {
  const { book, saved, update } = usePackingBook();
  const [season, setSeason] = React.useState<Season>(initialSeason);
  const [filter, setFilter] = React.useState<PackingCategory | 'all'>('all');
  const [essentialOnly, setEssentialOnly] = React.useState(false);
  const [customName, setCustomName] = React.useState('');
  const [customCategory, setCustomCategory] = React.useState<PackingCategory>('luggage');
  const [customEssential, setCustomEssential] = React.useState(false);
  const [notice, setNotice] = React.useState('');
  const [resetHistory, setResetHistory] = React.useState<string[] | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const page = book[season];
  const items = React.useMemo(
    () => [...page.custom, ...PACKING_LISTS[season]],
    [page.custom, season],
  );
  const checked = React.useMemo(() => new Set(page.checked), [page.checked]);
  const completed = items.filter((item) => checked.has(item.id)).length;
  const core = items.filter((item) => item.essential);
  const coreRemaining = core.filter((item) => !checked.has(item.id)).length;
  const visibleItems = items.filter(
    (item) =>
      (filter === 'all' || item.category === filter) &&
      (!essentialOnly || item.essential),
  );

  function selectSeason(next: Season) {
    if (next === season) return;
    setSeason(next);
    setFilter('all');
    setEssentialOnly(false);
    setCustomName('');
    setCustomCategory('luggage');
    setCustomEssential(false);
    setNotice('');
    setResetHistory(null);
  }

  function toggleItem(id: string, selected: boolean) {
    update(season, (old) => {
      const ids = new Set(old.checked);
      if (selected) ids.add(id);
      else ids.delete(id);
      return { ...old, checked: Array.from(ids) };
    });
    setResetHistory(null);
    setNotice('');
  }

  function resetCurrentSeason() {
    if (completed === 0) return;
    setResetHistory([...page.checked]);
    update(season, (old) => ({ ...old, checked: [] }));
    setNotice(`已清空${SEASON_NAMES[season]}勾选，自定义物品已保留。`);
  }

  function undoReset() {
    if (!resetHistory) return;
    const previous = new Set(resetHistory);
    update(season, (old) => {
      const available = [...PACKING_LISTS[season], ...old.custom];
      const selected = new Set(old.checked);
      for (const item of available) {
        if (previous.has(item.id)) selected.add(item.id);
      }
      return { ...old, checked: Array.from(selected) };
    });
    setResetHistory(null);
    setNotice('已恢复重置前的勾选。');
  }

  function addItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = customName.trim().replace(/\s+/g, ' ');
    if (!name) {
      setNotice('请填写物品名称。');
      inputRef.current?.focus();
      return;
    }
    if (items.some((item) => item.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
      setNotice('这件物品已经在当前季清单中。');
      inputRef.current?.focus();
      return;
    }

    update(season, (old) => {
      const prefix = `custom-${season}-${Date.now().toString(36)}`;
      let id = prefix;
      let suffix = 1;
      while (old.custom.some((item) => item.id === id)) {
        id = `${prefix}-${suffix}`;
        suffix += 1;
      }

      const item: PackingItem = {
        id,
        name,
        category: customCategory,
        note: '自定义物品',
        essential: customEssential,
      };
      return { ...old, custom: [item, ...old.custom] };
    });

    setFilter(customCategory);
    setEssentialOnly(false);
    setCustomName('');
    setCustomEssential(false);
    setResetHistory(null);
    setNotice(`已添加「${name}」。`);
    inputRef.current?.focus();
  }

  function removeCustomItem(item: PackingItem) {
    update(season, (old) => ({
      checked: old.checked.filter((id) => id !== item.id),
      custom: old.custom.filter((entry) => entry.id !== item.id),
    }));
    setResetHistory(null);
    setNotice(`已移除「${item.name}」。`);
  }

  return (
    <div className="sjx-packing">
      <div className="sjx-section-heading">
        <div>
          <div className="sjx-eyebrow">01 / PACKING LIST</div>
          <h3>{SEASON_NAMES[season]} 30 天打包清单</h3>
        </div>
        <div className="sjx-segment" role="group" aria-label="查看不同季节的清单">
          {SEASONS.map((choice) => (
            <button
              type="button"
              key={choice}
              aria-pressed={season === choice}
              onClick={() => selectSeason(choice)}
            >
              <Icon name={choice === 'winter' ? 'snow' : 'sun'} size={17} />
              {SEASON_NAMES[choice]}
            </button>
          ))}
        </div>
      </div>

      <div className={`sjx-summary sjx-summary-${season}`}>
        <ProgressRing completed={completed} total={items.length} season={season} />
        <div className="sjx-summary-text" aria-live="polite">
          <div className="sjx-total">
            <strong>{completed}</strong>
            <span> / {items.length} 件已入箱</span>
          </div>
          <p>
            {completed === items.length
              ? '全部就绪，祝你一路顺风。'
              : `还差 ${items.length - completed} 件，按分类逐项检查。`}
          </p>
          <p className={coreRemaining > 0 ? 'sjx-red' : 'sjx-green'}>
            {coreRemaining > 0
              ? `必带核心物品还差 ${coreRemaining} 件`
              : '必带核心物品已全部备齐'}
          </p>
        </div>
        <button
          type="button"
          className="sjx-outline sjx-reset"
          disabled={completed === 0}
          onClick={resetCurrentSeason}
        >
          <Icon name="reset" size={16} />
          重置本季勾选
        </button>
      </div>

      {!saved && (
        <p role="alert" className="sjx-warning">
          本地存储暂时不可用，当前改动仅保留在本次打开的手帖中。
        </p>
      )}

      <div className="sjx-filter-bar" role="group" aria-label="按分类筛选物品">
        <button
          type="button"
          className="sjx-chip"
          aria-pressed={filter === 'all'}
          onClick={() => setFilter('all')}
        >
          全部 <span>{completed}/{items.length}</span>
        </button>
        {PACKING_CATEGORIES.map((category) => {
          const group = items.filter((item) => item.category === category.id);
          const count = group.filter((item) => checked.has(item.id)).length;
          return (
            <button
              type="button"
              className="sjx-chip"
              key={category.id}
              aria-pressed={filter === category.id}
              onClick={() => {
                setFilter(category.id);
                setCustomCategory(category.id);
              }}
            >
              {category.short} <span>{count}/{group.length}</span>
            </button>
          );
        })}
        <button
          type="button"
          className="sjx-chip sjx-core-chip"
          aria-pressed={essentialOnly}
          onClick={() => setEssentialOnly((value) => !value)}
        >
          {essentialOnly && <Icon name="check" size={14} />}
          只看必带
        </button>
      </div>

      <form className="sjx-add-form" onSubmit={addItem}>
        <label className="sjx-field">
          <span>添加自定义物品</span>
          <input
            ref={inputRef}
            type="text"
            value={customName}
            maxLength={48}
            required
            autoComplete="off"
            onChange={(event) => {
              setCustomName(event.currentTarget.value);
              setNotice('');
            }}
          />
        </label>
        <label className="sjx-field">
          <span>所属分类</span>
          <select
            value={customCategory}
            onChange={(event) => setCustomCategory(event.currentTarget.value as PackingCategory)}
          >
            {PACKING_CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>{category.short}</option>
            ))}
          </select>
        </label>
        <label className="sjx-check-label">
          <input
            type="checkbox"
            checked={customEssential}
            onChange={(event) => setCustomEssential(event.currentTarget.checked)}
          />
          标为必带
        </label>
        <button type="submit" className="sjx-primary">
          <Icon name="plus" size={17} />
          添加物品
        </button>
      </form>

      <div className="sjx-pack-notice" role="status">
        <span>{notice || (saved ? '勾选与自定义物品自动保存在此浏览器。' : '')}</span>
        {resetHistory && (
          <button type="button" className="sjx-text-button" onClick={undoReset}>
            撤销重置
          </button>
        )}
      </div>

      {visibleItems.length === 0 && (
        <div className="sjx-empty">当前筛选条件下没有物品，可以切换分类或关闭必带筛选。</div>
      )}

      {PACKING_CATEGORIES.map((category, index) => {
        const rows = visibleItems.filter((item) => item.category === category.id);
        if (rows.length === 0) return null;
        const done = rows.filter((item) => checked.has(item.id)).length;

        return (
          <section className="sjx-category" key={category.id}>
            <div className="sjx-category-heading">
              <span className="sjx-category-index">{String(index + 1).padStart(2, '0')}</span>
              <h4>{category[season]}</h4>
              <span className="sjx-category-count">{done} / {rows.length}</span>
            </div>
            <div className="sjx-item-grid">
              {rows.map((item) => {
                const selected = checked.has(item.id);
                const custom = item.id.startsWith('custom-');
                return (
                  <div
                    key={item.id}
                    className={`sjx-item${selected ? ' is-checked' : ''}`}
                  >
                    <label className="sjx-item-label">
                      <input
                        type="checkbox"
                        checked={selected}
                        aria-label={item.name}
                        onChange={(event) => toggleItem(item.id, event.currentTarget.checked)}
                      />
                      <span className="sjx-item-copy">
                        <span className="sjx-item-title">
                          <span>{item.name}</span>
                          {item.essential && <b className="sjx-required">必带</b>}
                        </span>
                        <small>{item.note}</small>
                      </span>
                    </label>
                    {custom && (
                      <button
                        type="button"
                        className="sjx-delete"
                        aria-label={`删除自定义物品 ${item.name}`}
                        title="删除自定义物品"
                        onClick={() => removeCustomItem(item)}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

const RADAR_CX = 190;
const RADAR_CY = 171;
const RADAR_RADIUS = 104;
const RADAR_COUNT = 7;

function radarPoint(index: number, radius: number): [number, number] {
  const angle = (index * Math.PI * 2) / RADAR_COUNT - Math.PI / 2;
  return [
    RADAR_CX + radius * Math.cos(angle),
    RADAR_CY + radius * Math.sin(angle),
  ];
}

function pointString(point: [number, number]): string {
  return `${point[0].toFixed(2)},${point[1].toFixed(2)}`;
}

function radarPolygon(score: (dimension: SeasonRadarDimension) => number): string {
  return SEASON_COMPARISON_RADAR.map((dimension, index) =>
    pointString(radarPoint(index, (score(dimension) / 100) * RADAR_RADIUS)),
  ).join(' ');
}

function radarLabelLines(dimension: SeasonRadarDimension): string[] {
  if (dimension.label.length <= 5) return [dimension.label];
  const split = dimension.id === 'lightness' ? 5 : 4;
  return [dimension.label.slice(0, split), dimension.label.slice(split)];
}

function RadarPanel() {
  const [selected, setSelected] = React.useState(0);
  const active = SEASON_COMPARISON_RADAR[selected];
  const chartId = React.useId();
  const iceId = `${chartId}-ice`;
  const greenId = `${chartId}-green`;

  if (!active) return null;

  return (
    <div className="sjx-radar-panel">
      <div className="sjx-section-heading">
        <div>
          <div className="sjx-eyebrow">02 / SEASONAL ATLAS</div>
          <h3>冬 vs 夏 · 7 维全景对比雷达</h3>
          <p className="sjx-description">
            根据 30 天路线体验估分，满分 100。越靠近外圈，优势越明显。
          </p>
        </div>
      </div>

      <div className="sjx-radar-layout">
        <section className="sjx-chart-card" aria-label="冬夏七维对比图">
          <div className="sjx-chart-legend">
            <span><i className="sjx-ice-dot" /> 冬季</span>
            <span><i className="sjx-green-dot" /> 夏季</span>
            <small>点选或悬停查看</small>
          </div>

          <svg
            className="sjx-radar-svg"
            viewBox="0 0 380 342"
            role="group"
            aria-label="七个可交互的季节对比维度"
          >
            <defs>
              <linearGradient id={iceId} x1="0" y1="0" x2="0.4" y2="1">
                <stop offset="0%" stopColor="#7ecbf5" stopOpacity="0.57" />
                <stop offset="100%" stopColor="#65a8d5" stopOpacity="0.19" />
              </linearGradient>
              <linearGradient id={greenId} x1="0" y1="0" x2="0.9" y2="1">
                <stop offset="0%" stopColor="#5bcaa2" stopOpacity="0.43" />
                <stop offset="100%" stopColor="#26a57e" stopOpacity="0.23" />
              </linearGradient>
            </defs>

            {[100, 75, 50, 25].map((level, index) => (
              <polygon
                key={level}
                points={radarPolygon(() => level)}
                fill={index % 2 === 0 ? '#f1f6f4' : '#fcfdfb'}
                stroke={level === 100 ? '#a8bfbd' : '#c9d9d6'}
                strokeWidth={level === 100 ? 1.1 : 0.8}
                strokeDasharray={level === 100 ? undefined : '3 3'}
              />
            ))}

            <polygon
              points={[
                `${RADAR_CX},${RADAR_CY}`,
                pointString(radarPoint(selected - 0.5, 116)),
                pointString(radarPoint(selected + 0.5, 116)),
              ].join(' ')}
              fill="#dbeae4"
              opacity="0.64"
            />

            {SEASON_COMPARISON_RADAR.map((dimension, index) => {
              const [x, y] = radarPoint(index, RADAR_RADIUS);
              return (
                <line
                  key={dimension.id}
                  x1={RADAR_CX}
                  y1={RADAR_CY}
                  x2={x}
                  y2={y}
                  stroke={selected === index ? '#4b8b83' : '#bccfcb'}
                  strokeWidth={selected === index ? 1.7 : 0.9}
                />
              );
            })}

            {[25, 50, 75, 100].map((level) => (
              <text
                key={level}
                x={RADAR_CX + 5}
                y={RADAR_CY - (level * RADAR_RADIUS) / 100 + 3}
                fontSize="8.5"
                fill="#66837f"
              >
                {level}
              </text>
            ))}

            <polygon
              points={radarPolygon((dimension) => dimension.winter)}
              fill={`url(#${iceId})`}
              stroke="#398bc2"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <polygon
              points={radarPolygon((dimension) => dimension.summer)}
              fill={`url(#${greenId})`}
              stroke="#188a69"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />

            {SEASON_COMPARISON_RADAR.map((dimension, index) => {
              const [wx, wy] = radarPoint(index, (dimension.winter * RADAR_RADIUS) / 100);
              const [sx, sy] = radarPoint(index, (dimension.summer * RADAR_RADIUS) / 100);
              const radius = index === selected ? 4.8 : 3.2;
              return (
                <g key={dimension.id} pointerEvents="none">
                  {index === selected && (
                    <>
                      <circle cx={wx} cy={wy} r="9" fill="#56b2e9" opacity="0.22" />
                      <circle cx={sx} cy={sy} r="9" fill="#2bb58b" opacity="0.22" />
                    </>
                  )}
                  <circle
                    cx={wx}
                    cy={wy}
                    r={radius}
                    fill="#398bc2"
                    stroke="#fff"
                    strokeWidth="1.4"
                  />
                  <rect
                    x={sx - radius * 0.82}
                    y={sy - radius * 0.82}
                    width={radius * 1.64}
                    height={radius * 1.64}
                    transform={`rotate(45 ${sx} ${sy})`}
                    fill="#168465"
                    stroke="#fff"
                    strokeWidth="1.3"
                  />
                </g>
              );
            })}

            {SEASON_COMPARISON_RADAR.map((dimension, index) => {
              const [x, y] = radarPoint(index, 149);
              const lines = radarLabelLines(dimension);
              const isActive = selected === index;

              return (
                <g
                  key={dimension.id}
                  className="sjx-radar-target"
                  role="button"
                  tabIndex={0}
                  aria-pressed={isActive}
                  aria-label={`${dimension.label}，冬季 ${dimension.winter} 分，夏季 ${dimension.summer} 分。${dimension.insight}`}
                  onMouseEnter={() => setSelected(index)}
                  onFocus={() => setSelected(index)}
                  onClick={() => setSelected(index)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelected(index);
                    }
                  }}
                >
                  <title>{`${dimension.label} · 冬 ${dimension.winter} / 夏 ${dimension.summer}`}</title>
                  <polygon
                    fill="transparent"
                    points={[
                      `${RADAR_CX},${RADAR_CY}`,
                      pointString(radarPoint(index - 0.5, 290)),
                      pointString(radarPoint(index + 0.5, 290)),
                    ].join(' ')}
                  />
                  <g transform={`translate(${x} ${y})`}>
                    <rect
                      className="sjx-radar-label-box"
                      x="-38"
                      y={lines.length === 1 ? -19 : -25}
                      width="76"
                      height={lines.length === 1 ? 39 : 52}
                      rx="9"
                      fill={isActive ? '#e5f0ed' : 'transparent'}
                      stroke={isActive ? '#9dbdb4' : 'transparent'}
                      strokeWidth="1"
                    />
                    {lines.map((line, lineIndex) => (
                      <text
                        key={lineIndex}
                        x="0"
                        y={(lines.length === 1 ? -3 : -10) + lineIndex * 14}
                        textAnchor="middle"
                        fontSize="12.2"
                        fontWeight={isActive ? '750' : '550'}
                        fill={isActive ? '#154f46' : '#344f53'}
                      >
                        {line}
                      </text>
                    ))}
                    <text
                      x="0"
                      y={lines.length === 1 ? 12 : 19}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                    >
                      <tspan fill="#2878af">{dimension.winter}</tspan>
                      <tspan fill="#8ca09c"> / </tspan>
                      <tspan fill="#157657">{dimension.summer}</tspan>
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </section>

        <section className="sjx-radar-detail" aria-live="polite" aria-atomic="true">
          <div className="sjx-eyebrow">DIMENSION {String(selected + 1).padStart(2, '0')} / 07</div>
          <h4>{active.label}</h4>
          <p className="sjx-insight">{active.insight}</p>

          {SEASONS.map((season) => (
            <div key={season} className={`sjx-score sjx-score-${season}`}>
              <div className="sjx-score-heading">
                <span>
                  <Icon name={season === 'winter' ? 'snow' : 'sun'} size={18} />
                  {SEASON_NAMES[season]}
                </span>
                <strong>{active[season]}<small> / 100</small></strong>
              </div>
              <div className="sjx-score-track" aria-hidden="true">
                <div style={{ width: `${active[season]}%` }} />
              </div>
              <p>{season === 'winter' ? active.winterNote : active.summerNote}</p>
            </div>
          ))}

          <div className="sjx-radar-difference">
            {active.winter === active.summer
              ? '这一维度两季得分相同。'
              : `${active.winter > active.summer ? '冬季' : '夏季'}在这一维度高出 ${Math.abs(active.winter - active.summer)} 分。`}
          </div>
        </section>
      </div>

      <h4 className="sjx-subtitle">两季各有一段值得专程奔赴的旅途</h4>
      <div className="sjx-season-cards">
        <article className="sjx-season-card sjx-winter-card">
          <div className="sjx-season-symbol"><Icon name="snow" size={32} /></div>
          <div className="sjx-eyebrow">WINTER / 冬の便り</div>
          <h4>雪灯亮起，车厢里有炉火</h4>
          <p>小樽运河的煤气灯、津轻暖炉列车、北海道冰雪活动，还有夜归后的露天私汤。</p>
          <div className="sjx-card-tags">
            <span>冰雪祭典</span><span>限定铁道</span><span>雪见温泉</span>
          </div>
        </article>
        <article className="sjx-season-card sjx-summer-card">
          <div className="sjx-season-symbol"><Icon name="sun" size={32} /></div>
          <div className="sjx-eyebrow">SUMMER / 夏の便り</div>
          <h4>渡轮靠岸，风吹过花田</h4>
          <p>濑户内海的岛屿、青绿的宇治川、京都纳凉床，以及傍晚仍然明亮的海岸车窗。</p>
          <div className="sjx-card-tags">
            <span>蓝海跳岛</span><span>夏日花海</span><span>轻装散步</span>
          </div>
        </article>
      </div>
      <p className="sjx-footnote">
        分数用于比较旅行偏好。天气、花期、节庆日期、实际班次和住宿价格以出发时的信息为准。
      </p>
    </div>
  );
}

/**
 * 随附的邮戳契约定义了十套设计目录。
 * StationStampSvg 与离屏 Canvas 使用同一组矢量路径和目录印色。
 */
type StampFrame = 'circle' | 'oval' | 'octagon' | 'square';

interface StampArtwork {
  frame: StampFrame;
  short: string;
  title: string;
  roman: string;
  lines: string;
  solid: string;
}

const SERIF_FONT =
  '"Songti SC","Noto Serif CJK SC","Source Han Serif SC","Yu Mincho","Hiragino Mincho ProN","SimSun",serif';
const PEN_FONT =
  '"STKaiti","KaiTi","Kaiti SC","HanziPen SC","Yuji Syuku","Yu Mincho","Noto Serif CJK SC",cursive';
const SANS_FONT =
  '"Avenir Next","Segoe UI","Noto Sans CJK SC","Microsoft YaHei",sans-serif';

function circlePath(x: number, y: number, radius: number): string {
  return `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0Z`;
}

const STAMP_FRAMES: Record<StampFrame, string> = {
  circle: `${circlePath(60, 60, 57)} ${circlePath(60, 60, 53)}`,
  oval:
    'M3 60a57 48 0 1 0 114 0a57 48 0 1 0-114 0Z M7 60a53 44 0 1 0 106 0a53 44 0 1 0-106 0Z',
  octagon:
    'M36 4H84L116 36V84L84 116H36L4 84V36Z M38 8H82L112 38V82L82 112H38L8 82V38Z',
  square:
    'M23 6H97Q114 6 114 23V97Q114 114 97 114H23Q6 114 6 97V23Q6 6 23 6Z M24 10H96Q110 10 110 24V96Q110 110 96 110H24Q10 110 10 96V24Q10 10 24 10Z',
};

function stampWheelPaths(): string {
  let result = `${circlePath(52, 56, 22)} ${circlePath(52, 56, 19)} ${circlePath(52, 56, 3)}`;
  for (let i = 0; i < 16; i += 1) {
    const angle = (i * Math.PI) / 8;
    const x = 52 + Math.cos(angle) * 22;
    const y = 56 + Math.sin(angle) * 22;
    result += ` M52 56L${x.toFixed(2)} ${y.toFixed(2)}`;
    if (i % 2 === 0) {
      result += ` ${circlePath(x, y, 2.1)}`;
    }
  }
  return `${result} M52 56L39 82H65Z M77 49H99M88 38V60M80 41L96 57M80 57L96 41M75 73H99`;
}

function stampLilyPaths(): string {
  let result = 'M75 83Q72 42 92 35M74 82Q63 69 66 53Q77 62 75 82M75 83Q92 70 96 57Q99 76 75 83';
  for (let i = 0; i < 7; i += 1) {
    const x = 87 - i * 1.8;
    const y = 36 + i * 5.5;
    result += ` M${x} ${y}q7 0 8 4q-3 3-6 0q1-2-2-4`;
  }
  return result;
}

const STAMP_ART: Record<StampDesignId, StampArtwork> = {
  'tokyo-shimokita': {
    frame: 'circle',
    short: '东京',
    title: '東京',
    roman: 'SHIMOKITA',
    lines:
      'M22 82H99M26 81Q40 59 43 34Q46 59 60 81M32 70H54M36 58H50M39 47H47M43 34V29M31 71L48 57M54 71L37 57M37 57L46 47M49 57L40 47M72 63L92 38M76 66L96 41M90 38L94 32L101 37L96 43M72 65L83 72M65 71L74 77M21 77H29M86 77H100',
    solid:
      'M68 57Q60 54 57 60Q54 65 60 69Q53 77 62 82Q70 87 77 79Q86 83 89 76Q92 68 80 65L75 60Q73 56 68 57ZM42 32L44 32L44 40H42Z',
  },
  'chichibu-bridge': {
    frame: 'oval',
    short: '秩父',
    title: '秩父',
    roman: 'CHICHIBU',
    lines:
      'M15 58L30 44L41 51L58 34L76 50L84 42L104 58M17 62H103M20 67H100M25 67V81M95 67V81M29 78Q60 47 91 78M35 67V72M47 67V64M73 67V64M85 67V72M17 82Q27 78 37 82T57 82T77 82T97 82M44 43Q48 47 52 43M71 39Q75 43 79 39',
    solid:
      'M19 57H101V61H19ZM19 68H23V79H19ZM97 68H101V79H97ZM31 38l2 3 4-1-2 4 2 3-4-1-3 3v-4l-4-2 4-1Z',
  },
  'uji-byodoin': {
    frame: 'octagon',
    short: '宇治',
    title: '宇治',
    roman: 'UJI RIVER',
    lines:
      'M16 71H104M22 71V55M37 71V55M47 71V49M73 71V49M83 71V55M98 71V55M50 70V55H70V70M60 55V70M44 49H76M20 55H40M80 55H100M60 33V39M55 33L60 37L65 33M15 77Q26 73 37 77T59 77T81 77T103 77M22 83Q31 80 40 83T58 83T76 83T94 83M77 38Q82 33 87 38Q91 34 96 35',
    solid:
      'M15 54Q25 52 30 44Q36 52 45 54ZM38 48Q52 45 60 36Q68 45 82 48ZM75 54Q85 52 90 44Q95 52 105 54ZM45 50H75V53H45Z',
  },
  'gifu-sweets': {
    frame: 'square',
    short: '岐阜',
    title: '岐阜',
    roman: 'GIFU SWEETS',
    lines:
      'M17 42H68V72H17ZM20 47H65M24 47V71M31 47V71M38 47V71M45 47V71M52 47V71M59 47V71M16 78H101M67 72Q70 62 75 59Q69 54 78 50Q76 45 84 42Q91 47 88 52Q98 54 94 60Q100 64 100 72ZM75 59Q85 62 94 60M78 50Q84 54 89 52M70 66Q84 70 97 66M17 83H103',
    solid:
      'M14 41L27 33H57L71 41ZM17 73H66V76H17ZM69 73H99V77H69ZM82 37Q91 34 90 42Q84 43 82 37Z',
  },
  'dogo-onsen': {
    frame: 'circle',
    short: '道后',
    title: '道後',
    roman: 'DOGO ONSEN',
    lines:
      'M20 78H100M25 78V58H95V78M38 57V46H82V57M49 44V36H71V44M29 66H91M34 66V77M43 66V77M52 66V77M68 66V77M77 66V77M86 66V77M56 77V68H64V77M20 83Q29 80 38 83T56 83T74 83T92 83M27 51Q20 47 26 42Q31 38 26 34M93 51Q86 47 92 42Q97 38 92 34M54 33Q61 28 67 32',
    solid:
      'M17 59Q33 55 39 48L45 55H75L81 48Q87 55 103 59ZM35 46L46 39H74L85 46ZM45 36L55 30H65L75 36Z',
  },
  'nagasaki-tram': {
    frame: 'circle',
    short: '长崎',
    title: '長崎',
    roman: 'NAGASAKI',
    lines:
      'M17 80H103M19 74V49L32 36L45 49V74M32 30V40M28 34H36M25 59Q32 47 39 59V66H25ZM32 54V66M25 61H39M53 51Q53 46 58 46H90Q96 46 96 52V72H53ZM58 51H91V62H58ZM74 51V62M53 66H96M63 46L72 37L81 46M71 37L80 31M51 76H99M56 82L64 76M94 82L86 76',
    solid:
      `M17 50L32 33L47 50L43 51L32 40L21 51ZM53 68H96V73H53Z ${circlePath(62, 74, 3)} ${circlePath(87, 74, 3)} ${circlePath(61, 65, 1.6)} ${circlePath(88, 65, 1.6)}`,
  },
  'aomori-ferry': {
    frame: 'circle',
    short: '青森',
    title: '青森',
    roman: 'AOMORI',
    lines:
      'M18 65H102L90 76H32ZM29 65V52H85V65M40 52V44H72V52M53 44V35H63V44M32 58H81M38 55V62M46 55V62M54 55V62M62 55V62M70 55V62M78 55V62M16 80Q27 76 38 80T60 80T82 80T104 80M25 85Q34 82 43 85T61 85T79 85T97 85M87 39Q81 33 78 40Q75 47 84 51Q88 48 92 51Q100 43 95 38Q91 35 87 39M87 39V33',
    solid:
      'M22 69H97L90 76H32ZM53 35H63V40H53ZM86 35Q80 28 76 34Q81 38 86 35Z',
  },
  'sapporo-noria': {
    frame: 'circle',
    short: '札幌',
    title: '札幌',
    roman: 'SAPPORO',
    lines: stampWheelPaths(),
    solid:
      `M23 82H99V85H23ZM76 77H82V82H76ZM86 69H92V82H86ZM95 74H100V82H95Z ${circlePath(52, 56, 3.2)} ${circlePath(88, 49, 2.2)}`,
  },
  'otaru-canal': {
    frame: 'circle',
    short: '小樽',
    title: '小樽',
    roman: 'OTARU',
    lines:
      'M17 69H102M20 69V49L33 40L46 49V69M47 69V49L60 40L73 49V69M24 54H41M51 54H68M28 58V65M37 58V65M55 58V65M64 58V65M17 76Q27 72 37 76T57 76T77 76T97 76M21 83Q31 79 41 83T61 83T81 83T101 83M86 73V49M80 47L77 35H95L92 47ZM86 35V31M79 49H93M82 40H90M86 35V47M75 68Q76 58 86 58Q96 58 97 68',
    solid:
      'M17 50L33 38L49 50H43L33 43L23 50ZM44 50L60 38L76 50H70L60 43L50 50ZM75 35L86 28L97 35ZM79 47H93V50H79ZM81 71H91V75H81Z',
  },
  'suzuran-soya': {
    frame: 'circle',
    short: '宗谷',
    title: '宗谷岬',
    roman: 'CAPE SOYA',
    lines:
      `M17 82H102M20 77L46 34L72 77ZM29 73L46 45L63 73ZM46 48V74M36 62H56M17 69Q23 66 29 69M70 69Q76 66 82 69M20 41Q26 35 32 41Q37 36 42 38 ${stampLilyPaths()}`,
    solid:
      'M46 52L48 58L55 58L49 62L51 69L46 65L41 69L43 62L37 58L44 58ZM18 77H73V81H18Z',
  },
};

function StationStampSvg({ designId }: { designId: StampDesignId }) {
  const art = STAMP_ART[designId];
  const design = STAMP_DESIGN_CATALOG[designId];

  return (
    <svg
      className="sjx-stamp-svg"
      viewBox="0 0 120 120"
      role="img"
      aria-label={design.nameZh}
      data-stamp-design-id={designId}
      style={{ color: design.inkColor }}
    >
      <title>{design.nameZh}</title>
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d={STAMP_FRAMES[art.frame]} strokeWidth="1.65" />
        <path d={art.lines} strokeWidth="1.75" />
      </g>
      <path d={art.solid} fill="currentColor" />
      <g fill="currentColor" textAnchor="middle">
        <text
          x="60"
          y={art.frame === 'oval' ? 31 : 27}
          fontFamily={SERIF_FONT}
          fontSize={art.frame === 'oval' ? 12 : 14}
          fontWeight="700"
        >
          {art.title}
        </text>
        <text
          x="60"
          y={art.frame === 'oval' ? 96 : 98}
          fontFamily={SANS_FONT}
          fontSize="8"
          fontWeight="700"
        >
          {art.roman}
        </text>
      </g>
    </svg>
  );
}

type ThemeId = 'snow' | 'sky' | 'night' | 'lily';

interface PostcardTheme {
  id: ThemeId;
  name: string;
  paper: string;
  ink: string;
  accent: string;
  sky: [string, string, string];
  water: [string, string];
  ridge: string;
  land: string;
  foreground: string;
  sun: string;
  poem: [string, string];
}

const POSTCARD_THEMES: Record<ThemeId, PostcardTheme> = {
  snow: {
    id: 'snow',
    name: '冬雪和纸',
    paper: '#fbf9f1',
    ink: '#28495e',
    accent: '#b55346',
    sky: ['#789fbd', '#d6e5ed', '#f6dfc4'],
    water: ['#b1ccd8', '#4d7890'],
    ridge: '#9eb8c9',
    land: '#678ca1',
    foreground: '#345d73',
    sun: '#fff0ce',
    poem: ['雪の向こうに', '灯る窓'],
  },
  sky: {
    id: 'sky',
    name: '盛夏晴空',
    paper: '#fffaf0',
    ink: '#205065',
    accent: '#cb643e',
    sky: ['#4b9ac8', '#9ed8e8', '#f4eac5'],
    water: ['#70c7cf', '#207e99'],
    ridge: '#80b6b1',
    land: '#458b83',
    foreground: '#27675e',
    sun: '#fff2c7',
    poem: ['波の余白に', '夏をひとつ'],
  },
  night: {
    id: 'night',
    name: '摩天轮星夜',
    paper: '#f7f3e9',
    ink: '#313e62',
    accent: '#b74e5d',
    sky: ['#172344', '#435486', '#c5848b'],
    water: ['#576b93', '#202f57'],
    ridge: '#515f85',
    land: '#303f65',
    foreground: '#1e2c4d',
    sun: '#fff0c6',
    poem: ['星をめぐる', '夜の車輪'],
  },
  lily: {
    id: 'lily',
    name: '铃兰余白',
    paper: '#faf8ed',
    ink: '#38594e',
    accent: '#ae6653',
    sky: ['#c5dbd3', '#e7ede0', '#f8edcd'],
    water: ['#a5cdc5', '#6d9f9e'],
    ridge: '#a8c0ad',
    land: '#779e89',
    foreground: '#416e5c',
    sun: '#fff8dd',
    poem: ['鈴蘭の咲く', '風の便り'],
  },
};

interface PostcardSpec {
  spot: Spot;
  theme: PostcardTheme;
  stampId: StampDesignId;
  recipient: string;
  message: string;
  vertical: boolean;
}

type CanvasContext = CanvasRenderingContext2D;
type CanvasPaint = string | CanvasGradient | CanvasPattern;

const CARD_WIDTH = 888;
const CARD_HEIGHT = 600;
const EXPORT_SCALE = 2;
const CARD_GAP = 24;
const PNG_WIDTH = CARD_WIDTH * EXPORT_SCALE;
const PNG_HEIGHT = (CARD_HEIGHT * 2 + CARD_GAP) * EXPORT_SCALE;
const MAX_MESSAGE_LENGTH = 108;
const MAX_MESSAGE_LINES = 8;

function seededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function fillPath(context: CanvasContext, path: string, color: CanvasPaint) {
  context.fillStyle = color;
  context.fill(new Path2D(path));
}

function strokePath(
  context: CanvasContext,
  path: string,
  color: CanvasPaint,
  thickness = 1,
) {
  context.strokeStyle = color;
  context.lineWidth = thickness;
  context.stroke(new Path2D(path));
}

function box(
  context: CanvasContext,
  x: number,
  y: number,
  width: number,
  height: number,
  color: CanvasPaint,
) {
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
}

function disc(
  context: CanvasContext,
  x: number,
  y: number,
  radius: number,
  color: CanvasPaint,
) {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fillStyle = color;
  context.fill();
}

function line(
  context: CanvasContext,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: CanvasPaint,
  thickness = 1,
) {
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.strokeStyle = color;
  context.lineWidth = thickness;
  context.stroke();
}

function verticalGradient(
  context: CanvasContext,
  from: number,
  to: number,
  colors: readonly string[],
): CanvasGradient {
  const gradient = context.createLinearGradient(0, from, 0, to);
  colors.forEach((color, index) => {
    gradient.addColorStop(index / Math.max(1, colors.length - 1), color);
  });
  return gradient;
}

function drawText(
  context: CanvasContext,
  text: string,
  x: number,
  y: number,
  size: number,
  maxWidth: number,
  color: string,
  family = SERIF_FONT,
  weight = 500,
  align: CanvasTextAlign = 'left',
) {
  context.save();
  context.fillStyle = color;
  context.textBaseline = 'alphabetic';
  context.textAlign = align;
  let fitted = size;
  context.font = `${weight} ${fitted}px ${family}`;
  while (fitted > 12 && context.measureText(text).width > maxWidth) {
    fitted -= 1;
    context.font = `${weight} ${fitted}px ${family}`;
  }
  context.fillText(text, x, y, maxWidth);
  context.restore();
}

function coordinate(value: number, positive: string, negative: string): string {
  return `${Math.abs(value).toFixed(4)}°${value < 0 ? negative : positive}`;
}

function spotCoordinates(spot: Spot): [string, string] {
  return [coordinate(spot.lat, 'N', 'S'), coordinate(spot.lng, 'E', 'W')];
}

function drawPaper(context: CanvasContext, theme: PostcardTheme) {
  box(context, 0, 0, CARD_WIDTH, CARD_HEIGHT, theme.paper);
  const tint = context.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
  tint.addColorStop(0, 'rgba(255,255,255,0.35)');
  tint.addColorStop(0.49, 'rgba(255,250,222,0.03)');
  tint.addColorStop(1, 'rgba(128,101,61,0.065)');
  box(context, 0, 0, CARD_WIDTH, CARD_HEIGHT, tint);
}

function drawPaperGrain(context: CanvasContext, seed: number) {
  const random = seededRandom(seed);
  context.save();
  context.lineCap = 'round';
  for (let layer = 0; layer < 3; layer += 1) {
    context.beginPath();
    const count = layer === 2 ? 380 : 1800;
    for (let i = 0; i < count; i += 1) {
      const x = random() * CARD_WIDTH;
      const y = random() * CARD_HEIGHT;
      const angle = random() * Math.PI;
      const length = layer === 2 ? 3 + random() * 11 : 0.3 + random() * 2.3;
      context.moveTo(x, y);
      context.lineTo(
        x + Math.cos(angle) * length,
        y + Math.sin(angle) * length * 0.62,
      );
    }
    context.strokeStyle =
      layer === 0
        ? 'rgba(77,66,44,0.085)'
        : layer === 1
          ? 'rgba(255,255,245,0.25)'
          : 'rgba(109,94,63,0.065)';
    context.lineWidth = layer === 2 ? 0.55 : 0.7;
    context.stroke();
  }
  context.restore();
}

function drawStampOnCanvas(
  context: CanvasContext,
  designId: StampDesignId,
  x: number,
  y: number,
  size: number,
  rotation: number,
) {
  const meta = STAMP_DESIGN_CATALOG[designId];
  const art = STAMP_ART[designId];
  context.save();
  context.translate(x, y);
  context.rotate(rotation);
  context.scale(size / 120, size / 120);
  context.translate(-60, -60);
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.globalAlpha = 0.92;
  strokePath(context, STAMP_FRAMES[art.frame], meta.inkColor, 1.65);
  strokePath(context, art.lines, meta.inkColor, 1.75);
  fillPath(context, art.solid, meta.inkColor);
  drawText(
    context,
    art.title,
    60,
    art.frame === 'oval' ? 31 : 27,
    art.frame === 'oval' ? 12 : 14,
    66,
    meta.inkColor,
    SERIF_FONT,
    700,
    'center',
  );
  drawText(
    context,
    art.roman,
    60,
    art.frame === 'oval' ? 96 : 98,
    8,
    70,
    meta.inkColor,
    SANS_FONT,
    700,
    'center',
  );
  context.restore();
}

function drawCloud(
  context: CanvasContext,
  x: number,
  y: number,
  scale: number,
  color: string,
) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  fillPath(
    context,
    'M-68 8Q-58-4-40 0Q-34-15-18-12Q-7-32 13-18Q28-23 39-5Q63-9 75 8Z',
    color,
  );
  strokePath(context, 'M-89 13H54M-31 19H94', color, 2.4);
  context.restore();
}

function drawBird(
  context: CanvasContext,
  x: number,
  y: number,
  scale: number,
  color: string,
) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  fillPath(
    context,
    'M-16-6Q-4-6 0 1Q6-5 17-5Q7-2 1 6L-2 10L-1 5Q-8-2-16-6Z',
    color,
  );
  context.restore();
}

function drawLily(
  context: CanvasContext,
  x: number,
  y: number,
  scale: number,
  leaf: string,
) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.lineJoin = 'round';

  fillPath(context, 'M0 0Q-73-31-68-135Q-15-102 0 0Z', leaf);
  fillPath(context, 'M-2 0Q46-37 50-116Q6-91-2 0Z', '#6c9983');
  fillPath(context, 'M-2 0Q-34-70-21-152Q10-96-2 0Z', '#4b7f68');
  strokePath(context, 'M-2-2Q-49-66-64-124M0-2Q27-64 45-105', '#b1c6a8', 1.5);
  strokePath(context, 'M0 0Q-17-170 61-162Q87-160 90-136', leaf, 3.5);

  for (let i = 0; i < 7; i += 1) {
    const bx = 5 + i * 10.8;
    const by = -120 - 37 * Math.sin(((i + 0.2) / 8) * Math.PI);
    context.save();
    context.translate(bx, by);
    context.rotate(-0.28 + i * 0.1);
    strokePath(context, 'M0-8Q-1 1 6 6', leaf, 1.8);
    fillPath(
      context,
      'M6 4Q15 3 16 15L21 22Q18 26 13 23Q10 29 5 24Q1 28-3 23L0 17Q-1 6 6 4Z',
      '#fffef2',
    );
    strokePath(
      context,
      'M6 4Q15 3 16 15L21 22Q18 26 13 23Q10 29 5 24Q1 28-3 23L0 17Q-1 6 6 4Z',
      '#98b69b',
      1,
    );
    disc(context, 8, 22, 1.8, '#e2c674');
    context.restore();
  }
  context.restore();
}

function drawPine(
  context: CanvasContext,
  x: number,
  bottom: number,
  height: number,
  theme: PostcardTheme,
) {
  context.save();
  context.translate(x, bottom);
  const s = height / 100;
  context.scale(s, s);
  box(context, -2, -74, 4, 74, theme.foreground);
  fillPath(
    context,
    'M0-100L-22-55L-11-58L-30-27L-16-32L-36-5L0-12L36-5L16-32L30-27L11-58L22-55Z',
    theme.foreground,
  );
  if (theme.id === 'snow') {
    fillPath(
      context,
      'M0-100L-22-55L-7-63L0-60L7-66L22-55ZM-11-58L-30-27L-12-37L0-32L13-39L30-27L20-45L7-50L-1-44Z',
      '#e2edf0',
    );
  }
  context.restore();
}

function drawHarborSkyline(
  context: CanvasContext,
  theme: PostcardTheme,
  random: () => number,
) {
  const night = theme.id === 'night';
  let x = 5;
  while (x < 890) {
    const width = 11 + random() * 25;
    const height = 8 + random() * (night ? 55 : 26);
    const top = 301 - height;
    box(context, x, top, width, height + 3, theme.foreground);
    if (random() > 0.7) {
      box(context, x + width * 0.35, top - 7, width * 0.3, 8, theme.foreground);
    }
    for (let row = top + 5; row < 298; row += 7) {
      for (let col = x + 3; col < x + width - 2; col += 6) {
        if (random() > (night ? 0.33 : 0.79)) {
          box(context, col, row, 2.7, 3, night ? '#ffdda1' : '#ecd8ad');
        }
      }
    }
    x += width + 2;
  }
}

function drawSeaAndSky(
  context: CanvasContext,
  theme: PostcardTheme,
  random: () => number,
) {
  const night = theme.id === 'night';
  const snow = theme.id === 'snow';

  box(context, 0, 0, CARD_WIDTH, 307, verticalGradient(context, 15, 305, theme.sky));

  if (night) {
    for (let i = 0; i < 104; i += 1) {
      const x = random() * CARD_WIDTH;
      const y = 22 + random() * 220;
      const radius = 0.45 + random() * 1.3;
      disc(context, x, y, radius, 'rgba(255,247,213,0.85)');
      if (i % 16 === 0) {
        line(context, x - 4, y, x + 4, y, '#fff2c6', 0.8);
        line(context, x, y - 4, x, y + 4, '#fff2c6', 0.8);
      }
    }
    disc(context, 188, 112, 33, theme.sun);
    disc(context, 201, 99, 31, '#33446f');
  } else {
    const radius = theme.id === 'lily' ? 40 : 53;
    disc(context, 221, 144, radius + 14, 'rgba(255,248,214,0.18)');
    disc(context, 221, 144, radius, theme.sun);
    drawCloud(context, 103, 124, 0.76, 'rgba(255,255,252,0.65)');
    drawCloud(context, 440, 93, 1.1, 'rgba(255,255,252,0.72)');
    drawCloud(context, 610, 158, 0.75, 'rgba(255,255,252,0.52)');
    drawCloud(context, 318, 191, 0.54, 'rgba(255,255,252,0.57)');
  }

  if (snow) {
    fillPath(
      context,
      'M0 246L79 208L134 227L196 174L237 203L311 135L366 179L414 159L477 221L531 190L612 240L711 173L780 216L888 164V315H0Z',
      theme.ridge,
    );
    fillPath(
      context,
      'M134 227L196 174L237 203L311 135L366 179L414 159L477 221L418 189L398 196L365 184L347 194L309 165L279 194L262 184L236 218L199 191L181 220Z',
      '#eef4f3',
    );
    fillPath(
      context,
      'M628 227L711 173L780 216L888 164V189L817 215L776 229L716 192L691 211L677 202Z',
      '#e8f0f1',
    );
  } else {
    fillPath(
      context,
      'M0 244Q81 171 178 238Q270 182 355 224Q435 161 520 225Q615 176 681 228Q782 175 888 201V320H0Z',
      theme.ridge,
    );
  }

  fillPath(
    context,
    'M0 275Q79 234 149 260T281 253Q351 228 416 271Q471 286 539 251Q626 219 701 260T888 240V315H0Z',
    theme.land,
  );

  fillPath(
    context,
    'M0 286Q94 250 169 285Q210 302 267 287Q335 269 403 289T555 278Q641 248 720 283T888 263V311H0Z',
    theme.foreground,
  );

  box(context, 0, 301, CARD_WIDTH, 180, verticalGradient(context, 301, 464, theme.water));
  line(context, 0, 302, CARD_WIDTH, 302, '#f4efd9', 1.2);

  for (let i = 0; i < 205; i += 1) {
    const x = random() * CARD_WIDTH;
    const y = 305 + random() * 152;
    const width = 3 + random() * 32;
    line(
      context,
      x,
      y,
      x + width,
      y,
      i % 4 === 0 ? 'rgba(255,255,242,0.35)' : 'rgba(255,255,242,0.14)',
      0.6 + random() * 1.2,
    );
  }

  for (let i = 0; i < 34; i += 1) {
    const y = 306 + i * 4.4;
    const center = 213 + Math.sin(i * 2.1) * 11;
    const width = 6 + random() * (9 + i * 1.2);
    line(
      context,
      center - width,
      y,
      center + width,
      y,
      night ? 'rgba(255,219,144,0.36)' : 'rgba(255,249,214,0.66)',
      1.5,
    );
  }
}

function drawCape(context: CanvasContext, theme: PostcardTheme) {
  const snowy = theme.id === 'snow';
  fillPath(
    context,
    'M196 458Q280 409 379 396Q456 384 516 360Q618 336 713 359Q782 372 888 337V466H196Z',
    theme.foreground,
  );
  fillPath(
    context,
    'M188 451Q311 397 404 390Q514 340 589 344Q736 370 888 327V380Q785 405 692 384Q604 373 497 395Q320 432 188 451Z',
    snowy ? '#edf4f1' : '#8eb391',
  );

  context.save();
  context.translate(533, 341);
  context.lineJoin = 'round';
  fillPath(context, 'M-118 13L-101-1H108L128 13Z', '#6b8586');
  fillPath(context, 'M-126 14H133V24H-126Z', '#d2d9cf');
  fillPath(context, 'M-105 0L0-161L105 0Z', '#f8f5e8');
  fillPath(context, 'M0-161L105 0H79L0-132Z', '#b0c8ca');
  fillPath(context, 'M-72-12L0-128L74-12Z', theme.land);
  fillPath(context, 'M-59-12L0-111L60-12Z', '#e8ece2');
  fillPath(context, 'M-18-9L-8-98H8L18-9Z', '#78919a');
  disc(context, 0, -48, 24, '#3c5966');
  fillPath(
    context,
    'M0-68L5-54L20-54L8-45L13-30L0-39L-13-30L-8-45L-20-54L-5-54Z',
    '#f2df9e',
  );
  box(context, -35, -14, 70, 12, '#55686b');
  context.restore();

  drawBird(context, 334, 158, 0.9, theme.foreground);
  drawBird(context, 379, 137, 0.63, theme.foreground);
  drawBird(context, 291, 176, 0.52, theme.foreground);
}

function drawCanal(context: CanvasContext, theme: PostcardTheme) {
  const snow = theme.id === 'snow';
  const night = theme.id === 'night';
  const roof = snow ? '#f0f5f5' : '#556e77';

  fillPath(
    context,
    'M0 319L370 302L393 314L0 372Z',
    theme.foreground,
  );
  fillPath(context, 'M888 287L469 303L456 318L888 400Z', '#637c80');

  for (let i = 0; i < 6; i += 1) {
    const scale = 0.42 + i * 0.12;
    const x = 469 + i * 64;
    const y = 304 + i * 7;
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);

    fillPath(context, 'M0 0V-72L50-103L100-72V0Z', i % 2 ? '#a9775f' : '#ba8d70');
    fillPath(context, 'M100 0V-72L155-64V11Z', '#805e54');
    fillPath(context, 'M-6-71L50-109L107-71L160-65L104-80L50-115L-6-78Z', roof);
    strokePath(context, 'M0 0V-72L50-103L100-72V0M0-26H100', '#634f48', 1.5);

    for (let w = 0; w < 4; w += 1) {
      const wx = 10 + w * 23;
      box(context, wx, -59, 12, 19, night ? '#ffda8d' : '#516b70');
      box(context, wx, -23, 12, 16, '#f3d898');
      line(context, wx + 6, -58, wx + 6, -40, '#e1c4a0', 1.2);
    }
    context.restore();

    for (let streak = 0; streak < 5; streak += 1) {
      const rx = x + 8 + streak * 9;
      line(context, rx, y + 16, rx + 6, y + 54, 'rgba(246,194,128,0.30)', 2.7);
    }
  }

  fillPath(
    context,
    'M0 446L251 365L361 317L388 317L285 382L125 460H0Z',
    snow ? '#e3edee' : '#afbbb1',
  );
  strokePath(context, 'M0 409L199 350L355 310M0 423L201 361L355 317', theme.foreground, 2.6);

  for (let i = 0; i < 5; i += 1) {
    const scale = 1 - i * 0.153;
    const x = 107 + i * 55;
    const base = 407 - i * 23;
    context.save();
    context.translate(x, base);
    context.scale(scale, scale);
    const glow = context.createRadialGradient(0, -173, 3, 0, -173, 53);
    glow.addColorStop(0, 'rgba(255,229,140,0.65)');
    glow.addColorStop(1, 'rgba(255,229,140,0)');
    disc(context, 0, -173, 53, glow);
    box(context, -3.7, -151, 7.4, 151, '#30434a');
    fillPath(context, 'M-13 0L-8-18H8L13 0Z', '#30434a');
    fillPath(context, 'M-18-192H18L13-155H-13Z', '#ffdf94');
    strokePath(context, 'M-18-192H18L13-155H-13ZM0-192V-155M-15-173H15', '#30434a', 2.7);
    fillPath(context, 'M-24-192L0-212L24-192ZM-17-155H17L9-148H-9Z', '#30434a');
    disc(context, 0, -215, 3.5, '#30434a');
    context.restore();
  }
}

function drawRiverBridge(context: CanvasContext, theme: PostcardTheme) {
  fillPath(context, 'M0 314Q78 281 146 310L185 325L0 347Z', theme.foreground);
  fillPath(context, 'M888 307Q797 274 729 307L677 327L888 351Z', theme.foreground);

  context.save();
  context.translate(525, 275);
  fillPath(context, 'M-123 0H123V20H-123Z', '#6c5045');
  box(context, -58, -53, 116, 54, '#ae6a50');
  box(context, -111, -23, 54, 27, '#ae6a50');
  box(context, 58, -23, 54, 27, '#ae6a50');
  fillPath(
    context,
    'M-90-49Q-31-53 0-89Q31-53 90-49L63-39H-63ZM-136-22Q-97-24-83-44Q-69-24-30-22ZM30-22Q69-24 83-44Q97-24 136-22Z',
    '#52665e',
  );
  fillPath(context, 'M-28 0V-35H28V0Z', '#f1d8ab');
  for (let x = -48; x <= 48; x += 16) {
    line(context, x, -37, x, 0, '#744b3d', 3);
  }
  line(context, 0, -87, 0, -101, '#d9ad58', 3);
  context.restore();

  fillPath(
    context,
    'M-10 349Q420 300 898 326L898 344Q434 320-10 371Z',
    '#a9523a',
  );
  for (let x = 18; x < 900; x += 83) {
    const y = 348 - Math.sin((x / 888) * Math.PI) * 19 - x * 0.024;
    box(context, x, y, 10, 55, '#78513e');
    box(context, x - 2, y - 34, 8, 36, '#b95f3f');
    disc(context, x + 2, y - 34, 5, '#5d5142');
  }
  strokePath(context, 'M-10 318Q420 269 898 295M-10 333Q420 284 898 310', '#bd6745', 5);
  strokePath(context, 'M0 397Q165 356 301 381T615 367T888 390', 'rgba(253,244,194,0.53)', 2);

  for (let i = 0; i < 8; i += 1) {
    const x = i < 4 ? 27 + i * 25 : 774 + (i - 4) * 24;
    drawPine(context, x, 323, 48 + (i % 3) * 25, theme);
  }
}

function drawFerry(context: CanvasContext, theme: PostcardTheme) {
  context.save();
  context.translate(448, 338);
  fillPath(
    context,
    'M-190 8H179L145 48H-141Q-166 43-190 8Z',
    '#f8f4e6',
  );
  fillPath(context, 'M-171 30H160L145 48H-141Q-159 44-171 30Z', '#365975');
  fillPath(context, 'M-185 14H175L168 21H-181Z', '#ce6751');
  fillPath(context, 'M-132 8V-29H105L139 8Z', '#f4f2e8');
  fillPath(context, 'M-80-29V-55H62L80-29Z', '#faf9ee');
  box(context, -36, -83, 29, 28, '#cc654d');
  box(context, -36, -87, 29, 8, '#3f5661');
  box(context, 15, -75, 22, 20, '#e8eae2');
  line(context, 62, -55, 62, -96, '#405762', 2);
  fillPath(context, 'M63-95L97-88L63-81Z', '#d36051');

  for (let i = 0; i < 13; i += 1) {
    box(context, -117 + i * 18, -21, 10, 12, '#397588');
  }
  for (let i = 0; i < 7; i += 1) {
    box(context, -68 + i * 18, -47, 12, 10, '#446e7f');
  }

  line(context, -150, 4, 144, 4, '#748d8f', 2);
  for (let i = 0; i < 17; i += 1) {
    line(context, -145 + i * 18, 4, -145 + i * 18, -3, '#748d8f', 1);
  }
  drawText(context, '旅 の 便 り', 103, 25, 9, 50, theme.ink, SERIF_FONT, 600, 'center');
  strokePath(
    context,
    'M-260 45Q-229 38-196 44T-133 46M-223 54Q-176 49-122 56M149 51Q178 43 214 50M-150 64H137',
    '#edf5e8',
    2.3,
  );
  context.restore();
  drawBird(context, 527, 153, 0.8, theme.foreground);
  drawBird(context, 567, 139, 0.58, theme.foreground);
  drawBird(context, 600, 164, 0.46, theme.foreground);
}

function drawRailScene(context: CanvasContext, theme: PostcardTheme) {
  fillPath(context, 'M0 363H888V379H0Z', '#53686c');
  for (let i = 0; i < 7; i += 1) {
    const x = 42 + i * 137;
    box(context, x, 379, 12, 86, '#556e73');
    strokePath(context, `M${x + 6} 420L${x + 76} 379M${x + 6} 420L${x - 64} 379`, '#556e73', 4);
  }

  context.save();
  context.translate(243, 289);
  for (let car = 0; car < 2; car += 1) {
    context.save();
    context.translate(car * 198, 0);
    fillPath(context, 'M0 16Q0 0 14 0H177Q191 0 191 16V64H0Z', '#f5ead1');
    box(context, 0, 47, 191, 13, theme.id === 'snow' ? '#a7473e' : '#287e70');
    box(context, 9, 16, 24, 45, '#8aa6a0');
    for (let w = 0; w < 6; w += 1) {
      box(context, 40 + w * 24, 14, 18, 25, '#477483');
      box(context, 42 + w * 24, 16, 14, 4, '#b8d9da');
    }
    disc(context, 34, 67, 7, '#2b4351');
    disc(context, 157, 67, 7, '#2b4351');
    box(context, 73, -7, 48, 7, '#73898c');
    context.restore();
  }
  context.restore();
  line(context, 0, 360, 888, 360, '#e2d4bc', 3);
  for (let i = 0; i < 5; i += 1) {
    drawPine(context, 45 + i * 39, 452, 70 + (i % 3) * 31, theme);
  }
}

function drawNightBay(
  context: CanvasContext,
  theme: PostcardTheme,
  random: () => number,
) {
  function bounds(y: number): [number, number] {
    const t = (y - 298) / 164;
    const center = 432 + Math.sin(t * 4.7) * 27;
    const half = 38 + 285 * Math.pow(Math.abs(t - 0.23), 1.42);
    return [center - half, center + half];
  }

  context.beginPath();
  for (let y = 298; y <= 464; y += 2) {
    const [left] = bounds(y);
    if (y === 298) context.moveTo(left, y);
    else context.lineTo(left, y);
  }
  for (let y = 464; y >= 298; y -= 2) {
    const [, right] = bounds(y);
    context.lineTo(right, y);
  }
  context.closePath();
  context.fillStyle = theme.foreground;
  context.fill();

  for (let i = 0; i < 650; i += 1) {
    const y = 301 + random() * 151;
    const [left, right] = bounds(y);
    const x = left + random() * (right - left);
    const color = i % 5 === 0 ? '#f39b64' : i % 3 === 0 ? '#f6d998' : '#fff0b1';
    disc(context, x, y, 0.45 + random() * 1.5, color);
  }

  for (const offset of [-0.63, -0.16, 0.34, 0.72]) {
    context.beginPath();
    for (let y = 301; y <= 455; y += 3) {
      const [left, right] = bounds(y);
      const x = (left + right) / 2 + offset * (right - left) * 0.48;
      if (y === 301) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.strokeStyle = 'rgba(255,216,139,0.8)';
    context.lineWidth = 1.3;
    context.stroke();
  }

  fillPath(context, 'M0 407Q68 384 123 416Q201 454 309 459H0Z', theme.foreground);
  fillPath(context, 'M888 400Q760 401 648 460H888Z', theme.foreground);
}

function drawFerrisWheel(
  context: CanvasContext,
  theme: PostcardTheme,
  random: () => number,
) {
  const night = theme.id === 'night';
  const cx = 480;
  const cy = 228;
  const radius = 140;
  const rim = night ? '#f5ce91' : '#a74b49';
  const metal = night ? '#d7d5de' : '#e8e5d8';

  drawHarborSkyline(context, theme, random);

  const glow = context.createRadialGradient(cx, cy, 8, cx, cy, radius + 28);
  glow.addColorStop(0, 'rgba(255,213,155,0.04)');
  glow.addColorStop(0.85, 'rgba(255,213,155,0.12)');
  glow.addColorStop(1, 'rgba(255,213,155,0)');
  disc(context, cx, cy, radius + 28, glow);

  strokePath(context, `M${cx} ${cy}L380 421M${cx} ${cy}L580 421`, metal, 12);
  strokePath(context, 'M392 398H568M407 367H553M424 332H536', metal, 3);
  strokePath(context, 'M350 422H610', theme.foreground, 10);

  for (const r of [radius, radius - 7, radius - 27, 37]) {
    strokePath(context, circlePath(cx, cy, r), rim, r === radius ? 3.4 : 1.2);
  }

  for (let i = 0; i < 32; i += 1) {
    const angle = (i * Math.PI * 2) / 32 - Math.PI / 2;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    line(context, cx, cy, x, y, i % 2 ? metal : rim, i % 2 ? 1 : 1.75);
    if (i % 2 === 0) {
      const color = i === 12 ? '#e34e46' : i % 6 === 0 ? '#d88968' : '#c95a61';
      line(context, x, y, x, y + 7, metal, 2);
      context.save();
      context.translate(x, y + 9);
      fillPath(context, 'M-11-4Q-11-9-5-9H5Q11-9 11-4V10Q8 15 0 15Q-8 15-11 10Z', color);
      box(context, -7, -5, 14, 9, night ? '#ffe39b' : '#a9d3d5');
      line(context, 0, -5, 0, 4, color, 1);
      context.restore();
    }
  }

  for (let i = 0; i < 96; i += 1) {
    const angle = (Math.PI * 2 * i) / 96;
    disc(
      context,
      cx + Math.cos(angle) * (radius - 4),
      cy + Math.sin(angle) * (radius - 4),
      i % 3 === 0 ? 2.5 : 1.4,
      i % 4 === 0 ? '#ff9c9a' : '#fff0b6',
    );
  }
  disc(context, cx, cy, 15, rim);
  disc(context, cx, cy, 9, '#f5f0d4');
  disc(context, cx, cy, 3.8, '#bc574f');

  for (let i = 0; i < 53; i += 1) {
    const x = 351 + random() * 258;
    const y = 427 + random() * 28;
    line(context, x, y, x + random() * 7, y, 'rgba(255,217,164,0.6)', 1.5);
  }
}

function drawLandscape(context: CanvasContext, spot: Spot, theme: PostcardTheme) {
  const random = seededRandom(Math.round(spot.lat * 10000 + spot.lng * 131));
  const place = `${spot.nameZh} ${spot.nameJa} ${spot.id}`;
  const isCape = /宗谷岬|cape[-_ ]?soya|soya[-_ ]?cape/i.test(place);
  const isCanal = /小樽运河|小樽運河|otaru[-_ ]?canal/i.test(place);
  const isUji = /宇治川|平等院|uji[-_ ]?river/i.test(place);
  const isBay = /函馆山|函館山|摩耶山|稻佐山|稲佐山|hakodate/i.test(place);
  const isWheel =
    spot.category === 'ferris-wheel' ||
    spot.secondaryCategories?.includes('ferris-wheel') ||
    /摩天轮|観覧車|noria/i.test(place);

  context.save();
  context.beginPath();
  context.rect(23, 23, 842, 432);
  context.clip();
  context.lineCap = 'round';
  context.lineJoin = 'round';

  drawSeaAndSky(context, theme, random);

  if (theme.id === 'night' || isWheel) {
    drawFerrisWheel(context, theme, random);
  } else if (isCape) {
    drawCape(context, theme);
  } else if (isCanal) {
    drawCanal(context, theme);
  } else if (isUji) {
    drawRiverBridge(context, theme);
  } else if (isBay || spot.category === 'night-view') {
    drawNightBay(context, theme, random);
  } else if (spot.category === 'transit' && !/船|渡轮|フェリー|ferry/i.test(place)) {
    drawRailScene(context, theme);
  } else if (spot.category === 'private-onsen' || /温泉|神社|寺院/.test(place)) {
    drawRiverBridge(context, theme);
  } else {
    drawFerry(context, theme);
  }

  if (theme.id === 'snow') {
    if (!isCanal) {
      for (let i = 0; i < 5; i += 1) {
        drawPine(context, 31 + i * 35, 462, 58 + random() * 83, theme);
      }
    }
    for (let i = 0; i < 183; i += 1) {
      const radius = 0.6 + random() * 2.5;
      disc(
        context,
        23 + random() * 842,
        23 + random() * 432,
        radius,
        i % 4 === 0 ? 'rgba(255,255,255,0.91)' : 'rgba(255,255,255,0.61)',
      );
    }
  }

  if (theme.id === 'lily') {
    fillPath(context, 'M0 424Q76 391 178 418Q256 440 327 460H0Z', '#729883');
    drawLily(context, 124, 460, 1.23, '#497a60');
    drawLily(context, 228, 466, 0.84, '#628d72');
    drawBird(context, 285, 120, 0.77, theme.foreground);
    drawBird(context, 325, 102, 0.54, theme.foreground);
  }

  if (theme.id === 'sky') {
    drawBird(context, 115, 184, 0.7, '#3c7586');
    drawBird(context, 148, 161, 0.46, '#3c7586');
  }

  context.restore();
}

interface TextSegmenter {
  segment(value: string): Iterable<{ segment: string }>;
}

type TextSegmenterConstructor = new (
  locale: string,
  options: { granularity: 'grapheme' },
) => TextSegmenter;

const SegmenterClass = (
  Intl as unknown as { Segmenter?: TextSegmenterConstructor }
).Segmenter;

const textSegmenter = SegmenterClass
  ? new SegmenterClass('zh', { granularity: 'grapheme' })
  : null;

function graphemes(value: string): string[] {
  return textSegmenter
    ? Array.from(textSegmenter.segment(value), (part) => part.segment)
    : Array.from(value);
}

function drawVerticalGlyph(
  context: CanvasContext,
  glyph: string,
  x: number,
  y: number,
  size: number,
) {
  context.save();
  context.translate(x, y);

  if (/^[—–…ー〜～「」『』（）【】〔〕《》〈〉()[\]{}]$/.test(glyph)) {
    context.rotate(Math.PI / 2);
  } else if (/^[。，、,.]$/.test(glyph)) {
    context.translate(size * 0.27, -size * 0.36);
  }

  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(glyph, 0, 0, size * 1.12);
  context.restore();
}

function drawColumn(
  context: CanvasContext,
  glyphs: readonly string[],
  x: number,
  top: number,
  step: number,
  size: number,
  font: string,
  color: string,
  weight = 500,
) {
  context.save();
  context.font = `${weight} ${size}px ${font}`;
  context.fillStyle = color;
  glyphs.forEach((glyph, index) => {
    drawVerticalGlyph(context, glyph, x, top + (index + 0.5) * step, size);
  });
  context.restore();
}

function drawFront(context: CanvasContext, spot: Spot, theme: PostcardTheme) {
  context.save();
  context.beginPath();
  context.rect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  context.clip();
  drawPaper(context, theme);
  drawLandscape(context, spot, theme);

  context.strokeStyle = 'rgba(59,81,76,0.28)';
  context.lineWidth = 1.2;
  context.strokeRect(23, 23, 842, 432);

  context.save();
  context.globalAlpha = 0.91;
  box(context, 737, 50, 98, 231, theme.paper);
  context.restore();
  context.strokeStyle = 'rgba(79,105,94,0.45)';
  context.lineWidth = 0.9;
  context.strokeRect(742, 55, 88, 221);

  drawColumn(context, graphemes(theme.poem[0]), 805, 68, 24.5, 20, SERIF_FONT, theme.ink);
  drawColumn(context, graphemes(theme.poem[1]), 767, 89, 24.5, 20, SERIF_FONT, theme.ink);

  box(context, 775, 237, 24, 25, theme.accent);
  drawText(context, '旅', 787, 256, 17, 21, '#fff9e9', SERIF_FONT, 600, 'center');

  const [latitude, longitude] = spotCoordinates(spot);
  const location = [spot.prefecture, spot.city].filter(Boolean).join(' · ');
  const subtitle = [spot.nameJa, location].filter(Boolean).join('  /  ');

  drawText(context, spot.nameZh, 40, 516, 40, 530, theme.ink, SERIF_FONT, 700);
  drawText(context, subtitle, 42, 556, 17, 532, theme.ink, SERIF_FONT, 500);

  line(context, 595, 481, 595, 561, '#a5b6ae', 1);
  drawText(context, 'SEICHI  JUNREI', 619, 497, 13, 230, theme.accent, SANS_FONT, 700);
  drawText(context, `${latitude}  ${longitude}`, 619, 527, 17, 225, theme.ink, SANS_FONT, 600);
  drawText(context, theme.name, 619, 556, 17, 224, theme.ink, SERIF_FONT, 500);

  line(context, 40, 573, 845, 573, 'rgba(89,113,101,0.31)', 0.75);
  drawPaperGrain(context, 17041);
  context.restore();
}

function drawPostage(context: CanvasContext, theme: PostcardTheme) {
  context.save();
  context.strokeStyle = '#b57664';
  context.lineWidth = 1.5;
  context.setLineDash([5, 5]);
  context.strokeRect(43, 40, 126, 150);
  context.restore();

  box(context, 52, 49, 108, 132, '#fffdf5');
  box(context, 59, 56, 94, 91, verticalGradient(context, 56, 147, theme.sky));
  disc(context, 88, 79, 13, theme.sun);
  fillPath(context, 'M59 122L82 100L97 112L120 91L153 119V147H59Z', theme.ridge);
  fillPath(context, 'M59 125Q90 105 115 124L153 111V147H59Z', theme.land);
  box(context, 59, 133, 94, 14, theme.water[0]);
  if (theme.id === 'snow') {
    fillPath(context, 'M76 106L82 100L97 112L120 91L136 105L120 98L108 112L98 116L82 107Z', '#f8fcfa');
  }
  drawText(context, '旅 の 切 手', 106, 169, 13, 91, theme.ink, SERIF_FONT, 600, 'center');

  context.save();
  context.globalAlpha = 0.53;
  for (let i = 0; i < 4; i += 1) {
    const y = 146 + i * 9;
    strokePath(context, `M32 ${y}q16-7 32 0t32 0t32 0t32 0`, '#896456', 1.7);
  }
  context.restore();
}

function drawPostalCode(context: CanvasContext) {
  const red = '#ba5049';
  drawText(context, '〒', 453, 83, 32, 38, red, SERIF_FONT, 500, 'center');
  context.save();
  context.strokeStyle = red;
  for (let i = 0; i < 7; i += 1) {
    const x = 490 + i * 47 + (i >= 3 ? 17 : 0);
    context.lineWidth = i < 3 ? 2.5 : 1.7;
    context.strokeRect(x, 43, 37, 49);
  }
  line(context, 624, 67.5, 640, 67.5, red, 1.8);
  context.restore();
}

interface LetterLayout {
  size: number;
  pitch: number;
  lines: string[][];
}

function fitLetter(
  context: CanvasContext,
  text: string,
  vertical: boolean,
  width: number,
  height: number,
): LetterLayout {
  const paragraphs = text.replace(/\r\n?/g, '\n').split('\n').map(graphemes);
  const span = vertical ? height : width;
  const breadth = vertical ? width : height;

  for (let size = 33; size >= 8; size -= 1) {
    context.font = `500 ${size}px ${PEN_FONT}`;
    const pitch = Math.ceil(size * 1.39);
    const lines: string[][] = [];

    for (const paragraph of paragraphs) {
      let row: string[] = [];
      for (const glyph of paragraph) {
        const length = vertical
          ? (row.length + 1) * size * 1.1
          : context.measureText(row.join('') + glyph).width;

        if (row.length > 0 && length > span - 3) {
          if (/^[，。！？、；：,.!?」』）》】]$/.test(glyph) && row.length > 1) {
            const moved = row.pop();
            lines.push(row);
            row = moved === undefined ? [] : [moved];
          } else {
            lines.push(row);
            row = [];
          }
        }
        row.push(glyph);
      }
      lines.push(row);
    }

    if (lines.length * pitch <= breadth || size === 8) {
      return { size, pitch, lines };
    }
  }

  return { size: 8, pitch: 12, lines: [[]] };
}

function drawHandwrittenLetter(context: CanvasContext, spec: PostcardSpec) {
  const { recipient, message, vertical, theme } = spec;
  const x = 340;
  const y = vertical ? 126 : 197;
  const width = vertical ? 406 : 496;
  const height = vertical ? 421 : 350;

  context.save();
  context.lineCap = 'round';

  if (vertical) {
    line(context, 765, 124, 765, 550, '#b1bfb1', 1.1);
    drawText(context, '致', 804, 152, 21, 42, theme.accent, SERIF_FONT, 500, 'center');
    const chars = graphemes(recipient.trim());
    const size = Math.min(34, Math.floor(355 / (Math.max(1, chars.length) * 1.13)));
    drawColumn(context, chars, 804, 175, size * 1.13, size, PEN_FONT, theme.ink, 600);
  } else {
    drawText(context, '致', 342, 157, 22, 34, theme.accent, SERIF_FONT, 500);
    drawText(context, recipient.trim(), 387, 158, 35, 443, theme.ink, PEN_FONT, 600);
    line(context, 340, 176, 836, 176, '#b1bfb1', 1.1);
  }

  const layout = fitLetter(context, message, vertical, width, height);
  const { size, pitch, lines } = layout;

  context.save();
  context.beginPath();
  context.rect(x - 3, y - 3, width + 6, height + 6);
  context.clip();

  if (vertical) {
    const columns = Math.floor(width / pitch);
    for (let index = 0; index < columns; index += 1) {
      const guide = x + width - (index + 1) * pitch + 2;
      line(context, guide, y, guide, y + height, 'rgba(91,128,116,0.22)', 0.85);
    }

    lines.forEach((column, index) => {
      const cx = x + width - (index + 0.5) * pitch;
      drawColumn(context, column, cx, y, size * 1.1, size, PEN_FONT, theme.ink);
    });
  } else {
    const rows = Math.floor(height / pitch);
    for (let index = 0; index < rows; index += 1) {
      const guide = y + (index + 1) * pitch - 2;
      line(context, x, guide, x + width, guide, 'rgba(91,128,116,0.24)', 0.9);
    }
    context.font = `500 ${size}px ${PEN_FONT}`;
    context.textBaseline = 'middle';
    context.textAlign = 'left';
    context.fillStyle = theme.ink;
    lines.forEach((row, index) => {
      context.fillText(
        row.join(''),
        x + 1,
        y + (index + 0.49) * pitch,
        width - 3,
      );
    });
  }

  context.restore();
  context.restore();
}

function drawBack(context: CanvasContext, spec: PostcardSpec) {
  const { theme, spot, stampId } = spec;
  const [latitude, longitude] = spotCoordinates(spot);

  context.save();
  context.beginPath();
  context.rect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  context.clip();

  drawPaper(context, theme);
  context.strokeStyle = 'rgba(97,116,103,0.32)';
  context.lineWidth = 1;
  context.strokeRect(20, 20, 848, 560);

  line(context, 307, 43, 307, 557, '#a7b7aa', 1.1);
  line(context, 312, 43, 312, 557, 'rgba(122,145,129,0.33)', 0.7);

  drawPostage(context, theme);
  drawStampOnCanvas(context, stampId, 193, 156, 164, -0.15);
  drawPostalCode(context);

  drawText(context, 'POST CARD', 45, 281, 25, 235, theme.ink, SANS_FONT, 700);
  drawText(context, '郵 便 は が き', 45, 309, 17, 236, theme.accent, SERIF_FONT, 600);
  line(context, 45, 324, 277, 324, '#a9b7aa', 1);

  drawText(context, 'FROM', 45, 349, 12, 200, theme.accent, SANS_FONT, 700);
  drawText(context, spot.nameZh, 45, 382, 26, 232, theme.ink, SERIF_FONT, 700);
  drawText(context, spot.nameJa, 45, 407, 15, 229, theme.ink, SERIF_FONT, 500);
  drawText(context, latitude, 45, 440, 17, 172, theme.ink, SANS_FONT, 500);
  drawText(context, longitude, 45, 464, 17, 172, theme.ink, SANS_FONT, 500);

  drawLily(context, 226, 552, 0.53, '#5c826c');
  drawText(context, 'SEICHI', 45, 518, 13, 143, theme.accent, SANS_FONT, 700);
  drawText(context, 'JUNREI', 45, 539, 13, 143, theme.accent, SANS_FONT, 700);

  drawHandwrittenLetter(context, spec);
  drawPaperGrain(context, 29037);
  context.restore();
}

function makeCanvasContext(canvas: HTMLCanvasElement): CanvasContext {
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('浏览器无法建立二维画布。');
  context.setTransform(EXPORT_SCALE, 0, 0, EXPORT_SCALE, 0, 0);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  return context;
}

/** 日本标准明信片 148:100 比例，正背两面以 2 倍尺寸上下合印。 */
async function downloadPostcard(spec: PostcardSpec): Promise<string> {
  if (document.fonts) await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = PNG_WIDTH;
  canvas.height = PNG_HEIGHT;
  const context = makeCanvasContext(canvas);

  drawFront(context, spec.spot, spec.theme);
  box(context, 0, CARD_HEIGHT, CARD_WIDTH, CARD_GAP, '#f3f1e9');

  context.save();
  context.setLineDash([5, 5]);
  line(
    context,
    12,
    CARD_HEIGHT + CARD_GAP / 2,
    CARD_WIDTH - 12,
    CARD_HEIGHT + CARD_GAP / 2,
    '#a9aca1',
    0.8,
  );
  context.restore();

  context.save();
  context.translate(0, CARD_HEIGHT + CARD_GAP);
  drawBack(context, spec);
  context.restore();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((file) => {
      if (file) resolve(file);
      else reject(new Error('浏览器未能生成 PNG 文件。'));
    }, 'image/png');
  });

  if (isAndroidNativeApp()) return saveAndroidFile('seichi-junrei-postcard.png', blob);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'seichi-junrei-postcard.png';
  anchor.style.display = 'none';
  try {
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return '明信片已生成，已向浏览器发起下载。';
}

function PostcardFace({
  label,
  description,
  paint,
  hidden,
}: {
  label: string;
  description: string;
  paint: (context: CanvasContext) => void;
  hidden: boolean;
}) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const [error, setError] = React.useState(false);

  React.useLayoutEffect(() => {
    if (hidden) return;
    const canvas = ref.current;
    if (!canvas) return;
    let active = true;

    function render() {
      if (!active || !canvas) return;
      try {
        const context = makeCanvasContext(canvas);
        paint(context);
        setError(false);
      } catch {
        setError(true);
      }
    }

    render();
    if (document.fonts && document.fonts.status === 'loading') {
      void document.fonts.ready.then(render);
    }
    return () => {
      active = false;
    };
  }, [hidden, paint]);

  return (
    <figure className="sjx-face" hidden={hidden}>
      <figcaption>{label}</figcaption>
      <div className="sjx-canvas-frame">
        <canvas
          ref={ref}
          width={CARD_WIDTH * EXPORT_SCALE}
          height={CARD_HEIGHT * EXPORT_SCALE}
          role="img"
          aria-label={description}
          hidden={error}
        />
        {error && (
          <p role="alert" className="sjx-warning">
            当前浏览器无法绘制明信片，请检查二维画布支持情况。
          </p>
        )}
      </div>
    </figure>
  );
}

type PreviewMode = 'both' | 'front' | 'back';

function PostcardPreviews({ spec }: { spec: PostcardSpec }) {
  const [mode, setMode] = React.useState<PreviewMode>('both');
  const { spot, theme } = spec;
  const paintFront = React.useCallback(
    (context: CanvasContext) => drawFront(context, spot, theme),
    [spot, theme],
  );
  const paintBack = React.useCallback(
    (context: CanvasContext) => drawBack(context, spec),
    [spec],
  );
  const modes: ReadonlyArray<{ id: PreviewMode; label: string }> = [
    { id: 'both', label: '双面' },
    { id: 'front', label: '正面' },
    { id: 'back', label: '背面' },
  ];

  return (
    <div className={`sjx-proofs${mode !== 'both' ? ' sjx-proof-single' : ''}`}>
      <div className="sjx-proof-heading">
        <h4>明信片预览</h4>
        <div className="sjx-segment" role="group" aria-label="预览面选择">
          {modes.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-pressed={mode === entry.id}
              onClick={() => setMode(entry.id)}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </div>

      <PostcardFace
        label="表 / 风景与诗"
        description={`${spot.nameZh}，${theme.name}明信片正面，${theme.poem.join('，')}，${spotCoordinates(spot).join(' ')}`}
        paint={paintFront}
        hidden={mode === 'back'}
      />
      <PostcardFace
        label="裏 / 写给远方"
        description={`明信片背面，${STAMP_DESIGN_CATALOG[spec.stampId].nameZh}，致${spec.recipient}，${spec.message}`}
        paint={paintBack}
        hidden={mode === 'front'}
      />
      <p className="sjx-proof-caption">
        {spotCoordinates(spot).join('  ·  ')}　/　{theme.name}
      </p>
    </div>
  );
}

const FEATURED_PLACES: ReadonlyArray<{ label: string; match: RegExp }> = [
  { label: '宗谷岬', match: /宗谷岬|cape[-_ ]?soya|soya[-_ ]?cape/i },
  { label: '函馆山', match: /函馆山|函館山|mount[-_ ]?hakodate|hakodate[-_ ]?mountain/i },
  { label: '小樽运河', match: /小樽运河|小樽運河|otaru[-_ ]?canal/i },
  { label: '宇治川', match: /宇治川|uji[-_ ]?river/i },
  { label: '札幌', match: /札幌|sapporo/i },
];

function recommendedSpots(pois: Spot[]): Array<{ label: string; spot: Spot }> {
  const result: Array<{ label: string; spot: Spot }> = [];
  const ids = new Set<string>();
  for (const feature of FEATURED_PLACES) {
    const spot =
      pois.find((entry) => entry.nameZh === feature.label || entry.nameJa === feature.label) ??
      pois.find((entry) => feature.match.test(`${entry.nameZh} ${entry.nameJa} ${entry.id}`));
    if (spot && !ids.has(spot.id)) {
      ids.add(spot.id);
      result.push({ label: feature.label, spot });
    }
  }
  return result;
}

interface PostcardStudioProps {
  allPois: Spot[];
  collectedStamps: Record<string, CollectedStamp>;
  season: Season;
  active: boolean;
}

function PostcardStudio({ allPois, collectedStamps, season, active }: PostcardStudioProps) {
  const recommendations = React.useMemo(() => recommendedSpots(allPois), [allPois]);
  const [spotId, setSpotId] = React.useState<string | null>(null);
  const [themeId, setThemeId] = React.useState<ThemeId>(
    season === 'winter' ? 'snow' : 'sky',
  );
  const [manualStamp, setManualStamp] = React.useState<StampDesignId | null>(null);
  const [recipient, setRecipient] = React.useState('学姐');
  const [message, setMessage] = React.useState(
    '我们替对方挑了一张明信片。\n等下一班车时，才发现两个人都选了海。\n把今天的风也寄给你。',
  );
  const [vertical, setVertical] = React.useState(true);
  const [letterWarning, setLetterWarning] = React.useState('');
  const [exporting, setExporting] = React.useState(false);
  const [exportStatus, setExportStatus] = React.useState('');
  const [exportError, setExportError] = React.useState(false);
  const previewRef = React.useRef<HTMLDivElement>(null);
  const exportLock = React.useRef(false);

  const collected = React.useMemo(
    () => new Set(Object.values(collectedStamps).map((entry) => entry.stampDesignId)),
    [collectedStamps],
  );

  const spot =
    allPois.find((entry) => entry.id === spotId) ??
    recommendations[0]?.spot ??
    allPois[0];

  const theme = POSTCARD_THEMES[themeId];
  const spec = React.useMemo<PostcardSpec | null>(
    () =>
      spot
        ? {
            spot,
            theme,
            stampId: manualStamp ?? spot.stampDesignId,
            recipient,
            message,
            vertical,
          }
        : null,
    [spot, theme, manualStamp, recipient, message, vertical],
  );

  React.useEffect(() => {
    setExportStatus('');
    setExportError(false);
  }, [spec]);

  async function exportCurrent(current: PostcardSpec) {
    if (exportLock.current) return;
    exportLock.current = true;
    setExporting(true);
    setExportError(false);
    setExportStatus('');
    try {
      setExportStatus(await downloadPostcard(current));
    } catch (error) {
      setExportError(true);
      setExportStatus(isAndroidNativeApp() && error instanceof Error
        ? error.message : 'PNG 导出失败，请确认浏览器允许画布绘制和文件下载后重试。');
    } finally {
      exportLock.current = false;
      setExporting(false);
    }
  }

  function updateMessage(value: string) {
    const normalized = value.replace(/\r\n?/g, '\n');
    if (normalized.split('\n').length > MAX_MESSAGE_LINES) {
      setLetterWarning(`最多可手动分成 ${MAX_MESSAGE_LINES} 行，排版会自动换行。`);
      return;
    }
    setLetterWarning('');
    setMessage(normalized);
  }

  if (!spec || !spot) {
    return (
      <div className="sjx-empty">
        <h3>旅途明信片定制工坊</h3>
        <p>圣地资料尚未载入，载入后即可选择地点并绘制明信片。</p>
      </div>
    );
  }

  const selectedStamp = STAMP_DESIGN_CATALOG[spec.stampId];

  return (
    <div className="sjx-studio-panel">
      <div className="sjx-section-heading">
        <div>
          <div className="sjx-eyebrow">03 / Postcard Studio</div>
          <h3>旅途明信片定制工坊</h3>
          <p className="sjx-description sjx-story">
            《铃兰》里，两人在函馆山与札幌互相挑选明信片，寄给学姐。
            这一次，把你路过的风景和想说的话写在一起。
          </p>
        </div>
      </div>

      <div className="sjx-studio-grid">
        <div className="sjx-preview-column" ref={previewRef}>
          {active && <PostcardPreviews spec={spec} />}
        </div>

        <div className="sjx-editor">
          <section className="sjx-editor-block">
            <div className="sjx-editor-heading">
              <h4><span>01</span> 选择寄出地</h4>
              <small>{allPois.length} 处圣地</small>
            </div>
            <label className="sjx-field">
              <span className="sjx-visually-hidden">选择任意圣地</span>
              <select
                value={spot.id}
                onChange={(event) => setSpotId(event.currentTarget.value)}
              >
                {allPois.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.nameZh} · {entry.prefecture} {entry.city}
                  </option>
                ))}
              </select>
            </label>
            {recommendations.length > 0 && (
              <div className="sjx-quick-places" role="group" aria-label="推荐圣地">
                {recommendations.map((entry) => (
                  <button
                    key={entry.spot.id}
                    type="button"
                    className="sjx-chip"
                    aria-pressed={spot.id === entry.spot.id}
                    onClick={() => setSpotId(entry.spot.id)}
                  >
                    {entry.label}
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="sjx-editor-block">
            <div className="sjx-editor-heading">
              <h4><span>02</span> 选择纸面主题</h4>
            </div>
            <div className="sjx-theme-grid" role="group" aria-label="明信片视觉主题">
              {Object.values(POSTCARD_THEMES).map((entry) => (
                <button
                  type="button"
                  key={entry.id}
                  className="sjx-theme"
                  aria-pressed={entry.id === themeId}
                  onClick={() => setThemeId(entry.id)}
                >
                  <span
                    className="sjx-swatch"
                    aria-hidden="true"
                    style={{
                      background: `linear-gradient(155deg, ${entry.sky[0]} 0%, ${entry.sky[1]} 53%, ${entry.water[0]} 54%, ${entry.water[1]} 100%)`,
                    }}
                  >
                    <i style={{ background: entry.sun }} />
                  </span>
                  <span>{entry.name}</span>
                  {entry.id === themeId && <Icon name="check" size={14} />}
                </button>
              ))}
            </div>
          </section>

          <section className="sjx-editor-block">
            <div className="sjx-editor-heading">
              <h4><span>03</span> 盖一枚地域邮戳</h4>
              <small>已收集 {collected.size} / {STAMP_DESIGN_LIST.length}</small>
            </div>

            <div className="sjx-stamp-grid" role="group" aria-label="十套地域邮戳">
              {STAMP_DESIGN_LIST.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className="sjx-stamp-choice"
                  aria-pressed={entry.id === spec.stampId}
                  aria-label={`${entry.nameZh}${collected.has(entry.id) ? '，已收集' : ''}`}
                  title={entry.nameZh}
                  onClick={() => setManualStamp(entry.id)}
                >
                  <StationStampSvg designId={entry.id} />
                  <span>{STAMP_ART[entry.id].short}</span>
                  {collected.has(entry.id) && (
                    <i className="sjx-collected" aria-hidden="true">
                      <Icon name="check" size={10} />
                    </i>
                  )}
                </button>
              ))}
            </div>

            <div className="sjx-selected-stamp">
              <div className="sjx-selected-art">
                <StationStampSvg designId={spec.stampId} />
              </div>
              <div>
                <strong style={{ color: selectedStamp.inkColor }}>{selectedStamp.nameZh}</strong>
                <p>{selectedStamp.tagline}</p>
                <button
                  type="button"
                  className="sjx-text-button"
                  disabled={manualStamp === null}
                  onClick={() => setManualStamp(null)}
                >
                  {manualStamp === null ? '已跟随寄出地' : '恢复寄出地邮戳'}
                </button>
              </div>
            </div>
          </section>

          <section className="sjx-editor-block">
            <div className="sjx-editor-heading">
              <h4><span>04</span> 写给远方的人</h4>
              <div className="sjx-segment" role="group" aria-label="寄语排版">
                <button
                  type="button"
                  aria-pressed={vertical}
                  onClick={() => setVertical(true)}
                >
                  竖排
                </button>
                <button
                  type="button"
                  aria-pressed={!vertical}
                  onClick={() => setVertical(false)}
                >
                  横排
                </button>
              </div>
            </div>
            <label className="sjx-field">
              <span>收件人称呼</span>
              <input
                type="text"
                value={recipient}
                maxLength={16}
                autoComplete="off"
                onChange={(event) => setRecipient(event.currentTarget.value)}
              />
            </label>
            <label className="sjx-field sjx-message-field">
              <span className="sjx-message-heading">
                <span>手账寄语</span>
                <small>{message.length} / {MAX_MESSAGE_LENGTH}</small>
              </span>
              <textarea
                rows={5}
                value={message}
                maxLength={MAX_MESSAGE_LENGTH}
                onChange={(event) => updateMessage(event.currentTarget.value)}
              />
            </label>

            {letterWarning && <p className="sjx-red sjx-small" role="status">{letterWarning}</p>}
            <p className="sjx-small">
              {vertical ? '竖排由右向左书写。' : '横排由左向右书写。'}
              保留手动换行，字号随文字长度调整。
            </p>
          </section>

          <div className="sjx-export">
            <button
              type="button"
              className="sjx-outline sjx-preview-link"
              onClick={() => previewRef.current?.scrollIntoView({ block: 'start' })}
            >
              返回正背预览
            </button>
            <button
              type="button"
              className="sjx-primary sjx-download"
              disabled={exporting}
              onClick={() => void exportCurrent(spec)}
            >
              <Icon name="download" size={20} />
              {exporting ? '正在绘制明信片…' : '导出高清 2× PNG 明信片'}
            </button>
            <p className="sjx-small">
              正背双面上下合印 · {PNG_WIDTH} × {PNG_HEIGHT} px
            </p>
            {exportStatus && (
              <p
                role={exportError ? 'alert' : 'status'}
                className={`sjx-small ${exportError ? 'sjx-red' : 'sjx-green'}`}
              >
                {exportStatus}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function TravelExtrasDialog({
  initialTab = 'packing',
  season,
  allPois,
  collectedStamps,
  onClose,
}: PackingAndPostcardModalProps) {
  const [tab, setTab] = React.useState<ModalTab>(initialTab);
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const uid = React.useId();

  React.useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }

    dialog.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]')
      ?.focus({ preventScroll: true });

    return () => {
      if (dialog.open && typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  React.useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [tab]);

  function navigateTabs(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TABS.length - 1;
    else return;

    event.preventDefault();
    const target = TABS[next];
    if (!target) return;
    setTab(target.id);
    document.getElementById(`${uid}-tab-${target.id}`)?.focus({ preventScroll: true });
  }

  function handleDialogKeys(event: React.KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }

    if (event.key !== 'Tab') return;

    const focusable = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        'button:not(:disabled):not([tabindex="-1"]), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
      ),
    ).filter((node) => !node.closest('[hidden]'));

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="sjx"
      aria-labelledby={`${uid}-title`}
      aria-modal="true"
      onKeyDown={handleDialogKeys}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <style>{MODAL_STYLES}</style>
      <div className="sjx-frame">
        <header className="sjx-header">
          <div className="sjx-brand">
            <div className="sjx-brand-icon"><Icon name="postcard" size={23} /></div>
            <div>
              <div className="sjx-eyebrow">SEICHI JUNREI · JAPAN</div>
              <h2 id={`${uid}-title`}>旅途手帖</h2>
            </div>
          </div>
          <button
            type="button"
            className="sjx-close"
            aria-label="关闭旅途手帖"
            onClick={onClose}
          >
            <Icon name="close" size={23} />
          </button>
        </header>

        <div className="sjx-tabs" role="tablist" aria-label="旅途工具">
          {TABS.map((item, index) => (
            <button
              type="button"
              key={item.id}
              role="tab"
              id={`${uid}-tab-${item.id}`}
              aria-controls={`${uid}-panel-${item.id}`}
              aria-selected={tab === item.id}
              aria-label={item.fullLabel}
              tabIndex={tab === item.id ? 0 : -1}
              onClick={() => setTab(item.id)}
              onKeyDown={(event) => navigateTabs(event, index)}
            >
              <Icon name={item.id} size={20} />
              <span>
                <strong>{item.label}</strong>
                <small>{item.english}</small>
              </span>
            </button>
          ))}
        </div>

        <div className="sjx-scroll" ref={scrollRef}>
          <div
            role="tabpanel"
            id={`${uid}-panel-packing`}
            aria-labelledby={`${uid}-tab-packing`}
            hidden={tab !== 'packing'}
          >
            <PackingPanel key={season} initialSeason={season} />
          </div>

          <div
            role="tabpanel"
            id={`${uid}-panel-radar`}
            aria-labelledby={`${uid}-tab-radar`}
            hidden={tab !== 'radar'}
          >
            <RadarPanel />
          </div>

          <div
            role="tabpanel"
            id={`${uid}-panel-postcard`}
            aria-labelledby={`${uid}-tab-postcard`}
            hidden={tab !== 'postcard'}
          >
            <PostcardStudio
              allPois={allPois}
              collectedStamps={collectedStamps}
              season={season}
              active={tab === 'postcard'}
            />
          </div>
        </div>
      </div>
    </dialog>
  );
}

export function PackingAndPostcardModal(props: PackingAndPostcardModalProps) {
  if (!props.open || typeof document === 'undefined') return null;
  return <TravelExtrasDialog key={props.initialTab ?? 'packing'} {...props} />;
}

const MODAL_STYLES = `
dialog.sjx {
  --sjx-ink: #243f43;
  --sjx-muted: #566e70;
  --sjx-jade: #216c5e;
  --sjx-rule: #d8e1dc;
  --sjx-paper: #faf9f5;
  --sjx-red: #ae3f39;
  --sjx-serif: "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", "Yu Mincho", "SimSun", serif;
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
  overflow: hidden;
  color: var(--sjx-ink);
  color-scheme: light;
  background: rgba(14, 34, 39, 0.38);
  font-family: "Inter", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
  font-size: 14px;
  line-height: 1.6;
  text-align: left;
  overscroll-behavior: contain;
  z-index: 2147483000;
}
dialog.sjx:not([open]) { display: none; }
dialog.sjx[open] { display: grid; place-items: center; }
dialog.sjx::backdrop {
  background: rgba(12, 31, 37, 0.31);
  backdrop-filter: blur(6px);
}
.sjx *, .sjx *::before, .sjx *::after { box-sizing: border-box; }
.sjx [hidden] { display: none !important; }
.sjx h2, .sjx h3, .sjx h4, .sjx p, .sjx figure { margin: 0; }
.sjx h2, .sjx h3, .sjx h4 { color: var(--sjx-ink); line-height: 1.4; }
.sjx p, .sjx h3, .sjx h4, .sjx label, .sjx small { overflow-wrap: anywhere; }
.sjx button, .sjx input, .sjx textarea, .sjx select {
  min-width: 0;
  max-width: 100%;
  font: inherit;
  color: inherit;
  letter-spacing: normal;
  text-transform: none;
}
.sjx button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid transparent;
  padding: 0;
  margin: 0;
  background: transparent;
  cursor: pointer;
  line-height: 1.4;
  text-align: center;
  border-radius: 8px;
  box-shadow: none;
  touch-action: manipulation;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}
.sjx button:disabled { cursor: default; opacity: 0.54; }
.sjx button:focus-visible, .sjx input:focus-visible, .sjx textarea:focus-visible,
.sjx select:focus-visible, .sjx [tabindex]:focus-visible {
  outline: 3px solid #4d9fb9;
  outline-offset: 3px;
}
.sjx svg { flex-shrink: 0; display: block; }
.sjx input[type="checkbox"] {
  width: 18px;
  height: 18px;
  flex: 0 0 18px;
  padding: 0;
  margin: 0;
  cursor: pointer;
  accent-color: var(--sjx-jade);
}
.sjx .sjx-visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.sjx-frame {
  min-width: 0;
  min-height: 0;
  width: min(1096px, 100%);
  height: min(930px, 100%);
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
  overflow: hidden;
  background: var(--sjx-paper);
  border: 1px solid rgba(255,255,255,0.85);
  border-radius: 23px;
  box-shadow: 0 26px 100px rgba(16, 40, 43, 0.34);
}
.sjx-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 19px 28px 17px;
  background: #fffefa;
}
.sjx-brand { display: flex; gap: 13px; align-items: center; min-width: 0; }
.sjx-brand-icon {
  width: 43px;
  height: 43px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border: 1px solid #b3c8bf;
  border-radius: 50%;
  color: #286b5e;
  background: #eaf2ec;
  transform: rotate(-9deg);
}
.sjx .sjx-eyebrow {
  color: #52766e;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.15em;
  line-height: 1.5;
}
.sjx-header h2 {
  margin-top: 1px;
  font-family: var(--sjx-serif);
  font-weight: 700;
  font-size: 25px;
  letter-spacing: 0.12em;
}
.sjx .sjx-close {
  width: 42px;
  height: 42px;
  border: 1px solid var(--sjx-rule);
  border-radius: 50%;
  background: #fff;
  color: #4b6867;
}
.sjx .sjx-close:hover { background: #edf3ef; }
.sjx-tabs {
  padding: 0 25px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  background: #fffefa;
  border-bottom: 1px solid var(--sjx-rule);
}
.sjx-tabs > button {
  min-height: 62px;
  gap: 10px;
  color: #5a7271;
  border-radius: 9px 9px 0 0;
  border: 0;
  border-bottom: 3px solid transparent;
  padding: 9px 5px;
}
.sjx-tabs > button:hover { background: #f3f6f1; }
.sjx-tabs > button[aria-selected="true"] {
  background: #eef5f0;
  border-bottom-color: #2e7b69;
  color: #1c6254;
}
.sjx-tabs > button > span { display: grid; gap: 2px; text-align: left; }
.sjx-tabs strong { font-size: 15px; font-weight: 700; }
.sjx-tabs small { font-size: 9px; font-weight: 600; letter-spacing: 0.13em; }
.sjx-scroll {
  min-height: 0;
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 26px 30px 35px;
  overscroll-behavior: contain;
  scrollbar-color: #b8ccc4 transparent;
  scrollbar-width: thin;
  -webkit-overflow-scrolling: touch;
}
.sjx-scroll > [role="tabpanel"] { min-width: 0; max-width: 100%; }
.sjx-section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 13px;
  margin-bottom: 20px;
}
.sjx-section-heading > div:first-child { min-width: 0; }
.sjx-section-heading h3 {
  margin-top: 4px;
  font-family: var(--sjx-serif);
  font-size: clamp(22px, 2.5vw, 29px);
  font-weight: 700;
  letter-spacing: 0.025em;
}
.sjx .sjx-description {
  margin-top: 7px;
  font-size: 13px;
  line-height: 1.8;
  color: var(--sjx-muted);
}
.sjx .sjx-story { max-width: 790px; }
.sjx-segment {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 3px;
  padding: 4px;
  border: 1px solid #d7e2dc;
  background: #eaf0ec;
  border-radius: 11px;
}
.sjx-segment > button {
  font-size: 13px;
  font-weight: 600;
  color: #4a6561;
  padding: 8px 13px;
  min-height: 34px;
  border: 1px solid transparent;
  white-space: nowrap;
}
.sjx-segment > button[aria-pressed="true"] {
  border-color: #d3e0d9;
  background: #fff;
  color: #195e50;
  box-shadow: 0 1px 3px rgba(55, 91, 80, 0.1);
}
.sjx .sjx-primary, .sjx .sjx-outline {
  min-height: 43px;
  padding: 10px 16px;
  font-size: 14px;
  font-weight: 650;
  border-radius: 10px;
}
.sjx .sjx-primary { background: #216c5e; color: #fff; border-color: #216c5e; }
.sjx .sjx-primary:not(:disabled):hover { background: #18594d; border-color: #18594d; }
.sjx .sjx-outline { background: #fff; border-color: #b7cec6; color: #285e55; }
.sjx .sjx-outline:not(:disabled):hover { background: #edf6f0; }
.sjx .sjx-text-button {
  min-height: 28px;
  padding: 2px 0;
  color: #216c5e;
  text-decoration: underline;
  text-underline-offset: 3px;
  font-size: 12px;
  font-weight: 600;
}
.sjx .sjx-text-button:disabled { opacity: 0.85; text-decoration: none; }
.sjx .sjx-red { color: var(--sjx-red); }
.sjx .sjx-green { color: #1a735b; }
.sjx .sjx-small, .sjx .sjx-footnote {
  font-size: 12px;
  line-height: 1.75;
  color: var(--sjx-muted);
}
.sjx .sjx-small.sjx-red { color: var(--sjx-red); }
.sjx .sjx-small.sjx-green { color: #1a735b; }
.sjx .sjx-footnote { margin-top: 17px; }
.sjx .sjx-warning {
  font-size: 13px;
  border: 1px solid #ecd0bc;
  background: #fff6e9;
  color: #92512f;
  padding: 11px 14px;
  border-radius: 9px;
  margin: 10px 0;
}
.sjx-empty {
  background: #fff;
  padding: 32px 20px;
  text-align: center;
  border: 1px dashed #bdcec5;
  border-radius: 14px;
  color: var(--sjx-muted);
}
.sjx-empty h3 { margin-bottom: 8px; }
.sjx-summary {
  display: grid;
  grid-template-columns: 106px minmax(0, 1fr) auto;
  align-items: center;
  gap: 20px;
  padding: 18px 22px;
  border: 1px solid #d5e3df;
  border-radius: 17px;
  overflow: hidden;
}
.sjx-summary-winter {
  background: linear-gradient(110deg, #edf5fa 0%, #f2f7f8 60%, #f8faf8 100%);
  border-color: #d4e2eb;
}
.sjx-summary-summer {
  background: linear-gradient(110deg, #e7f4eb 0%, #f0f7ef 60%, #f8faf4 100%);
}
.sjx-ring { min-width: 0; width: 100%; max-width: 106px; }
.sjx-ring svg { width: 100%; height: auto; }
.sjx-ring-value { transition: stroke-dashoffset 320ms ease; }
.sjx-summary-text { min-width: 0; }
.sjx-total { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
.sjx-total strong { font-size: 34px; line-height: 1.12; font-weight: 700; }
.sjx-total span { font-size: 15px; font-weight: 600; }
.sjx-summary-text p { margin-top: 5px; font-size: 13px; }
.sjx-summary-text p:last-child { font-weight: 650; }
.sjx .sjx-reset { font-size: 13px; }
.sjx-filter-bar, .sjx-quick-places {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}
.sjx-filter-bar { margin: 19px 0 16px; }
.sjx .sjx-chip {
  gap: 5px;
  min-height: 35px;
  padding: 7px 11px;
  border: 1px solid var(--sjx-rule);
  border-radius: 99px;
  background: #fff;
  color: #3f5f5b;
  font-size: 12px;
  font-weight: 550;
  white-space: nowrap;
}
.sjx .sjx-chip > span { font-size: 11px; font-variant-numeric: tabular-nums; }
.sjx .sjx-chip:hover { border-color: #86b2a3; }
.sjx .sjx-chip[aria-pressed="true"] {
  background: #286f60;
  border-color: #286f60;
  color: #fff;
}
.sjx .sjx-core-chip { color: #a43c36; border-color: #e6c5be; }
.sjx .sjx-core-chip[aria-pressed="true"] { background: #ad463e; border-color: #ad463e; }
.sjx-field { display: grid; gap: 6px; min-width: 0; }
.sjx-field > span {
  font-size: 13px;
  font-weight: 600;
  color: #365853;
}
.sjx-field input, .sjx-field select, .sjx-field textarea {
  display: block;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  border: 1px solid #cbdad2;
  border-radius: 9px;
  background: #fff;
  color: #284743;
  padding: 10px 12px;
  min-height: 43px;
  box-shadow: none;
  outline-offset: 2px;
}
.sjx-field select { text-overflow: ellipsis; cursor: pointer; padding-right: 25px; }
.sjx-field textarea { resize: vertical; line-height: 1.8; min-height: 117px; }
.sjx-add-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(120px, 160px) auto auto;
  align-items: end;
  gap: 13px;
  padding: 15px 16px;
  background: #fff;
  border: 1px solid var(--sjx-rule);
  border-radius: 14px;
}
.sjx-check-label {
  min-height: 43px;
  display: flex;
  gap: 7px;
  align-items: center;
  font-size: 13px;
  white-space: nowrap;
  cursor: pointer;
}
.sjx-pack-notice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  padding: 5px 2px;
  font-size: 12px;
  color: var(--sjx-muted);
  overflow-wrap: anywhere;
}
.sjx-category { margin-top: 19px; }
.sjx-category-heading {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 11px;
}
.sjx-category-index {
  display: grid;
  place-items: center;
  width: 31px;
  height: 31px;
  flex-shrink: 0;
  border: 1px solid #c6d9d0;
  border-radius: 50%;
  background: #e9f2ec;
  color: #336f60;
  font-size: 11px;
  font-weight: 700;
}
.sjx-category-heading h4 {
  min-width: 0;
  flex: 1 1 auto;
  font-size: 16px;
  font-weight: 650;
}
.sjx-category-count {
  flex-shrink: 0;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--sjx-muted);
}
.sjx-item-grid {
  display: grid;
  gap: 9px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.sjx-item {
  min-width: 0;
  display: flex;
  align-items: center;
  border-radius: 12px;
  border: 1px solid #dce4de;
  background: #fff;
  transition: background-color 150ms ease;
}
.sjx-item:hover { border-color: #abc8ba; }
.sjx-item.is-checked { background: #edf5ef; border-color: #d3e5d7; }
.sjx-item-label {
  flex: 1 1 auto;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  cursor: pointer;
  min-width: 0;
}
.sjx-item-label input[type="checkbox"] { margin-top: 3px; }
.sjx-item-copy { flex: 1; min-width: 0; }
.sjx-item-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 7px;
  font-size: 14px;
  font-weight: 650;
  line-height: 1.65;
  color: #2e4949;
}
.sjx-item-title > span { min-width: 0; overflow-wrap: anywhere; }
.sjx-item.is-checked .sjx-item-title > span {
  color: #5c7770;
  text-decoration: line-through;
  text-decoration-color: #89a397;
}
.sjx-item-copy small {
  display: block;
  margin-top: 5px;
  font-size: 12px;
  line-height: 1.7;
  color: #5b7172;
}
.sjx-required {
  flex-shrink: 0;
  color: #ae3833;
  border-radius: 4px;
  background: #fce9e5;
  border: 1px solid #f0cfc7;
  padding: 1px 5px;
  font-size: 10px;
  line-height: 1.5;
}
.sjx .sjx-delete { width: 33px; height: 36px; margin-right: 9px; color: #a04b43; flex-shrink: 0; }
.sjx .sjx-delete:hover { background: #fae9e5; }
.sjx-radar-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
  gap: 17px;
  align-items: stretch;
}
.sjx-chart-card, .sjx-radar-detail {
  min-width: 0;
  border-radius: 17px;
  border: 1px solid #d8e3de;
  background: #fff;
}
.sjx-chart-card {
  padding: 15px 12px 9px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.sjx-chart-legend {
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 0 10px 6px;
  font-size: 13px;
  color: #3e5e5c;
}
.sjx-chart-legend > span { display: inline-flex; align-items: center; gap: 6px; }
.sjx-chart-legend i { display: inline-block; width: 10px; height: 10px; }
.sjx-ice-dot { background: #398bc2; border-radius: 50%; }
.sjx-green-dot { background: #188a69; transform: rotate(45deg); }
.sjx-chart-legend small { margin-left: auto; color: #5f7975; font-size: 11px; }
.sjx-radar-svg {
  display: block;
  width: 100%;
  height: auto;
  max-width: 530px;
  margin: 0 auto;
  overflow: visible;
  font-family: inherit;
}
.sjx-radar-target { cursor: pointer; outline: none; }
.sjx .sjx-radar-target:focus-visible { outline: none; }
.sjx-radar-target:focus-visible .sjx-radar-label-box { stroke: #357ca2; stroke-width: 2.2; }
.sjx-radar-detail {
  display: flex;
  flex-direction: column;
  padding: 24px;
}
.sjx-radar-detail h4 {
  margin-top: 7px;
  font-size: 23px;
  font-family: var(--sjx-serif);
  font-weight: 700;
}
.sjx .sjx-insight { font-size: 14px; line-height: 1.85; margin-top: 10px; }
.sjx-score { margin-top: 20px; }
.sjx-score-heading { display: flex; justify-content: space-between; align-items: center; }
.sjx-score-heading span { display: flex; gap: 7px; align-items: center; font-size: 14px; font-weight: 650; }
.sjx-score-heading strong { font-size: 23px; line-height: 1.2; font-variant-numeric: tabular-nums; }
.sjx-score-heading small { font-size: 11px; font-weight: 500; color: #627976; }
.sjx-score-winter { color: #276f9d; }
.sjx-score-summer { color: #166f55; }
.sjx-score-track {
  overflow: hidden;
  height: 7px;
  border-radius: 9px;
  background: #e8efeb;
  margin: 8px 0 9px;
}
.sjx-score-track > div { height: 100%; border-radius: 9px; transition: width 230ms ease; }
.sjx-score-winter .sjx-score-track > div { background: #52a5d4; }
.sjx-score-summer .sjx-score-track > div { background: #37a77f; }
.sjx-score p { font-size: 13px; line-height: 1.75; color: var(--sjx-muted); }
.sjx-radar-difference {
  border-top: 1px dashed #cadbd3;
  padding-top: 14px;
  margin-top: 19px;
  font-size: 13px;
  font-weight: 600;
  color: #3c665d;
}
.sjx .sjx-subtitle {
  font-family: var(--sjx-serif);
  font-size: 20px;
  margin: 26px 0 14px;
}
.sjx-season-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 15px; }
.sjx-season-card {
  position: relative;
  min-width: 0;
  padding: 21px;
  border: 1px solid #d3e1dd;
  border-radius: 16px;
  overflow: hidden;
}
.sjx-winter-card { background: linear-gradient(120deg, #e6f1f8, #f5f7f8); border-color: #d0e1ed; }
.sjx-summer-card { background: linear-gradient(120deg, #e2f3e9, #f5f7eb); }
.sjx-season-symbol {
  position: absolute;
  top: 17px;
  right: 18px;
  color: #5a94ad;
}
.sjx-summer-card .sjx-season-symbol { color: #5a957a; }
.sjx-season-card h4 { font-family: var(--sjx-serif); font-size: 19px; margin: 12px 0 8px; padding-right: 20px; }
.sjx-season-card p { font-size: 13px; color: #496565; line-height: 1.85; }
.sjx-card-tags { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 15px; }
.sjx-card-tags span { padding: 4px 9px; font-size: 11px; border: 1px solid #c4d9d2; border-radius: 30px; background: rgba(255,255,255,0.68); }
.sjx-studio-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.32fr) minmax(325px, 1fr);
  gap: 22px;
  align-items: start;
}
.sjx-preview-column, .sjx-editor, .sjx-editor-block, .sjx-proofs { min-width: 0; }
.sjx-preview-column { scroll-margin-top: 12px; }
.sjx-proofs {
  border: 1px solid #d3ded7;
  border-radius: 17px;
  padding: 18px;
  background-color: #e8eeea;
  background-image:
    linear-gradient(rgba(255,255,255,0.22) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,0.22) 1px, transparent 1px);
  background-size: 20px 20px;
}
.sjx-proof-heading, .sjx-editor-heading, .sjx-message-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 9px;
}
.sjx-proof-heading h4 { font-size: 16px; font-weight: 650; }
.sjx-proof-heading .sjx-segment, .sjx-editor-heading .sjx-segment { padding: 3px; }
.sjx-proof-heading .sjx-segment button, .sjx-editor-heading .sjx-segment button {
  min-height: 30px;
  padding: 6px 10px;
  font-size: 12px;
}
.sjx-face { margin-top: 15px; }
.sjx-face figcaption { margin-bottom: 7px; font-size: 11px; letter-spacing: 0.13em; color: #496b62; font-weight: 650; }
.sjx-canvas-frame {
  width: 100%;
  min-width: 0;
  overflow: hidden;
  background: #fffdf4;
  border: 1px solid rgba(95,112,94,0.25);
  border-radius: 3px;
  box-shadow: 0 3px 7px rgba(48,69,60,0.09), 0 12px 24px rgba(49,75,63,0.09);
}
.sjx-canvas-frame canvas { display: block; width: 100%; max-width: 100%; height: auto; aspect-ratio: 148 / 100; }
.sjx .sjx-proof-caption { margin-top: 16px; color: #526c64; font-size: 11px; line-height: 1.7; text-align: center; font-variant-numeric: tabular-nums; }
.sjx-editor { display: grid; gap: 13px; }
.sjx-editor-block {
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--sjx-rule);
  border-radius: 14px;
  background: #fff;
}
.sjx-editor-heading h4 { font-size: 15px; font-weight: 650; }
.sjx-editor-heading h4 > span { margin-right: 4px; color: #648e7e; font-size: 11px; font-weight: 700; }
.sjx-editor-heading small, .sjx-message-heading small {
  flex-shrink: 0;
  color: #5a7470;
  font-size: 11px;
  font-weight: 500;
}
.sjx-quick-places { gap: 5px; }
.sjx-quick-places .sjx-chip { font-size: 11px; min-height: 31px; padding: 6px 9px; }
.sjx-theme-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.sjx .sjx-theme {
  min-width: 0;
  min-height: 51px;
  justify-content: flex-start;
  gap: 8px;
  padding: 7px 9px;
  border: 1px solid #dae4de;
  background: #fff;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  color: #395c54;
}
.sjx-theme > svg { margin-left: auto; }
.sjx .sjx-theme[aria-pressed="true"] {
  background: #eff7f1;
  border-color: #629b84;
  color: #225d4d;
}
.sjx-swatch {
  position: relative;
  width: 31px;
  height: 32px;
  border-radius: 6px;
  flex: 0 0 31px;
  border: 1px solid rgba(59,79,68,0.13);
  overflow: hidden;
}
.sjx-swatch i {
  position: absolute;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  top: 5px;
  left: 6px;
}
.sjx-stamp-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
.sjx .sjx-stamp-choice {
  position: relative;
  min-width: 0;
  padding: 6px 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  border-radius: 9px;
  background: #fcfbf7;
  border: 1px solid #e4e6df;
  color: #45635b;
  font-size: 11px;
  font-weight: 600;
}
.sjx .sjx-stamp-choice:hover { border-color: #9cb9a9; }
.sjx .sjx-stamp-choice[aria-pressed="true"] {
  border-color: #45876f;
  background: #eaf5ed;
  box-shadow: inset 0 0 0 1px #45876f;
}
.sjx-stamp-svg { max-width: 100%; width: 100%; height: auto; aspect-ratio: 1; }
.sjx-stamp-choice .sjx-stamp-svg { max-width: 59px; }
.sjx-collected {
  position: absolute;
  right: 2px;
  top: 2px;
  width: 15px;
  height: 15px;
  border: 1px solid #fff;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  background: #328361;
}
.sjx-selected-stamp {
  display: grid;
  grid-template-columns: 84px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  padding: 10px;
  border: 1px dashed #d5ddd1;
  border-radius: 11px;
  background: #fcfaf3;
}
.sjx-selected-art { min-width: 0; transform: rotate(-7deg); }
.sjx-selected-stamp strong { display: block; font-size: 13px; overflow-wrap: anywhere; line-height: 1.65; }
.sjx-selected-stamp p { font-size: 11px; line-height: 1.7; margin-top: 3px; color: #5a716b; }
.sjx-message-field textarea { font-family: "STKaiti", "KaiTi", "Kaiti SC", "Yu Mincho", var(--sjx-serif); font-size: 17px; }
.sjx-export { display: grid; gap: 8px; }
.sjx-export .sjx-download { width: 100%; min-height: 51px; font-size: 15px; }
.sjx-export p { text-align: center; }
.sjx .sjx-preview-link { display: none; }

@media (min-width: 861px) {
  .sjx-preview-column:has(.sjx-proof-single) {
    position: sticky;
    top: 0;
    align-self: start;
  }
}
@media (max-width: 900px) {
  .sjx-scroll { padding: 22px 22px 30px; }
  .sjx-radar-layout { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); }
  .sjx-radar-detail { padding: 18px; }
  .sjx-studio-grid { gap: 15px; grid-template-columns: minmax(0, 1.12fr) minmax(315px, 1fr); }
  .sjx-proofs { padding: 13px; }
  .sjx-editor-block { padding: 13px; }
  .sjx .sjx-theme { gap: 6px; padding: 7px; }
  .sjx .sjx-theme > svg { width: 12px; }
  .sjx-add-form { gap: 10px; }
}
@media (max-width: 760px) {
  dialog.sjx { padding: 10px; }
  .sjx-frame { border-radius: 17px; }
  .sjx-header { padding: 15px 20px; }
  .sjx-tabs { padding: 0 13px; }
  .sjx-scroll { padding: 20px 17px 28px; }
  .sjx-section-heading { margin-bottom: 16px; }
  .sjx-summary { grid-template-columns: 91px minmax(0, 1fr); gap: 13px; padding: 16px; }
  .sjx-reset { grid-column: 1 / -1; justify-self: stretch; }
  .sjx-add-form { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); padding: 13px; }
  .sjx-item-grid { grid-template-columns: minmax(0, 1fr); }
  .sjx-radar-layout { grid-template-columns: minmax(0, 1fr); gap: 13px; }
  .sjx-chart-card { padding: 14px 9px 7px; }
  .sjx-radar-svg { max-width: 480px; }
  .sjx-season-cards { grid-template-columns: minmax(0, 1fr); }
  .sjx-studio-grid { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .sjx-editor-block { padding: 15px; }
  .sjx .sjx-preview-link { display: inline-flex; }
  .sjx-stamp-choice .sjx-stamp-svg { max-width: 66px; }
  .sjx-field input, .sjx-field select, .sjx-field textarea { font-size: 16px; }
  .sjx .sjx-message-field textarea { font-size: 17px; }
}
@media (max-width: 520px) {
  dialog.sjx { padding: 0; }
  .sjx-frame {
    width: 100%;
    height: 100%;
    max-width: 100%;
    border: none;
    border-radius: 0;
  }
  .sjx-header {
    padding: calc(12px + env(safe-area-inset-top, 0px)) 15px 11px;
    gap: 10px;
  }
  .sjx-brand { gap: 10px; }
  .sjx-brand-icon { width: 37px; height: 37px; }
  .sjx-header h2 { font-size: 22px; line-height: 1.3; }
  .sjx-header .sjx-eyebrow { font-size: 9px; }
  .sjx .sjx-close { width: 39px; height: 39px; }
  .sjx-tabs { gap: 3px; padding: 0 7px; }
  .sjx-tabs > button { min-height: 61px; gap: 5px; padding: 8px 2px; }
  .sjx-tabs > button > svg { width: 17px; height: 17px; }
  .sjx-tabs strong { font-size: 13px; white-space: nowrap; }
  .sjx-tabs small { font-size: 8px; letter-spacing: 0.09em; }
  .sjx-scroll {
    padding: 19px max(14px, env(safe-area-inset-right, 0px))
      calc(28px + env(safe-area-inset-bottom, 0px))
      max(14px, env(safe-area-inset-left, 0px));
  }
  .sjx-section-heading { gap: 11px; }
  .sjx-section-heading h3 { font-size: 23px; }
  .sjx-section-heading .sjx-description { font-size: 13px; line-height: 1.75; }
  .sjx-section-heading .sjx-segment { width: 100%; }
  .sjx-section-heading .sjx-segment button { flex: 1 1 0; }
  .sjx-summary { padding: 13px; gap: 11px; grid-template-columns: 83px minmax(0, 1fr); }
  .sjx-total strong { font-size: 30px; }
  .sjx-total span { font-size: 13px; }
  .sjx-summary-text p { font-size: 12px; }
  .sjx .sjx-reset { min-height: 38px; padding: 8px 11px; }
  .sjx-filter-bar { gap: 6px; margin: 15px 0 13px; }
  .sjx .sjx-chip { padding: 7px 10px; min-height: 35px; }
  .sjx-add-form { gap: 11px; }
  .sjx-add-form > .sjx-field:first-child { grid-column: 1 / -1; }
  .sjx-add-form .sjx-primary { grid-column: 1 / -1; }
  .sjx-add-form .sjx-check-label { justify-content: center; }
  .sjx-category-heading h4 { font-size: 15px; }
  .sjx-category-index { width: 28px; height: 28px; }
  .sjx-item-label { padding: 13px 12px; gap: 10px; }
  .sjx-item-copy small { font-size: 12px; }
  .sjx-item-title { font-size: 14px; }
  .sjx .sjx-category { margin-top: 17px; }
  .sjx-chart-legend { gap: 16px; padding: 0 7px 6px; }
  .sjx-chart-legend small { font-size: 10px; }
  .sjx-chart-card { padding: 14px 6px 5px; }
  .sjx-radar-detail { padding: 17px; }
  .sjx-radar-detail h4 { font-size: 21px; }
  .sjx .sjx-subtitle { font-size: 19px; }
  .sjx-season-card { padding: 18px; }
  .sjx-season-card h4 { font-size: 18px; }
  .sjx-proofs { padding: 12px; border-radius: 14px; }
  .sjx-proof-heading h4 { font-size: 15px; }
  .sjx-proof-heading .sjx-segment button { padding: 6px 9px; }
  .sjx-editor-block { padding: 13px; }
  .sjx-editor-heading h4 { font-size: 15px; }
  .sjx-editor-heading small { font-size: 11px; }
  .sjx-stamp-grid { gap: 5px; }
  .sjx .sjx-stamp-choice { padding: 5px 3px; }
  .sjx-selected-stamp { grid-template-columns: 73px minmax(0, 1fr); gap: 10px; }
  .sjx .sjx-theme { gap: 7px; padding: 7px; }
  .sjx-swatch { width: 29px; flex-basis: 29px; height: 30px; }
  .sjx-quick-places .sjx-chip { padding: 6px 9px; min-height: 32px; }
}
@media (max-width: 350px) {
  .sjx-tabs > button > svg { display: none; }
  .sjx-tabs > button > span { text-align: center; }
  .sjx-scroll { padding-left: 10px; padding-right: 10px; }
  .sjx-editor-block { padding: 11px; }
  .sjx-theme-grid { gap: 6px; }
  .sjx .sjx-theme { font-size: 11px; gap: 5px; }
  .sjx-swatch { width: 24px; flex-basis: 24px; height: 27px; }
  .sjx-proof-heading .sjx-segment button { padding: 5px 7px; }
  .sjx-summary { grid-template-columns: 74px minmax(0, 1fr); }
}
@media (prefers-reduced-motion: reduce) {
  .sjx *, .sjx *::before, .sjx *::after { transition: none !important; scroll-behavior: auto !important; }
}
`;
