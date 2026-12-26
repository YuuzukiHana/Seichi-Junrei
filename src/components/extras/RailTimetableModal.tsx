'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import type { Season } from '../../types/travel';
import { useTravelStore } from '@/store/useTravelStore';
import { railSaleDate, tripDateAt } from '@/utils/tripDates';
import {
  RAIL_FERRY_ROUTES,
  SUNRISE_CABIN_GUIDES,
} from '../../data/rail-timetables';
import type {
  RailFerryRouteCard,
  SunriseCabinGuide,
} from '../../data/rail-timetables';

export interface RailTimetableModalProps {
  open: boolean;
  season: Season;
  selectedDay?: number;
  onClose: () => void;
  onJumpToDay?: (day: number) => void;
}

type Category = RailFerryRouteCard['category'];
type CategoryFilter = Category | 'all';
type SeasonFilter = Season | 'all';
type WindowSide = RailFerryRouteCard['bestWindowSide'];
type ReturnGuide = NonNullable<RailFerryRouteCard['returnGuide']>;
type ReturnWindow = ReturnGuide['windows'][number];
type ReturnRoute = RailFerryRouteCard & { returnGuide: ReturnGuide };
type SunriseDestination = 'seto' | 'izumo';

const CATEGORIES: ReadonlyArray<readonly [CategoryFilter, string]> = [
  ['all', '全部'],
  ['scenic-rail', '观光铁道'],
  ['ferry', '跨海渡轮'],
  ['local-sparse', '稀疏支线'],
  ['sleeper', '寝台'],
  ['shinkansen', '新干线'],
];

const CATEGORY_NAMES: Record<Category, string> = {
  shinkansen: '新干线',
  'scenic-rail': '观光铁道',
  'local-sparse': '稀疏支线',
  sleeper: '寝台',
  ferry: '跨海渡轮',
};

const SIDE_NAMES: Record<WindowSide, string> = {
  left: '左侧靠窗',
  right: '右侧靠窗',
  both: '两侧均可',
  deck: '开放甲板',
};

const SEASON_NAMES: Record<SeasonFilter, string> = {
  winter: '冬季',
  summer: '夏季',
  all: '全部季节',
};

const PANELS = [
  { id: 'routes', title: '靠窗与班次', number: '01' },
  { id: 'sunrise', title: '寝台选房', number: '02' },
  { id: 'return', title: '末班速查', number: '03' },
] as const;

type Panel = (typeof PANELS)[number]['id'];

const RETURN_ROUTES = RAIL_FERRY_ROUTES.filter(
  (route): route is ReturnRoute => route.returnGuide !== undefined,
);

const FARES: Record<SunriseDestination, number> = {
  seto: 11760,
  izumo: 12320,
};

const DESTINATIONS: Record<SunriseDestination, string> = {
  seto: '高松',
  izumo: '出云市',
};

const JAPAN_RAIL_PASS_URL = 'https://japanrailpass.net/about_jrp/route/';
const SURCHARGE_URL = 'https://www.jreast.co.jp/kippu/1602.html';
const SUNRISE_BOOKING_URL =
  'https://www.jr-odekake.net/goyoyaku/campaign/sunriseseto_izumo/form.html';
const SUNRISE_TRAIN_URL =
  'https://www.jr-odekake.net/railroad/train/sunriseseto_izumo/';
const E5489_RULES_URL =
  'https://www.jr-odekake.net/goyoyaku/e5489/reservation/';
const SUNRISE_FARE_URL =
  'https://www.jr-odekake.net/ticket/guide/ebook/pages/pageindices/index10.html';

const YEN = new Intl.NumberFormat('ja-JP');

function linkedDays(
  route: RailFerryRouteCard,
  season: Season,
): number[] {
  return season === 'winter'
    ? route.linkedDaysWinter
    : route.linkedDaysSummer;
}

function seasonAllows(
  route: RailFerryRouteCard,
  season: SeasonFilter,
): boolean {
  return (
    season === 'all' ||
    route.seasonAvailability === 'all' ||
    route.seasonAvailability === season
  );
}

function isTripDay(day: number | undefined): day is number {
  return typeof day === 'number' && Number.isInteger(day) && day >= 1 && day <= 30;
}

function normalizeSearch(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
}

function searchableText(route: RailFerryRouteCard): string {
  return normalizeSearch(
    [
      route.id,
      route.nameZh,
      route.nameJa,
      route.fromStation,
      route.toStation,
      route.windowSeatLabel,
      route.sceneryHighlight,
      CATEGORY_NAMES[route.category],
      route.returnGuide?.location ?? '',
    ].join(' '),
  );
}

const SEARCH_INDEX = new Map(
  RAIL_FERRY_ROUTES.map(
    (route): [string, string] => [route.id, searchableText(route)],
  ),
);

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function parseClock(value: string): number | null {
  if (!/^\d{2}:\d{2}$/.test(value)) return null;
  const hours = Number(value.slice(0, 2));
  const minutes = Number(value.slice(3, 5));
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function formatClock(total: number): string {
  const dayOffset = Math.floor(total / 1440);
  const minutes = ((total % 1440) + 1440) % 1440;
  const prefix =
    dayOffset === 0
      ? ''
      : dayOffset === 1
        ? '次日 '
        : dayOffset === -1
          ? '前日 '
          : `${dayOffset > 0 ? '+' : ''}${dayOffset} 日 `;
  return `${prefix}${pad2(Math.floor(minutes / 60))}:${pad2(minutes % 60)}`;
}

function dateText(timestamp: number): string {
  const date = new Date(timestamp);
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  return `${date.getUTCFullYear()}/${pad2(date.getUTCMonth() + 1)}/${pad2(
    date.getUTCDate(),
  )} 周${weekdays[date.getUTCDay()]}`;
}

interface SaleDates {
  sale: string;
  advance: string;
  adjusted: boolean;
}

function calculateSaleDates(value: string): SaleDates | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  if (year < 1900 || year > 9999 || month < 1 || month > 12 || day < 1) {
    return null;
  }

  const departure = new Date(Date.UTC(year, month - 1, day));
  if (
    departure.getUTCFullYear() !== year ||
    departure.getUTCMonth() !== month - 1 ||
    departure.getUTCDate() !== day
  ) {
    return null;
  }

  const { adjusted, sale } = railSaleDate(value);
  const saleTimestamp = Date.parse(sale + 'T00:00:00Z');

  return {
    sale: dateText(saleTimestamp),
    advance: dateText(saleTimestamp - 7 * 86400000),
    adjusted,
  };
}

function cabinSupplement(cabin: SunriseCabinGuide): number {
  return cabin.id === 'nobinobi'
    ? 0
    : cabin.berthFeeJpy + cabin.expressFeeJpy;
}

function cabinTotal(
  cabin: SunriseCabinGuide,
  destination: SunriseDestination,
): number {
  return FARES[destination] + cabin.expressFeeJpy + cabin.berthFeeJpy;
}

function SourceLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      className="rft-source"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
      <span aria-hidden="true"> ↗</span>
    </a>
  );
}

function RouteSources({ route }: { route: RailFerryRouteCard }) {
  return (
    <div className="rft-sources" aria-label="时刻表与运营方资料">
      {route.sources.map(([label, url]) => (
        <SourceLink key={url} href={url}>
          {label}
        </SourceLink>
      ))}
    </div>
  );
}

function RailMark() {
  return (
    <svg
      className="rft-logo"
      viewBox="0 0 52 52"
      fill="none"
      aria-hidden="true"
    >
      <rect width="52" height="52" rx="16" fill="#fff" fillOpacity=".12" />
      <circle cx="34" cy="15" r="8" fill="#f2bd76" />
      <path
        d="M5 29 18 16l9 10 8-7 12 10"
        stroke="#d1f1ed"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect x="13" y="20" width="26" height="21" rx="6" fill="#f4faf9" />
      <rect x="16" y="23" width="20" height="8" rx="2" fill="#245365" />
      <path d="M26 23v8" stroke="#f4faf9" strokeWidth="2" />
      <circle cx="19" cy="36" r="2" fill="#d4813b" />
      <circle cx="33" cy="36" r="2" fill="#d4813b" />
      <path
        d="M19 41l-4 5m18-5 4 5m-19-2h16"
        stroke="#f4faf9"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function WindowMap({ route }: { route: RailFerryRouteCard }) {
  const side = route.bestWindowSide;
  const deck = side === 'deck';
  const sleeper = route.category === 'sleeper';
  const mountain =
    route.id.includes('fuji') ||
    route.id.includes('hida') ||
    route.id.includes('tarumi') ||
    route.id.includes('komachi') ||
    route.id.includes('stove') ||
    route.id.includes('soya') ||
    route.id.includes('hokuriku');
  const selected = '#0b766e';
  const pale = '#bce4dc';
  const neutral = '#d9e3e8';
  const outline = '#507083';
  const text = '#254c5b';

  return (
    <svg
      className="rft-map"
      viewBox="0 0 184 146"
      role="img"
      aria-label={`${route.fromStation}前往${route.toStation}，行进方向朝上，推荐${SIDE_NAMES[side]}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <title>
        {route.nameZh} · {route.windowSeatLabel}
      </title>
      <rect x="1" y="1" width="182" height="144" rx="17" fill="#edf4f5" />
      <path
        d="M92 20V5m-6 6 6-6 6 6"
        fill="none"
        stroke={text}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="105" y="15" fontSize="10" fill={text}>
        前进
      </text>

      {([-1, 1] as const).map((direction) => {
        const active =
          deck ||
          side === 'both' ||
          (side === 'left' && direction === -1) ||
          (side === 'right' && direction === 1);
        return (
          <g key={direction}>
            <g transform={`translate(92 0) scale(${direction} 1)`}>
              {active && (
                <>
                  <path
                    d="M42 73H76m-8-7 8 7-8 7"
                    fill="none"
                    stroke={selected}
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="66" cy="34" r="7" fill="#e9b05c" />
                  {mountain ? (
                    <>
                      <path
                        d="M43 55 59 32 75 53 82 55Z"
                        fill="#6899a4"
                      />
                      <path
                        d="m52 42 7-10 7 10-4-1-3 3-3-3Z"
                        fill="#f8fcfc"
                      />
                      <path
                        d="M41 55 53 45 69 55Z"
                        fill="#45877e"
                      />
                    </>
                  ) : (
                    <>
                      <path
                        d="M43 48q6-5 12 0t12 0 12 0M43 55q6-5 12 0t12 0 12 0"
                        fill="none"
                        stroke="#4b9eaa"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <path d="M51 43h24l-5 4H56Z" fill="#76afb1" />
                    </>
                  )}
                  <path
                    d="M48 94q6-5 12 0t12 0M48 101q6-5 12 0t12 0"
                    stroke="#73b9b1"
                    strokeWidth="1.7"
                    fill="none"
                    strokeLinecap="round"
                  />
                </>
              )}
              {!active && (
                <path
                  d="M49 43H77m-28 9h20M49 93h28m-28 9h18"
                  stroke="#c7d7de"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              )}
            </g>
            <text
              x={direction === -1 ? 28 : 156}
              y="122"
              fontSize="12"
              fontWeight={active ? 700 : 400}
              textAnchor="middle"
              fill={active ? selected : '#617987'}
            >
              {direction === -1 ? '左' : '右'}
            </text>
          </g>
        );
      })}

      {deck ? (
        <>
          <path
            d="M92 23Q118 32 126 52L125 108Q124 118 115 121H69Q60 118 59 108L58 52Q66 32 92 23Z"
            fill={pale}
            stroke={selected}
            strokeWidth="2"
          />
          <path
            d="M92 31Q110 38 118 55V109H66V55Q74 38 92 31Z"
            fill="#e8f6f2"
            stroke={selected}
            strokeDasharray="3 3"
          />
          <rect
            x="73"
            y="48"
            width="38"
            height="43"
            rx="7"
            fill="#ffffff"
            stroke={outline}
            strokeWidth="1.5"
          />
          <rect x="78" y="53" width="28" height="10" rx="3" fill="#749eaf" />
          <path
            d="M80 70h24m-24 6h24m-24 6h24"
            stroke="#c0d1d9"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect x="72" y="97" width="40" height="16" rx="5" fill={selected} />
          <text
            x="92"
            y="108"
            fontSize="10"
            textAnchor="middle"
            fill="#fff"
            fontWeight="700"
          >
            甲板
          </text>
        </>
      ) : (
        <>
          <rect
            x="55"
            y="24"
            width="74"
            height="98"
            rx="12"
            stroke={outline}
            strokeWidth="2"
            fill="#fff"
          />
          <path
            d="M92 36V112"
            stroke="#b5c8d1"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          {([-1, 1] as const).map((direction) => {
            const active =
              side === 'both' ||
              (direction === -1 ? side === 'left' : side === 'right');
            const x = direction === -1 ? 62 : 98;
            const windowX = direction === -1 ? 52 : 126;
            return (
              <g key={direction}>
                {[37, 63, 89].map((y) => (
                  <g key={y}>
                    <rect
                      x={windowX}
                      y={y}
                      width="6"
                      height="20"
                      rx="3"
                      fill={active ? selected : '#a8bfcb'}
                    />
                    {sleeper ? (
                      <>
                        <rect
                          x={x}
                          y={y}
                          width="24"
                          height="20"
                          rx="3"
                          fill={active ? pale : neutral}
                          stroke={active ? selected : '#93a9b5'}
                        />
                        <rect
                          x={x + 3}
                          y={y + 3}
                          width="18"
                          height="5"
                          rx="2"
                          fill="#fff"
                        />
                      </>
                    ) : (
                      <>
                        <rect
                          x={x}
                          y={y}
                          width="24"
                          height="20"
                          rx="5"
                          fill={active ? pale : neutral}
                          stroke={active ? selected : '#a4b6c0'}
                        />
                        <path
                          d={`M${x + 4} ${y + 15}h16`}
                          stroke={active ? selected : '#9cb0bc'}
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        {active && (
                          <path
                            d={`M${x + 8} ${y + 7}l3 3 6-6`}
                            stroke={selected}
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            fill="none"
                          />
                        )}
                      </>
                    )}
                  </g>
                ))}
              </g>
            );
          })}
        </>
      )}
      <text
        x="92"
        y="138"
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill={selected}
      >
        {SIDE_NAMES[side]}
      </text>
    </svg>
  );
}

function Warning({
  children,
  title = '末班警戒',
}: {
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <div className="rft-warning">
      <span className="rft-warning-title">
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
          <path
            d="M10 2 19 18H1Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M10 7v5m0 2.5v.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        {title}
      </span>
      <div>{children}</div>
    </div>
  );
}

function SeasonSwitch({
  value,
  onChange,
}: {
  value: Season;
  onChange: (value: Season) => void;
}) {
  return (
    <div className="rft-segment" role="group" aria-label="选择季节">
      {(['winter', 'summer'] as const).map((season) => (
        <button
          key={season}
          type="button"
          aria-pressed={value === season}
          onClick={() => onChange(season)}
        >
          {SEASON_NAMES[season]}
        </button>
      ))}
    </div>
  );
}

function DayPills({
  route,
  season,
  selectedDay,
  onJump,
}: {
  route: RailFerryRouteCard;
  season: Season;
  selectedDay: number | undefined;
  onJump: ((day: number) => void) | undefined;
}) {
  const days = linkedDays(route, season);
  const otherSeason: Season = season === 'winter' ? 'summer' : 'winter';
  const validDays = days.filter(isTripDay);
  const validOtherDays = linkedDays(route, otherSeason).filter(isTripDay);
  const shownDays = validDays.length > 0 ? validDays : validOtherDays;
  const shownSeason = validDays.length > 0 ? season : otherSeason;
  const canJump = validDays.length > 0 && onJump !== undefined;

  if (shownDays.length === 0) {
    return (
      <div className="rft-days">
        <span className="rft-day-caption">参考线路</span>
        <span className="rft-tiny">非当前 30 天既定交通段，仅供查阅换乘与靠窗位</span>
      </div>
    );
  }

  return (
    <div className="rft-days">
      <span className="rft-day-caption">
        {SEASON_NAMES[shownSeason]}
        {shownSeason === season ? '建议日' : '限定'}
      </span>
      {shownDays.map((day) =>
        canJump ? (
          <button
            type="button"
            key={day}
            className="rft-day"
            aria-current={selectedDay === day ? 'date' : undefined}
            aria-label={`跳转到${SEASON_NAMES[season]}行程 Day ${day}`}
            onClick={() => onJump?.(day)}
          >
            Day {day} <span aria-hidden="true">↗</span>
          </button>
        ) : (
          <span
            key={day}
            className="rft-day rft-day-static"
            aria-current={
              selectedDay === day && shownSeason === season ? 'date' : undefined
            }
          >
            Day {day}
          </span>
        ),
      )}
      {shownSeason !== season && (
        <span className="rft-tiny">
          切换工作台至{SEASON_NAMES[shownSeason]}后可跳转
        </span>
      )}
    </div>
  );
}

function RouteCard({
  route,
  previewSeason,
  hostSeason,
  selectedDay,
  onJump,
  onReturn,
  onSunrise,
}: {
  route: RailFerryRouteCard;
  previewSeason: SeasonFilter;
  hostSeason: Season;
  selectedDay: number | undefined;
  onJump: ((day: number) => void) | undefined;
  onReturn: (route: RailFerryRouteCard) => void;
  onSunrise: (destination: SunriseDestination) => void;
}) {
  const selected =
    selectedDay !== undefined &&
    linkedDays(route, hostSeason).includes(selectedDay);

  return (
    <article
      className={`rft-card${selected ? ' rft-card-current' : ''}`}
      data-category={route.category}
    >
      <div className="rft-card-meta">
        <span className="rft-tag">{CATEGORY_NAMES[route.category]}</span>
        <span className="rft-tiny">
          {route.seasonAvailability === 'all'
            ? '全年航路 / 线路'
            : `${SEASON_NAMES[route.seasonAvailability]}限定`}
        </span>
        {selected && <span className="rft-current">当前日</span>}
      </div>
      <h3>{route.nameZh}</h3>
      <div className="rft-ja" lang="ja">
        {route.nameJa}
      </div>
      <div className="rft-itin">
        <span>{route.fromStation}</span>
        <span className="rft-route-arrow" aria-hidden="true">→</span>
        <span>{route.toStation}</span>
      </div>
      <div className="rft-duration">{route.durationRange}</div>

      <div className="rft-scenery">
        <WindowMap route={route} />
        <div>
          <div className="rft-seat-label">{route.windowSeatLabel}</div>
          <p>{route.sceneryHighlight}</p>
        </div>
      </div>

      <div className="rft-frequency">
        <strong>班次</strong>
        <span>{route.frequencyWarning}</span>
      </div>
      <Warning>{route.lastDepartureWarning}</Warning>

      <details className="rft-details">
        <summary>预约、通票与天气应对</summary>
        <div className="rft-details-body">
          <h4>购票与 JR Pass</h4>
          <p>{route.reservationRule}</p>
          {previewSeason !== 'summer' && (
            <>
              <h4>冬季应对</h4>
              <p>{route.winterRiskOrPlanB}</p>
            </>
          )}
          {previewSeason !== 'winter' && (
            <>
              <h4>夏季应对</h4>
              <p>{route.summerRiskOrPlanB}</p>
            </>
          )}
          <RouteSources route={route} />
        </div>
      </details>

      <div className="rft-card-bottom">
        <DayPills
          route={route}
          season={hostSeason}
          selectedDay={selectedDay}
          onJump={onJump}
        />
        <div className="rft-card-actions">
          <SourceLink href={route.sources[0][1]}>
            {route.sources[0][0]}
          </SourceLink>
          {route.returnGuide && (
            <button
              type="button"
              className="rft-text-button"
              onClick={() => onReturn(route)}
            >
              返程速查 →
            </button>
          )}
          {route.category === 'sleeper' && (
            <button
              type="button"
              className="rft-text-button"
              onClick={() =>
                onSunrise(route.id === 'sunrise-izumo' ? 'izumo' : 'seto')
              }
            >
              比较房型 →
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function RouteBoard({
  season,
  selectedDay,
  onJump,
  onOpenReturn,
  onOpenSunrise,
}: {
  season: Season;
  selectedDay: number | undefined;
  onJump: ((day: number) => void) | undefined;
  onOpenReturn: (routeId: string, season: Season) => void;
  onOpenSunrise: (destination: SunriseDestination) => void;
}) {
  const [category, setCategory] = React.useState<CategoryFilter>('all');
  const [filterSeason, setFilterSeason] = React.useState<SeasonFilter>(season);
  const [search, setSearch] = React.useState('');
  const [onlyCurrent, setOnlyCurrent] = React.useState(false);

  const currentDay = isTripDay(selectedDay) ? selectedDay : undefined;
  const query = normalizeSearch(search);

  const candidates = RAIL_FERRY_ROUTES.filter((route) => {
    if (!seasonAllows(route, filterSeason)) return false;
    if (query && !SEARCH_INDEX.get(route.id)?.includes(query)) return false;
    if (
      onlyCurrent &&
      currentDay !== undefined &&
      !linkedDays(route, season).includes(currentDay)
    ) {
      return false;
    }
    return true;
  });

  const visible = candidates
    .filter((route) => category === 'all' || route.category === category)
    .sort((a, b) => {
      if (currentDay === undefined) return 0;
      const aMatch = linkedDays(a, season).includes(currentDay);
      const bMatch = linkedDays(b, season).includes(currentDay);
      return Number(bMatch) - Number(aMatch);
    });

  function resetFilters() {
    setSearch('');
    setCategory('all');
    setFilterSeason(season);
    setOnlyCurrent(false);
  }

  return (
    <>
      <div className="rft-section-head">
        <div>
          <div className="rft-eyebrow">WINDOW GUIDE · 01</div>
          <h2>左右靠窗风景 &amp; 稀疏班次指挥台</h2>
          <p>
            图中向上为行进方向，绿色表示推荐位置。图形标注观景方位，实际车厢排布以运营方座位图为准。
          </p>
        </div>
        <div className="rft-count" aria-live="polite" aria-atomic="true">
          <strong>{visible.length}</strong>
          <span> / {RAIL_FERRY_ROUTES.length} 条</span>
        </div>
      </div>

      <div className="rft-filters">
        <div className="rft-filter-line">
          <div className="rft-category-group" role="group" aria-label="线路类别">
            {CATEGORIES.map(([key, label]) => {
              const count =
                key === 'all'
                  ? candidates.length
                  : candidates.filter((route) => route.category === key).length;
              return (
                <button
                  key={key}
                  type="button"
                  className="rft-filter-chip"
                  aria-pressed={category === key}
                  onClick={() => setCategory(key)}
                >
                  {label}
                  <span>{count}</span>
                </button>
              );
            })}
          </div>
          <div className="rft-segment" role="group" aria-label="线路运营季节">
            {(['winter', 'summer', 'all'] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={filterSeason === value}
                onClick={() => {
                  setFilterSeason(value);
                  setOnlyCurrent(false);
                }}
              >
                {SEASON_NAMES[value]}
              </button>
            ))}
          </div>
        </div>

        <div className="rft-filter-line">
          <label className="rft-search">
            <span>搜索线路、站名或景色</span>
            <div>
              <svg
                viewBox="0 0 20 20"
                width="18"
                height="18"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.7" />
                <path d="m12 12 5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
                autoComplete="off"
              />
            </div>
          </label>
          <div className="rft-filter-actions">
            {currentDay !== undefined && (
              <button
                type="button"
                className="rft-filter-chip"
                aria-pressed={onlyCurrent}
                onClick={() => {
                  setFilterSeason(season);
                  setOnlyCurrent((old) => !old);
                }}
              >
                只看 Day {currentDay}
              </button>
            )}
            <button type="button" className="rft-secondary" onClick={resetFilters}>
              重置
            </button>
          </div>
        </div>

        <div className="rft-filter-note">
          <span>
            Day 按区域顺序估排，未与逐日行程核对。跳转沿用工作台的
            {SEASON_NAMES[season]}行程。
          </span>
          {filterSeason !== season && (
            <span>当前正在预览{SEASON_NAMES[filterSeason]}线路。</span>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rft-empty" role="status">
          <strong>没有符合当前条件的线路</strong>
          <p>可切换季节、取消当前日限制，或使用港口、车站名称查找。</p>
          <button type="button" className="rft-primary" onClick={resetFilters}>
            恢复全部可用线路
          </button>
        </div>
      ) : (
        <div className="rft-grid">
          {visible.map((route) => (
            <RouteCard
              key={route.id}
              route={route}
              previewSeason={filterSeason}
              hostSeason={season}
              selectedDay={currentDay}
              onJump={onJump}
              onReturn={(item) =>
                onOpenReturn(
                  item.id,
                  filterSeason === 'all'
                    ? item.seasonAvailability === 'all'
                      ? season
                      : item.seasonAvailability
                    : filterSeason,
                )
              }
              onSunrise={onOpenSunrise}
            />
          ))}
        </div>
      )}
    </>
  );
}

function SaleCalendar() {
  const planned = useTravelStore((state) => tripDateAt(state.tripStartDates[state.season], state.selectedDay));
  const [departure, setDeparture] = React.useState(planned);
  const dates = calculateSaleDates(departure);

  return (
    <div className="rft-box rft-calendar">
      <div className="rft-eyebrow">BOOKING CALENDAR</div>
      <h3>开售日期计算器</h3>
      <p>
        已填入所选行程日，跨午夜从中途站上车时，请改为列车从东京、高松或出云市始发的日期。
      </p>
      <label className="rft-field">
        <span>列车始发日（日本当地日期）</span>
        <input
          type="date"
          min="1900-01-01"
          max="9999-12-31"
          value={departure}
          onChange={(event) => setDeparture(event.currentTarget.value)}
        />
      </label>
      <div className="rft-calendar-result" aria-live="polite">
        {dates ? (
          <>
            <div>
              <span>正式开售</span>
              <strong>{dates.sale}</strong>
              <b>10:00 JST</b>
              <small>北京时间 09:00</small>
            </div>
            <div>
              <span>Nobinobi 预申请起点</span>
              <strong>{dates.advance}</strong>
              <b>05:30 JST</b>
              <small>仅适用 e5489 会员预申请</small>
            </div>
            {dates.adjusted && (
              <p>
                前一个月没有对应日期，正式开售顺延至始发月份的 1 日。
              </p>
            )}
          </>
        ) : (
          <p>
            选择有效日期后显示开售日。JR 按前一个月的同日计算，不能直接减去 30 天。
          </p>
        )}
      </div>
      <div className="rft-sources">
        <SourceLink href={SUNRISE_BOOKING_URL}>进入 e5489 寝台预约</SourceLink>
        <SourceLink href={E5489_RULES_URL}>预申请与付款规则</SourceLink>
      </div>
    </div>
  );
}

function SunrisePanel({
  destination,
  onDestinationChange,
}: {
  destination: SunriseDestination;
  onDestinationChange: (value: SunriseDestination) => void;
}) {
  const [chosen, setChosen] =
    React.useState<SunriseCabinGuide['id']>('single');
  const activeCabin = SUNRISE_CABIN_GUIDES.find((cabin) => cabin.id === chosen);

  const rows: ReadonlyArray<
    readonly [string, (cabin: SunriseCabinGuide) => string]
  > = [
    ['寝台费', (cabin) => YEN.format(cabin.berthFeeJpy)],
    ['特急费', (cabin) => YEN.format(cabin.expressFeeJpy)],
    ['全价', (cabin) => YEN.format(cabinTotal(cabin, destination))],
    ['持券补', (cabin) => YEN.format(cabinSupplement(cabin))],
    ['隐私', (cabin) => cabin.privacy],
    ['难度', (cabin) => cabin.difficulty],
    ['每编组', (cabin) => cabin.capacity],
    [
      '车厢',
      (cabin) =>
        destination === 'seto' ? cabin.setoCars : cabin.izumoCars,
    ],
  ];

  return (
    <>
      <div className="rft-section-head">
        <div>
          <div className="rft-eyebrow">SUNRISE EXPRESS · 02</div>
          <h2>Sunrise 濑户 / 出云寝台选房与抢票</h2>
          <p>285 系夜行特急 · 提前 1 个月 10:00 JST 正式开售</p>
        </div>
      </div>

      <div className="rft-night">
        <div className="rft-night-top">
          <div>
            <span>NIGHT TRAIN</span>
            <h3>东京出发，冈山分离</h3>
          </div>
          <div className="rft-segment" role="group" aria-label="寝台目的地">
            <button
              type="button"
              aria-pressed={destination === 'seto'}
              onClick={() => onDestinationChange('seto')}
            >
              濑户 · 高松
            </button>
            <button
              type="button"
              aria-pressed={destination === 'izumo'}
              onClick={() => onDestinationChange('izumo')}
            >
              出云 · 出云市
            </button>
          </div>
        </div>
        <div className="rft-night-track">
          <div>
            <span>东京</span>
            <strong>21:26</strong>
            <small>始发</small>
          </div>
          <span className="rft-track-line" aria-hidden="true" />
          <div>
            <span>冈山</span>
            <strong>06:27</strong>
            <small>次日分离</small>
          </div>
          <span className="rft-track-line" aria-hidden="true" />
          <div>
            <span>{DESTINATIONS[destination]}</span>
            <strong>{destination === 'seto' ? '07:27' : '10:00'}</strong>
            <small>{destination === 'seto' ? '1–7 号车' : '8–14 号车'}</small>
          </div>
        </div>
        <p>
          {destination === 'seto'
            ? '06:31 从冈山开出，经过儿岛后进入濑户大桥。计划跳岛时给下车、步行和购票留足时间。'
            : '06:34 从冈山开出，经伯备线前往山阴。松江至宍道的右侧窗位适合看湖。'}
        </p>
      </div>

      <section className="rft-box rft-compare">
        <div className="rft-compare-title">
          <div>
            <h3>四种房型横向对比</h3>
            <p>
              东京 → {DESTINATIONS[destination]}，成人单程普通期，单位为日元。
            </p>
          </div>
          <span className="rft-tag">基础运费 ¥{YEN.format(FARES[destination])}</span>
        </div>
        <table className="rft-fare-table">
          <caption>点击房型名称查看空间、设备及选房建议</caption>
          <colgroup>
            <col className="rft-row-label" />
            {SUNRISE_CABIN_GUIDES.map((cabin) => (
              <col key={cabin.id} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th scope="col">房型</th>
              {SUNRISE_CABIN_GUIDES.map((cabin) => (
                <th
                  key={cabin.id}
                  scope="col"
                  className={chosen === cabin.id ? 'rft-highlight-col' : undefined}
                >
                  <button
                    type="button"
                    aria-pressed={chosen === cabin.id}
                    onClick={() => setChosen(cabin.id)}
                  >
                    {cabin.id === 'single-deluxe' ? (
                      <>
                        Single
                        <br />
                        Deluxe
                      </>
                    ) : (
                      cabin.name
                    )}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, render]) => (
              <tr
                key={label}
                className={
                  label === '全价' || label === '持券补'
                    ? 'rft-price-row'
                    : undefined
                }
              >
                <th scope="row">{label}</th>
                {SUNRISE_CABIN_GUIDES.map((cabin) => (
                  <td
                    key={cabin.id}
                    className={chosen === cabin.id ? 'rft-highlight-col' : undefined}
                  >
                    {render(cabin)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <p className="rft-tiny rft-table-note">
          持券补指有效全国 JR Pass 的额外支出。寝台费与特急费分开计算，旺季、淡季和运价改定会影响实际全价。抢票难度为房间数量及需求的综合判断。
        </p>

        {activeCabin && (
          <div className="rft-cabin" aria-live="polite">
            <div className="rft-cabin-top">
              <div>
                <h3>{activeCabin.name}</h3>
                <span lang="ja">{activeCabin.nameJa}</span>
              </div>
              <div className="rft-cabin-price">
                <small>普通期全价</small>
                <strong>¥{YEN.format(cabinTotal(activeCabin, destination))}</strong>
              </div>
            </div>
            <div className="rft-cabin-columns">
              <div>
                <h4>睡眠与空间</h4>
                <p>{activeCabin.comfort}</p>
                <p>{activeCabin.drawbacks}</p>
              </div>
              <div>
                <h4>抢票顺序</h4>
                <p>{activeCabin.bookingTip}</p>
                <p>{activeCabin.passRule}</p>
              </div>
            </div>
          </div>
        )}
        <div className="rft-sources">
          <SourceLink href={SUNRISE_TRAIN_URL}>JR 西日本房号与配置图</SourceLink>
          <SourceLink href={SURCHARGE_URL}>寝台费与淋浴设备</SourceLink>
          <SourceLink href={SUNRISE_FARE_URL}>JR 运费及特急费表</SourceLink>
          <SourceLink href={JAPAN_RAIL_PASS_URL}>全国 JR Pass 适用范围</SourceLink>
        </div>
      </section>

      <div className="rft-two-column">
        <SaleCalendar />
        <section className="rft-box">
          <div className="rft-eyebrow">10:00 JST</div>
          <h3>从开售前一周到登车</h3>
          <ol className="rft-timeline">
            <li>
              <strong>开售前 7 日 · 05:30</strong>
              <p>
                登录 WESTER 会员，确认付款方式。Nobinobi 可在 e5489 提交预申请，正式处理从开售时开始，成功后可能自动扣款。
              </p>
            </li>
            <li>
              <strong>开售当日 · 07:59</strong>
              <p>
                预申请受理及取消截止。Single、Solo、Single Deluxe 等寝台包厢不适用此项预申请服务。
              </p>
            </li>
            <li>
              <strong>09:45–09:55</strong>
              <p>
                打开寝台专页，确认始发日、实际乘车站、目的地和房型顺序。使用绿色窗口时提前排队，询问车站能否在开售时间受理。
              </p>
            </li>
            <li>
              <strong>10:00 · 北京时间 09:00</strong>
              <p>
                查询首选房型并完成购票，避免同时提交重复付款。首选无票时依次核查 Single、Solo、Nobinobi 或相邻日期。
              </p>
            </li>
            <li>
              <strong>完成预约后</strong>
              <p>
                核对所购车厢、寝台券和乘车券范围。持 JR Pass 时避免重复支付基础运费。只收到申请记录时继续确认是否真正成立。
              </p>
            </li>
            <li>
              <strong>登车当日</strong>
              <p>
                提前取好纸票，确认窗口和取票机营业时间。准备饮水、食物和洗漱用品，普通包厢旅客如需淋浴可尽早确认车内淋浴券余量。
              </p>
            </li>
          </ol>
        </section>
      </div>

      <Warning title="跨午夜购票提醒">
        从大阪、三之宫搭上行寝台时，实际乘车日可能已是列车始发次日。e5489 专页要求按始发日选择日期，并从该日 23 时段查询。务必在取票设备结束营业前完成取票。
      </Warning>
    </>
  );
}

function ReturnCalculator({
  guide,
  plan,
}: {
  guide: ReturnGuide;
  plan: ReturnWindow;
}) {
  const [walk, setWalk] = React.useState('30');
  const [onward, setOnward] = React.useState(plan.onwardDeparture ?? '');
  const [departure, setDeparture] = React.useState(plan.departure);
  const [arrival, setArrival] = React.useState(plan.arrival);

  const departMinutes = parseClock(departure);
  const arrivalMinutes = parseClock(arrival);
  const onwardMinutes = parseClock(onward);
  const walkingMinutes = Number(walk);
  const walkValid =
    walk.trim().length > 0 &&
    Number.isInteger(walkingMinutes) &&
    walkingMinutes >= 0 &&
    walkingMinutes <= 720;

  const timesValid =
    departMinutes !== null &&
    arrivalMinutes !== null &&
    arrivalMinutes > departMinutes;

  const atTerminal =
    departMinutes === null ? null : departMinutes - guide.leadMinutes;
  const leaveSpot =
    atTerminal !== null && walkValid ? atTerminal - walkingMinutes : null;
  const earliestConnection =
    arrivalMinutes === null ? null : arrivalMinutes + guide.bufferMinutes;
  const actualGap =
    onwardMinutes !== null && arrivalMinutes !== null
      ? onwardMinutes - arrivalMinutes
      : null;
  const remaining = actualGap === null ? null : actualGap - guide.bufferMinutes;

  const changed =
    departure !== plan.departure || arrival !== plan.arrival;

  function reset() {
    setDeparture(plan.departure);
    setArrival(plan.arrival);
    setWalk('30');
    setOnward(plan.onwardDeparture ?? '');
  }

  return (
    <div className="rft-box rft-calc">
      <div className="rft-compare-title">
        <div>
          <div className="rft-eyebrow">TRANSFER CHECK</div>
          <h3>倒推离开景点的时间</h3>
        </div>
        <button type="button" className="rft-secondary" onClick={reset}>
          恢复班表
        </button>
      </div>
      <p>
        使用日本当地时间，按同一自然日测算。可将离港和到港时间改成当天运营方已确认的班次。
      </p>

      <div className="rft-fields">
        <label className="rft-field">
          <span>离港 / 发车</span>
          <input
            type="time"
            step={60}
            value={departure}
            onChange={(event) => setDeparture(event.currentTarget.value)}
          />
        </label>
        <label className="rft-field">
          <span>到港 / 到站</span>
          <input
            type="time"
            step={60}
            value={arrival}
            onChange={(event) => setArrival(event.currentTarget.value)}
          />
        </label>
        <label className="rft-field">
          <span>回港 / 站耗时（分钟）</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={720}
            step={1}
            value={walk}
            aria-invalid={!walkValid}
            onChange={(event) => setWalk(event.currentTarget.value)}
          />
        </label>
        <label className="rft-field">
          <span>同日下一程发车（选填）</span>
          <input
            type="time"
            step={60}
            value={onward}
            onChange={(event) => setOnward(event.currentTarget.value)}
          />
        </label>
      </div>
      {!walkValid && (
        <p className="rft-error" role="alert">
          回程耗时请输入 0 至 720 之间的整数分钟。
        </p>
      )}
      {!timesValid && (
        <p className="rft-error" role="alert">
          请填写有效的同日时刻，到达时间须晚于出发时间。
        </p>
      )}
      {changed && (
        <p className="rft-manual">
          当前采用手动输入的时间。上方公布的末班警戒仍对应原船表或车表。
        </p>
      )}

      {timesValid && (
        <div className="rft-calc-result" aria-live="polite" aria-atomic="true">
          <div className="rft-metrics">
            <div className="rft-metric rft-metric-main">
              <span>最迟离开景点</span>
              <strong>{leaveSpot === null ? '—' : formatClock(leaveSpot)}</strong>
              <small>{walkValid ? `含回程 ${walkingMinutes} 分钟` : '请填写回程耗时'}</small>
            </div>
            <div className="rft-metric">
              <span>建议到港 / 站</span>
              <strong>{atTerminal === null ? '—' : formatClock(atTerminal)}</strong>
              <small>开航前 {guide.leadMinutes} 分钟</small>
            </div>
            <div className="rft-metric">
              <span>建议下一程不早于</span>
              <strong>
                {earliestConnection === null ? '—' : formatClock(earliestConnection)}
              </strong>
              <small>转乘预留 {guide.bufferMinutes} 分钟</small>
            </div>
          </div>

          {actualGap !== null && remaining !== null ? (
            <div
              className={`rft-gap ${
                remaining >= 0 ? 'rft-gap-ok' : 'rft-gap-danger'
              }`}
            >
              <strong>
                {actualGap < 0
                  ? `下一程比到达时间早 ${Math.abs(actualGap)} 分钟`
                  : remaining < 0
                    ? `距建议缓冲还差 ${Math.abs(remaining)} 分钟`
                    : `满足建议缓冲，另余 ${remaining} 分钟`}
              </strong>
              <p>
                {actualGap < 0
                  ? '按同日行程无法衔接，请改乘更早的返程或更晚的下一程。'
                  : `实际衔接 ${actualGap} 分钟，建议至少 ${guide.bufferMinutes} 分钟。${
                      remaining < 0
                        ? '优先改乘更早班次，或调整下一程。'
                        : '发车前继续确认运行和检票状态。'
                    }`}
              </p>
            </div>
          ) : (
            <p className="rft-tiny">填写下一程发车时间后，可比较实际衔接余量。</p>
          )}
        </div>
      )}
    </div>
  );
}

function ReturnDetail({
  route,
  season,
}: {
  route: ReturnRoute;
  season: Season;
}) {
  const guide = route.returnGuide;
  const initial =
    guide.windows.find((option) => option.preferredSeason === season) ??
    guide.windows[0];

  const [chosenLabel, setChosenLabel] = React.useState(initial.label);
  const plan =
    guide.windows.find((option) => option.label === chosenLabel) ?? initial;
  const seasonalRisk =
    season === 'winter'
      ? route.winterRiskOrPlanB
      : route.summerRiskOrPlanB;
  const seasonalService = seasonAllows(route, season);
  const outsideOptionSeason =
    plan.preferredSeason !== undefined && plan.preferredSeason !== season;

  return (
    <>
      <section className="rft-return-summary">
        <div className="rft-return-intro">
          <div>
            <div className="rft-eyebrow">RETURN WINDOW</div>
            <h3>{guide.location}</h3>
            <p lang="ja">{route.nameJa}</p>
          </div>
          <div className="rft-buffer">
            <span>建议换乘缓冲</span>
            <strong>{guide.bufferMinutes}<small> 分钟</small></strong>
          </div>
        </div>

        {!seasonalService && (
          <Warning title="季节限制">
            {seasonalRisk}
            {route.id === 'tsugaru-stove'
              ? ' 下方普通车窗口可用于夏季返程。'
              : ' 下方列出的季节班次仅供核对运营期。'}
          </Warning>
        )}

        <label className="rft-field">
          <span>选择适用的航向、日期和返程班次</span>
          <select
            value={plan.label}
            onChange={(event) => setChosenLabel(event.currentTarget.value)}
          >
            {guide.windows.map((option) => (
              <option key={option.label} value={option.label}>
                {option.label} · {option.departure}
              </option>
            ))}
          </select>
        </label>

        {outsideOptionSeason && (
          <p className="rft-manual">
            当前选择的是{SEASON_NAMES[plan.preferredSeason ?? season]}班表，请确认实际出行日期属于该运营期。
          </p>
        )}

        <div className="rft-return-window">
          <div>
            <span>建议发车 / 离港</span>
            <strong>{plan.departure}</strong>
          </div>
          <div className="rft-return-arrow" aria-hidden="true">→</div>
          <div>
            <span>计划到达</span>
            <strong>{plan.arrival}</strong>
          </div>
        </div>
        <p className="rft-return-note">{plan.note}</p>
        <Warning>{plan.lastWarning}</Warning>
        <div className="rft-transfer-destination">
          <strong>下一段</strong>
          <span>{guide.transferTo}</span>
        </div>
      </section>

      {(seasonalService ||
        (route.id === 'tsugaru-stove' &&
          season === 'summer' &&
          plan.preferredSeason === 'summer')) && (
        <ReturnCalculator key={plan.label} plan={plan} guide={guide} />
      )}

      <div className="rft-two-column">
        <section className="rft-box">
          <div className="rft-eyebrow">WEATHER</div>
          <h3>{SEASON_NAMES[season]}运行风险</h3>
          <p>{seasonalRisk}</p>
          <h4>班次密度</h4>
          <p>{route.frequencyWarning}</p>
        </section>
        <section className="rft-box">
          <div className="rft-eyebrow">PLAN B</div>
          <h3>停航或停驶后的动线</h3>
          <p>{guide.backup}</p>
          <h4>出发前核对</h4>
          <p>{route.reservationRule}</p>
          <RouteSources route={route} />
        </section>
      </div>
    </>
  );
}

function ReturnPanel({
  locationId,
  onLocationChange,
  season,
  onSeasonChange,
}: {
  locationId: string;
  onLocationChange: (value: string) => void;
  season: Season;
  onSeasonChange: (value: Season) => void;
}) {
  const route =
    RETURN_ROUTES.find((item) => item.id === locationId) ?? RETURN_ROUTES[0];

  return (
    <>
      <div className="rft-section-head">
        <div>
          <div className="rft-eyebrow">LAST CONNECTION · 03</div>
          <h2>离岛末班船 &amp; 换乘防滞留速查器</h2>
          <p>
            先选择所在地，再选择适用班表。建议窗口优先保留一班余量，强风、检修和临时停航公告优先。
          </p>
        </div>
        <SeasonSwitch value={season} onChange={onSeasonChange} />
      </div>

      <div className="rft-locations" role="group" aria-label="当前位置">
        {RETURN_ROUTES.map((item) => (
          <button
            type="button"
            key={item.id}
            aria-pressed={item.id === route?.id}
            onClick={() => onLocationChange(item.id)}
          >
            {item.returnGuide.location}
          </button>
        ))}
      </div>

      {route && (
        <ReturnDetail
          key={`${route.id}-${season}`}
          route={route}
          season={season}
        />
      )}

      <div className="rft-advice">
        <strong>出发前再看一次</strong>
        <p>
          港口步行、买票、托运行李、登船手续和抵达后的换乘是不同环节。建议缓冲用于行程规划，实际乘船资格和停止受理时间以运营方为准。收到撤离或提前返航通知时立即跟随现场指引。
        </p>
      </div>
    </>
  );
}

function RailWorkspace({
  season,
  selectedDay,
  onClose,
  onJumpToDay,
}: RailTimetableModalProps) {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const id = React.useId();
  const closeHandler = React.useRef(onClose);

  const [panel, setPanel] = React.useState<Panel>('routes');
  const [destination, setDestination] =
    React.useState<SunriseDestination>('seto');
  const [returnSeason, setReturnSeason] = React.useState<Season>(season);

  const [locationId, setLocationId] = React.useState(() => {
    const matchingRoute =
      isTripDay(selectedDay)
        ? RETURN_ROUTES.find(
            (route) =>
              seasonAllows(route, season) &&
              linkedDays(route, season).includes(selectedDay),
          )
        : undefined;
    return matchingRoute?.id ?? 'naoshima-miyanoura';
  });

  const panelRefs = React.useRef<Record<Panel, HTMLDivElement | null>>({
    routes: null,
    sunrise: null,
    return: null,
  });

  React.useEffect(() => {
    closeHandler.current = onClose;
  }, [onClose]);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    const previousPadding = document.body.style.paddingRight;
    const scrollbar = Math.max(
      0,
      window.innerWidth - document.documentElement.clientWidth,
    );

    if (scrollbar > 0 && document.documentElement.clientWidth > 0) {
      const existingPadding =
        Number.parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = `${existingPadding + scrollbar}px`;
    }
    document.body.style.overflow = 'hidden';

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }

    closeRef.current?.focus({ preventScroll: true });

    function handleKeyboard(event: KeyboardEvent) {
      if (!dialog || !dialog.open) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeHandler.current();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), summary, [tabindex="0"]',
        ),
      ).filter((element) => {
        if (element.closest('[hidden]')) return false;
        if (element.tabIndex < 0) return false;
        const collapsed = element.closest('details:not([open])');
        if (collapsed && element.tagName !== 'SUMMARY') return false;
        return true;
      });

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      if (
        event.shiftKey &&
        (document.activeElement === first ||
          !dialog.contains(document.activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          !dialog.contains(document.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyboard, true);

    return () => {
      document.removeEventListener('keydown', handleKeyboard, true);
      if (dialog.open && typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPadding;
      if (previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  function activate(next: Panel, resetScroll = false) {
    setPanel(next);
    if (resetScroll) {
      const container = panelRefs.current[next];
      if (container) container.scrollTop = 0;
    }
    document.getElementById(`${id}-tab-${next}`)?.focus({ preventScroll: true });
  }

  function handleTabKey(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let target = index;
    switch (event.key) {
      case 'ArrowRight':
        target = (index + 1) % PANELS.length;
        break;
      case 'ArrowLeft':
        target = (index - 1 + PANELS.length) % PANELS.length;
        break;
      case 'Home':
        target = 0;
        break;
      case 'End':
        target = PANELS.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const next = PANELS[target];
    if (next) activate(next.id);
  }

  const jump = onJumpToDay
    ? (day: number) => {
        if (!isTripDay(day)) return;
        onClose();
        onJumpToDay(day);
      }
    : undefined;

  return (
    <dialog
      ref={dialogRef}
      className="rft"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <style>{STYLES}</style>
      <div className="rft-shell">
        <header className="rft-header">
          <div className="rft-heading">
            <RailMark />
            <div>
              <span className="rft-header-kicker">JAPAN · 60 DAYS</span>
              <h1 id={`${id}-title`}>铁道与渡轮时刻簿</h1>
              <div id={`${id}-description`} className="rft-header-subtitle">
                {SEASON_NAMES[season]}环线
                {isTripDay(selectedDay) ? ` · Day ${selectedDay}` : ''}
                {' · '}日本时间 JST
              </div>
            </div>
          </div>
          <button
            type="button"
            className="rft-close"
            aria-label="关闭铁道与渡轮时刻簿"
            ref={closeRef}
            onClick={onClose}
          >
            <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6 6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </header>

        <nav className="rft-tabs" role="tablist" aria-label="时刻簿视图">
          {PANELS.map((item, index) => (
            <button
              key={item.id}
              type="button"
              id={`${id}-tab-${item.id}`}
              role="tab"
              aria-selected={panel === item.id}
              aria-controls={`${id}-panel-${item.id}`}
              tabIndex={panel === item.id ? 0 : -1}
              onClick={() => activate(item.id)}
              onKeyDown={(event) => handleTabKey(event, index)}
            >
              <span aria-hidden="true">{item.number}</span>
              {item.title}
            </button>
          ))}
        </nav>

        {PANELS.map((item) => (
          <div
            key={item.id}
            ref={(element) => {
              panelRefs.current[item.id] = element;
            }}
            id={`${id}-panel-${item.id}`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${item.id}`}
            hidden={panel !== item.id}
            className="rft-body"
            tabIndex={0}
          >
            {item.id === 'routes' && (
              <RouteBoard
                season={season}
                selectedDay={selectedDay}
                onJump={jump}
                onOpenReturn={(routeId, previewSeason) => {
                  setLocationId(routeId);
                  setReturnSeason(previewSeason);
                  activate('return', true);
                }}
                onOpenSunrise={(value) => {
                  setDestination(value);
                  activate('sunrise', true);
                }}
              />
            )}
            {item.id === 'sunrise' && (
              <SunrisePanel
                destination={destination}
                onDestinationChange={setDestination}
              />
            )}
            {item.id === 'return' && (
              <ReturnPanel
                locationId={locationId}
                onLocationChange={setLocationId}
                season={returnSeason}
                onSeasonChange={setReturnSeason}
              />
            )}
            <div className="rft-end">
              <span>时刻资料核对基准 2026-12-26 · 非实时运行信息</span>
              <button
                type="button"
                className="rft-text-button"
                onClick={() => {
                  const container = panelRefs.current[item.id];
                  if (container) {
                    container.scrollTop = 0;
                    container.focus({ preventScroll: true });
                  }
                }}
              >
                返回顶部 ↑
              </button>
            </div>
          </div>
        ))}

        <footer className="rft-footer">
          <span>出发前核对运营日期、检修及停航公告</span>
          <SourceLink href={JAPAN_RAIL_PASS_URL}>JR Pass 范围</SourceLink>
        </footer>
      </div>
    </dialog>
  );
}

export function RailTimetableModal(props: RailTimetableModalProps) {
  if (!props.open || typeof document === 'undefined') return null;

  return createPortal(
    <RailWorkspace key={props.season} {...props} />,
    document.body,
  );
}

const STYLES = `
.rft {
  --rt-ink: #183944;
  --rt-muted: #526b76;
  --rt-green: #08685f;
  --rt-green-dark: #07534d;
  --rt-pale: #e4f4ef;
  --rt-line: #d6e3e5;
  --rt-paper: #f2f6f6;
  --rt-red: #a92f32;
  --rt-red-bg: #fff1ef;
  --rt-navy: #153b4b;
  --rt-gold: #f5cb87;
  box-sizing: border-box;
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  width: 100%;
  height: 100%;
  height: 100dvh;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 22px;
  border: 0;
  background: rgba(9, 28, 38, .58);
  color: var(--rt-ink);
  color-scheme: light;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
  font-size: 14px;
  line-height: 1.65;
  text-align: left;
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  isolation: isolate;
}
.rft[open] {
  display: flex;
  align-items: center;
  justify-content: center;
}
.rft:not([open]),
.rft [hidden] {
  display: none !important;
}
.rft::backdrop {
  background: transparent;
  backdrop-filter: blur(5px);
}
.rft *,
.rft *::before,
.rft *::after {
  box-sizing: border-box;
  min-width: 0;
}
.rft :where(h1, h2, h3, h4, p, ol, ul, figure) {
  margin: 0;
}
.rft :where(h1, h2, h3, h4, p, span, small, strong, div, a, button, th, td, summary) {
  overflow-wrap: anywhere;
  word-break: normal;
}
.rft button,
.rft input,
.rft select {
  font: inherit;
  color: inherit;
  letter-spacing: normal;
  max-width: 100%;
  margin: 0;
}
.rft button {
  appearance: none;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  cursor: pointer;
  text-transform: none;
  line-height: 1.4;
  white-space: normal;
  transition: background-color .16s ease, color .16s ease, border-color .16s ease;
}
.rft :where(button, a, input, select, summary):focus-visible {
  outline: 3px solid #c67c21;
  outline-offset: 3px;
}
.rft svg {
  display: block;
  flex-shrink: 0;
  max-width: 100%;
}
.rft h1,
.rft h2,
.rft h3,
.rft h4 {
  color: inherit;
  font-family: inherit;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: normal;
}
.rft h2 {
  font-size: clamp(19px, 2.1vw, 25px);
  margin-top: 3px;
}
.rft h3 {
  font-size: 18px;
}
.rft h4 {
  margin: 13px 0 5px;
  font-size: 14px;
}
.rft p {
  font-size: 14px;
  line-height: 1.75;
  color: var(--rt-muted);
}
.rft p + p {
  margin-top: 7px;
}
.rft-shell {
  background: var(--rt-paper);
  border-radius: 24px;
  width: min(1200px, 100%);
  height: min(940px, 100%);
  max-width: 100%;
  max-height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 26px 100px rgba(3, 24, 36, .35);
  border: 1px solid rgba(255, 255, 255, .35);
}
.rft-header {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: 0 0 auto;
  gap: 16px;
  padding: 19px 26px;
  background:
    radial-gradient(ellipse at 88% -110%, rgba(98, 192, 180, .4), transparent 72%),
    linear-gradient(105deg, #153a4b 0%, #174e58 100%);
  color: #ffffff;
}
.rft-heading {
  display: flex;
  align-items: center;
  gap: 15px;
}
.rft-logo {
  width: 53px;
  height: 53px;
}
.rft-header-kicker {
  display: block;
  font-size: 10px;
  letter-spacing: .2em;
  color: #c7e5dd;
  font-weight: 700;
}
.rft-header h1 {
  font-size: 23px;
  margin: 1px 0 2px;
}
.rft-header-subtitle {
  font-size: 12px;
  color: #d1e9e6;
}
.rft .rft-close {
  display: grid;
  place-items: center;
  flex: 0 0 42px;
  width: 42px;
  height: 42px;
  color: #fff;
  border: 1px solid rgba(255,255,255,.34);
  background: rgba(255,255,255,.07);
  border-radius: 13px;
}
.rft .rft-close:hover {
  background: rgba(255,255,255,.2);
}
.rft-tabs {
  flex: 0 0 auto;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  background: #fff;
  border-bottom: 1px solid var(--rt-line);
  padding: 0 22px;
}
.rft-tabs button {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--rt-muted);
  min-height: 54px;
  padding: 11px 6px;
  font-size: 15px;
  font-weight: 600;
}
.rft-tabs button > span {
  color: #798e96;
  font-size: 11px;
  letter-spacing: .06em;
}
.rft-tabs button[aria-selected="true"] {
  color: var(--rt-green);
  background: linear-gradient(0deg, #edf8f5 0%, #fff 100%);
}
.rft-tabs button[aria-selected="true"]::after {
  content: "";
  position: absolute;
  height: 3px;
  border-radius: 3px 3px 0 0;
  background: var(--rt-green);
  bottom: 0;
  left: 12%;
  right: 12%;
}
.rft-tabs button[aria-selected="true"] > span {
  color: var(--rt-green);
}
.rft-tabs button:focus-visible {
  outline-offset: -4px;
}
.rft-body {
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  max-width: 100%;
  padding: 24px;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #a4c2c4 transparent;
  -webkit-overflow-scrolling: touch;
  outline: none;
  scroll-padding: 20px;
}
.rft-body:focus-visible {
  box-shadow: inset 0 0 0 2px #8bbdb4;
}
.rft-footer {
  flex: 0 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  gap: 8px;
  padding: 10px 25px;
  border-top: 1px solid var(--rt-line);
  font-size: 12px;
  color: var(--rt-muted);
}
.rft-footer .rft-source {
  flex-shrink: 0;
}
.rft-section-head,
.rft-compare-title,
.rft-return-intro,
.rft-cabin-top,
.rft-night-top,
.rft-end {
  display: flex;
  gap: 12px;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
}
.rft-section-head {
  margin-bottom: 18px;
}
.rft-section-head > div:first-child {
  flex: 1 1 420px;
}
.rft-section-head p {
  margin-top: 5px;
}
.rft-eyebrow {
  color: var(--rt-green);
  font-size: 11px;
  letter-spacing: .13em;
  font-weight: 750;
  line-height: 1.5;
}
.rft-count {
  color: var(--rt-muted);
  display: flex;
  align-items: baseline;
  gap: 4px;
  line-height: 1.2;
  white-space: nowrap;
}
.rft-count strong {
  font-size: 31px;
  color: var(--rt-green);
  font-weight: 750;
}
.rft-filters,
.rft-box,
.rft-return-summary {
  background: #fff;
  border: 1px solid var(--rt-line);
  border-radius: 18px;
  padding: 20px;
}
.rft-filters {
  margin-bottom: 18px;
  padding: 15px 17px;
}
.rft-filter-line,
.rft-category-group,
.rft-filter-actions,
.rft-card-actions,
.rft-days,
.rft-sources,
.rft-card-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.rft-filter-line {
  justify-content: space-between;
  gap: 12px;
}
.rft-filter-line + .rft-filter-line {
  margin-top: 12px;
}
.rft .rft-filter-chip,
.rft .rft-secondary,
.rft .rft-primary,
.rft-locations button {
  border: 1px solid var(--rt-line);
  border-radius: 11px;
  padding: 8px 12px;
  min-height: 38px;
  background: #fff;
  font-size: 13px;
  font-weight: 600;
  color: var(--rt-muted);
}
.rft .rft-filter-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.rft-filter-chip > span {
  font-size: 11px;
  opacity: .88;
}
.rft .rft-filter-chip[aria-pressed="true"],
.rft .rft-primary,
.rft-locations button[aria-pressed="true"] {
  background: var(--rt-green);
  border-color: var(--rt-green);
  color: #fff;
}
.rft .rft-filter-chip:hover:not([aria-pressed="true"]),
.rft .rft-secondary:hover,
.rft-locations button:hover:not([aria-pressed="true"]) {
  background: var(--rt-pale);
  border-color: #93c8bc;
  color: var(--rt-green-dark);
}
.rft .rft-primary:hover {
  background: var(--rt-green-dark);
}
.rft-segment {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 3px;
  background: #edf3f4;
  padding: 4px;
  border-radius: 12px;
  max-width: 100%;
}
.rft-segment button {
  min-height: 32px;
  padding: 6px 12px;
  border-radius: 9px;
  color: var(--rt-muted);
  font-size: 13px;
  font-weight: 650;
}
.rft-segment button[aria-pressed="true"] {
  color: var(--rt-green-dark);
  background: #fff;
  box-shadow: 0 1px 4px rgba(27, 58, 68, .12);
}
.rft-search {
  flex: 1 1 300px;
  display: flex;
  gap: 10px;
  align-items: center;
  color: var(--rt-muted);
  font-size: 13px;
}
.rft-search > span {
  flex-shrink: 0;
}
.rft-search > div {
  display: flex;
  gap: 9px;
  align-items: center;
  padding: 0 12px;
  border: 1px solid #c7d9de;
  border-radius: 11px;
  flex: 1 1 auto;
  max-width: 420px;
  background: #f9fbfb;
}
.rft-search > div:focus-within {
  outline: 2px solid #4e9d91;
  outline-offset: 1px;
}
.rft-search input {
  appearance: none;
  flex: 1 1 auto;
  background: transparent;
  border: 0;
  width: 100%;
  min-height: 40px;
  outline: none;
  padding: 6px 0;
  font-size: 16px;
  color: var(--rt-ink);
}
.rft-filter-note {
  display: flex;
  flex-wrap: wrap;
  gap: 3px 12px;
  color: var(--rt-muted);
  font-size: 12px;
  margin-top: 10px;
}
.rft-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: stretch;
  gap: 16px;
}
.rft-card {
  --card-color: #08685f;
  --card-tint: #e3f4ef;
  display: flex;
  flex-direction: column;
  gap: 11px;
  border: 1px solid var(--rt-line);
  border-top: 4px solid var(--card-color);
  border-radius: 17px;
  padding: 17px;
  background: #fff;
  box-shadow: 0 3px 9px rgba(31, 61, 70, .035);
}
.rft-card[data-category="ferry"] {
  --card-color: #225c8b;
  --card-tint: #e6f1fb;
}
.rft-card[data-category="sleeper"] {
  --card-color: #80507b;
  --card-tint: #f5eaf4;
}
.rft-card[data-category="shinkansen"] {
  --card-color: #265a75;
  --card-tint: #e5eff4;
}
.rft-card[data-category="local-sparse"] {
  --card-color: #8c581a;
  --card-tint: #fff1d8;
}
.rft-card-current {
  box-shadow: 0 0 0 2px #63ad98, 0 6px 18px rgba(26, 98, 83, .1);
}
.rft-card-meta {
  gap: 7px;
}
.rft-tag,
.rft-current {
  display: inline-flex;
  align-items: center;
  font-size: 12px;
  font-weight: 700;
  background: var(--card-tint, var(--rt-pale));
  color: var(--card-color, var(--rt-green));
  padding: 3px 9px;
  border-radius: 7px;
}
.rft-current {
  margin-left: auto;
  background: #e5f4ed;
  color: #12634e;
}
.rft .rft-tiny {
  font-size: 12px;
  line-height: 1.65;
  color: var(--rt-muted);
}
.rft-card h3 {
  font-size: 18px;
  line-height: 1.4;
}
.rft-ja {
  font-size: 12px;
  color: var(--rt-muted);
  margin-top: -7px;
  line-height: 1.5;
}
.rft-itin {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 11px;
  background: #f1f5f6;
  font-weight: 700;
  font-size: 14px;
}
.rft-itin > span:last-child {
  text-align: right;
}
.rft-route-arrow {
  font-size: 19px;
  line-height: 1;
  color: var(--card-color);
}
.rft-duration {
  font-weight: 650;
  font-size: 13px;
  color: var(--card-color);
  margin-top: -5px;
}
.rft-scenery {
  display: grid;
  grid-template-columns: minmax(105px, 39%) minmax(0, 1fr);
  gap: 12px;
  align-items: center;
}
.rft-map {
  width: 100%;
  height: auto;
}
.rft-map text {
  font-family: inherit;
}
.rft-seat-label {
  font-size: 14px;
  line-height: 1.55;
  color: var(--rt-green-dark);
  font-weight: 750;
  margin-bottom: 4px;
}
.rft-scenery p {
  font-size: 13px;
  line-height: 1.7;
}
.rft-frequency {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding-top: 9px;
  border-top: 1px dashed #d6e3e5;
  font-size: 13px;
  line-height: 1.7;
  color: var(--rt-muted);
}
.rft-frequency strong {
  color: var(--rt-ink);
  flex-shrink: 0;
}
.rft-warning {
  border: 1px solid #f2d0ca;
  background: var(--rt-red-bg);
  border-radius: 12px;
  color: #8b302c;
  font-size: 13px;
  line-height: 1.7;
  padding: 11px 13px;
}
.rft-warning-title {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--rt-red);
  font-size: 13px;
  font-weight: 750;
  margin-bottom: 3px;
}
.rft-details {
  border-top: 1px solid #e3ebed;
}
.rft-details summary {
  cursor: pointer;
  color: var(--rt-green);
  padding: 10px 0 1px;
  font-weight: 650;
  font-size: 13px;
}
.rft-details summary::marker {
  color: var(--rt-green);
}
.rft-details-body {
  padding-bottom: 6px;
}
.rft-details-body p {
  font-size: 13px;
}
.rft-card-bottom {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.rft-days {
  gap: 6px;
}
.rft-day-caption {
  color: var(--rt-muted);
  font-size: 12px;
}
.rft .rft-day {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  background: #eaf4f1;
  color: var(--rt-green);
  padding: 6px 9px;
  min-height: 32px;
  font-size: 12px;
  font-weight: 700;
  border: 1px solid #c8e4dc;
  border-radius: 20px;
}
.rft button.rft-day:hover,
.rft .rft-day[aria-current="date"] {
  background: var(--rt-green);
  border-color: var(--rt-green);
  color: #fff;
}
.rft .rft-day-static {
  cursor: default;
}
.rft-card-actions {
  gap: 8px;
  justify-content: space-between;
  padding-top: 8px;
  border-top: 1px solid #e7eeee;
}
.rft .rft-source,
.rft .rft-text-button {
  display: inline-block;
  color: var(--rt-green);
  font-size: 13px;
  line-height: 1.6;
  font-weight: 650;
  text-decoration: none;
}
.rft .rft-source {
  text-decoration: underline;
  text-decoration-color: #b7d4ce;
  text-underline-offset: 3px;
}
.rft .rft-source:hover,
.rft .rft-text-button:hover {
  color: #00463f;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.rft-sources {
  margin-top: 13px;
  gap: 7px 15px;
}
.rft-empty {
  display: grid;
  justify-items: center;
  gap: 12px;
  text-align: center;
  border: 1px dashed #aac8c8;
  background: #fff;
  border-radius: 18px;
  padding: 50px 20px;
}
.rft-empty strong {
  font-size: 18px;
}
.rft-end {
  color: var(--rt-muted);
  font-size: 12px;
  padding: 20px 2px 0;
}
.rft-night {
  background:
    radial-gradient(ellipse at 83% 10%, rgba(207, 133, 99, .27), transparent 54%),
    linear-gradient(115deg, #202f48, #3a425f);
  color: white;
  border-radius: 19px;
  padding: 22px 25px;
  margin-bottom: 18px;
}
.rft-night-top > div:first-child > span {
  font-size: 10px;
  color: var(--rt-gold);
  font-weight: 750;
  letter-spacing: .16em;
}
.rft-night-top h3 {
  margin-top: 3px;
}
.rft-night .rft-segment {
  background: rgba(255,255,255,.12);
}
.rft-night .rft-segment button {
  color: #f1f3fc;
}
.rft-night .rft-segment button[aria-pressed="true"] {
  background: #fae2bb;
  color: #42324a;
}
.rft-night-track {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(20px, .6fr) minmax(0, 1fr) minmax(20px, .6fr) minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  margin: 23px 0 17px;
}
.rft-night-track > div {
  display: flex;
  flex-direction: column;
  text-align: center;
}
.rft-night-track strong {
  font-size: clamp(23px, 3.4vw, 36px);
  line-height: 1.3;
  color: #fff0d6;
}
.rft-night-track small {
  color: #d4dced;
  font-size: 12px;
}
.rft-track-line {
  position: relative;
  height: 2px;
  background: linear-gradient(90deg, #b69b85, #f8daa4);
}
.rft-track-line::before,
.rft-track-line::after {
  content: "";
  position: absolute;
  width: 7px;
  height: 7px;
  top: -2.5px;
  background: #f8daa4;
  border-radius: 50%;
}
.rft-track-line::before {
  left: 0;
}
.rft-track-line::after {
  right: 0;
}
.rft-night p {
  color: #e2e7f4;
  font-size: 13px;
}
.rft-compare,
.rft-return-summary,
.rft-calc {
  margin-bottom: 18px;
}
.rft-compare-title {
  margin-bottom: 14px;
}
.rft-compare-title p,
.rft-box > h3 + p {
  margin-top: 5px;
}
.rft-fare-table {
  width: 100%;
  max-width: 100%;
  table-layout: fixed;
  border-spacing: 0;
  border-collapse: separate;
  border: 1px solid var(--rt-line);
  border-radius: 13px;
  background: #fff;
  overflow: hidden;
  font-size: 14px;
}
.rft-fare-table caption {
  caption-side: bottom;
  padding: 9px 2px 0;
  text-align: left;
  font-size: 12px;
  color: var(--rt-muted);
}
.rft-fare-table .rft-row-label {
  width: 17%;
}
.rft-fare-table th,
.rft-fare-table td {
  padding: 10px 5px;
  text-align: center;
  border-right: 1px solid #e0eaeb;
  border-bottom: 1px solid #e0eaeb;
  vertical-align: middle;
  font-weight: 500;
  line-height: 1.45;
}
.rft-fare-table tr > :last-child {
  border-right: 0;
}
.rft-fare-table tbody tr:last-child > * {
  border-bottom: 0;
}
.rft-fare-table th {
  font-weight: 650;
  background: #f0f5f6;
  color: #385968;
}
.rft-fare-table thead th {
  padding: 5px 3px;
}
.rft-fare-table thead button {
  width: 100%;
  min-height: 46px;
  padding: 4px 2px;
  color: var(--rt-green);
  font-size: inherit;
  font-weight: 750;
  background: transparent;
  border-radius: 8px;
}
.rft-fare-table thead button[aria-pressed="true"] {
  color: #fff;
  background: var(--rt-green);
}
.rft-fare-table .rft-highlight-col {
  background: #e8f6f1;
}
.rft-fare-table .rft-price-row td {
  font-size: 15px;
  color: var(--rt-green-dark);
  font-weight: 750;
}
.rft-table-note {
  margin: 10px 0 14px;
}
.rft-cabin {
  padding: 17px;
  border: 1px solid #c5e5db;
  border-radius: 14px;
  background: #f1faf6;
}
.rft-cabin-top {
  margin-bottom: 4px;
}
.rft-cabin-top h3 {
  color: var(--rt-green-dark);
}
.rft-cabin-top span {
  color: var(--rt-muted);
  font-size: 13px;
}
.rft-cabin-price {
  display: flex;
  flex-direction: column;
  text-align: right;
}
.rft-cabin-price strong {
  font-size: 23px;
  color: var(--rt-green-dark);
  line-height: 1.25;
}
.rft-cabin-price small {
  color: var(--rt-muted);
  font-size: 12px;
}
.rft-cabin-columns,
.rft-two-column {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}
.rft-two-column {
  align-items: start;
  margin-bottom: 18px;
}
.rft-cabin-columns p {
  font-size: 13px;
}
.rft-box > .rft-eyebrow + h3 {
  margin: 4px 0 8px;
}
.rft-field {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
  width: 100%;
  color: var(--rt-ink);
  font-size: 13px;
  font-weight: 650;
}
.rft-field input,
.rft-field select {
  display: block;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  background: #f9fbfc;
  color: var(--rt-ink);
  border: 1px solid #c3d7db;
  border-radius: 10px;
  padding: 9px 11px;
  min-height: 44px;
  font-weight: 500;
  font-size: 16px;
  line-height: 1.4;
}
.rft-field select {
  text-overflow: ellipsis;
  padding-right: 24px;
}
.rft-field input:focus-visible,
.rft-field select:focus-visible {
  outline: 2px solid #438e83;
  outline-offset: 1px;
}
.rft-field input[aria-invalid="true"] {
  border-color: var(--rt-red);
}
.rft-calendar .rft-field {
  margin: 16px 0;
}
.rft-calendar-result {
  display: grid;
  gap: 12px;
}
.rft-calendar-result > div {
  display: grid;
  gap: 3px;
  padding: 15px;
  border-radius: 13px;
  background: #eaf5f2;
}
.rft-calendar-result > div + div {
  background: #f0f3f8;
}
.rft-calendar-result span,
.rft-calendar-result small {
  font-size: 12px;
  color: var(--rt-muted);
}
.rft-calendar-result strong {
  font-size: 20px;
}
.rft-calendar-result b {
  color: var(--rt-green);
  font-size: 23px;
  line-height: 1.2;
}
.rft-timeline {
  list-style: none;
  padding: 2px 0 0 18px;
  margin-top: 13px;
}
.rft-timeline li {
  position: relative;
  padding: 0 0 17px 19px;
  border-left: 2px solid #d1e8e2;
}
.rft-timeline li:last-child {
  padding-bottom: 0;
  border-color: transparent;
}
.rft-timeline li::before {
  content: "";
  position: absolute;
  left: -7px;
  top: 5px;
  width: 12px;
  height: 12px;
  background: var(--rt-green);
  border: 3px solid #c5e4dc;
  border-radius: 50%;
}
.rft-timeline li strong {
  font-size: 14px;
  color: var(--rt-green-dark);
}
.rft-timeline p {
  margin-top: 4px;
  font-size: 13px;
}
.rft-locations {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
  margin-bottom: 18px;
}
.rft-locations button {
  min-height: 47px;
  padding: 9px;
}
.rft-return-summary {
  border-top: 4px solid var(--rt-green);
}
.rft-return-intro {
  margin-bottom: 15px;
}
.rft-return-intro h3 {
  font-size: 22px;
}
.rft-buffer {
  text-align: right;
}
.rft-buffer > span {
  display: block;
  color: var(--rt-muted);
  font-size: 12px;
}
.rft-buffer strong {
  color: var(--rt-green);
  font-size: 31px;
  line-height: 1.2;
}
.rft-buffer small {
  font-size: 14px;
}
.rft-return-summary .rft-field {
  margin: 13px 0;
}
.rft-return-window {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 36px minmax(0, 1fr);
  gap: 10px;
  text-align: center;
  align-items: center;
  background: #e7f5f1;
  border-radius: 14px;
  padding: 16px;
  margin: 14px 0;
}
.rft-return-window > div {
  display: flex;
  flex-direction: column;
}
.rft-return-window span {
  color: var(--rt-muted);
  font-size: 13px;
}
.rft-return-window strong {
  color: var(--rt-green-dark);
  font-size: clamp(28px, 4vw, 40px);
  line-height: 1.3;
}
.rft-return-arrow {
  font-size: 30px;
  color: #427b70;
}
.rft .rft-return-note {
  margin: 0 0 13px;
  color: var(--rt-ink);
}
.rft-transfer-destination {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 13px;
  margin-top: 13px;
  color: var(--rt-muted);
}
.rft-transfer-destination strong {
  color: var(--rt-green-dark);
}
.rft-fields {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin: 17px 0;
}
.rft-fields .rft-field {
  justify-content: flex-end;
}
.rft-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.rft-metric {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 15px;
  background: #edf3f5;
  border-radius: 13px;
  text-align: center;
}
.rft-metric-main {
  background: var(--rt-navy);
  color: #fff;
}
.rft-metric span,
.rft-metric small {
  font-size: 12px;
}
.rft-metric strong {
  font-size: clamp(23px, 3vw, 30px);
  line-height: 1.3;
  color: var(--rt-green-dark);
}
.rft-metric small {
  color: var(--rt-muted);
}
.rft-metric-main strong {
  color: var(--rt-gold);
}
.rft-metric-main small {
  color: #cce1e6;
}
.rft-gap {
  margin-top: 14px;
  border: 1px solid;
  padding: 13px 15px;
  border-radius: 12px;
}
.rft-gap strong {
  display: block;
  font-size: 15px;
}
.rft-gap p {
  color: inherit;
  margin-top: 3px;
  font-size: 13px;
}
.rft-gap-ok {
  color: #115c49;
  border-color: #bbdece;
  background: #e9f7ef;
}
.rft-gap-danger {
  color: #97302d;
  border-color: #edc8c1;
  background: #fff0ee;
}
.rft-calc-result > p {
  margin-top: 11px;
}
.rft .rft-error {
  color: var(--rt-red);
  margin-bottom: 10px;
  font-weight: 650;
}
.rft .rft-manual {
  color: #815018;
  background: #fff5df;
  border: 1px solid #f1d9a9;
  padding: 9px 12px;
  border-radius: 10px;
  font-size: 13px;
  margin: 10px 0 14px;
}
.rft-advice {
  background: #e6eff2;
  border-radius: 14px;
  padding: 16px;
}
.rft-advice p {
  margin-top: 4px;
  font-size: 13px;
}
@media (max-width: 1080px) {
  .rft-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .rft-locations {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 800px) {
  .rft {
    padding: 12px;
  }
  .rft-body {
    padding: 17px;
  }
  .rft-two-column {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
  .rft-fields {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .rft-card {
    padding: 14px;
  }
  .rft-scenery {
    gap: 9px;
    grid-template-columns: minmax(94px, 37%) minmax(0, 1fr);
  }
  .rft-search {
    flex-wrap: wrap;
    gap: 5px;
  }
  .rft-search > div {
    flex-basis: 100%;
    max-width: none;
  }
}
@media (max-width: 690px) {
  .rft {
    padding: 0;
    background: var(--rt-paper);
  }
  .rft-shell {
    width: 100%;
    height: 100%;
    max-height: 100%;
    border: 0;
    border-radius: 0;
  }
  .rft-header {
    padding: max(13px, env(safe-area-inset-top)) 15px 13px;
    gap: 9px;
  }
  .rft-heading {
    gap: 10px;
  }
  .rft-logo {
    width: 43px;
    height: 43px;
  }
  .rft-header h1 {
    font-size: 19px;
  }
  .rft-header-kicker {
    font-size: 9px;
  }
  .rft-header-subtitle {
    font-size: 11px;
  }
  .rft .rft-close {
    flex-basis: 39px;
    width: 39px;
    height: 39px;
  }
  .rft-tabs {
    padding: 0 5px;
  }
  .rft-tabs button {
    gap: 4px;
    font-size: 13px;
    padding: 10px 3px;
    min-height: 48px;
  }
  .rft-tabs button > span {
    font-size: 10px;
  }
  .rft-body {
    padding: 16px 13px;
  }
  .rft-section-head {
    gap: 10px;
    margin-bottom: 14px;
  }
  .rft-section-head > div:first-child {
    flex-basis: 100%;
  }
  .rft-section-head p {
    font-size: 13px;
  }
  .rft-count strong {
    font-size: 22px;
  }
  .rft-filters {
    padding: 12px;
    border-radius: 15px;
    margin-bottom: 14px;
  }
  .rft-category-group {
    display: grid;
    width: 100%;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }
  .rft .rft-filter-chip {
    gap: 4px;
    font-size: 12px;
    padding: 8px 5px;
    min-height: 39px;
  }
  .rft-filter-chip > span {
    font-size: 10px;
  }
  .rft-filter-line {
    gap: 10px;
  }
  .rft-filter-line > .rft-segment {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    width: 100%;
  }
  .rft-segment button {
    font-size: 13px;
    min-height: 35px;
    padding: 6px 9px;
  }
  .rft-filter-actions {
    width: 100%;
    justify-content: flex-end;
  }
  .rft-filter-actions .rft-filter-chip {
    padding-inline: 12px;
  }
  .rft-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
  .rft-card {
    padding: 15px;
    gap: 11px;
  }
  .rft-card h3 {
    font-size: 18px;
  }
  .rft-scenery {
    grid-template-columns: minmax(105px, 39%) minmax(0, 1fr);
    gap: 10px;
  }
  .rft-scenery p {
    font-size: 13px;
  }
  .rft .rft-day {
    min-height: 36px;
  }
  .rft-footer {
    padding: 9px 13px max(9px, env(safe-area-inset-bottom));
    font-size: 11px;
    line-height: 1.5;
  }
  .rft-footer .rft-source {
    font-size: 11px;
  }
  .rft-box,
  .rft-return-summary {
    padding: 14px;
    border-radius: 15px;
  }
  .rft-night {
    padding: 17px 14px;
    border-radius: 16px;
    margin-bottom: 14px;
  }
  .rft-night-top .rft-segment {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .rft-night-track {
    gap: 6px;
    grid-template-columns: minmax(0, 1fr) minmax(12px, .35fr) minmax(0, 1fr) minmax(12px, .35fr) minmax(0, 1fr);
    margin: 19px 0 15px;
  }
  .rft-night-track strong {
    font-size: 23px;
  }
  .rft-night-track small {
    font-size: 11px;
  }
  .rft-compare-title {
    gap: 8px;
  }
  .rft-fare-table {
    font-size: 12px;
    border-radius: 10px;
  }
  .rft-fare-table .rft-row-label {
    width: 17%;
  }
  .rft-fare-table th,
  .rft-fare-table td {
    padding: 9px 2px;
    line-height: 1.5;
  }
  .rft-fare-table thead th {
    padding: 4px 1px;
  }
  .rft-fare-table thead button {
    min-height: 44px;
    font-size: 11px;
    padding: 4px 1px;
    border-radius: 6px;
  }
  .rft-fare-table .rft-price-row td {
    font-size: 12px;
  }
  .rft-cabin {
    padding: 13px;
  }
  .rft-cabin-price strong {
    font-size: 20px;
  }
  .rft-cabin-columns {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }
  .rft-compare,
  .rft-return-summary,
  .rft-calc,
  .rft-two-column {
    margin-bottom: 14px;
  }
  .rft-locations {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
    margin-bottom: 14px;
  }
  .rft-locations button {
    min-height: 45px;
    padding: 8px 6px;
    font-size: 13px;
  }
  .rft-return-intro h3 {
    font-size: 20px;
  }
  .rft-return-intro p {
    font-size: 12px;
  }
  .rft-buffer {
    text-align: left;
  }
  .rft-buffer strong {
    font-size: 26px;
  }
  .rft-return-window {
    grid-template-columns: minmax(0, 1fr) 22px minmax(0, 1fr);
    gap: 6px;
    padding: 13px 8px;
  }
  .rft-return-window span {
    font-size: 12px;
  }
  .rft-return-window strong {
    font-size: 28px;
  }
  .rft-return-arrow {
    font-size: 24px;
  }
  .rft-fields {
    gap: 12px 9px;
  }
  .rft-field > span {
    font-size: 12px;
  }
  .rft-field input,
  .rft-field select {
    padding-inline: 8px;
  }
  .rft-field select {
    font-size: 14px;
    padding-right: 22px;
  }
  .rft-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
  }
  .rft-metric {
    padding: 12px 6px;
  }
  .rft-metric-main {
    grid-column: 1 / -1;
  }
  .rft-metric-main strong {
    font-size: 30px;
  }
  .rft-metric span,
  .rft-metric small {
    font-size: 11px;
  }
  .rft-timeline {
    padding-left: 9px;
  }
  .rft-timeline li {
    padding-left: 15px;
  }
}
@media (max-width: 350px) {
  .rft-body {
    padding-inline: 9px;
  }
  .rft-header {
    padding-inline: 11px;
  }
  .rft-logo,
  .rft-tabs button > span {
    display: none;
  }
  .rft-card {
    padding: 12px;
  }
  .rft-box,
  .rft-return-summary {
    padding: 11px;
  }
  .rft-scenery {
    grid-template-columns: minmax(0, 1fr);
  }
  .rft-map {
    max-width: 180px;
    margin-inline: auto;
  }
  .rft-fare-table,
  .rft-fare-table .rft-price-row td {
    font-size: 11px;
  }
  .rft-fare-table thead button {
    font-size: 10px;
  }
  .rft-fields {
    grid-template-columns: minmax(0, 1fr);
  }
  .rft-category-group {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-height: 520px) {
  .rft {
    padding: 0;
  }
  .rft-shell {
    height: 100%;
    border-radius: 0;
  }
  .rft-header {
    padding-block: 8px;
  }
  .rft-header-kicker,
  .rft-logo {
    display: none;
  }
  .rft-header h1 {
    font-size: 17px;
  }
  .rft-tabs button {
    min-height: 40px;
    padding-block: 8px;
  }
  .rft-footer {
    padding-block: 6px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .rft *,
  .rft *::before,
  .rft *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
