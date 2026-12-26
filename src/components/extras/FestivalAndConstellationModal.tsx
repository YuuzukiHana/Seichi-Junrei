'use client';

import * as React from 'react';
import type { CollectedStamp } from '@/types/stamps';
import type {
  Season,
  Spot,
  SpotCategory,
  WorkCatalogEntry,
  WorkTag,
} from '@/types/travel';
import { REGION_META } from '@/types/travel';
import { useTravelStore } from '@/store/useTravelStore';
import {
  referenceTripDays, SAMPLE_START_DATES, tripDateAt, tripDateLabel, tripRangeLabel,
} from '@/utils/tripDates';
import { CANONICAL_WORK_LIST } from '@/data/work-ids';
import {
  CITY_CROSSINGS,
  SUZURAN_NORTH_BRANCH,
  SEASONAL_FESTIVALS,
  SEASON_CALENDAR,
  SEASON_DAY_COUNT,
  formatSeasonDay,
  getFestivalDays,
  isSeasonDay,
} from '@/data/festivals-crossings';
import type {
  CityCrossingCluster,
  FestivalWindowKind,
  SeasonalEventWindow,
} from '@/data/festivals-crossings';

type ModalTab = 'constellation' | 'festivals';

export interface FestivalAndConstellationModalProps {
  open: boolean;
  initialTab?: ModalTab;
  season: Season;
  selectedDay: number;
  allPois: Spot[];
  worksCatalog: WorkCatalogEntry[];
  collectedStamps: Record<string, CollectedStamp>;
  onClose: () => void;
  onAddSpotToDay: (poiId: string) => void;
  onJumpToDay: (day: number) => void;
}

type ThemeId = Extract<
  WorkTag,
  'yuri' | 'band' | 'kyoani' | 'sweets' | 'literature' | 'suzuran'
>;

type ThemeFilter = ThemeId | 'all';

interface AtlasTheme {
  id: ThemeId;
  label: string;
  color: string;
  edges: Array<[string, string, number]>;
}

const ATLAS_CITIES = [...CITY_CROSSINGS, SUZURAN_NORTH_BRANCH];

const CITY_BY_ID = new Map(
  ATLAS_CITIES.map((city) => [city.id, city] as const),
);

const ALL_DAYS = Array.from(
  { length: SEASON_DAY_COUNT },
  (_, index) => index + 1,
);

const THEMES: AtlasTheme[] = [
  {
    id: 'yuri',
    label: '百合',
    color: '#ff9abc',
    edges: [
      ['matsuyama', 'takamatsu', -13],
      ['takamatsu', 'kyoto', -9],
      ['kyoto', 'gifu', 8],
      ['gifu', 'chichibu', -8],
      ['chichibu', 'tokyo', -12],
      ['tokyo', 'yokohama', 7],
      ['yokohama', 'shonan', 12],
      ['chichibu', 'aomori', -9],
      ['aomori', 'hakodate', 8],
      ['hakodate', 'sapporo', -11],
    ],
  },
  {
    id: 'band',
    label: '乐队',
    color: '#76dafa',
    edges: [
      ['kyoto', 'takamatsu', -22],
      ['takamatsu', 'shonan', 32],
      ['shonan', 'tokyo', 17],
      ['tokyo', 'yokohama', -18],
    ],
  },
  {
    id: 'kyoani',
    label: '京阿尼',
    color: '#ffd783',
    edges: [['kyoto', 'gifu', 35]],
  },
  {
    id: 'sweets',
    label: '甜品',
    color: '#ffad74',
    edges: [
      ['kyoto', 'gifu', -28],
      ['gifu', 'aomori', -43],
      ['aomori', 'tokyo', -19],
    ],
  },
  {
    id: 'literature',
    label: '文学',
    color: '#c4acff',
    edges: [
      ['kyoto', 'hakodate', -65],
      ['hakodate', 'aomori', -30],
      ['aomori', 'sapporo', 18],
    ],
  },
  {
    id: 'suzuran',
    label: '铃兰',
    color: '#8be8c2',
    edges: [
      ['aomori', 'hakodate', -18],
      ['hakodate', 'sapporo', 18],
    ],
  },
];

const CATEGORY_LABEL: Record<SpotCategory, string> = {
  pilgrimage: '作品巡礼',
  nature: '自然风景',
  sweets: '甜品美食',
  'ferris-wheel': '摩天轮',
  'night-view': '夜景',
  'private-onsen': '私汤',
  transit: '交通节点',
  suzuran: '铃兰',
};

const KIND_LABEL: Record<FestivalWindowKind, string> = {
  annual: '例年日期',
  edition: '参考届次',
  nature: '自然窗口',
  transport: '运行日历',
  cuisine: '季节美食',
};

const TRAVEL_STARS = CANONICAL_WORK_LIST.map((work, index) => {
  const angle = (index / CANONICAL_WORK_LIST.length - 0.25) * Math.PI * 2;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const radius = 210 / Math.pow(cosine ** 6 + sine ** 6, 1 / 6);
  return {
    workId: work.id,
    x: 220 + cosine * radius,
    y: 220 + sine * radius,
  };
});

const SKY_DUST = Array.from({ length: 118 }, (_, index) => ({
  x: 16 + ((index * 137 + 37) % 408),
  y: 16 + ((index * index * 13 + index * 71 + 29) % 408),
  opacity: 0.12 + ((index * 19) % 35) / 100,
  radius: index % 9 === 0 ? 1.15 : 0.65,
}));

function buildIndex(allPois: Spot[], worksCatalog: WorkCatalogEntry[]) {
  const byPoi = new Map<string, Spot>();
  const catalog = new Map<string, WorkCatalogEntry>();
  const idsByWork = new Map<string, Set<string>>();
  const worksByPoi = new Map<string, Set<string>>();

  for (const work of CANONICAL_WORK_LIST) {
    idsByWork.set(work.id, new Set<string>());
  }

  for (const spot of allPois) {
    if (!byPoi.has(spot.id)) byPoi.set(spot.id, spot);
  }

  function link(workId: string, poiId: string) {
    const ids = idsByWork.get(workId);
    if (!ids || !byPoi.has(poiId)) return;
    ids.add(poiId);

    let workSet = worksByPoi.get(poiId);
    if (!workSet) {
      workSet = new Set<string>();
      worksByPoi.set(poiId, workSet);
    }
    workSet.add(workId);
  }

  for (const spot of byPoi.values()) {
    for (const work of spot.works) link(work.workId, spot.id);
  }

  for (const entry of worksCatalog) {
    if (!idsByWork.has(entry.id)) continue;
    catalog.set(entry.id, entry);
    for (const poiId of entry.spotIds) link(entry.id, poiId);
  }

  const works = CANONICAL_WORK_LIST.map((definition) => {
    const entry = catalog.get(definition.id);
    const spots = Array.from(idsByWork.get(definition.id) ?? [])
      .map((id) => byPoi.get(id))
      .filter((spot): spot is Spot => spot !== undefined);

    return {
      id: definition.id,
      titleZh: entry?.titleZh || definition.titleZh,
      titleJa: entry?.titleJa || definition.titleJa,
      tier: definition.tier,
      tags: Array.from(
        new Set<WorkTag>([...definition.tags, ...(entry?.tags ?? [])]),
      ),
      spots,
      entry,
    };
  });

  const byWork = new Map(works.map((work) => [work.id, work] as const));
  return { byPoi, byWork, works, worksByPoi };
}

type TravelIndex = ReturnType<typeof buildIndex>;
type IndexedWork = TravelIndex['works'][number];

interface TravelContext {
  db: TravelIndex;
  stamps: Set<string>;
  season: Season;
  day: number;
  isSubmitted: (poiId: string) => boolean;
  add: (poiIds: string[]) => void;
}

interface CalendarRow {
  event: SeasonalEventWindow;
  days: number[];
  anchor: number;
  adjusted: boolean;
}

function resolveSpots(db: TravelIndex, ids: string[]): Spot[] {
  return Array.from(new Set(ids))
    .map((id) => db.byPoi.get(id))
    .filter((spot): spot is Spot => spot !== undefined);
}

function fitsSeason(spot: Spot, season: Season): boolean {
  return (
    !spot.seasonSuitability ||
    spot.seasonSuitability === 'all' ||
    spot.seasonSuitability === season
  );
}

function countStamps(spots: Spot[], stamps: Set<string>): number {
  return spots.reduce(
    (total, spot) => total + (stamps.has(spot.id) ? 1 : 0),
    0,
  );
}

function matchesTheme(work: IndexedWork, filter: ThemeFilter): boolean {
  return filter === 'all' || work.tags.includes(filter);
}

function cityMatches(
  city: CityCrossingCluster,
  filter: ThemeFilter,
  db: TravelIndex,
): boolean {
  if (filter === 'all') return true;
  return city.workIds.some(
    (id) => db.byWork.get(id)?.tags.includes(filter) === true,
  );
}

function edgePath(from: string, to: string, bow: number): string {
  const first = CITY_BY_ID.get(from);
  const second = CITY_BY_ID.get(to);
  if (!first || !second) return '';

  const { x: x1, y: y1 } = first.svgCoord;
  const { x: x2, y: y2 } = second.svgCoord;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy) || 1;
  const cx = (x1 + x2) / 2 - (dy / length) * bow;
  const cy = (y1 + y2) / 2 + (dx / length) * bow;

  return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
}

function activateSvg(
  event: React.KeyboardEvent<SVGGElement>,
  action: () => void,
) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    event.stopPropagation();
    action();
  }
}

function revealElement(element: HTMLElement | null) {
  if (!element) return;

  const reveal = () => {
    if (!element.isConnected || element.closest('[hidden]')) return;
    element.scrollTop = 0;
    element.focus({ preventScroll: true });
    element.scrollIntoView?.({ block: 'start', inline: 'nearest' });
  };

  const view = element.ownerDocument.defaultView;
  if (view && typeof view.requestAnimationFrame === 'function') {
    view.requestAnimationFrame(reveal);
  } else {
    reveal();
  }
}

function dayRuns(days: number[]): Array<[number, number]> {
  const runs: Array<[number, number]> = [];
  for (const day of days) {
    const previous = runs[runs.length - 1];
    if (previous && previous[1] + 1 === day) {
      previous[1] = day;
    } else {
      runs.push([day, day]);
    }
  }
  return runs;
}

function daySummary(days: number[]): string {
  if (days.length === 0) return '待核对';

  const runs = dayRuns(days);
  if (runs.length > 2) return `${days.length} 天 · ${runs.length} 段`;

  const numbers = runs.map(([first, last]) => {
    const start = String(first).padStart(2, '0');
    const end = String(last).padStart(2, '0');
    return first === last ? start : `${start}–${end}`;
  });
  return `Day ${numbers.join(' / ')}`;
}

function safeExternalUrl(value: string | undefined): string | undefined {
  if (!value || !/^https?:\/\//i.test(value)) return undefined;
  return value;
}

function StampProgress({
  done,
  total,
}: {
  done: number;
  total: number;
}) {
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <span
      className="fcm-progress"
      aria-label={`已打卡 ${done} 处，共 ${total} 处`}
    >
      <span className="fcm-progress-track" aria-hidden="true">
        <span style={{ width: `${percent}%` }} />
      </span>
      <span className="fcm-progress-text">
        {done}/{total}
      </span>
    </span>
  );
}

function SpotCards({
  spots,
  ctx,
  coreIds = [],
  allowAdd = true,
}: {
  spots: Spot[];
  ctx: TravelContext;
  coreIds?: string[];
  allowAdd?: boolean;
}) {
  if (spots.length === 0) {
    return (
      <p className="fcm-empty">
        当前地点清单没有载入这一组地点。
      </p>
    );
  }

  return (
    <div className="fcm-spot-list">
      {spots.map((spot) => {
        const coreIndex = coreIds.indexOf(spot.id);
        const stamped = ctx.stamps.has(spot.id);
        const submitted = ctx.isSubmitted(spot.id);
        const seasonal = fitsSeason(spot, ctx.season);
        const mapUrl = safeExternalUrl(spot.googleMapsUrl);
        const workNames = Array.from(ctx.db.worksByPoi.get(spot.id) ?? [])
          .map((id) => ctx.db.byWork.get(id)?.titleZh)
          .filter((name): name is string => Boolean(name));

        return (
          <article
            className={`fcm-spot${stamped ? ' is-stamped' : ''}`}
            key={spot.id}
          >
            <div className="fcm-tags">
              {coreIndex >= 0 && (
                <span className="fcm-tag fcm-tag-core">
                  核心 {String(coreIndex + 1).padStart(2, '0')}
                </span>
              )}
              <span className="fcm-tag">{CATEGORY_LABEL[spot.category]}</span>
              {spot.seasonSuitability &&
                spot.seasonSuitability !== 'all' && (
                  <span className="fcm-tag fcm-tag-season">
                    {SEASON_CALENDAR[spot.seasonSuitability].nameZh}推荐
                  </span>
                )}
              {stamped && (
                <span className="fcm-tag fcm-tag-stamp">✓ 已打卡</span>
              )}
            </div>

            <h5>{spot.nameZh}</h5>
            <p className="fcm-spot-ja" lang="ja">
              {spot.nameJa}
            </p>
            <p className="fcm-meta">
              {spot.prefecture} · {spot.city}
              {spot.recommendedDurationMin !== undefined &&
                ` · ${spot.recommendedDurationMin} 分钟`}
              {spot.estimatedCostJpy !== undefined &&
                ` · ¥${spot.estimatedCostJpy.toLocaleString('ja-JP')}`}
            </p>
            {workNames.length > 0 && (
              <p className="fcm-work-names">{workNames.join(' / ')}</p>
            )}
            {spot.bestTime && (
              <p className="fcm-spot-time">{spot.bestTime}</p>
            )}

            <details className="fcm-spot-details">
              <summary>场景、交通与开放时间</summary>
              <dl className="fcm-facts">
                {spot.animeScene && (
                  <>
                    <dt>关联场景</dt>
                    <dd>{spot.animeScene}</dd>
                  </>
                )}
                <dt>交通</dt>
                <dd>{spot.access}</dd>
                <dt>开放时间</dt>
                <dd>{spot.openingHours}</dd>
                <dt>休息日</dt>
                <dd>{spot.closedDays}</dd>
                {spot.tips && (
                  <>
                    <dt>到访提示</dt>
                    <dd>{spot.tips}</dd>
                  </>
                )}
                {spot.planB && (
                  <>
                    <dt>备选安排</dt>
                    <dd>{spot.planB}</dd>
                  </>
                )}
              </dl>
            </details>

            <div className="fcm-spot-actions">
              {mapUrl && (
                <a
                  className="fcm-map-link"
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  地图导航 ↗
                </a>
              )}
              {allowAdd && (
                <button
                  type="button"
                  className="fcm-small-action"
                  disabled={
                    !seasonal || submitted || !isSeasonDay(ctx.day)
                  }
                  onClick={() => ctx.add([spot.id])}
                >
                  {submitted
                    ? '✓ 已提交'
                    : !seasonal
                      ? '本季不推荐'
                      : isSeasonDay(ctx.day)
                        ? `＋ ${formatSeasonDay(ctx.day)}`
                        : '请先选择日期'}
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function WorkButton({
  work,
  spots,
  ctx,
  onSelect,
  selected = false,
}: {
  work: IndexedWork;
  spots: Spot[];
  ctx: TravelContext;
  onSelect: () => void;
  selected?: boolean;
}) {
  return (
    <button
      type="button"
      className={`fcm-work-button${selected ? ' is-selected' : ''}`}
      onClick={onSelect}
      aria-pressed={selected}
    >
      <span className="fcm-work-title">
        <span className="fcm-tier">T{work.tier}</span>
        <span>{work.titleZh}</span>
      </span>
      <StampProgress done={countStamps(spots, ctx.stamps)} total={spots.length} />
    </button>
  );
}

function ConstellationSvg({
  ctx,
  filter,
  selectedCity,
  selectedWork,
  onCity,
  onWork,
}: {
  ctx: TravelContext;
  filter: ThemeFilter;
  selectedCity: string;
  selectedWork: string | null;
  onCity: (id: string) => void;
  onWork: (id: string) => void;
}) {
  const uid = `fcm-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [cursor, setCursor] = React.useState(0);
  const starRefs = React.useRef<Array<SVGGElement | null>>([]);
  const activeTheme = THEMES.find((theme) => theme.id === filter);
  const selectedDefinition = selectedWork
    ? ctx.db.byWork.get(selectedWork)
    : undefined;

  function moveStar(
    event: React.KeyboardEvent<SVGGElement>,
    index: number,
  ) {
    let next = index;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next += 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next -= 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TRAVEL_STARS.length - 1;
    else return;

    event.preventDefault();
    next = (next + TRAVEL_STARS.length) % TRAVEL_STARS.length;
    setCursor(next);
    starRefs.current[next]?.focus();
  }

  return (
    <svg
      className="fcm-star-map"
      viewBox="0 0 440 440"
      role="group"
      aria-label="同城圣地星图。选择城市查看联动路线，外圈星点可用方向键切换作品。"
    >
      <defs>
        <radialGradient id={`${uid}-sky`} cx="48%" cy="38%" r="72%">
          <stop offset="0%" stopColor="#244667" />
          <stop offset="52%" stopColor="#152d49" />
          <stop offset="100%" stopColor="#091927" />
        </radialGradient>

        <radialGradient id={`${uid}-mist`}>
          <stop offset="0%" stopColor="#6bb7cd" stopOpacity=".17" />
          <stop offset="100%" stopColor="#6bb7cd" stopOpacity="0" />
        </radialGradient>

        <radialGradient id={`${uid}-glow`}>
          <stop offset="0%" stopColor="#b2edff" stopOpacity=".76" />
          <stop offset="36%" stopColor="#73d3ff" stopOpacity=".34" />
          <stop offset="100%" stopColor="#6cbbff" stopOpacity="0" />
        </radialGradient>

        <radialGradient id={`${uid}-gold`}>
          <stop offset="0%" stopColor="#fff5c8" stopOpacity=".96" />
          <stop offset="38%" stopColor="#ffd487" stopOpacity=".52" />
          <stop offset="100%" stopColor="#ffb563" stopOpacity="0" />
        </radialGradient>

        <pattern
          id={`${uid}-grid`}
          width="22"
          height="22"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 0 22 V 0 H 22"
            fill="none"
            stroke="#a9d7e9"
            strokeOpacity=".045"
            strokeWidth=".8"
          />
        </pattern>
      </defs>

      <rect width="440" height="440" rx="26" fill={`url(#${uid}-sky)`} />
      <rect width="440" height="440" rx="26" fill={`url(#${uid}-grid)`} />

      <g aria-hidden="true" pointerEvents="none">
        <ellipse
          cx="243"
          cy="231"
          rx="220"
          ry="90"
          transform="rotate(-38 243 231)"
          fill={`url(#${uid}-mist)`}
        />
        {[66, 125, 182].map((radius) => (
          <circle
            key={radius}
            cx="220"
            cy="220"
            r={radius}
            fill="none"
            stroke="#b0d6e7"
            strokeWidth=".65"
            strokeDasharray="2 5"
            opacity=".16"
          />
        ))}
        <ellipse
          cx="220"
          cy="220"
          rx="196"
          ry="119"
          transform="rotate(-34 220 220)"
          fill="none"
          stroke="#b3dced"
          strokeWidth=".7"
          opacity=".16"
        />
        <path
          d="M 220 20 V 420 M 20 220 H 420"
          stroke="#d2ecff"
          strokeOpacity=".09"
          strokeWidth=".8"
          strokeDasharray="4 8"
        />

        {SKY_DUST.map((star, index) => (
          <circle
            key={index}
            cx={star.x}
            cy={star.y}
            r={star.radius}
            fill="#e5f8ff"
            opacity={star.opacity}
          />
        ))}

        <g transform="translate(158 57)" opacity=".6">
          <path
            d="M 0 -13 L 3 0 L 0 13 L -3 0 Z M -11 0 H 11"
            fill="none"
            stroke="#b9ddee"
            strokeWidth="1"
          />
          <path d="M 0 -13 L 3 0 H -3 Z" fill="#d9e9f4" />
          <text
            x="0"
            y="-18"
            textAnchor="middle"
            fontSize="9"
            fill="#e6f6ff"
          >
            N
          </text>
        </g>

        {filter === 'all' && (
          <g
            fill="none"
            stroke="#a2b6c8"
            strokeDasharray="3 5"
            strokeWidth="1.2"
            opacity=".45"
          >
            <path d={edgePath('nagasaki', 'matsuyama', 14)} />
            <path d={edgePath('nagasaki', 'takamatsu', -7)} />
            <path d={edgePath('kyoto', 'kanazawa', -24)} />
            <path d={edgePath('kanazawa', 'gifu', -12)} />
            <path d={edgePath('kanazawa', 'hakodate', -22)} />
          </g>
        )}

        {THEMES.map((theme) => {
          const lit = filter === theme.id;
          const visible = filter === 'all' || lit;

          return (
            <g
              key={theme.id}
              fill="none"
              stroke={theme.color}
              strokeLinecap="round"
              opacity={visible ? (lit ? 1 : 0.54) : 0.035}
            >
              {theme.edges.map(([first, last, bow]) => (
                <g key={`${first}-${last}`}>
                  {lit && (
                    <path
                      d={edgePath(first, last, bow)}
                      strokeWidth="7"
                      opacity=".14"
                    />
                  )}
                  <path
                    d={edgePath(first, last, bow)}
                    strokeWidth={lit ? 2.6 : 1.35}
                    strokeDasharray={
                      theme.id === 'literature' ? '5 3' : undefined
                    }
                  />
                </g>
              ))}
            </g>
          );
        })}
      </g>

      <g role="group" aria-label={`${CANONICAL_WORK_LIST.length} 部作品的环形星列`}>
        {TRAVEL_STARS.map((star, index) => {
          const work = ctx.db.byWork.get(star.workId);
          if (!work) return null;
          const stamped = work.spots.some((spot) => ctx.stamps.has(spot.id));
          const visible = matchesTheme(work, filter);
          const active = selectedWork === star.workId;

          return (
            <g
              key={star.workId}
              ref={(element) => {
                starRefs.current[index] = element;
              }}
              className="fcm-svg-action fcm-orbit-star"
              transform={`translate(${star.x} ${star.y})`}
              role="button"
              tabIndex={index === cursor ? 0 : -1}
              aria-label={`${work.titleZh}，已打卡 ${countStamps(work.spots, ctx.stamps)} 处`}
              aria-pressed={active}
              onFocus={() => setCursor(index)}
              onClick={() => {
                setCursor(index);
                onWork(star.workId);
              }}
              onKeyDown={(event) => {
                activateSvg(event, () => onWork(star.workId));
                moveStar(event, index);
              }}
            >
              <title>{work.titleZh}</title>
              <circle r="7.5" fill="transparent" />
              <circle
                className="fcm-orbit-focus"
                r="6"
                fill="none"
                stroke="#fff5c9"
                strokeWidth="1.1"
                opacity={active ? 1 : 0}
              />
              <circle
                r={active ? 3.8 : stamped ? 2.9 : work.tier === 1 ? 2.4 : 1.7}
                fill={
                  active || stamped
                    ? '#ffdc91'
                    : activeTheme?.color ?? '#c9e4f5'
                }
                opacity={visible || active ? 0.96 : 0.18}
              />
            </g>
          );
        })}
      </g>

      {ATLAS_CITIES.map((city) => {
        const { x, y } = city.svgCoord;
        const count = city.workIds.length;
        const radius = 8.2 + Math.sqrt(count) * 2.3;
        const selected = selectedCity === city.id && !selectedWork;
        const branch = city.id === SUZURAN_NORTH_BRANCH.id;
        const matches = cityMatches(city, filter, ctx.db);
        const hasSelectedWork = selectedDefinition
          ? city.workIds.includes(selectedDefinition.id)
          : false;
        const illuminated = selected || hasSelectedWork;
        const spots = resolveSpots(ctx.db, city.poiIds);
        const stamped = countStamps(spots, ctx.stamps);
        const fraction = spots.length ? stamped / spots.length : 0;
        const stroke = illuminated
          ? '#ffdf95'
          : activeTheme?.color ?? (branch ? '#91e8c1' : '#a2dcf3');

        return (
          <g
            key={city.id}
            className="fcm-svg-action fcm-city-node"
            transform={`translate(${x} ${y})`}
            role="button"
            tabIndex={0}
            aria-pressed={selected}
            aria-label={`${city.nameZh}，${count} 部作品，${stamped} 处已打卡`}
            onClick={() => onCity(city.id)}
            onKeyDown={(event) =>
              activateSvg(event, () => onCity(city.id))
            }
          >
            <title>
              {city.nameZh} · {count} 部作品 · {stamped}/{spots.length} 处
            </title>
            <rect
              x="-34"
              y="-27"
              width="68"
              height="68"
              rx="12"
              fill="transparent"
            />
            <g
              pointerEvents="none"
              opacity={matches || illuminated ? 1 : 0.29}
            >
              <circle
                r={radius * 2.45}
                fill={`url(#${uid}-${illuminated ? 'gold' : 'glow'})`}
              />
              <circle
                className="fcm-node-focus"
                r={radius + 6}
                fill="none"
                stroke={stroke}
                strokeWidth={illuminated ? 1.4 : 0.7}
                strokeDasharray={illuminated ? '4 3' : '2 5'}
                opacity={illuminated ? 1 : 0.45}
              />
              <circle
                r={radius}
                stroke={stroke}
                strokeWidth="1.25"
                fill={illuminated ? '#654d34' : '#153755'}
              />
              {fraction > 0 && (
                <circle
                  r={radius + 2.5}
                  fill="none"
                  stroke="#8de7b6"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray={`${fraction * 100} 100`}
                  transform="rotate(-90)"
                />
              )}
              <path
                d={`M 0 ${-radius * 0.78} L ${radius * 0.2} ${-radius * 0.2} L ${radius * 0.78} 0 L ${radius * 0.2} ${radius * 0.2} L 0 ${radius * 0.78} L ${-radius * 0.2} ${radius * 0.2} L ${-radius * 0.78} 0 L ${-radius * 0.2} ${-radius * 0.2} Z`}
                fill={illuminated ? '#fff0b7' : '#d4f0ff'}
              />
              <circle r={2.1} fill="#ffffff" />
              {branch && (
                <path
                  d="M 15 -12 q 7 -10 10 -3 q -7 5 -10 3"
                  fill="#9feac5"
                />
              )}
              <text
                x="0"
                y="34"
                textAnchor="middle"
                fill={illuminated ? '#ffe9ae' : '#f0f7ff'}
                stroke="#10263c"
                strokeWidth="4"
                strokeLinejoin="round"
                paintOrder="stroke"
                fontSize="16"
                fontWeight={illuminated ? 800 : 650}
              >
                {city.shortName}
                <tspan
                  dx="4"
                  fontSize="11"
                  fontWeight="500"
                  fill={stroke}
                >
                  {count}
                </tspan>
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

function ConstellationView({ ctx }: { ctx: TravelContext }) {
  const [filter, setFilter] = React.useState<ThemeFilter>('all');
  const [cityId, setCityId] = React.useState('tokyo');
  const [workId, setWorkId] = React.useState<string | null>(null);
  const [indexOpen, setIndexOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');

  const leftRef = React.useRef<HTMLElement>(null);
  const detailRef = React.useRef<HTMLElement>(null);
  const spotsRef = React.useRef<HTMLDivElement>(null);

  const currentCity = CITY_BY_ID.get(cityId) ?? CITY_CROSSINGS[0]!;
  const work = workId ? ctx.db.byWork.get(workId) : undefined;
  const localIds = new Set(currentCity.poiIds);
  const citySpots = resolveSpots(ctx.db, currentCity.poiIds);
  const cityWorks = ctx.db.works.filter((entry) =>
    currentCity.workIds.includes(entry.id),
  );

  const core = resolveSpots(ctx.db, currentCity.corePoiIds).filter((spot) =>
    fitsSeason(spot, ctx.season),
  );
  const coreIds = core.map((spot) => spot.id);
  const coreSet = new Set(coreIds);
  const orderedSpots = [
    ...core,
    ...citySpots.filter((spot) => !coreSet.has(spot.id)),
  ];
  const remainingCore = core.filter((spot) => !ctx.isSubmitted(spot.id));
  const filteredCities = ATLAS_CITIES.filter((city) =>
    cityMatches(city, filter, ctx.db),
  );
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filteredWorks = ctx.db.works.filter((entry) => {
    if (!matchesTheme(entry, filter)) return false;
    if (!normalizedQuery) return true;

    const fields = [
      entry.titleZh,
      entry.titleJa,
      entry.id,
      ...(entry.entry?.primaryCities ?? []),
      ...entry.spots.map((spot) => spot.city),
    ];
    return fields.some((field) =>
      field.toLocaleLowerCase().includes(normalizedQuery),
    );
  });

  const litWorks = ctx.db.works.filter((entry) =>
    entry.spots.some((spot) => ctx.stamps.has(spot.id)),
  ).length;

  function selectCity(id: string) {
    const city = CITY_BY_ID.get(id);
    if (!city) return;
    if (!cityMatches(city, filter, ctx.db)) setFilter('all');
    setCityId(id);
    setWorkId(null);
    revealElement(detailRef.current);
  }

  function selectWork(id: string) {
    const entry = ctx.db.byWork.get(id);
    if (!entry) return;
    if (!matchesTheme(entry, filter)) setFilter('all');
    setWorkId(id);
    revealElement(detailRef.current);
  }

  function changeTheme(next: ThemeFilter) {
    setFilter(next);
    if (work && matchesTheme(work, next)) return;
    if (next === 'all') return;

    if (!cityMatches(currentCity, next, ctx.db) || work) {
      const match = ATLAS_CITIES.find((city) =>
        cityMatches(city, next, ctx.db),
      );
      if (match) {
        setCityId(match.id);
        setWorkId(null);
      }
    }
  }

  return (
    <div className="fcm-grid">
      <section
        className="fcm-dark-pane"
        ref={leftRef}
        tabIndex={-1}
        aria-label="星图与作品索引"
      >
        <div className="fcm-pane-heading">
          <div>
            <span className="fcm-eyebrow">PILGRIMAGE ATLAS</span>
            <h3>把相遇的作品连成一夜星空</h3>
          </div>
          <button
            type="button"
            className="fcm-dark-button"
            aria-pressed={indexOpen}
            onClick={() => setIndexOpen((value) => !value)}
          >
            {indexOpen ? '返回星图' : `作品索引 ${ctx.db.works.length}`}
          </button>
        </div>

        <div className="fcm-theme-list" aria-label="筛选作品题材">
          <button
            type="button"
            className="fcm-theme"
            aria-pressed={filter === 'all'}
            onClick={() => changeTheme('all')}
          >
            全部
          </button>
          {THEMES.map((theme) => (
            <button
              type="button"
              key={theme.id}
              className="fcm-theme"
              aria-pressed={filter === theme.id}
              onClick={() =>
                changeTheme(filter === theme.id ? 'all' : theme.id)
              }
            >
              <span
                aria-hidden="true"
                className="fcm-theme-dot"
                style={{ backgroundColor: theme.color }}
              />
              {theme.label}
            </button>
          ))}
        </div>

        {indexOpen ? (
          <div className="fcm-work-index">
            <label className="fcm-search">
              <span>搜索中日文标题、城市或作品 ID</span>
              <input
                type="search"
                value={query}
                autoComplete="off"
                onChange={(event) => setQuery(event.currentTarget.value)}
              />
            </label>
            <div className="fcm-dark-meta">
              找到 {filteredWorks.length} 部作品 · 全国地点进度
            </div>
            <div className="fcm-index-list">
              {filteredWorks.map((entry) => (
                <WorkButton
                  key={entry.id}
                  work={entry}
                  spots={entry.spots}
                  ctx={ctx}
                  selected={workId === entry.id}
                  onSelect={() => selectWork(entry.id)}
                />
              ))}
            </div>
            {filteredWorks.length === 0 && (
              <div className="fcm-no-match">
                <p>没有同时匹配标题与题材的作品。</p>
                <button
                  type="button"
                  className="fcm-dark-button"
                  onClick={() => {
                    setQuery('');
                    setFilter('all');
                  }}
                >
                  清除筛选
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <ConstellationSvg
              ctx={ctx}
              filter={filter}
              selectedCity={cityId}
              selectedWork={workId}
              onCity={selectCity}
              onWork={selectWork}
            />
            <div className="fcm-map-stats">
              <span>
                <strong>{CITY_CROSSINGS.length}</strong> 座交汇枢纽
              </span>
              <span>
                <strong>1</strong> 条铃兰支线
              </span>
              <span>
                <strong>{litWorks}</strong> / {ctx.db.works.length} 已点亮
              </span>
            </div>
            <p className="fcm-dark-note">
              星团越大，关联作品越多。绿色环表示地点打卡进度，外圈每颗星对应一部作品，金色星点表示已有打卡。星图用于展示作品关联，城市间距离不按地理比例绘制。
            </p>
            <div className="fcm-city-shortcuts" aria-label="城市快捷选择">
              {filteredCities.map((city) => (
                <button
                  type="button"
                  key={city.id}
                  aria-pressed={city.id === cityId && !workId}
                  onClick={() => selectCity(city.id)}
                >
                  {city.shortName}
                  <span>{city.workIds.length}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      <section
        ref={detailRef}
        className="fcm-paper-pane"
        tabIndex={-1}
        aria-label={work ? '作品关联地点' : '同城巡礼详情'}
      >
        <button
          type="button"
          className="fcm-mobile-back"
          onClick={() => revealElement(leftRef.current)}
        >
          ↑ 返回{indexOpen ? '作品索引' : '星图'}
        </button>

        {work ? (
          <>
            <button
              type="button"
              className="fcm-text-action"
              onClick={() => selectCity(cityId)}
            >
              ← {currentCity.shortName}交汇路线
            </button>
            <div className="fcm-detail-kicker">
              T{work.tier} · 全国关联地点
            </div>
            <h3 className="fcm-detail-title">{work.titleZh}</h3>
            <p className="fcm-ja-title" lang="ja">
              {work.titleJa}
            </p>

            <div className="fcm-summary">
              <span>全国打卡进度</span>
              <StampProgress
                done={countStamps(work.spots, ctx.stamps)}
                total={work.spots.length}
              />
            </div>

            {work.entry?.synopsisNote && (
              <p className="fcm-body-copy">{work.entry.synopsisNote}</p>
            )}
            {work.entry?.thematicEasterEggNote && (
              <div className="fcm-tip-box">
                {work.entry.thematicEasterEggNote}
              </div>
            )}
            {work.entry?.hasVerifiedRealLocations === false && (
              <p className="fcm-subtle">
                本作品按目录中的主题关联地点展示，实际场景原型仍需区分。
              </p>
            )}

            <div className="fcm-inline-links">
              {ATLAS_CITIES.filter((city) =>
                city.workIds.includes(work.id),
              ).map((city) => (
                <button
                  type="button"
                  key={city.id}
                  onClick={() => selectCity(city.id)}
                >
                  {city.shortName}星团 ↗
                </button>
              ))}
            </div>

            <div className="fcm-section-title">
              <h4>全部关联地点</h4>
              <span>{work.spots.length} 处</span>
            </div>
            <SpotCards spots={work.spots} ctx={ctx} />
          </>
        ) : (
          <>
            <div className="fcm-detail-kicker">
              {REGION_META[currentCity.region].nameZh} ·{' '}
              {currentCity.id === SUZURAN_NORTH_BRANCH.id
                ? '铃兰北行支线'
                : '同城作品交汇'}
            </div>
            <h3 className="fcm-detail-title">{currentCity.nameZh}</h3>

            <div className="fcm-summary">
              <span>
                {cityWorks.length} 部作品 · {citySpots.length} 处地点
              </span>
              <StampProgress
                done={countStamps(citySpots, ctx.stamps)}
                total={citySpots.length}
              />
            </div>

            <div className="fcm-tip-box">
              <strong>顺路怎么走</strong>
              <p>{currentCity.comboTip}</p>
            </div>

            {core.length > 0 && (
              <div className="fcm-route">
                {core.map((spot, index) => (
                  <React.Fragment key={spot.id}>
                    {index > 0 && <span aria-hidden="true">→</span>}
                    <span>{spot.nameZh.split(' · ')[0]}</span>
                  </React.Fragment>
                ))}
              </div>
            )}

            <button
              type="button"
              className="fcm-primary"
              disabled={remainingCore.length === 0 || !isSeasonDay(ctx.day)}
              onClick={() =>
                ctx.add(remainingCore.map((spot) => spot.id))
              }
            >
              {!isSeasonDay(ctx.day)
                ? '请先选择有效的行程日'
                : core.length === 0
                  ? '本季暂无已载入的核心地点'
                  : remainingCore.length === 0
                    ? `✓ 核心地点已提交至 ${formatSeasonDay(ctx.day)}`
                    : `将 ${remainingCore.length} 处核心圣地加入 ${formatSeasonDay(ctx.day)}`}
            </button>
            <p className="fcm-subtle">
              按上方顺序加入{SEASON_CALENDAR[ctx.season].nameZh}行程。跨日支线与季节不符的地点不参与批量添加。
            </p>

            <div className="fcm-section-title">
              <h4>交汇作品</h4>
              <button
                type="button"
                className="fcm-text-action"
                onClick={() => revealElement(spotsRef.current)}
              >
                查看 {citySpots.length} 处地点 ↓
              </button>
            </div>
            <p className="fcm-subtle">
              进度按集群内地点计算，两季打卡合并去重。选择作品可查看全国关联点。
            </p>
            <div className="fcm-city-works">
              {cityWorks.map((entry) => (
                <WorkButton
                  key={entry.id}
                  work={entry}
                  ctx={ctx}
                  spots={entry.spots.filter((spot) =>
                    localIds.has(spot.id),
                  )}
                  onSelect={() => selectWork(entry.id)}
                />
              ))}
            </div>

            <div ref={spotsRef} tabIndex={-1} className="fcm-locations">
              <div className="fcm-section-title">
                <h4>全部关联地点</h4>
                <span>{orderedSpots.length} 处</span>
              </div>
              <SpotCards
                spots={orderedSpots}
                ctx={ctx}
                coreIds={coreIds}
              />
            </div>
          </>
        )}

        <button
          type="button"
          className="fcm-return"
          onClick={() => revealElement(leftRef.current)}
        >
          ↑ 返回{indexOpen ? '作品索引' : '星图'}
        </button>
      </section>
    </div>
  );
}

function useMeasuredWidth(
  ref: React.RefObject<HTMLDivElement | null>,
): number {
  const [width, setWidth] = React.useState(340);

  React.useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const measure = () => {
      const value = Math.floor(element.getBoundingClientRect().width);
      if (value > 0) setWidth((previous) => (previous === value ? previous : value));
    };

    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [ref]);

  return width;
}

function FestivalGantt({
  rows,
  season,
  activeId,
  highlightedDay,
  onSelect,
}: {
  rows: CalendarRow[];
  season: Season;
  activeId: string;
  highlightedDay: number;
  onSelect: (row: CalendarRow, day?: number) => void;
}) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const width = useMeasuredWidth(containerRef);
  const compact = width < 540;
  const left = compact ? 10 : 166;
  const right = 10;
  const step = (width - left - right) / SEASON_DAY_COUNT;
  const rowHeight = compact ? 58 : 50;
  const chartHeight = rows.length * rowHeight;
  const barY = compact ? 39 : 25;
  const labelSize = width < 310 ? 11 : 12.5;
  const start = useTravelStore((state) => state.tripStartDates[season]);
  const months = React.useMemo(() => {
    const segments: { first: number; month: number; length: number }[] = [];
    for (const day of ALL_DAYS) {
      const month = Number(tripDateAt(start, day).slice(5, 7));
      const current = segments[segments.length - 1];
      if (current && current.month === month) current.length += 1;
      else segments.push({ first: day, month, length: 1 });
    }
    return segments;
  }, [start]);
  const monthBoundaries = new Set(months.slice(1).map((month) => month.first));

  const center = (day: number) => left + (day - 0.5) * step;

  function chooseByPointer(
    event: React.MouseEvent<SVGGElement>,
    row: CalendarRow,
  ) {
    const box = event.currentTarget.ownerSVGElement?.getBoundingClientRect();
    if (box && box.width > 0 && event.detail > 0) {
      const x = ((event.clientX - box.left) / box.width) * width;
      const day = Math.floor((x - left) / step) + 1;
      if (row.days.includes(day)) {
        onSelect(row, day);
        return;
      }
    }
    onSelect(row);
  }

  return (
    <div className="fcm-chart" ref={containerRef}>
      <svg
        className="fcm-chart-axis"
        viewBox={`0 0 ${width} 66`}
        width="100%"
        height="66"
        role="img"
        aria-label={`${tripRangeLabel(start)}，Day 01 至 Day 30`}
      >
        <rect width={width} height="66" fill="#10283d" />
        {!compact && (
          <text
            x="12"
            y="38"
            fontSize="12"
            fill="#b9d4e3"
            fontWeight="600"
          >
            节庆与限定窗口
          </text>
        )}

        {months.map(({ first, month, length }, index) => (
          <g key={first}>
            <rect x={left + (first - 1) * step} y="5" width={length * step} height="18" rx="4"
              fill={index % 2 ? '#285451' : '#25445e'} />
            <text x={left + (first - 1 + length / 2) * step} y="18" fontSize="10.5" textAnchor="middle" fill="#cce7f9">
              {month}{length * step >= 30 ? ' 月' : ''}
            </text>
          </g>
        ))}

        {ALL_DAYS.map((day) => {
          const active = day === highlightedDay;
          const y = step < 16 ? (day % 2 === 0 ? 55 : 39) : 47;

          return (
            <g key={day}>
              {active && (
                <rect
                  x={center(day) - 8}
                  y={y - 12}
                  width="16"
                  height="17"
                  rx="4"
                  fill="#fae0a0"
                />
              )}
              <text
                x={center(day)}
                y={y}
                textAnchor="middle"
                fontSize={step < 10 ? 9 : 10.5}
                fontWeight={active ? 800 : 500}
                fill={active ? '#183348' : '#d4e7f2'}
              >
                {String(day).padStart(2, '0')}
              </text>
            </g>
          );
        })}

        <path
          d={`M ${left} 63 H ${width - right}`}
          stroke="#7ba9c0"
          strokeOpacity=".4"
        />
      </svg>

      {rows.length > 0 && (
        <svg
          className="fcm-chart-body"
          viewBox={`0 0 ${width} ${chartHeight}`}
          width="100%"
          height={chartHeight}
          role="group"
          aria-label="30 天节庆甘特图，选择色条查看日期和关联地点"
        >
          <rect width={width} height={chartHeight} fill="#0e2336" />

          {rows.map((row, index) => {
            const { event, days, anchor, adjusted } = row;
            const selected = event.id === activeId;
            const hasDay = days.includes(highlightedDay);
            const color = event.critical ? '#f5cc83' : '#7fd5c4';
            const runs = dayRuns(days);
            const summary = daySummary(days);

            return (
              <g
                key={event.id}
                transform={`translate(0 ${index * rowHeight})`}
                className="fcm-svg-action fcm-event-row"
                role="button"
                tabIndex={0}
                aria-pressed={selected}
                aria-label={`${event.nameZh}，${summary}，${event.critical ? '优先锁定' : '弹性安排'}，${adjusted ? '已校准' : event.dateWindow}`}
                onClick={(mouseEvent) => chooseByPointer(mouseEvent, row)}
                onKeyDown={(keyboardEvent) =>
                  activateSvg(keyboardEvent, () => onSelect(row))
                }
              >
                <title>
                  {event.nameZh} · {summary} · {event.dateWindow}
                </title>

                <rect
                  className="fcm-row-background"
                  x="1"
                  y="1"
                  width={width - 2}
                  height={rowHeight - 2}
                  rx="7"
                  fill={
                    selected
                      ? '#294c62'
                      : index % 2 === 0
                        ? '#142c42'
                        : '#10263a'
                  }
                  stroke={selected ? '#8bc8df' : 'transparent'}
                  strokeWidth="1.2"
                />

                <g pointerEvents="none">
                  <rect
                    x={left}
                    y={barY - 8}
                    width={step * 30}
                    height="16"
                    rx="4"
                    fill="#081a2b"
                    opacity=".84"
                  />

                  {ALL_DAYS.map((day) => (
                    <line
                      key={day}
                      x1={left + (day - 1) * step}
                      x2={left + (day - 1) * step}
                      y1={barY - 9}
                      y2={barY + 9}
                      stroke={monthBoundaries.has(day) ? '#bbddea' : '#93b7cb'}
                      strokeOpacity={
                        monthBoundaries.has(day)
                          ? 0.65
                          : day % 5 === 1
                            ? 0.35
                            : 0.12
                      }
                      strokeWidth={monthBoundaries.has(day) ? 1.2 : 0.7}
                    />
                  ))}

                  <rect
                    x={left + (highlightedDay - 1) * step}
                    y={barY - 11}
                    width={step}
                    height="22"
                    rx="3"
                    fill="#fff5c4"
                    opacity={hasDay ? 0.25 : 0.1}
                  />

                  {runs.map(([first, last]) => (
                    <rect
                      key={`${first}-${last}`}
                      x={left + (first - 1) * step + 1}
                      y={barY - 5.5}
                      width={Math.max(1, (last - first + 1) * step - 2)}
                      height="11"
                      rx={first === last ? 2 : 5.5}
                      fill={color}
                      fillOpacity={selected ? 1 : 0.83}
                    />
                  ))}

                  {days.length > 0 && (
                    <path
                      d={`M ${center(anchor)} ${barY - 6} l 4.5 6 l -4.5 6 l -4.5 -6 Z`}
                      fill="#10283b"
                      stroke="#fff8dc"
                      strokeWidth="1"
                    />
                  )}

                  {hasDay && (
                    <line
                      x1={center(highlightedDay)}
                      x2={center(highlightedDay)}
                      y1={barY - 10}
                      y2={barY + 10}
                      stroke="#fff9de"
                      strokeWidth="1.5"
                    />
                  )}

                  <circle
                    cx="13"
                    cy={compact ? 15 : 17}
                    r={event.critical ? 3.5 : 2.5}
                    fill={color}
                  />

                  <text
                    x="22"
                    y={compact ? 19 : 21}
                    fontSize={labelSize}
                    fontWeight={selected ? 800 : 600}
                    fill="#f2f7fb"
                  >
                    {event.shortName}
                  </text>

                  <text
                    x={compact ? width - 10 : 22}
                    y={compact ? 19 : 38}
                    textAnchor={compact ? 'end' : 'start'}
                    fontSize={width < 310 ? 9 : 10.5}
                    fill={adjusted ? '#b7e4ff' : color}
                  >
                    {adjusted ? '已校准 · ' : ''}
                    {summary}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

function DateCalibration({
  row,
  onApply,
}: {
  row: CalendarRow;
  onApply: (days: number[] | null) => void;
}) {
  const [draft, setDraft] = React.useState<number[]>(row.days);
  const start = useTravelStore((state) => state.tripStartDates[row.event.season]);
  const detailsRef = React.useRef<HTMLDetailsElement>(null);

  function commit(days: number[] | null) {
    onApply(days);
    if (detailsRef.current) detailsRef.current.open = false;
  }

  function toggle(day: number) {
    setDraft((previous) =>
      previous.includes(day)
        ? previous.filter((value) => value !== day)
        : [...previous, day].sort((a, b) => a - b),
    );
  }

  return (
    <details className="fcm-calibration" ref={detailsRef}>
      <summary>按当届公告或票面日期校准</summary>
      <p className="fcm-subtle">
        选择实际可参加的日子，分开的场次会分别显示。校准仅在本次打开期间有效，不会修改原始日程。
      </p>
      <div className="fcm-calibration-tools">
        <button
          type="button"
          className="fcm-text-action"
          onClick={() => setDraft([])}
        >
          清空选择
        </button>
        <button
          type="button"
          className="fcm-text-action"
          onClick={() => setDraft([...ALL_DAYS])}
        >
          全选 30 天
        </button>
      </div>
      <div className="fcm-day-buttons">
        {ALL_DAYS.map((day) => (
          <button
            type="button"
            key={day}
            aria-pressed={draft.includes(day)}
            aria-label={`${formatSeasonDay(day)}，${tripDateLabel(start, day)}`}
            onClick={() => toggle(day)}
          >
            <strong>{String(day).padStart(2, '0')}</strong>
            <span>{tripDateAt(start, day).slice(5).replace('-', '/')}</span>
          </button>
        ))}
      </div>
      <p className="fcm-subtle">
        {draft.length > 0
          ? `已选择 ${draft.length} 天 · ${daySummary(draft)}`
          : '没有选择日期，应用后将标为本季无场次。'}
      </p>
      <div className="fcm-calibration-actions">
        <button
          type="button"
          className="fcm-secondary"
          onClick={() => commit(null)}
        >
          恢复参考日期
        </button>
        <button
          type="button"
          className="fcm-primary"
          onClick={() => commit(draft)}
        >
          应用校准
        </button>
      </div>
    </details>
  );
}

function FestivalView({
  ctx,
  onJump,
}: {
  ctx: TravelContext;
  onJump: (day: number) => void;
}) {
  const [preview, setPreview] = React.useState<Season>(ctx.season);
  const start = useTravelStore((state) => state.tripStartDates[preview]);
  const [eventId, setEventId] = React.useState<string | null>(null);
  const [chosenDay, setChosenDay] = React.useState<number | null>(null);
  const [adjustments, setAdjustments] = React.useState<
    Record<string, number[] | undefined>
  >({});

  const chartRef = React.useRef<HTMLElement>(null);
  const detailRef = React.useRef<HTMLElement>(null);

  const previewingOtherSeason = preview !== ctx.season;
  const planDay = isSeasonDay(ctx.day) ? ctx.day : 1;

  const rows = React.useMemo<CalendarRow[]>(() => {
    return SEASONAL_FESTIVALS.filter(
      (event) => event.season === preview,
    ).map((event) => {
      const custom = adjustments[start + ':' + event.id];
      const days = custom ?? referenceTripDays(preview, start, getFestivalDays(event));
      const [referenceAnchor] = referenceTripDays(preview, start, [event.anchorDay]);
      return {
        event,
        days,
        adjusted: custom !== undefined,
        anchor: days.includes(referenceAnchor) ? referenceAnchor : days[0] ?? planDay,
      };
    });
  }, [preview, adjustments, start, planDay]);

  const active =
    rows.find((row) => row.event.id === eventId) ??
    rows.find(
      (row) => row.event.critical && row.days.includes(planDay),
    ) ??
    rows.find((row) => row.days.includes(planDay)) ??
    rows[0]!;

  const target =
    chosenDay !== null && active.days.includes(chosenDay)
      ? chosenDay
      : active.days.includes(planDay)
        ? planDay
        : active.anchor;

  const targetValid = active.days.includes(target);
  const currentInWindow =
    !previewingOtherSeason &&
    isSeasonDay(ctx.day) &&
    active.days.includes(ctx.day);

  const activeEvent = active.event;
  const currentDayWindows = rows.filter((row) =>
    row.days.includes(planDay),
  );
  const criticalAtCurrentDay = currentDayWindows.filter(
    (row) => row.event.critical,
  );
  const competing = targetValid
    ? rows.filter(
        (row) =>
          row.event.id !== activeEvent.id &&
          row.event.critical &&
          row.days.includes(target),
      )
    : [];
  const criticalCount = rows.filter((row) => row.days.length && row.event.critical).length;
  const sourceUrl = safeExternalUrl(activeEvent.officialUrl);
  const relatedSpots = resolveSpots(ctx.db, activeEvent.linkedPoiIds);

  function switchSeason(season: Season) {
    setPreview(season);
    setEventId(null);
    setChosenDay(null);
    if (chartRef.current) chartRef.current.scrollTop = 0;
    if (detailRef.current) detailRef.current.scrollTop = 0;
  }

  function selectEvent(row: CalendarRow, day?: number) {
    setEventId(row.event.id);
    setChosenDay(
      day !== undefined && row.days.includes(day)
        ? day
        : row.days.includes(planDay)
          ? planDay
          : row.anchor,
    );
    revealElement(detailRef.current);
  }

  function calibrate(days: number[] | null) {
    const id = activeEvent.id;
    setEventId(id);
    setAdjustments((previous) => {
      const next = { ...previous };
      if (days === null) {
        delete next[start + ':' + id];
      } else {
        next[start + ':' + id] = Array.from(new Set(days))
          .filter(isSeasonDay)
          .sort((a, b) => a - b);
      }
      return next;
    });
    setChosenDay(null);
  }

  return (
    <div className="fcm-grid">
      <section
        className="fcm-dark-pane fcm-calendar-pane"
        ref={chartRef}
        tabIndex={-1}
        aria-label="节庆时间带"
      >
        <div className="fcm-pane-heading">
          <div>
            <span className="fcm-eyebrow">SEASONAL WINDOWS</span>
            <h3>{tripRangeLabel(start)}</h3>
          </div>
          <div className="fcm-season-switch" aria-label="查看季节">
            {(['winter', 'summer'] as const).map((season) => (
              <button
                type="button"
                key={season}
                aria-pressed={preview === season}
                onClick={() => switchSeason(season)}
              >
                {SEASON_CALENDAR[season].nameZh}
              </button>
            ))}
          </div>
        </div>

        <div className="fcm-calendar-stats">
          <span>
            <strong>{rows.filter((row) => row.days.length > 0).length} / {rows.length}</strong> 个窗口有日期
          </span>
          <span>
            <strong>{criticalCount}</strong> 项优先锁定
          </span>
          <span>Day 01–30</span>
        </div>

        <div className="fcm-legend">
          <span>
            <i className="fcm-gold" /> 不可轻易错位
          </span>
          <span>
            <i className="fcm-mint" /> 弹性窗口
          </span>
          <span>
            <b>◇</b> 推荐锚点
          </span>
        </div>

        <p className="fcm-dark-note">
          {previewingOtherSeason
            ? `正在对照${SEASON_CALENDAR[preview].nameZh}。当前主行程为${SEASON_CALENDAR[ctx.season].nameZh}，跨季预览不会改动行程。`
            : `${formatSeasonDay(planDay)} · ${tripDateLabel(start, planDay)} 有 ${currentDayWindows.length} 个候选窗口，其中 ${criticalAtCurrentDay.length} 项需优先确认。`}
        </p>
        {start !== SAMPLE_START_DATES[preview] && (
          <p className="fcm-dark-note">
            参考行程为 {tripRangeLabel(SAMPLE_START_DATES[preview])}。只标出与参考资料日期重叠的窗口。
            其他届次请点选活动，按当届公告校准。空白不代表停办。
          </p>
        )}

        <FestivalGantt
          rows={rows}
          season={preview}
          activeId={activeEvent.id}
          highlightedDay={targetValid ? target : planDay}
          onSelect={selectEvent}
        />

        <p className="fcm-dark-note">
          点色条上的具体日期可直接选中该日。浮动祭期采用标注届次作参考，出行前请以当届公告校准。花期、流冰和天气相关窗口需要结合当地实况。
        </p>
      </section>

      <section
        className="fcm-paper-pane"
        ref={detailRef}
        tabIndex={-1}
        aria-label="节庆日期与关联地点"
      >
        <button
          type="button"
          className="fcm-mobile-back"
          onClick={() => revealElement(chartRef.current)}
        >
          ↑ 返回时间带
        </button>

        <div className="fcm-detail-kicker">
          {REGION_META[activeEvent.region].nameZh} ·{' '}
          {KIND_LABEL[activeEvent.kind]}
        </div>

        <h3 className="fcm-detail-title">{activeEvent.nameZh}</h3>

        <div className="fcm-tags">
          {activeEvent.critical && (
            <span className="fcm-tag fcm-tag-lock">
              ◆ 不可轻易错位
            </span>
          )}
          {active.adjusted && (
            <span className="fcm-tag fcm-tag-stamp">日期已校准</span>
          )}
          {activeEvent.tags.map((tag) => (
            <span key={tag} className="fcm-tag">
              {tag}
            </span>
          ))}
        </div>

        <div className="fcm-date-card">
          <div>
            <span>推荐时间带</span>
            <strong>{daySummary(active.days)}</strong>
          </div>
          <p>参考行程资料 · {activeEvent.dateWindow}</p>
          {active.adjusted && (
            <p>时间带和跳转日期已按本次选择更新。</p>
          )}
          {!active.adjusted && activeEvent.kind === 'edition' && (
            <p>历史届次用于对照，未来出行请核对新一届信息。</p>
          )}
        </div>

        <div
          className={`fcm-warning${activeEvent.critical ? ' is-critical' : ''}`}
        >
          <strong>
            {activeEvent.critical ? '◆ 调动前先确认' : '换日会有什么影响'}
          </strong>
          {start !== SAMPLE_START_DATES[preview] && <p>下列日期和 Day 编号均沿用参考行程。</p>}
          <p>{activeEvent.lockWarning}</p>
        </div>

        <p className="fcm-body-copy">{activeEvent.visitTip}</p>

        {sourceUrl && (
          <a
            className="fcm-official-link"
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            查看主办方或当地官方资讯 ↗
          </a>
        )}

        <DateCalibration
          key={`${start}-${activeEvent.id}-${active.adjusted ? 'custom' : 'base'}-${active.days.join('-')}`}
          row={active}
          onApply={calibrate}
        />

        {targetValid ? (
          <div className="fcm-jump-box">
            <label className="fcm-day-select">
              <span>选择对照日</span>
              <select
                value={target}
                onChange={(event) =>
                  setChosenDay(Number(event.currentTarget.value))
                }
              >
                {active.days.map((day) => (
                  <option key={day} value={day}>
                    {formatSeasonDay(day)} · {tripDateLabel(start, day)}
                    {day === active.anchor ? ' · 推荐' : ''}
                    {!previewingOtherSeason && day === ctx.day
                      ? ' · 当前'
                      : ''}
                  </option>
                ))}
              </select>
            </label>

            {previewingOtherSeason ? (
              <>
                <p className="fcm-subtle">
                  主行程目前为{SEASON_CALENDAR[ctx.season].nameZh}。切换主行程季节后，才能跳转到对应的{SEASON_CALENDAR[preview].nameZh}日期。
                </p>
                <button
                  type="button"
                  className="fcm-secondary"
                  onClick={() => switchSeason(ctx.season)}
                >
                  返回{SEASON_CALENDAR[ctx.season].nameZh}日历
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="fcm-primary"
                  onClick={() => onJump(target)}
                >
                  跳到 {formatSeasonDay(target)} ·{' '}
                  {tripDateLabel(start, target)}
                </button>
                <p className="fcm-subtle">
                  {currentInWindow
                    ? `当前 ${formatSeasonDay(ctx.day)} 在此窗口内，可以直接添加下方地点。`
                    : '当前行程日落在窗口之外。请先跳转到合适的日期，再添加关联地点。'}
                </p>
              </>
            )}
          </div>
        ) : (
          <p className="fcm-empty">
            所选行程暂无匹配日期。请按当届公告校准后再跳转。
          </p>
        )}

        {competing.length > 0 && (
          <div className="fcm-overlap">
            <strong>
              {formatSeasonDay(target)} 还有 {competing.length} 项重点窗口
            </strong>
            <p>这些活动可能分布在不同地区，排程时需考虑跨城交通。</p>
            <div className="fcm-inline-links">
              {competing.map((row) => (
                <button
                  type="button"
                  key={row.event.id}
                  onClick={() => selectEvent(row, target)}
                >
                  {row.event.shortName}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="fcm-section-title">
          <h4>关联地点与接续交通</h4>
          <span>{relatedSpots.length} 处</span>
        </div>

        {activeEvent.locationNote && (
          <div className="fcm-location-note">{activeEvent.locationNote}</div>
        )}

        <SpotCards
          ctx={ctx}
          spots={relatedSpots}
          allowAdd={currentInWindow}
        />

        <button
          type="button"
          className="fcm-return"
          onClick={() => revealElement(chartRef.current)}
        >
          ↑ 返回时间带
        </button>
      </section>
    </div>
  );
}

const MODAL_STYLES = `
dialog.fcm {
  --fc-ink: #20394a;
  --fc-muted: #587080;
  --fc-line: #d8e1e1;
  --fc-green: #235e59;
  --fc-green-hover: #174b47;
  --fc-paper: #f8f7f2;
  --fc-gold: #f5cc83;
  position: fixed;
  inset: 0;
  box-sizing: border-box;
  width: min(1280px, calc(100vw - 36px));
  max-width: calc(100vw - 36px);
  height: min(940px, calc(100vh - 36px));
  height: min(940px, calc(100dvh - 36px));
  max-height: none;
  padding: 0;
  margin: auto;
  border: 1px solid rgba(183, 214, 226, .35);
  border-radius: 24px;
  background: #10263a;
  color: var(--fc-ink);
  box-shadow: 0 30px 100px rgba(3, 15, 28, .4);
  overflow: hidden;
  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
  font-size: 14px;
  line-height: 1.6;
  text-align: left;
  color-scheme: light;
  isolation: isolate;
}
dialog.fcm:not([open]) { display: none; }
dialog.fcm[open] { display: block; }
dialog.fcm::backdrop {
  background: rgba(4, 17, 29, .72);
  backdrop-filter: blur(7px);
}
.fcm *, .fcm *::before, .fcm *::after { box-sizing: border-box; }
.fcm :where(h2, h3, h4, h5, p, dl, dt, dd) { margin: 0; }
.fcm :where(p, h2, h3, h4, h5, a, span, button, dd, strong) {
  overflow-wrap: anywhere;
}
.fcm :where(button, input, select) {
  font: inherit;
  min-width: 0;
  max-width: 100%;
}
.fcm button {
  cursor: pointer;
  color: inherit;
  border: 0;
  padding: 0;
  background: transparent;
  white-space: normal;
  line-height: 1.45;
  text-transform: none;
  touch-action: manipulation;
  transition: background-color .16s ease, color .16s ease, border-color .16s ease, box-shadow .16s ease;
}
.fcm button:disabled {
  cursor: default;
  opacity: .62;
}
.fcm a {
  color: inherit;
  text-decoration: none;
}
.fcm button:focus-visible, .fcm a:focus-visible,
.fcm summary:focus-visible, .fcm input:focus-visible,
.fcm select:focus-visible {
  outline: 3px solid #539bbd;
  outline-offset: 3px;
}
.fcm :where(section, div)[tabindex="-1"]:focus { outline: none; }
.fcm svg { display: block; max-width: 100%; flex-shrink: 0; }
.fcm svg text {
  font-family: Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
  font-variant-numeric: tabular-nums;
  user-select: none;
}
.fcm-shell {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.fcm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex: 0 0 auto;
  min-width: 0;
  padding: 19px 24px 17px;
  color: #eaf6ff;
  background: #0d2033;
  border-bottom: 1px solid rgba(183, 214, 226, .15);
}
.fcm-title-wrap { min-width: 0; flex: 1 1 auto; }
.fcm-header-caption {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 12px;
  margin-bottom: 4px;
  color: #a3c5d9;
  font-size: 11px;
  letter-spacing: .09em;
  font-weight: 600;
}
.fcm-header-caption strong { color: #f4d49b; }
.fcm-header h2 {
  font-size: clamp(17px, 1.8vw, 23px);
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: .02em;
}
.fcm-header-actions {
  display: flex;
  gap: 16px;
  align-items: center;
  flex-shrink: 0;
}
.fcm-tabs, .fcm-season-switch {
  display: flex;
  align-items: stretch;
  gap: 3px;
  padding: 4px;
  background: rgba(4, 16, 29, .5);
  border: 1px solid rgba(171, 205, 227, .2);
  border-radius: 13px;
  min-width: 0;
}
.fcm .fcm-tabs button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border-radius: 9px;
  padding: 10px 15px;
  font-size: 13px;
  color: #b7cedd;
  font-weight: 650;
}
.fcm .fcm-tabs button[aria-selected="true"] {
  color: #163044;
  background: #f3e2bb;
  box-shadow: 0 3px 12px rgba(0,0,0,.12);
}
.fcm-tabs svg { width: 17px; height: 17px; }
.fcm .fcm-close {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 50%;
  color: #deebf5;
  border: 1px solid rgba(188, 216, 232, .28);
}
.fcm .fcm-close:hover { background: #294760; }
.fcm-panel {
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
}
.fcm-panel[hidden] { display: none; }
.fcm-grid {
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1.16fr) minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.fcm-dark-pane, .fcm-paper-pane {
  position: relative;
  min-width: 0;
  min-height: 0;
  max-width: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-gutter: stable;
  scroll-padding-block: 12px;
}
.fcm-dark-pane {
  padding: 23px clamp(18px, 2.2vw, 32px) 28px;
  background: radial-gradient(ellipse at 45% 32%, #1c3a55 0%, #122940 47%, #0d2235 100%);
  color: #e4f0f7;
  scrollbar-color: #41647b transparent;
  color-scheme: dark;
}
.fcm-paper-pane {
  background: var(--fc-paper);
  color: var(--fc-ink);
  padding: 26px clamp(20px, 2.3vw, 34px) 32px;
  scrollbar-color: #afc3c1 transparent;
}
.fcm-pane-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}
.fcm-pane-heading > div { min-width: 0; }
.fcm-eyebrow, .fcm-detail-kicker {
  display: block;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .17em;
  line-height: 1.6;
}
.fcm-eyebrow { color: #91bed2; }
.fcm-pane-heading h3 {
  font-weight: 650;
  font-size: 17px;
  line-height: 1.45;
  margin-top: 3px;
}
.fcm .fcm-dark-button {
  flex-shrink: 0;
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid #51738e;
  background: rgba(31, 66, 93, .7);
  color: #e6f4fc;
  font-size: 12px;
  font-weight: 600;
}
.fcm .fcm-dark-button:hover { background: #345a78; }
.fcm .fcm-dark-button[aria-pressed="true"] { border-color: #d5c395; color: #ffe4ac; }
.fcm-theme-list {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin: 0 0 15px;
}
.fcm .fcm-theme {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 11px;
  border: 1px solid rgba(154, 192, 218, .28);
  border-radius: 30px;
  color: #c7dfed;
  font-size: 12px;
  font-weight: 550;
}
.fcm .fcm-theme:hover { background: #244964; }
.fcm .fcm-theme[aria-pressed="true"] {
  background: #345b76;
  border-color: #95bed4;
  color: #fff;
}
.fcm-theme-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; }
.fcm-star-map {
  width: 100%;
  height: auto;
  max-height: min(62vh, 635px);
  max-height: min(62dvh, 635px);
  margin: 4px auto 14px;
  border-radius: 22px;
}
.fcm-svg-action {
  cursor: pointer;
  outline: none;
  touch-action: manipulation;
}
.fcm-city-node:hover .fcm-node-focus,
.fcm-city-node:focus-visible .fcm-node-focus,
.fcm-orbit-star:hover .fcm-orbit-focus,
.fcm-orbit-star:focus-visible .fcm-orbit-focus {
  opacity: 1;
  stroke: #fff4bb;
  stroke-width: 2.2px;
}
.fcm-city-node:focus-visible > g { opacity: 1; }
.fcm-map-stats, .fcm-calendar-stats {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 5px 12px;
  font-size: 12px;
  color: #bfd6e4;
  margin: 12px 0 8px;
}
.fcm-map-stats strong, .fcm-calendar-stats strong {
  font-size: 17px;
  color: #f3d7a0;
  font-variant-numeric: tabular-nums;
}
.fcm-dark-note {
  font-size: 12px;
  line-height: 1.8;
  color: #acc9da;
  margin: 10px 0 14px;
}
.fcm-city-shortcuts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(72px, 1fr));
  gap: 7px;
}
.fcm .fcm-city-shortcuts button {
  padding: 8px 6px;
  border-radius: 8px;
  background: rgba(83, 126, 158, .17);
  color: #d0e3f0;
  font-size: 12px;
  border: 1px solid transparent;
}
.fcm .fcm-city-shortcuts button span {
  color: #97bed1;
  font-size: 10px;
  margin-left: 5px;
}
.fcm .fcm-city-shortcuts button:hover,
.fcm .fcm-city-shortcuts button[aria-pressed="true"] {
  border-color: #d9be86;
  color: #ffe3a9;
  background: rgba(204, 177, 118, .12);
}
.fcm-work-index { min-width: 0; }
.fcm-search {
  display: grid;
  gap: 6px;
  color: #c5dfed;
  font-size: 12px;
}
.fcm-search input {
  border: 1px solid #496f8b;
  background: #0a1e31;
  color: #effaff;
  padding: 11px 13px;
  width: 100%;
  border-radius: 10px;
  font-size: 16px;
}
.fcm-dark-meta { color: #9dc4d7; font-size: 12px; margin: 12px 0; }
.fcm-index-list { display: grid; gap: 7px; }
.fcm-no-match { padding: 20px 0; text-align: center; color: #bbd3e4; }
.fcm-no-match p { margin-bottom: 12px; }
.fcm-detail-kicker {
  color: #39776d;
  letter-spacing: .1em;
  margin: 3px 0 7px;
}
.fcm-detail-title {
  font-size: clamp(22px, 2.1vw, 30px);
  line-height: 1.4;
  letter-spacing: .01em;
  color: #17394a;
  font-family: Georgia, "Noto Serif SC", "Songti SC", SimSun, serif;
  font-weight: 700;
  margin-bottom: 12px !important;
}
.fcm-ja-title { font-size: 13px; color: var(--fc-muted); margin: -4px 0 15px !important; }
.fcm-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--fc-muted);
  font-size: 13px;
  padding: 0 0 14px;
  margin: 0 0 16px;
  border-bottom: 1px solid var(--fc-line);
}
.fcm-progress {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-shrink: 0;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.fcm-progress-track {
  display: block;
  width: 49px;
  height: 5px;
  border-radius: 6px;
  background: #dce5e3;
  overflow: hidden;
}
.fcm-progress-track > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #3f8c78;
  transition: width .25s ease;
}
.fcm-progress-text { min-width: 29px; text-align: right; white-space: nowrap; }
.fcm-tip-box, .fcm-location-note {
  border: 1px solid #d5e4dd;
  background: #edf4ef;
  color: #36594e;
  border-radius: 13px;
  padding: 13px 15px;
  font-size: 13px;
  line-height: 1.85;
  margin: 12px 0;
}
.fcm-tip-box strong { color: #26594f; }
.fcm-tip-box p { margin-top: 4px; }
.fcm-route {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 7px;
  color: #476475;
  margin: 13px 0;
  font-size: 12px;
  line-height: 1.7;
}
.fcm-route span[aria-hidden="true"] { color: #8ca29e; }
.fcm .fcm-primary, .fcm .fcm-secondary {
  display: flex;
  width: 100%;
  min-height: 46px;
  align-items: center;
  justify-content: center;
  padding: 11px 14px;
  border-radius: 11px;
  font-size: 14px;
  font-weight: 700;
  text-align: center;
}
.fcm .fcm-primary {
  color: #fff;
  background: var(--fc-green);
  border: 1px solid var(--fc-green);
  box-shadow: 0 4px 12px rgba(28, 82, 75, .12);
}
.fcm .fcm-primary:not(:disabled):hover {
  background: var(--fc-green-hover);
  border-color: var(--fc-green-hover);
}
.fcm .fcm-primary:disabled {
  background: #e1e9e6;
  color: #48655d;
  border-color: #d4e1dd;
  box-shadow: none;
  opacity: 1;
}
.fcm .fcm-secondary {
  background: #f8faf8;
  color: var(--fc-green);
  border: 1px solid #a9c6bd;
}
.fcm .fcm-secondary:hover { background: #e7f1ec; }
.fcm-subtle {
  color: #617987;
  font-size: 12px;
  line-height: 1.7;
  margin: 8px 0 12px !important;
}
.fcm-body-copy {
  color: #3e5968;
  font-size: 14px;
  line-height: 1.85;
  margin: 14px 0 !important;
}
.fcm-section-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin: 23px 0 10px;
}
.fcm-section-title h4 {
  font-size: 17px;
  font-weight: 750;
  color: #1e3d4d;
}
.fcm-section-title > span { color: var(--fc-muted); font-size: 12px; }
.fcm .fcm-text-action, .fcm .fcm-official-link {
  font-size: 12px;
  color: #286c61;
  font-weight: 650;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}
.fcm .fcm-text-action:hover, .fcm .fcm-official-link:hover { color: #164f49; }
.fcm-city-works { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
.fcm .fcm-work-button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-width: 0;
  gap: 12px;
  text-align: left;
  padding: 11px 12px;
  border: 1px solid #dce4e2;
  border-radius: 10px;
  background: #fff;
  color: #254658;
  font-size: 13px;
}
.fcm .fcm-work-button:hover, .fcm .fcm-work-button.is-selected {
  border-color: #77a89b;
  background: #edf5f1;
}
.fcm-work-title {
  display: flex;
  min-width: 0;
  align-items: flex-start;
  gap: 8px;
  font-weight: 600;
}
.fcm-tier {
  flex-shrink: 0;
  font-size: 10px;
  line-height: 1.7;
  color: #58766f;
  font-weight: 750;
  padding: 0 5px;
  border-radius: 5px;
  background: #e5efeb;
}
.fcm .fcm-index-list .fcm-work-button {
  background: rgba(41, 76, 103, .5);
  border-color: rgba(139, 179, 204, .2);
  color: #ecf6fb;
}
.fcm .fcm-index-list .fcm-work-button:hover,
.fcm .fcm-index-list .fcm-work-button.is-selected {
  background: #345a76;
  border-color: #97bcd3;
}
.fcm-index-list .fcm-tier { background: #3e627c; color: #d5e9f6; }
.fcm-index-list .fcm-progress-track { background: #3c5870; }
.fcm-index-list .fcm-progress-track > span { background: #83e0ba; }
.fcm-index-list .fcm-progress-text { color: #c5dfe9; }
.fcm-inline-links {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  margin: 12px 0;
}
.fcm .fcm-inline-links button {
  border: 1px solid #c7dad3;
  background: #f4f8f5;
  color: #32685d;
  padding: 7px 10px;
  font-size: 12px;
  border-radius: 8px;
}
.fcm .fcm-inline-links button:hover { background: #dceee5; }
.fcm-locations { scroll-margin-top: 12px; }
.fcm-spot-list { display: grid; gap: 12px; }
.fcm-spot {
  min-width: 0;
  border: 1px solid #dbe3e1;
  background: #fff;
  border-radius: 14px;
  padding: 15px;
  box-shadow: 0 2px 5px rgba(38, 68, 79, .025);
}
.fcm-spot.is-stamped { border-color: #adcfc0; }
.fcm-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.fcm-tag {
  display: inline-flex;
  align-items: center;
  padding: 3px 8px;
  background: #eaf0f3;
  color: #4e6b7e;
  font-size: 11px;
  font-weight: 550;
  line-height: 1.5;
  border-radius: 6px;
}
.fcm-tag-core { background: #f2e8d4; color: #805c27; }
.fcm-tag-stamp { background: #dcf0e6; color: #226652; }
.fcm-tag-season { background: #e9e8f3; color: #595584; }
.fcm-tag-lock { background: #f8e8c9; color: #885514; }
.fcm-spot h5 {
  font-size: 15px;
  font-weight: 700;
  line-height: 1.55;
  margin: 9px 0 3px;
  color: #203e4e;
}
.fcm-spot-ja, .fcm-meta {
  color: #637d8c;
  font-size: 12px;
  margin-top: 3px !important;
}
.fcm-work-names { font-size: 12px; color: #337568; margin-top: 7px !important; }
.fcm-spot-time { margin-top: 8px !important; font-size: 13px; color: #455f70; }
.fcm-spot-details { margin-top: 11px; }
.fcm summary {
  cursor: pointer;
  font-size: 12px;
  font-weight: 600;
  color: #39697b;
  padding-block: 5px;
}
.fcm-facts { margin: 8px 0 0 !important; font-size: 12px; line-height: 1.8; }
.fcm-facts dt { margin-top: 9px; color: #365568; font-weight: 700; }
.fcm-facts dd { color: #5a7180; }
.fcm-spot-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 11px;
  padding-top: 11px;
  border-top: 1px solid #e8eeec;
}
.fcm-spot-actions:empty { display: none; }
.fcm .fcm-map-link { color: #34688b; font-size: 12px; font-weight: 650; }
.fcm .fcm-map-link:hover { text-decoration: underline; }
.fcm .fcm-small-action {
  font-size: 12px;
  font-weight: 650;
  color: #245f53;
  background: #e8f2ed;
  border: 1px solid #c8ded4;
  padding: 8px 12px;
  border-radius: 9px;
}
.fcm .fcm-small-action:not(:disabled):hover { background: #d4e9df; }
.fcm-empty { margin: 15px 0 !important; color: #617784; font-size: 13px; }
.fcm .fcm-return {
  display: block;
  width: 100%;
  padding: 14px;
  margin-top: 18px;
  border: 1px solid #d1deda;
  border-radius: 10px;
  color: #35685d;
  font-size: 13px;
  font-weight: 650;
}
.fcm .fcm-mobile-back { display: none; }
.fcm-calendar-pane { background: #10283d; }
.fcm-season-switch { flex-shrink: 0; }
.fcm .fcm-season-switch button {
  color: #c3dce9;
  padding: 8px 13px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 650;
}
.fcm .fcm-season-switch button[aria-pressed="true"] {
  background: #d4e8ed;
  color: #16394c;
}
.fcm-legend {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 16px;
  color: #d0e4ec;
  font-size: 11px;
  padding: 9px 0;
  border-top: 1px solid rgba(153, 184, 205, .22);
  border-bottom: 1px solid rgba(153, 184, 205, .22);
}
.fcm-legend > span { display: inline-flex; align-items: center; gap: 6px; }
.fcm-legend i { width: 17px; height: 7px; border-radius: 5px; }
.fcm-legend b { font-size: 15px; color: #f4e7c4; }
.fcm-gold { background: #f5cc83; }
.fcm-mint { background: #7fd5c4; }
.fcm-chart { width: 100%; min-width: 0; }
.fcm-chart-axis {
  position: sticky;
  top: 0;
  z-index: 2;
  background: #10283d;
}
.fcm-chart-body { border-radius: 9px; }
.fcm-event-row:hover .fcm-row-background,
.fcm-event-row:focus-visible .fcm-row-background {
  stroke: #f6dfaa;
  stroke-width: 1.8px;
}
.fcm-date-card {
  margin: 16px 0 13px;
  border-radius: 13px;
  background: #e9f0f1;
  border: 1px solid #d1e0e4;
  padding: 14px 15px;
}
.fcm-date-card > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.fcm-date-card > div span { color: #506f7f; font-size: 12px; }
.fcm-date-card strong { color: #1d4b60; font-size: 18px; font-variant-numeric: tabular-nums; }
.fcm-date-card p { font-size: 12px; line-height: 1.75; color: #536f7d; margin-top: 5px; }
.fcm-warning {
  border-left: 3px solid #77ab9a;
  border-radius: 4px 12px 12px 4px;
  background: #e9f3ee;
  padding: 13px 15px;
  color: #305b50;
  font-size: 13px;
  line-height: 1.8;
}
.fcm-warning.is-critical {
  border-left-color: #c7903e;
  background: #faf0db;
  color: #76501e;
}
.fcm-warning p { margin-top: 5px; }
.fcm .fcm-official-link { display: inline-block; margin: 4px 0 10px; }
.fcm-calibration {
  margin: 12px 0 16px;
  border: 1px solid #d8e2df;
  border-radius: 11px;
  padding: 8px 12px;
  background: #fff;
}
.fcm-calibration-tools {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
  margin: 10px 0;
}
.fcm-day-buttons {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 5px;
}
.fcm .fcm-day-buttons button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1px solid #d7e1df;
  border-radius: 7px;
  background: #f2f6f5;
  min-height: 45px;
  font-size: 12px;
  color: #617987;
  padding: 4px 1px;
}
.fcm .fcm-day-buttons button[aria-pressed="true"] {
  color: #fff;
  background: #2c6a61;
  border-color: #2c6a61;
}
.fcm-day-buttons button span { font-size: 10px; }
.fcm-calibration-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin: 10px 0 4px;
}
.fcm .fcm-calibration-actions button { font-size: 12px; min-height: 40px; padding: 8px 5px; }
.fcm-jump-box { margin: 14px 0; }
.fcm-day-select {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px 12px;
  font-size: 13px;
  color: #456373;
  margin: 12px 0;
}
.fcm-day-select select {
  flex: 1 1 170px;
  min-width: 0;
  max-width: 100%;
  padding: 10px 8px;
  color: #214c57;
  border: 1px solid #becfce;
  border-radius: 9px;
  background: #fff;
  font-size: 14px;
}
.fcm-overlap {
  border: 1px solid #d8e1e3;
  background: #f0f4f5;
  border-radius: 12px;
  padding: 13px 14px 4px;
  color: #3c5b6b;
  margin: 15px 0;
  font-size: 12px;
}
.fcm-overlap p { margin-top: 4px; }
.fcm-location-note { font-size: 12px; }
.fcm-status {
  flex: 0 0 auto;
  padding: 8px 20px;
  background: #d7eee5;
  color: #245d4e;
  text-align: center;
  font-size: 12px;
  font-weight: 600;
  border-top: 1px solid #bdd8ce;
}
.fcm-status:empty { display: none; }
@media (min-width: 1170px) {
  .fcm-day-buttons { grid-template-columns: repeat(10, minmax(0, 1fr)); }
}
@media (max-width: 1020px) {
  .fcm-header { gap: 12px; padding: 16px 18px; }
  .fcm-header-actions { gap: 10px; }
  .fcm .fcm-tabs button { padding: 9px 11px; font-size: 12px; }
  .fcm-dark-pane, .fcm-paper-pane { padding: 20px 17px 26px; }
  .fcm-pane-heading h3 { font-size: 15px; }
  .fcm .fcm-theme { padding: 7px 9px; }
}
@media (max-width: 840px) {
  dialog.fcm {
    width: 100%;
    max-width: 100%;
    height: 100vh;
    height: 100dvh;
    max-height: 100dvh;
    border: 0;
    border-radius: 0;
  }
  .fcm-header {
    position: relative;
    display: block;
    padding: calc(13px + env(safe-area-inset-top, 0px)) 16px 12px;
  }
  .fcm-title-wrap { padding-right: 44px; }
  .fcm-header h2 { font-size: 18px; line-height: 1.45; }
  .fcm-header-caption { font-size: 10px; margin-bottom: 4px; }
  .fcm-header-actions { display: block; margin-top: 12px; }
  .fcm .fcm-close {
    position: absolute;
    right: 14px;
    top: calc(13px + env(safe-area-inset-top, 0px));
    width: 37px;
    height: 37px;
  }
  .fcm-tabs { width: 100%; }
  .fcm .fcm-tabs button { flex: 1 1 0; padding: 9px 6px; font-size: 13px; }
  .fcm-grid {
    display: block;
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
    scroll-padding-top: 0;
    -webkit-overflow-scrolling: touch;
  }
  .fcm-dark-pane, .fcm-paper-pane {
    width: 100%;
    height: auto;
    overflow: visible;
    scrollbar-gutter: auto;
    padding: 19px max(16px, env(safe-area-inset-right, 0px)) 24px max(16px, env(safe-area-inset-left, 0px));
  }
  .fcm-paper-pane {
    padding-top: 20px;
    padding-bottom: calc(28px + env(safe-area-inset-bottom, 0px));
  }
  .fcm .fcm-mobile-back {
    display: inline-flex;
    align-items: center;
    min-height: 36px;
    padding: 7px 11px;
    color: #35675e;
    background: #e8f1ec;
    border-radius: 9px;
    font-size: 12px;
    font-weight: 600;
    margin-bottom: 14px;
  }
  .fcm-star-map {
    max-height: none;
    width: min(100%, 540px);
    margin-inline: auto;
  }
  .fcm-pane-heading { margin-bottom: 13px; }
  .fcm-theme-list { gap: 6px; margin-bottom: 12px; }
  .fcm .fcm-theme { padding: 8px 10px; }
  .fcm-detail-title { font-size: 24px; }
  .fcm-city-shortcuts { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .fcm .fcm-city-shortcuts button { min-height: 38px; }
  .fcm .fcm-work-button { min-height: 46px; }
  .fcm .fcm-small-action { min-height: 38px; }
  .fcm-day-select select { font-size: 16px; }
  .fcm-status {
    padding-bottom: calc(8px + env(safe-area-inset-bottom, 0px));
  }
}
@media (max-width: 420px) {
  .fcm-header h2 { font-size: 16px; }
  .fcm-detail-title { font-size: 22px; }
  .fcm-pane-heading h3 { font-size: 14px; }
  .fcm .fcm-dark-button { font-size: 11px; padding: 9px; }
  .fcm-map-stats, .fcm-calendar-stats { font-size: 11px; gap: 5px 9px; }
  .fcm-map-stats strong, .fcm-calendar-stats strong { font-size: 15px; }
  .fcm .fcm-theme { padding: 7px 10px; }
  .fcm-progress-track { width: 37px; }
  .fcm .fcm-work-button { gap: 8px; padding: 10px; }
  .fcm-work-title { gap: 6px; }
  .fcm .fcm-season-switch button { padding: 8px 10px; }
  .fcm-legend { gap: 6px 10px; }
  .fcm-spot { padding: 13px; }
}
@media (max-width: 340px) {
  .fcm-dark-pane, .fcm-paper-pane { padding-inline: 12px; }
  .fcm-header { padding-inline: 12px; }
  .fcm-pane-heading { align-items: flex-start; flex-wrap: wrap; }
  .fcm-city-shortcuts { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .fcm-progress-track { width: 25px; }
  .fcm-day-buttons { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  .fcm .fcm-tabs button { font-size: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .fcm *, .fcm *::before, .fcm *::after {
    transition: none !important;
    scroll-behavior: auto !important;
  }
}
`;

function ModalContents({
  initialTab = 'constellation',
  season,
  selectedDay,
  allPois,
  worksCatalog,
  collectedStamps,
  onClose,
  onAddSpotToDay,
  onJumpToDay,
}: FestivalAndConstellationModalProps) {
  const start = useTravelStore((state) => state.tripStartDates[season]);
  const [tab, setTab] = React.useState<ModalTab>(initialTab);
  const [submitted, setSubmitted] = React.useState<Set<string>>(
    () => new Set<string>(),
  );
  const [feedback, setFeedback] = React.useState('');

  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const pendingRef = React.useRef(new Set<string>());
  const pointerStartedOutside = React.useRef(false);
  const prefix = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const titleId = `fcm-title-${prefix}`;
  const tabRefs = React.useRef<Partial<Record<ModalTab, HTMLButtonElement>>>(
    {},
  );

  const db = React.useMemo(
    () => buildIndex(allPois, worksCatalog),
    [allPois, worksCatalog],
  );

  const stamps = new Set(
    Object.values(collectedStamps).map((stamp) => stamp.poiId),
  );

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus = document.activeElement;
    const bodyOverflow = document.body.style.overflow;
    const documentOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }

    dialog
      .querySelector<HTMLButtonElement>('[aria-selected="true"]')
      ?.focus({ preventScroll: true });

    return () => {
      if (dialog.open && typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
      document.body.style.overflow = bodyOverflow;
      document.documentElement.style.overflow = documentOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  React.useEffect(() => {
    setFeedback('');
  }, [selectedDay, season]);

  const submissionKey = (poiId: string) =>
    `${season}:${selectedDay}:${poiId}`;

  function add(poiIds: string[]) {
    if (!isSeasonDay(selectedDay)) return;

    const requested = Array.from(new Set(poiIds)).filter((poiId) => {
      const spot = db.byPoi.get(poiId);
      return (
        spot !== undefined &&
        fitsSeason(spot, season) &&
        !pendingRef.current.has(submissionKey(poiId))
      );
    });

    if (requested.length === 0) return;

    let count = 0;
    let failed = 0;

    for (const poiId of requested) {
      const key = submissionKey(poiId);
      pendingRef.current.add(key);
      try {
        onAddSpotToDay(poiId);
        count += 1;
      } catch {
        pendingRef.current.delete(key);
        failed += 1;
      }
    }

    setSubmitted(new Set(pendingRef.current));
    const successful = `已向 ${SEASON_CALENDAR[season].nameZh} ${formatSeasonDay(selectedDay)} 提交 ${count} 处地点`;
    setFeedback(
      failed > 0
        ? `${successful}，另有 ${failed} 处提交失败，可重新尝试。`
        : `${successful}。`,
    );
  }

  const ctx: TravelContext = {
    db,
    stamps,
    season,
    day: selectedDay,
    isSubmitted: (poiId) => submitted.has(submissionKey(poiId)),
    add,
  };

  function jump(day: number) {
    if (!isSeasonDay(day)) return;
    onJumpToDay(day);
    onClose();
  }

  function switchTab(next: ModalTab) {
    setTab(next);
    setFeedback('');
  }

  function handleTabKeys(event: React.KeyboardEvent<HTMLButtonElement>) {
    let next: ModalTab | undefined;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      next = tab === 'constellation' ? 'festivals' : 'constellation';
    } else if (event.key === 'Home') {
      next = 'constellation';
    } else if (event.key === 'End') {
      next = 'festivals';
    }

    if (!next) return;
    event.preventDefault();
    switchTab(next);
    tabRefs.current[next]?.focus();
  }

  function handleDialogKeys(event: React.KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }

    if (event.key !== 'Tab') return;

    const dialog = dialogRef.current;
    if (!dialog) return;

    const focusable = Array.from(
      dialog.querySelectorAll<HTMLElement | SVGElement>(
        'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), summary, [tabindex="0"]',
      ),
    ).filter(
      (element) =>
        element.tabIndex >= 0 &&
        element.getClientRects().length > 0 &&
        !element.closest('[hidden]'),
    );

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
      className="fcm"
      aria-modal="true"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={handleDialogKeys}
      onPointerDown={(event) => {
        pointerStartedOutside.current =
          event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (
          pointerStartedOutside.current &&
          event.target === event.currentTarget
        ) {
          onClose();
        }
        pointerStartedOutside.current = false;
      }}
    >
      <style>{MODAL_STYLES}</style>

      <div className="fcm-shell">
        <header className="fcm-header">
          <div className="fcm-title-wrap">
            <div className="fcm-header-caption">
              <span>JAPAN · 双季巡礼</span>
              <strong>
                {SEASON_CALENDAR[season].nameZh} ·{' '}
                {formatSeasonDay(selectedDay)}
                {isSeasonDay(selectedDay) &&
                  ` · ${tripDateLabel(start, selectedDay)}`}
              </strong>
            </div>
            <h2 id={titleId}>
              {tab === 'constellation'
                ? `${CANONICAL_WORK_LIST.length} 部作品 · 同城圣地连刷星座图谱`
                : '冬 / 夏 60 天节庆・花期・限定窗口防错位日历'}
            </h2>
          </div>

          <div className="fcm-header-actions">
            <div className="fcm-tabs" role="tablist" aria-label="切换巡礼视图">
              <button
                id={`fcm-tab-atlas-${prefix}`}
                ref={(element) => {
                  if (element) tabRefs.current.constellation = element;
                }}
                type="button"
                role="tab"
                aria-selected={tab === 'constellation'}
                aria-controls={`fcm-panel-atlas-${prefix}`}
                tabIndex={tab === 'constellation' ? 0 : -1}
                onClick={() => switchTab('constellation')}
                onKeyDown={handleTabKeys}
              >
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path
                    d="M3 13L8 4L16 7L13 16L3 13Z M8 4L13 16"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                  />
                  <g fill="currentColor">
                    <circle cx="3" cy="13" r="2" />
                    <circle cx="8" cy="4" r="2" />
                    <circle cx="16" cy="7" r="2" />
                    <circle cx="13" cy="16" r="2" />
                  </g>
                </svg>
                同城星图
              </button>

              <button
                id={`fcm-tab-calendar-${prefix}`}
                ref={(element) => {
                  if (element) tabRefs.current.festivals = element;
                }}
                type="button"
                role="tab"
                aria-selected={tab === 'festivals'}
                aria-controls={`fcm-panel-calendar-${prefix}`}
                tabIndex={tab === 'festivals' ? 0 : -1}
                onClick={() => switchTab('festivals')}
                onKeyDown={handleTabKeys}
              >
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <rect
                    x="2.5"
                    y="4"
                    width="15"
                    height="13.5"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M6 2V6 M14 2V6 M3 8H17 M6 11H11 M9 14H14"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
                节庆日历
              </button>
            </div>

            <button
              type="button"
              className="fcm-close"
              aria-label="关闭星图与节庆日历"
              onClick={onClose}
            >
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M6 6L18 18 M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </header>

        <div
          role="tabpanel"
          className="fcm-panel"
          id={`fcm-panel-atlas-${prefix}`}
          aria-labelledby={`fcm-tab-atlas-${prefix}`}
          hidden={tab !== 'constellation'}
        >
          <ConstellationView ctx={ctx} />
        </div>

        <div
          role="tabpanel"
          className="fcm-panel"
          id={`fcm-panel-calendar-${prefix}`}
          aria-labelledby={`fcm-tab-calendar-${prefix}`}
          hidden={tab !== 'festivals'}
        >
          <FestivalView key={season} ctx={ctx} onJump={jump} />
        </div>

        <div className="fcm-status" role="status" aria-live="polite">
          {feedback}
        </div>
      </div>
    </dialog>
  );
}

export function FestivalAndConstellationModal(
  props: FestivalAndConstellationModalProps,
) {
  if (!props.open) return null;
  return (
    <ModalContents
      key={props.initialTab ?? 'constellation'}
      {...props}
    />
  );
}

export default FestivalAndConstellationModal;
