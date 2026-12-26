import * as React from 'react';
import { isAndroidNativeApp, saveAndroidFile } from '@/utils/nativeBridge';
import { hasSoyaRoute, SOYA } from '@/data/soya-route';
import { SoyaGuide } from './SoyaGuide';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { EditorialFrameCorner, WaveSeigaihaDivider } from '@/assets/svg/JapanArtDecor';
import { KippuTicketCard } from '@/components/animations';
import { SeichiMap } from '@/components/map';
import { StationStampSvg } from '@/components/stamps';
import {
  ALL_POIS,
  POI_MAP,
  RESOLVED_WORKS_CATALOG,
  findStampEntryForPoi,
  resolveCanonicalPoiId,
} from '@/data/pois/index';
import { SUMMER_DAYS } from '@/data/summer/index';
import { WINTER_DAYS } from '@/data/winter/index';
import { useTravelStore } from '@/store/useTravelStore';
import { STAMP_DESIGN_CATALOG } from '@/types/stamps';
import type { SharePayload, TravelStoreState } from '@/types/store';
import { resolveThemeVariant } from '@/types/theme';
import { REGION_META, REGION_ORDER } from '@/types/travel';
import type {
  DayPlan,
  DaySpotItem,
  HotelStay,
  Season,
  Spot,
  SpotCategory,
  TransportMode,
} from '@/types/travel';
import { downloadIcsFile } from '@/utils/ics';
import {
  FIRST_TRIP_DATE, LAST_TRIP_DATE, SAMPLE_START_DATES,
  isTripStartDate, nextTripStartDate, tripDateAt, tripDateLabel, tripRangeLabel, tripWeekday,
} from '@/utils/tripDates';
import { downloadKmlFile } from '@/utils/kml';
import {
  buildShareUrl,
  decodeSharePayload,
  generateShareQrWithFallback,
} from '@/utils/share';
import {
  calculateRouteDistanceKm,
  optimizeMultiDayRoute,
  optimizeRouteTsp,
} from '@/utils/tsp';

export interface ItineraryStudioViewProps {
  onOpenStampModal: (spot: Spot) => void;
  onOpenOutFrameModal?: (spot: Spot) => void;
}

type StudioPanel = 'tsp' | 'library' | 'sync' | 'reset' | null;
type MobilePane = 'schedule' | 'map';

const CATEGORY_NAMES: Record<SpotCategory, string> = {
  pilgrimage: '原作巡礼',
  nature: '山海自然',
  sweets: '甜品美食',
  'ferris-wheel': '摩天轮',
  'night-view': '城市夜景',
  'private-onsen': '私汤温泉',
  transit: '铁道交通',
  suzuran: '铃兰',
};

const MODE_NAMES: Record<TransportMode, string> = {
  shinkansen: '新干线',
  'limited-express': '特急列车',
  'local-rail': '普通列车',
  'scenic-rail': '观光列车',
  'sleeper-train': '寝台列车',
  ferry: '渡轮',
  tram: '路面电车',
  bus: '巴士',
  taxi: '出租车',
  walk: '步行',
  ropeway: '缆车',
};

const BATH_NAMES: Record<NonNullable<HotelStay['privateBathType']>, string> = {
  'in-room-rotenburo': '客房露天风吕',
  'reservable-kashikiri': '预约包场私汤',
  both: '客房露天风吕与预约私汤',
};

const CATEGORY_FRAMING: Record<SpotCategory, string> = {
  pilgrimage: '先对照原作中的建筑边线与道路消失点，在公共步道上调整站位，再用接近人眼视角的焦段构图。',
  nature: '在开放步道或指定展望处取景，让近处植被与远景形成前后层次，避开护栏外侧。',
  sweets: '在店内允许拍照的座位利用窗边侧光，避开其他客人的面部与桌面。',
  'ferris-wheel': '从开放广场退到能完整收进轮缘的位置，保留地平线与一段街景作为尺度参照。',
  'night-view': '在开放展望区域寻找没有玻璃反光的角度，先拍蓝调时刻，再等待城市灯火亮起。',
  'private-onsen': '从允许摄影的公共外观或自用客房取景。浴场内遵守馆方摄影规定。',
  transit: '在安全线以内、不会遮挡乘客通行的位置取景，利用站台边缘和轨道方向引导视线。',
  suzuran: '以现场开放步道为起点，对照章节中的地标和天际线，保留海风与天空的留白。',
};

const ICON_PATHS = {
  undo: 'M9 5L3 11 9 17M3 11H14A6 6 0 0 1 20 17V19',
  redo: 'M15 5L21 11 15 17M21 11H10A6 6 0 0 0 4 17V19',
  route: 'M5 19C-1 13 13 13 10 8S7 3 5 5M17 19C24 13 19 8 16 10S15 15 18 15M3 19A2 2 0 1 0 7 19 2 2 0 1 0 3 19M15 5A2 2 0 1 0 19 5 2 2 0 1 0 15 5',
  add: 'M12 4V20M4 12H20',
  download: 'M12 3V16M6 10L12 16 18 10M4 16V21H20V16',
  sync: 'M3 10A9 9 0 0 1 19 6L21 9M21 3V9H15M21 14A9 9 0 0 1 5 18L3 15M3 21V15H9',
  reset: 'M4 11A8 8 0 1 1 6 18M4 4V11H11M12 8V12L16 14',
  close: 'M5 5L19 19M19 5L5 19',
  arrow: 'M4 12H20M14 6L20 12 14 18',
  map: 'M3 5L9 3 15 6 21 4V19L15 21 9 18 3 20ZM9 3V18M15 6V21',
  list: 'M9 5H21M9 12H21M9 19H21M3 5H5M3 12H5M3 19H5',
  copy: 'M9 8H20V21H9ZM5 16H3V3H15V5',
  pin: 'M12 22C9 18 4 13 4 9A8 8 0 1 1 20 9C20 13 15 18 12 22ZM9 9A3 3 0 1 0 15 9 3 3 0 1 0 9 9',
  stamp: 'M4 19H20V22H4ZM5 16V14Q5 12 9 11L8 6A4 4 0 1 1 16 6L15 11Q19 12 19 14V16Z',
  hotel: 'M3 20V5M21 20V11Q21 9 18 9H12V15M3 15H21M3 18H21M5 9A3 3 0 1 0 11 9 3 3 0 1 0 5 9',
  bag: 'M5 7H19Q21 7 21 9V19H3V9Q3 7 5 7ZM8 7V3H16V7M7 7V19M17 7V19M6 19V22M18 19V22',
  weather: 'M3 13C3 8 7 4 12 4S21 8 21 13Q18 10 15 13Q12 10 9 13Q6 10 3 13ZM12 2V4M12 12V19Q12 23 8 20',
  edit: 'M4 16L16 4 20 8 8 20 3 21ZM13 7L17 11',
  trash: 'M4 6H20M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17',
  search: 'M3 10A7 7 0 1 0 17 10 7 7 0 1 0 3 10M15 15L21 21',
  clock: 'M3 12A9 9 0 1 0 21 12 9 9 0 1 0 3 12M12 6V12L16 15',
  check: 'M4 12L10 18 21 6',
  train: 'M5 17V6Q5 3 9 3H15Q19 3 19 6V17Q19 19 17 19H7Q5 19 5 17ZM5 12H19M12 3V12M8 15H9M15 15H16M8 19L5 22M16 19L19 22',
} as const;

type IconName = keyof typeof ICON_PATHS;

function Icon({ name }: { name: IconName }) {
  return (
    <svg className="jt-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

function dayNumber(day: number) {
  return String(day).padStart(2, '0');
}

function money(value: number) {
  return `¥${Math.round(value).toLocaleString('ja-JP')}`;
}

function km(value: number) {
  return `${value.toLocaleString('zh-CN', { maximumFractionDigits: 2 })} km`;
}

function messageOf(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function nameOf(id: string) {
  return POI_MAP[id]?.nameZh ?? id;
}

function reducedBehavior(reduced: boolean): ScrollBehavior {
  return reduced || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';
}

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // 浏览器拒绝异步剪贴板时使用当前对话框内的文本选区。
    }
  }

  const active = document.activeElement;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.readOnly = true;
  textarea.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
  const host = active?.closest('dialog') ?? document.body;
  host.appendChild(textarea);

  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    if (!document.execCommand('copy')) throw new Error('请选中文字后复制。');
  } finally {
    textarea.remove();
    if (active instanceof HTMLElement && active.isConnected) active.focus({ preventScroll: true });
  }
}

function saveJson(text: string, season: Season) {
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
  const filename = `seichi-${season}-${new Date().toISOString().slice(0, 10)}.json`;
  if (isAndroidNativeApp()) return saveAndroidFile(filename, blob);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  const host = document.querySelector('dialog[open]') ?? document.body;
  host.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function WorkBadges({ spot }: { spot: Spot }) {
  if (!spot.works.length) return null;

  return (
    <span className="jt-badges">
      {spot.works.map((work) => (
        <span key={work.workId} title={work.titleJa ?? work.titleZh}>
          <i>{work.tier}</i>{work.titleZh}
        </span>
      ))}
    </span>
  );
}

function SectionHeading({
  icon,
  children,
  aside,
}: {
  icon: IconName;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <div className="jt-section-heading">
      <h3><Icon name={icon} />{children}</h3>
      {aside}
    </div>
  );
}

function StudioDialog({
  title,
  kicker,
  onClose,
  children,
  drawer = false,
  large = false,
}: {
  title: string;
  kicker: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  drawer?: boolean;
  large?: boolean;
}) {
  const ref = React.useRef<HTMLDialogElement>(null);
  const titleId = React.useId();

  React.useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const previous = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }

    return () => {
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={`jt-dialog${drawer ? ' jt-drawer' : ''}${large ? ' jt-dialog-large' : ''}`}
      aria-labelledby={titleId}
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && typeof ref.current?.showModal !== 'function') {
          event.preventDefault();
          onClose();
        }
      }}
    >
      <div className="jt-dialog-body">
        {drawer && <div className="jt-sheet-grip" aria-hidden="true" />}
        <header className="jt-dialog-head">
          <div>
            <div className="jt-eyebrow">{kicker}</div>
            <h2 id={titleId}>{title}</h2>
          </div>
          <button type="button" className="jt-btn jt-square" aria-label="关闭" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        <div className="jt-dialog-scroll">{children}</div>
      </div>
    </dialog>
  );
}

function DayRibbon({
  days,
  activeDay,
  season,
  onSelect,
  reducedMotion,
}: {
  days: DayPlan[];
  activeDay: number;
  season: Season;
  onSelect: (day: number) => void;
  reducedMotion: boolean;
}) {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const activeIndex = days.findIndex((day) => day.day === activeDay);

  React.useEffect(() => {
    const track = trackRef.current;
    const current = track?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!track || !current) return;

    const trackRect = track.getBoundingClientRect();
    const currentRect = current.getBoundingClientRect();
    if (currentRect.left < trackRect.left + 5 || currentRect.right > trackRect.right - 5) {
      const left = track.scrollLeft + currentRect.left - trackRect.left -
        (track.clientWidth - currentRect.width) / 2;
      if (typeof track.scrollTo === 'function') {
        track.scrollTo({ left: Math.max(0, left), behavior: reducedBehavior(reducedMotion) });
      } else {
        track.scrollLeft = Math.max(0, left);
      }
    }
  }, [activeDay, season, reducedMotion]);

  const selectIndex = (index: number, focus = false) => {
    const target = days[index];
    if (!target) return;
    onSelect(target.day);
    if (focus) {
      trackRef.current?.querySelector<HTMLButtonElement>(`[data-day="${target.day}"]`)?.focus({ preventScroll: true });
    }
  };

  return (
    <nav className="jt-ribbon" aria-label="快速切换旅行日">
      <button
        type="button"
        className="jt-btn jt-arrow-btn jt-prev"
        disabled={activeIndex <= 0}
        onClick={() => selectIndex(activeIndex - 1)}
        aria-label="前一天"
      >
        <Icon name="arrow" />
      </button>
      <div className="jt-day-track" ref={trackRef}>
        {days.map((day, index) => {
          const region = REGION_META[day.region];

          return (
            <button
              key={day.day}
              type="button"
              className="jt-day-chip"
              data-day={day.day}
              aria-current={day.day === activeDay ? 'step' : undefined}
              aria-label={`Day ${dayNumber(day.day)}，${day.dateLabel}，${day.baseCity}`}
              title={`${day.dateLabel} · ${day.title}`}
              onClick={() => onSelect(day.day)}
              onKeyDown={(event) => {
                const destination = event.key === 'ArrowLeft' ? index - 1 :
                  event.key === 'ArrowRight' ? index + 1 :
                    event.key === 'Home' ? 0 :
                      event.key === 'End' ? days.length - 1 : null;
                if (destination !== null) {
                  event.preventDefault();
                  selectIndex(destination, true);
                }
              }}
            >
              <span>
                <i style={{ backgroundColor: season === 'winter' ? region.winterColor : region.summerColor }} />
                Day {dayNumber(day.day)}
              </span>
              {day.dateISO && (
                <time dateTime={day.dateISO}>
                  {day.dateISO.slice(5).replace('-', '/')} {tripWeekday(day.dateISO)}
                </time>
              )}
              <small>{day.baseCity}</small>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className="jt-btn jt-arrow-btn"
        disabled={activeIndex < 0 || activeIndex >= days.length - 1}
        onClick={() => selectIndex(activeIndex + 1)}
        aria-label="后一天"
      >
        <Icon name="arrow" />
      </button>
    </nav>
  );
}

type RouteRow = {
  day: number;
  before: string[];
  after: string[];
  beforeKm: number;
  afterKm: number;
  changed: boolean;
};

type RoutePreview = {
  rows: RouteRow[];
  totalOriginalKm: number;
  totalOptimizedKm: number;
  savedKm: number;
  estimatedSavedMinutes: number;
};

function getRoutePreview(
  days: DayPlan[],
  multi: boolean,
  keepStart: boolean,
  keepEnd: boolean,
): RoutePreview {
  const input = days.map((day) => ({
    day: day.day,
    poiIds: day.spots.map((spot) => spot.poiId),
  }));

  const first = input[0];
  if (!first) throw new Error('请选择计算范围。');

  for (const entry of input) {
    if (entry.poiIds.some((id) => !POI_MAP[id])) {
      throw new Error(`Day ${dayNumber(entry.day)} 含有无法识别的景点，请先核对该日行程。`);
    }
  }

  let result: ReturnType<typeof optimizeMultiDayRoute>;

  if (multi) {
    result = optimizeMultiDayRoute(
      input.map((entry) => ({ day: entry.day, poiIds: [...entry.poiIds] })),
      POI_MAP,
    );
  } else {
    const route = optimizeRouteTsp([...first.poiIds], POI_MAP, { keepStart, keepEnd });
    result = {
      updates: [{ day: first.day, orderedPoiIds: route.optimizedOrder }],
      totalOriginalKm: route.originalDistanceKm,
      totalOptimizedKm: route.optimizedDistanceKm,
      savedKm: route.savedDistanceKm,
      estimatedSavedMinutes: route.estimatedSavedMinutes,
    };
  }

  const rows = input.map((entry): RouteRow => {
    const after = result.updates.find((update) => update.day === entry.day)?.orderedPoiIds ?? entry.poiIds;
    const a = [...entry.poiIds].sort();
    const b = [...after].sort();

    if (a.length !== b.length || a.some((id, index) => id !== b[index])) {
      throw new Error(`Day ${dayNumber(entry.day)} 的优化结果改变了景点集合，未写入日程。`);
    }

    return {
      day: entry.day,
      before: entry.poiIds,
      after,
      beforeKm: calculateRouteDistanceKm(entry.poiIds, POI_MAP),
      afterKm: calculateRouteDistanceKm(after, POI_MAP),
      changed: entry.poiIds.some((id, index) => id !== after[index]),
    };
  });

  if (
    ![
      result.totalOriginalKm,
      result.totalOptimizedKm,
      result.savedKm,
      result.estimatedSavedMinutes,
      ...rows.flatMap((row) => [row.beforeKm, row.afterKm]),
    ].every(Number.isFinite)
  ) {
    throw new Error('里程计算未得到有效数值，请核对景点坐标。');
  }

  return {
    rows,
    totalOriginalKm: result.totalOriginalKm,
    totalOptimizedKm: result.totalOptimizedKm,
    savedKm: result.savedKm,
    estimatedSavedMinutes: result.estimatedSavedMinutes,
  };
}

function RouteSequence({ ids }: { ids: string[] }) {
  if (!ids.length) return <p className="jt-subtle">当日没有安排景点。</p>;

  return (
    <ol className="jt-sequence">
      {ids.map((id, index) => (
        <li key={`${id}-${index}`}><span>{index + 1}</span>{nameOf(id)}</li>
      ))}
    </ol>
  );
}

function OptimizationPanel({
  days,
  current,
  season,
  onApplied,
}: {
  days: DayPlan[];
  current: DayPlan;
  season: Season;
  onApplied: (message: string) => void;
}) {
  const { applyOptimizedDayOrder, applyOptimizedMultiDayOrder } = useTravelStore();
  const currentIndex = Math.max(0, days.findIndex((day) => day.day === current.day));
  const [multi, setMulti] = React.useState(false);
  const [start, setStart] = React.useState(Math.max(0, Math.min(currentIndex, days.length - 2)));
  const [end, setEnd] = React.useState(Math.min(days.length - 1, currentIndex + 2));
  const [keepStart, setKeepStart] = React.useState(false);
  const [keepEnd, setKeepEnd] = React.useState(false);
  const [applyError, setApplyError] = React.useState('');

  const computation = React.useMemo(() => {
    try {
      return {
        result: getRoutePreview(multi ? days.slice(start, end + 1) : [current], multi, keepStart, keepEnd),
        error: '',
      };
    } catch (error) {
      return { result: null, error: messageOf(error) };
    }
  }, [days, current, multi, start, end, keepStart, keepEnd]);

  const report = computation.result;
  const changes = report?.rows.filter((row) => row.changed) ?? [];
  const canApply = Boolean(report && changes.length && report.totalOptimizedKm <= report.totalOriginalKm + .001);

  const apply = () => {
    if (!report || !canApply) return;

    try {
      if (multi) {
        applyOptimizedMultiDayOrder(
          season,
          changes.map((row) => ({ day: row.day, orderedPoiIds: [...row.after] })),
        );
      } else {
        const row = changes[0];
        if (!row) return;
        applyOptimizedDayOrder(season, row.day, [...row.after]);
      }
      onApplied(`已优化 ${changes.length} 天的顺序，预计节省 ${Math.round(report.estimatedSavedMinutes)} 分钟。可用撤销恢复。`);
    } catch (error) {
      setApplyError(messageOf(error));
    }
  };

  return (
    <div className="jt-stack">
      <div className="jt-segment" role="group" aria-label="选择优化范围">
        <button type="button" aria-pressed={!multi} onClick={() => setMulti(false)}>优化当日</button>
        <button type="button" disabled={days.length < 2} aria-pressed={multi} onClick={() => setMulti(true)}>优化连续多日</button>
      </div>

      {multi ? (
        <div className="jt-form-grid">
          <label>起始日
            <select
              value={start}
              onChange={(event) => {
                const value = Number(event.target.value);
                setStart(value);
                setEnd((old) => Math.max(value + 1, old));
              }}
            >
              {days.slice(0, -1).map((day, index) => (
                <option key={day.day} value={index}>Day {dayNumber(day.day)} · {day.baseCity}</option>
              ))}
            </select>
          </label>
          <label>结束日
            <select value={end} onChange={(event) => setEnd(Number(event.target.value))}>
              {days.map((day, index) => index > start && (
                <option key={day.day} value={index}>Day {dayNumber(day.day)} · {day.baseCity}</option>
              ))}
            </select>
          </label>
        </div>
      ) : (
        <div className="jt-wrap">
          <label className="jt-check"><input type="checkbox" checked={keepStart} onChange={(event) => setKeepStart(event.target.checked)} />固定首站</label>
          <label className="jt-check"><input type="checkbox" checked={keepEnd} onChange={(event) => setKeepEnd(event.target.checked)} />固定末站</label>
        </div>
      )}

      <p className="jt-subtle">按景点经纬度计算日内路径。应用后保留原有景点与备注，请同步核对时段、列车班次和预约时间。</p>
      {(multi ? days.slice(start, end + 1) : [current]).some((day) =>
        hasSoyaRoute(day) && day.spots.some((s) => s.poiId === SOYA.returnStop)
      ) && <p className="jt-subtle">稚内往返宗谷岬有固定班次，这一天保留现有顺序。仍可手动调整站点。</p>}
      {computation.error && <div className="jt-alert" role="alert">{computation.error}</div>}

      {report && (
        <>
          <div className="jt-comparison-numbers">
            <div><small>调整前</small><strong>{km(report.totalOriginalKm)}</strong></div>
            <div><small>调整后</small><strong>{km(report.totalOptimizedKm)}</strong></div>
            <div><small>减少里程</small><strong>{km(Math.max(0, report.savedKm))}</strong></div>
            <div><small>预估节省</small><strong>{Math.max(0, Math.round(report.estimatedSavedMinutes))} 分钟</strong></div>
          </div>
          {report.rows.map((row) => (
            <section className="jt-comparison" key={row.day}>
              <div className="jt-between">
                <h3>Day {dayNumber(row.day)}</h3>
                <span className="jt-tag">{row.changed ? `减少 ${km(Math.max(0, row.beforeKm - row.afterKm))}` : '保持原顺序'}</span>
              </div>
              <div className="jt-route-pair">
                <div>
                  <h4>原路线 · {km(row.beforeKm)}</h4>
                  <RouteSequence ids={row.before} />
                </div>
                <div>
                  <h4>优化路线 · {km(row.afterKm)}</h4>
                  <RouteSequence ids={row.after} />
                </div>
              </div>
            </section>
          ))}
          {!changes.length && <p className="jt-subtle" role="status">当前条件下没有更短的调整方案。</p>}
          {changes.length > 0 && !canApply && <div className="jt-alert">计算结果增加了总里程，已保留原路线。</div>}
          {applyError && <div role="alert" className="jt-alert">{applyError}</div>}
          <div className="jt-sticky-actions">
            <button type="button" className="jt-btn jt-primary jt-full" disabled={!canApply} onClick={apply}>
              <Icon name="check" />应用{multi ? `${changes.length} 天` : '当日'}优化结果
            </button>
            <small>本次调整写入一条历史记录，可一次撤销。</small>
          </div>
        </>
      )}
    </div>
  );
}

function normalizeSearch(value: string) {
  return value.normalize('NFKC').toLocaleLowerCase().trim();
}

const SEARCH_INDEX = ALL_POIS.map((spot) => ({
  spot,
  text: normalizeSearch([
    spot.nameZh,
    spot.nameJa,
    spot.prefecture,
    spot.city,
    REGION_META[spot.region].nameZh,
    REGION_META[spot.region].nameJa,
    CATEGORY_NAMES[spot.category],
    spot.animeScene,
    spot.access,
    spot.sweetsMeta?.signatureDish ?? '',
    ...spot.works.flatMap((work) => [work.titleZh, work.titleJa ?? '']),
  ].join(' ')),
}));

function SpotLibrary({
  day,
  season,
  onInspect,
  onClose,
}: {
  day: DayPlan;
  season: Season;
  onInspect: (id: string) => void;
  onClose: () => void;
}) {
  const { addSpotToDay } = useTravelStore();
  const [region, setRegion] = React.useState('all');
  const [category, setCategory] = React.useState('all');
  const [work, setWork] = React.useState('all');
  const [keyword, setKeyword] = React.useState('');
  const [limit, setLimit] = React.useState(30);
  const [notice, setNotice] = React.useState('');
  const deferred = React.useDeferredValue(keyword);
  const activeIds = React.useMemo(() => new Set(day.spots.map((item) => item.poiId)), [day.spots]);

  const matches = React.useMemo(() => {
    const tokens = normalizeSearch(deferred).split(/\s+/).filter(Boolean);
    const workIds = work === 'all'
      ? null
      : new Set(RESOLVED_WORKS_CATALOG.find((entry) => entry.id === work)?.spotIds ?? []);

    return SEARCH_INDEX.filter(({ spot, text }) => {
      if (region !== 'all' && spot.region !== region) return false;
      if (category !== 'all' &&
        spot.category !== category &&
        !spot.secondaryCategories?.some((value) => value === category) &&
        !spot.specialThemes?.some((value) => value === category || (category === 'sweets' && value === 'sweets-parfait'))
      ) return false;
      if (workIds && !workIds.has(spot.id) && !spot.works.some((entry) => entry.workId === work)) return false;
      return tokens.every((token) => text.includes(token));
    });
  }, [region, category, work, deferred]);

  const clear = () => {
    setRegion('all');
    setCategory('all');
    setWork('all');
    setKeyword('');
    setLimit(30);
    setNotice('');
  };

  const add = (spot: Spot) => {
    if (activeIds.has(spot.id)) return;
    addSpotToDay(season, day.day, spot.id);
    setNotice(`${spot.nameZh} 已加入 Day ${dayNumber(day.day)}`);
  };

  return (
    <div className="jt-stack">
      <div className="jt-library-filters">
        <label className="jt-field">
          <span><Icon name="search" />关键词 · 地名、线路、作品或场景</span>
          <input
            type="search"
            value={keyword}
            onChange={(event) => { setKeyword(event.target.value); setLimit(30); }}
          />
        </label>
        <div className="jt-form-grid">
          <label>地区
            <select value={region} onChange={(event) => { setRegion(event.target.value); setLimit(30); }}>
              <option value="all">全国七区</option>
              {REGION_ORDER.map((id) => <option key={id} value={id}>{REGION_META[id].nameZh}</option>)}
            </select>
          </label>
          <label>分类
            <select value={category} onChange={(event) => { setCategory(event.target.value); setLimit(30); }}>
              <option value="all">全部分类</option>
              {Object.entries(CATEGORY_NAMES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
        </div>
        <label className="jt-field">关联作品
          <select value={work} onChange={(event) => { setWork(event.target.value); setLimit(30); }}>
            <option value="all">全部作品</option>
            {[1, 2, 3, 4, 5].map((tier) => (
              <optgroup key={tier} label={`第 ${tier} 档`}>
                {RESOLVED_WORKS_CATALOG.filter((item) => item.tier === tier).map((item) => (
                  <option key={item.id} value={item.id}>{item.titleZh}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="jt-between">
          <span className="jt-subtle" aria-live="polite">{matches.length} 处符合 · 当日已排 {day.spots.length} 站</span>
          <button type="button" className="jt-text-btn" onClick={clear}>清除筛选</button>
        </div>
        <div className="jt-feedback" role="status">{notice}</div>
      </div>

      <div className="jt-library-results">
        {matches.slice(0, limit).map(({ spot }) => {
          const added = activeIds.has(spot.id);
          const otherSeason = spot.seasonSuitability && spot.seasonSuitability !== 'all' && spot.seasonSuitability !== season;
          return (
            <article className="jt-result" key={spot.id}>
              <div className="jt-result-meta">
                <span>{spot.prefecture} · {spot.city}</span>
                <span>{CATEGORY_NAMES[spot.category]}</span>
                {spot.isEasterEgg && <span>主题彩蛋</span>}
                {otherSeason && <span className="jt-warm">更宜{spot.seasonSuitability === 'winter' ? '冬' : '夏'}季</span>}
              </div>
              <button type="button" className="jt-spot-title" onClick={() => onInspect(spot.id)}>
                {spot.nameZh}<Icon name="arrow" />
              </button>
              <span lang="ja" className="jt-jp">{spot.nameJa}</span>
              <WorkBadges spot={spot} />
              <div className="jt-between">
                <span className="jt-subtle">
                  {spot.recommendedDurationMin !== undefined && `${spot.recommendedDurationMin} 分钟`}
                  {spot.estimatedCostJpy !== undefined && ` · ${money(spot.estimatedCostJpy)}`}
                </span>
                <button
                  type="button"
                  disabled={added}
                  className="jt-btn jt-small"
                  onClick={() => add(spot)}
                >
                  <Icon name={added ? 'check' : 'add'} />{added ? '已在当日' : '加入当日'}
                </button>
              </div>
            </article>
          );
        })}
        {!matches.length && (
          <div className="jt-empty">
            <p>这个组合没有匹配的景点。可以放宽地区或作品条件。</p>
            <button type="button" className="jt-btn" onClick={clear}>查看全量候补库</button>
          </div>
        )}
      </div>
      {matches.length > limit && (
        <button type="button" className="jt-btn jt-full" onClick={() => setLimit((value) => value + 30)}>
          继续载入 · 还有 {matches.length - limit} 处
        </button>
      )}
      <div className="jt-sticky-actions">
        <button type="button" className="jt-btn jt-primary jt-full" onClick={onClose}>
          返回 Day {dayNumber(day.day)} · {day.spots.length} 站
        </button>
      </div>
    </div>
  );
}

function defaultNoteFor(season: Season, dayNumberValue: number, poiId: string): string {
  const baselineDays = season === 'winter' ? WINTER_DAYS : SUMMER_DAYS;
  const baselineDay = baselineDays.find((entry) => entry.day === dayNumberValue);
  const baselineSpot = baselineDay?.spots.find((entry) => entry.poiId === poiId);
  return baselineSpot?.customNote ?? '';
}

function compactDays(season: Season, days: DayPlan[]): SharePayload['itineraries']['winter'] {
  return days.map((day) => {
    const notes: Record<string, string> = {};
    for (const spot of day.spots) {
      const currentNote = spot.customNote ?? '';
      const baselineNote = defaultNoteFor(season, day.day, spot.poiId);
      if (currentNote !== baselineNote) {
        notes[spot.poiId] = currentNote;
      }
    }

    return {
      day: day.day,
      poiIds: day.spots.map((spot) => spot.poiId),
      ...(day.hotel.nameZh ? { hotelNameZh: day.hotel.nameZh } : {}),
      ...(Object.keys(notes).length ? { notes } : {}),
    };
  });
}

function makeSharePayload(
  season: Season,
  itineraries: TravelStoreState['itineraries'],
  collected: TravelStoreState['collectedStamps'],
  tripStartDates: TravelStoreState['tripStartDates'],
): SharePayload {
  return {
    v: 1,
    season,
    tripStartDates,
    itineraries: {
      winter: compactDays('winter', itineraries.winter),
      summer: compactDays('summer', itineraries.summer),
    },
    stamps: Object.values(collected),
  };
}

function decodeQrParts(text: string): SharePayload {
  const lines = text.trim().split(/\s+/);
  const chunks = new Map<number, string>();
  let session = '';
  let count = 0;

  for (const line of lines) {
    const match = /^SEICHI1\.([a-z0-9]+)\.(\d+)\.(\d+)\.(.+)$/i.exec(line);
    if (!match) throw new Error('分段码格式不完整，请每段单独粘贴一行。');

    const partSession = match[1] ?? '';
    const sequence = Number(match[2]);
    const total = Number(match[3]);
    const code = match[4] ?? '';

    if (!Number.isSafeInteger(sequence) || !Number.isSafeInteger(total) || sequence < 1 || total < 1 || sequence > total) {
      throw new Error('分段码序号无效。');
    }
    if (session && (partSession !== session || total !== count)) {
      throw new Error('这些分段码来自不同的旅行手账。');
    }
    if (chunks.has(sequence) && chunks.get(sequence) !== code) throw new Error(`第 ${sequence} 段内容不一致。`);
    session = partSession;
    count = total;
    chunks.set(sequence, code);
  }

  if (chunks.size !== count) throw new Error(`已读入 ${chunks.size} / ${count} 段，请补齐其余分段码。`);

  const code = Array.from({ length: count }, (_, index) => chunks.get(index + 1) ?? '').join('');
  const payload = decodeSharePayload(code);
  if (!payload || payload.v !== 1) throw new Error('分段码无法还原为有效行程，请核对扫描结果。');
  return payload;
}

function SyncPanel({ onImported }: { onImported: (message: string) => void }) {
  const {
    season,
    itineraries,
    tripStartDates,
    collectedStamps,
    exportStateJson,
    importStateJson,
    importFromSharePayload,
  } = useTravelStore();

  const payload = React.useMemo(
    () => makeSharePayload(season, itineraries, collectedStamps, tripStartDates),
    [season, itineraries, collectedStamps, tripStartDates],
  );

  const shared = React.useMemo(() => {
    try {
      return { url: buildShareUrl(payload), error: '' };
    } catch (error) {
      return { url: '', error: messageOf(error) };
    }
  }, [payload]);

  const [images, setImages] = React.useState<string[]>([]);
  const [page, setPage] = React.useState(0);
  const [qrError, setQrError] = React.useState('');
  const [qrBusy, setQrBusy] = React.useState(false);
  const [text, setText] = React.useState('');
  const [confirmed, setConfirmed] = React.useState(false);
  const [notice, setNotice] = React.useState('');
  const [error, setError] = React.useState('');
  const linkRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    let cancelled = false;
    setPage(0);
    setImages([]);
    setQrError('');
    if (!shared.url) return;

    setQrBusy(true);

    const render = async () => {
      try {
        const result = await generateShareQrWithFallback(shared.url, payload);
        if (cancelled) return;
        if (result.ok) {
          setImages([result.dataUrl]);
        } else if (result.parts.length > 0) {
          setImages(result.parts.map((part) => part.dataUrl));
        } else {
          setQrError(result.fallbackReason);
        }
      } catch (qrRenderError) {
        if (!cancelled) setQrError(`二维码生成失败。${messageOf(qrRenderError)}`);
      } finally {
        if (!cancelled) setQrBusy(false);
      }
    };

    void render();
    return () => { cancelled = true; };
  }, [shared.url, payload]);

  const copy = async () => {
    try {
      await copyText(shared.url);
      setNotice('已复制压缩分享链接。');
      setError('');
    } catch (copyError) {
      linkRef.current?.focus();
      linkRef.current?.select();
      setError(messageOf(copyError));
    }
  };

  const exportJson = async () => {
    try {
      const message = await saveJson(exportStateJson(), season);
      setNotice(message ?? '已生成完整 JSON 备份。');
      setError('');
    } catch (exportError) {
      setError(messageOf(exportError));
    }
  };

  const importText = () => {
    if (!confirmed || !text.trim()) return;
    try {
      setError('');
      const content = text.trim();
      if (content.startsWith('SEICHI1.')) {
        const outcome = importFromSharePayload(decodeQrParts(content));
        if (outcome.status === 'pending') {
          onImported('检测到旧版或跨版本行程分享，已生成待确认预览，请查看顶部横幅核对差异并确认导入（当前存档尚未修改）。');
          return;
        }
        if (outcome.status === 'failed') {
          setError(outcome.error ?? '分段分享导入失败，当前存档未被修改。');
          return;
        }
        onImported('已导入旅行手账，导入前原存档已自动备份。');
        return;
      }
      const result = importStateJson(content);
      if (!result.ok) throw new Error(result.error ?? 'JSON 的数据结构未通过校验。');
      onImported('已导入旅行手账。');
    } catch (importError) {
      setError(messageOf(importError));
    }
  };

  return (
    <div className="jt-stack">
      <section className="jt-sync-section">
        <h3>压缩链接与二维码</h3>
        <p className="jt-subtle">链接包含两季出发日、景点顺序、酒店中文名、景点备注与朱印手记。请只分享给信任的人。</p>
        {shared.error && <div className="jt-alert" role="alert">{shared.error}</div>}
        {shared.url && (
          <>
            <div className="jt-copy-row">
              <input
                ref={linkRef}
                value={shared.url}
                readOnly
                aria-label="压缩分享链接"
                onFocus={(event) => event.currentTarget.select()}
              />
              <button type="button" className="jt-btn" onClick={() => void copy()}>
                <Icon name="copy" />复制链接
              </button>
            </div>
            <div className="jt-qr">
              {qrBusy && <span className="jt-subtle" role="status">正在绘制行程二维码…</span>}
              {images[page] && (
                <>
                  <img src={images[page]} alt={`旅行手账二维码 ${page + 1} / ${images.length}`} width="252" height="252" />
                  {images.length > 1 ? (
                    <>
                      <div className="jt-wrap jt-centered">
                        <button type="button" className="jt-btn jt-small" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>上一段</button>
                        <span>{page + 1} / {images.length}</span>
                        <button type="button" className="jt-btn jt-small" disabled={page === images.length - 1} onClick={() => setPage((value) => value + 1)}>下一段</button>
                      </div>
                      <p className="jt-subtle">完整链接超过单张二维码容量。逐张扫描并复制文本，在另一台设备的导入框中每段粘贴一行。</p>
                    </>
                  ) : (
                    <p className="jt-subtle">在另一台设备上扫码打开旅行手账。</p>
                  )}
                </>
              )}
              {qrError && <p role="alert" className="jt-alert">{qrError}</p>}
            </div>
          </>
        )}
      </section>

      <section className="jt-sync-section">
        <div className="jt-between">
          <h3>完整 JSON 备份</h3>
          <button type="button" className="jt-btn" onClick={exportJson}>
            <Icon name="download" />导出 JSON
          </button>
        </div>
        <p className="jt-subtle">完整住宿信息及其余编辑内容使用 JSON 备份迁移。</p>
        <label className="jt-field">
          粘贴 JSON 或全部二维码分段文本
          <textarea
            value={text}
            rows={7}
            spellCheck={false}
            onChange={(event) => {
              setText(event.target.value);
              setConfirmed(false);
              setError('');
            }}
          />
        </label>
        <label className="jt-check">
          <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
          我已核对备份，确认用导入内容更新当前手账
        </label>
        <button type="button" className="jt-btn jt-primary jt-full" disabled={!confirmed || !text.trim()} onClick={importText}>
          <Icon name="sync" />导入手账
        </button>
      </section>
      {notice && <div role="status" className="jt-feedback">{notice}</div>}
      {error && <div role="alert" className="jt-alert">{error}</div>}
    </div>
  );
}

function DetailBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="jt-detail-block">
      <h3>{title}</h3>
      <div>{children}</div>
    </section>
  );
}

function framingFor(spot: Spot) {
  const sentences = [spot.animeScene, spot.tips]
    .flatMap((value) => value.split(/[。！？\n；]+/))
    .map((value) => value.trim())
    .filter(Boolean);
  const direct = sentences.find((sentence) => /机位|拍摄点|取景点|拍摄位置|最佳视角|构图|撮影場所|撮影スポット/.test(sentence));
  if (direct) return `${direct}。`;
  const viewpoint = sentences.find((sentence) => /展望台|观景台|取景角度|镜头方向|桥上拍|对岸拍/.test(sentence));
  return viewpoint ? `${viewpoint}。` : CATEGORY_FRAMING[spot.category];
}

function SpotGuide({
  spot,
  day,
  season,
  onStamp,
  onOpenOutFrame,
}: {
  spot: Spot;
  day: DayPlan;
  season: Season;
  onStamp: (spot: Spot) => void;
  onOpenOutFrame?: (spot: Spot) => void;
}) {
  const { collectedStamps, addSpotToDay } = useTravelStore();
  const [copyState, setCopyState] = React.useState('');
  const [added, setAdded] = React.useState(false);
  const stamped = Boolean(findStampEntryForPoi(collectedStamps, spot.id));
  const stamp = STAMP_DESIGN_CATALOG[spot.stampDesignId];
  const spotCanonicalId = resolveCanonicalPoiId(spot.id);
  const inDay = day.spots.some(
    (item) => resolveCanonicalPoiId(item.poiId) === spotCanonicalId,
  );
  const locationUrl = /^https?:\/\//i.test(spot.googleMapsUrl)
    ? spot.googleMapsUrl
    : `https://www.google.com/maps/search/?api=1&query=${spot.lat},${spot.lng}`;
  const navigationUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${spot.lat},${spot.lng}`)}`;

  const copy = async () => {
    try {
      await copyText(spot.nameJa);
      setCopyState('已复制日文名');
    } catch (error) {
      setCopyState(messageOf(error));
    }
  };

  return (
    <div className="jt-stack">
      <div className="jt-guide-top">
        <div className="jt-between">
          <span className="jt-tag">{spot.prefecture} · {spot.city}</span>
          <span className="jt-subtle">{CATEGORY_NAMES[spot.category]}</span>
        </div>
        <div className="jt-address-card">
          <small>日文地名原标</small>
          <strong lang="ja">{spot.nameJa}</strong>
          <button type="button" className="jt-btn jt-small" onClick={() => void copy()}>
            <Icon name="copy" />复制日文名
          </button>
          {copyState && <span role="status" className="jt-feedback">{copyState}</span>}
        </div>
        <p className="jt-coordinates"><Icon name="pin" />{spot.lat.toFixed(6)}° N　{spot.lng.toFixed(6)}° E</p>
        <div className="jt-wrap">
          <a className="jt-btn jt-primary" href={navigationUrl} target="_blank" rel="noopener noreferrer">
            <Icon name="arrow" />Google Maps 导航
          </a>
          <a className="jt-btn" href={locationUrl} target="_blank" rel="noopener noreferrer">
            <Icon name="map" />查看地点
          </a>
        </div>
      </div>

      <DetailBlock title="原作与名场面">
        <WorkBadges spot={spot} />
        <p>{spot.animeScene}</p>
        {spot.suzuranMeta && (
          <blockquote>
            <div>{spot.suzuranMeta.chapter} · {spot.suzuranMeta.storyDate}</div>
            <p>{spot.suzuranMeta.excerptQuote}</p>
            <small>{spot.suzuranMeta.motif}</small>
          </blockquote>
        )}
      </DetailBlock>
      <DetailBlock title="拍摄机位与最佳光线">
        <p>{framingFor(spot)}</p>
        <div className="jt-highlight"><Icon name="clock" /><span>{spot.bestTime}</span></div>
      </DetailBlock>
      <DetailBlock title="交通接驳">
        <p>{spot.access}</p>
        {spot.nightViewMeta && <p>{spot.nightViewMeta.ropewayOrAccess}</p>}
      </DetailBlock>
      <DetailBlock title="营业与休息日">
        <p>{spot.openingHours}</p>
        <div className="jt-alert"><strong>定休日与停运提醒</strong><p>{spot.closedDays}</p></div>
        <div className="jt-wrap">
          {spot.recommendedDurationMin !== undefined && <span className="jt-tag">建议停留 {spot.recommendedDurationMin} 分钟</span>}
          {spot.estimatedCostJpy !== undefined && <span className="jt-tag">参考费用 {money(spot.estimatedCostJpy)}</span>}
        </div>
      </DetailBlock>

      {spot.ferrisWheelMeta && (
        <DetailBlock title="摩天轮乘坐笔记">
          <div className="jt-wrap">
            <span className="jt-tag">高度 {spot.ferrisWheelMeta.heightMeters} m</span>
            <span className="jt-tag">一周 {spot.ferrisWheelMeta.rideMinutes} 分钟</span>
            <span className="jt-tag">夜景 {spot.ferrisWheelMeta.nightRating} / 5</span>
          </div>
          <p>{spot.ferrisWheelMeta.gondolaNotes}</p>
          <p>{spot.ferrisWheelMeta.lightingPalette}</p>
        </DetailBlock>
      )}
      {spot.nightViewMeta && (
        <DetailBlock title="夜景观赏">
          <p>{spot.nightViewMeta.isJapanTop3 && '日本三大夜景 · '}海拔 {spot.nightViewMeta.elevationMeters} m</p>
          <p>{spot.nightViewMeta.bestSeasonNote}</p>
          <div className="jt-alert">{spot.nightViewMeta.windWarning}</div>
        </DetailBlock>
      )}
      {spot.sweetsMeta && (
        <DetailBlock title="甜品与排队">
          <p>{spot.sweetsMeta.signatureDish} · 人均 {money(spot.sweetsMeta.avgBudgetJpy)}</p>
          <p>{spot.sweetsMeta.queueWarning}</p>
          {spot.sweetsMeta.pairingWork && <p>关联作品 · {spot.sweetsMeta.pairingWork}</p>}
        </DetailBlock>
      )}
      {spot.onsenMeta && (
        <DetailBlock title="私汤预约">
          <p>{BATH_NAMES[spot.onsenMeta.privateBathType]} · {spot.onsenMeta.priceRangeJpy}</p>
          <p>{spot.onsenMeta.springQuality}</p>
          <p>{spot.onsenMeta.highlight}</p>
          <div className="jt-highlight">{spot.onsenMeta.bookingNotes}</div>
        </DetailBlock>
      )}
      <DetailBlock title="现场提醒">
        <p>{spot.tips}</p>
      </DetailBlock>
      <DetailBlock title="雨雪 Plan B">
        <p>{spot.planB}</p>
      </DetailBlock>

      <div className="jt-stamp-preview">
        <StationStampSvg designId={spot.stampDesignId} size={106} showTexture />
        <div>
          <span className="jt-eyebrow">STATION STAMP</span>
          <h3>{stamp.nameZh}</h3>
          <p>{stamp.tagline}</p>
          <span className="jt-tag">{stamped ? '已打卡' : '待收集'}</span>
        </div>
      </div>

      <div className="jt-sticky-actions">
        <div className="jt-guide-actions">
          <button className="jt-btn jt-primary" type="button" onClick={() => onStamp(spot)}>
            <Icon name="stamp" />{stamped ? '查看朱印手记' : '打卡盖章'}
          </button>
          {onOpenOutFrame && (
            <button
              className="jt-btn"
              type="button"
              data-action="open-outframe-from-guide"
              onClick={() => onOpenOutFrame(spot)}
            >
              🖼️ 贴图出框画
            </button>
          )}
          <button
            className="jt-btn"
            type="button"
            disabled={inDay || added}
            onClick={() => {
              if (inDay) return;
              addSpotToDay(season, day.day, spot.id);
              setAdded(true);
            }}
          >
            <Icon name={inDay || added ? 'check' : 'add'} />
            {inDay || added ? '已在当日' : `加入 Day ${dayNumber(day.day)}`}
          </button>
        </div>
      </div>
    </div>
  );
}

function NoteEditor({
  initial,
  name,
  onSave,
}: {
  initial: string;
  name: string;
  onSave: (value: string) => void;
}) {
  const [draft, setDraft] = React.useState(initial);
  const dirty = draft !== initial;

  const commit = () => {
    if (dirty) onSave(draft);
  };

  return (
    <div className="jt-note-editor">
      <label>
        <span><Icon name="edit" />我的备注</span>
        <textarea
          rows={2}
          aria-label={`${name}的行程备注`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              commit();
            }
            if (event.key === 'Escape') {
              event.preventDefault();
              setDraft(initial);
            }
          }}
        />
      </label>
      {dirty && (
        <div className="jt-wrap jt-end">
          <button type="button" className="jt-text-btn" onClick={() => setDraft(initial)}>取消</button>
          <button type="button" className="jt-btn jt-small" onClick={commit}>保存备注</button>
        </div>
      )}
    </div>
  );
}

type SortableStopProps = {
  id: string;
  item: DaySpotItem;
  index: number;
  day: DayPlan;
  days: DayPlan[];
  season: Season;
  stamped: boolean;
  onStamp: (spot: Spot) => void;
  onInspect: (id: string) => void;
  onNotify: (message: string) => void;
};

function SortableStop({
  id,
  item,
  index,
  day,
  days,
  season,
  stamped,
  onStamp,
  onInspect,
  onNotify,
}: SortableStopProps) {
  const {
    reorderDaySpots,
    moveSpotAcrossDays,
    removeSpotFromDay,
    updateSpotNote,
  } = useTravelStore();
  const spot = POI_MAP[item.poiId];
  const name = spot?.nameZh ?? item.poiId;
  const region = REGION_META[spot?.region ?? day.region];
  const color = season === 'winter' ? region.winterColor : region.summerColor;

  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style: React.CSSProperties = {
    transform: transform ? `translate3d(0,${transform.y}px,0)` : undefined,
    transition: transition ?? undefined,
    zIndex: isDragging ? 10 : undefined,
  };

  const move = (target: number) => {
    if (target === day.day) return;
    const destination = days.find((entry) => entry.day === target);
    if (!destination || destination.spots.some((entry) => entry.poiId === item.poiId)) return;
    moveSpotAcrossDays(season, day.day, target, index);
    onNotify(`${name} 已移至 Day ${dayNumber(target)}。`);
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`jt-stop${isDragging ? ' jt-dragging' : ''}`}
      aria-label={`第 ${index + 1} 站，${name}`}
    >
      <div className="jt-stop-marker" style={{ borderColor: color }}>{dayNumber(index + 1)}</div>
      <div className="jt-stop-box">
        <div className="jt-stop-top">
          <button
            type="button"
            ref={setActivatorNodeRef}
            className="jt-drag-handle"
            {...attributes}
            {...listeners}
            aria-label={`拖动排序 ${name}`}
            title="拖动排序，或按空格后使用方向键"
          >
            <svg viewBox="0 0 20 26" width="19" height="23" fill="currentColor" aria-hidden="true">
              {[5, 13, 21].map((y) => (
                <g key={y}><circle cx="6" cy={y} r="1.7" /><circle cx="14" cy={y} r="1.7" /></g>
              ))}
            </svg>
          </button>

          {spot ? (
            <button type="button" className="jt-spot-title" onClick={() => onInspect(spot.id)}>
              {name}<Icon name="arrow" />
            </button>
          ) : (
            <span className="jt-spot-title">{name}</span>
          )}

          <div className="jt-reorder-buttons">
            <button
              type="button"
              className="jt-icon-btn"
              disabled={index === 0}
              aria-label={`${name}上移一站`}
              onClick={() => reorderDaySpots(season, day.day, index, index - 1)}
            >↑</button>
            <button
              type="button"
              className="jt-icon-btn"
              disabled={index === day.spots.length - 1}
              aria-label={`${name}下移一站`}
              onClick={() => reorderDaySpots(season, day.day, index, index + 1)}
            >↓</button>
          </div>
        </div>

        <KippuTicketCard
          ticketCode={`D${dayNumber(day.day)}-P${dayNumber(index + 1)}`}
          className="jt-ticket"
          accentColor={color}
          isPunched={stamped}
          headerLeft={<span className="jt-ticket-time">{item.timeSlot}</span>}
          headerRight={<span className="jt-ticket-duration">{item.stayMinutes} 分钟</span>}
          summary={
            <span className="jt-ticket-summary">
              {spot && <span className="jt-jp" lang="ja">{spot.nameJa}</span>}
              <span>{item.highlight}</span>
              {item.mealOrDessertNote && <span className="jt-food"><span lang="ja">食事</span> · {item.mealOrDessertNote}</span>}
              {spot && <WorkBadges spot={spot} />}
            </span>
          }
          expandedContent={
            spot ? (
              <div className="jt-ticket-more">
                <p><strong>最佳时段</strong>　{spot.bestTime}</p>
                <p><strong>接驳</strong>　{spot.access}</p>
                <p><strong>提醒</strong>　{spot.tips}</p>
              </div>
            ) : (
              <div className="jt-alert">当前景点编号无法关联到实景库，可移除此项后重新增选。</div>
            )
          }
        />

        <div className="jt-stop-edit">
          <NoteEditor
            key={item.customNote ?? ''}
            initial={item.customNote ?? ''}
            name={name}
            onSave={(value) => {
              updateSpotNote(season, day.day, index, value);
              onNotify('景点备注已保存。');
            }}
          />
          <div className="jt-stop-actions">
            <select
              aria-label={`将${name}移至其他日期`}
              value=""
              onChange={(event) => {
                if (event.target.value) move(Number(event.target.value));
              }}
            >
              <option value="">跨天移动</option>
              {days.filter((entry) => entry.day !== day.day).map((entry) => {
                const exists = entry.spots.some((stop) => stop.poiId === item.poiId);
                return (
                  <option key={entry.day} value={entry.day} disabled={exists}>
                    Day {dayNumber(entry.day)} · {entry.dateLabel} · {entry.baseCity}{exists ? '（已有）' : ''}
                  </option>
                );
              })}
            </select>
            {spot && (
              <>
                <button type="button" className="jt-btn jt-small" onClick={() => onInspect(spot.id)}>
                  <Icon name="map" />详情
                </button>
                <button type="button" className="jt-btn jt-small" onClick={() => onStamp(spot)}>
                  <Icon name="stamp" />{stamped ? '已盖章' : '盖章'}
                </button>
              </>
            )}
            <button
              type="button"
              className="jt-btn jt-small jt-danger-ink"
              aria-label={`从当日移除${name}`}
              onClick={() => {
                removeSpotFromDay(season, day.day, index);
                onNotify(`已移除 ${name}。可用撤销恢复。`);
              }}
            >
              <Icon name="trash" />移除
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function SortableTimeline({
  day,
  days,
  season,
  onStamp,
  onInspect,
  onNotify,
  onAdd,
}: {
  day: DayPlan;
  days: DayPlan[];
  season: Season;
  onStamp: (spot: Spot) => void;
  onInspect: (id: string) => void;
  onNotify: (message: string) => void;
  onAdd: () => void;
}) {
  const { collectedStamps, reorderDaySpots } = useTravelStore();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const entries = React.useMemo(() => {
    const seen = new Map<string, number>();
    return day.spots.map((item) => {
      const occurrence = seen.get(item.poiId) ?? 0;
      seen.set(item.poiId, occurrence + 1);
      return { item, id: `${season}:${day.day}:${item.poiId}:${occurrence}` };
    });
  }, [day.spots, day.day, season]);

  const onDragEnd = (event: DragEndEvent) => {
    if (!event.over || event.active.id === event.over.id) return;
    const from = entries.findIndex((entry) => entry.id === event.active.id);
    const to = entries.findIndex((entry) => entry.id === event.over?.id);
    if (from < 0 || to < 0) return;
    reorderDaySpots(season, day.day, from, to);
    onNotify(`已将第 ${from + 1} 站移至第 ${to + 1} 站。`);
  };

  return (
    <section className="jt-timeline-section">
      <SectionHeading
        icon="list"
        aside={<button type="button" className="jt-text-btn" onClick={onAdd}>＋ 增选景点</button>}
      >
        今日时间轴
      </SectionHeading>

      {entries.length > 0 ? (
        <>
          <p className="jt-subtle jt-timeline-help">拖动六点手柄排序，点选地名查看实战资料。</p>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onDragEnd}
            accessibility={{
              screenReaderInstructions: {
                draggable: '按空格开始移动，使用上下方向键调整顺序，再按空格确认，按 Escape 取消。',
              },
            }}
          >
            <SortableContext items={entries.map((entry) => entry.id)} strategy={verticalListSortingStrategy}>
              <div className="jt-timeline">
                {entries.map(({ id, item }, index) => (
                  <SortableStop
                    key={id}
                    id={id}
                    item={item}
                    index={index}
                    day={day}
                    days={days}
                    season={season}
                    stamped={Boolean(findStampEntryForPoi(collectedStamps, item.poiId))}
                    onStamp={onStamp}
                    onInspect={onInspect}
                    onNotify={onNotify}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </>
      ) : (
        <div className="jt-empty">
          <p>今天留给自由散步。也可以从实景库中挑选第一站。</p>
          <button type="button" className="jt-btn jt-primary" onClick={onAdd}>
            <Icon name="add" />增选景点
          </button>
        </div>
      )}
    </section>
  );
}

function TransportTickets({ day }: { day: DayPlan }) {
  const region = REGION_META[day.region];
  const accent = day.season === 'winter' ? region.winterColor : region.summerColor;

  return (
    <section className="jt-transport">
      <SectionHeading icon="train" aside={<span className="jt-tag">{day.transports.length} 段</span>}>
        城际与市内接驳
      </SectionHeading>
      {day.transports.length ? (
        <div className="jt-stack jt-tight">
          {day.transports.map((leg, index) => (
            <KippuTicketCard
              key={`${leg.from}-${leg.to}-${index}`}
              ticketCode={`D${dayNumber(day.day)}-T${dayNumber(index + 1)}`}
              accentColor={accent}
              className="jt-ticket"
              headerLeft={<span className="jt-ticket-time">{MODE_NAMES[leg.mode]}</span>}
              headerRight={<span className="jt-ticket-duration">{leg.durationMin} 分钟 · {money(leg.costJpy)}</span>}
              summary={
                <span className="jt-ticket-summary">
                  <strong>{leg.from}　→　{leg.to}</strong>
                  <span>{leg.lineName}</span>
                  <span className="jt-wrap">
                    <span className="jt-tag">
                      {leg.passCovered ? '周游券覆盖' : leg.costJpy === 0 ? '无需另付票款' : '需另购票'}
                    </span>
                    {leg.reservationRequired && <span className="jt-reservation">请提前预约</span>}
                  </span>
                </span>
              }
              expandedContent={<div className="jt-ticket-more"><p>{leg.note}</p></div>}
              defaultExpanded={Boolean(leg.reservationRequired)}
            />
          ))}
        </div>
      ) : (
        <p className="jt-subtle">当天未列出独立接驳段，可在各景点详情中核对到达方式。</p>
      )}
    </section>
  );
}

function HotelCard({
  hotel,
  season,
  day,
  onNotify,
  onInspect,
}: {
  hotel: HotelStay;
  season: Season;
  day: number;
  onNotify: (message: string) => void;
  onInspect: (id: string) => void;
}) {
  const { updateDayHotel } = useTravelStore();
  const [editing, setEditing] = React.useState(false);
  const [privateBath, setPrivateBath] = React.useState(hotel.isPrivateOnsen);
  const [error, setError] = React.useState('');

  const save = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (field: string) => String(data.get(field) ?? '').trim();
    const nameZh = value('nameZh');
    const nameJa = value('nameJa');
    const area = value('area');
    const cost = Number(value('estimatedNightJpy'));

    if (!nameZh || !nameJa || !area || !Number.isFinite(cost) || cost < 0) {
      setError('请填写住宿中日文名、所在区域与有效的每晚费用。');
      return;
    }

    const patch: Partial<HotelStay> = {
      nameZh,
      nameJa,
      area,
      estimatedNightJpy: cost,
      priceRangeJpy: value('priceRangeJpy'),
      bookingTip: value('bookingTip'),
      isPrivateOnsen: privateBath,
    };

    if (privateBath) {
      const choice = value('privateBathType');
      if (choice === 'in-room-rotenburo' || choice === 'reservable-kashikiri' || choice === 'both') {
        patch.privateBathType = choice;
      }
    } else {
      Object.assign(patch, { privateBathType: undefined });
    }

    if (hotel.poiId && (hotel.nameZh !== nameZh || hotel.nameJa !== nameJa)) {
      Object.assign(patch, { poiId: undefined });
    }

    updateDayHotel(season, day, patch);
    setEditing(false);
    setError('');
    onNotify('住宿安排已保存。');
  };

  return (
    <section className="jt-paper">
      <SectionHeading
        icon="hotel"
        aside={
          !editing && (
            <button type="button" className="jt-text-btn" onClick={() => setEditing(true)}>
              <Icon name="edit" />编辑住宿
            </button>
          )
        }
      >
        今晚住处
      </SectionHeading>

      {editing ? (
        <form className="jt-stack jt-tight" onSubmit={save}>
          <label className="jt-field">中文名<input name="nameZh" defaultValue={hotel.nameZh} required /></label>
          <label className="jt-field">日文名<input name="nameJa" lang="ja" defaultValue={hotel.nameJa} required /></label>
          <div className="jt-form-grid">
            <label>所在区域<input name="area" defaultValue={hotel.area} required /></label>
            <label>预计每晚费用（円）<input name="estimatedNightJpy" type="number" min={0} step={1} defaultValue={hotel.estimatedNightJpy} required /></label>
          </div>
          <label className="jt-field">价格区间<input name="priceRangeJpy" defaultValue={hotel.priceRangeJpy} /></label>
          <label className="jt-check">
            <input type="checkbox" checked={privateBath} onChange={(event) => setPrivateBath(event.target.checked)} />
            住宿含私汤
          </label>
          {privateBath && (
            <label className="jt-field">私汤类型
              <select name="privateBathType" defaultValue={hotel.privateBathType ?? 'reservable-kashikiri'}>
                {Object.entries(BATH_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
          )}
          <label className="jt-field">预订与入住提醒<textarea name="bookingTip" rows={3} defaultValue={hotel.bookingTip} /></label>
          {error && <p className="jt-alert" role="alert">{error}</p>}
          <div className="jt-wrap jt-end">
            <button
              type="button"
              className="jt-btn"
              onClick={() => {
                setPrivateBath(hotel.isPrivateOnsen);
                setEditing(false);
                setError('');
              }}
            >取消</button>
            <button type="submit" className="jt-btn jt-primary"><Icon name="check" />保存住宿</button>
          </div>
        </form>
      ) : (
        <div className="jt-stack jt-tight">
          {hotel.poiId && POI_MAP[hotel.poiId] ? (
            <button type="button" className="jt-spot-title" onClick={() => hotel.poiId && onInspect(hotel.poiId)}>
              {hotel.nameZh}<Icon name="arrow" />
            </button>
          ) : (
            <h4 className="jt-hotel-name">{hotel.nameZh}</h4>
          )}
          <div className="jt-jp" lang="ja">{hotel.nameJa}</div>
          <div className="jt-wrap">
            <span className="jt-tag">{hotel.area}</span>
            {hotel.isPrivateOnsen && <span className="jt-tag">{hotel.privateBathType ? BATH_NAMES[hotel.privateBathType] : '私汤住宿'}</span>}
          </div>
          <div className="jt-between">
            <span className="jt-subtle">{hotel.priceRangeJpy}</span>
            <strong className="jt-price">{money(hotel.estimatedNightJpy)} / 晚</strong>
          </div>
          <p>{hotel.bookingTip}</p>
        </div>
      )}
    </section>
  );
}

function PracticalNotes({ day, days }: { day: DayPlan; days: DayPlan[] }) {
  const nextForwarding = days.find((entry) => entry.day > day.day && entry.luggageForwarding);
  const forwarding = day.luggageForwarding ?? nextForwarding?.luggageForwarding;

  return (
    <>
      <section className="jt-paper">
        <SectionHeading icon="bag">黑猫宅急便</SectionHeading>
        {forwarding ? (
          <div className="jt-stack jt-tight">
            <span className="jt-tag">
              {day.luggageForwarding ? '今日寄件' : `下次寄件 · Day ${dayNumber(nextForwarding?.day ?? day.day)}`}
            </span>
            <h4>{forwarding.fromCity}　→　{forwarding.toHotelArea}</h4>
            <div className="jt-between">
              <span className="jt-subtle">{forwarding.carrier}</span>
              <strong className="jt-price">{money(forwarding.estimatedJpy)}</strong>
            </div>
            <p>{forwarding.tip}</p>
          </div>
        ) : (
          <p>余下行程未安排寄件。临时需要转运行李时，请先向接收酒店确认代收条件，并随身保留证件、药品与当晚用品。</p>
        )}
      </section>
      <section className="jt-paper jt-weather">
        <SectionHeading icon="weather">雨雪 Plan B</SectionHeading>
        <p className="jt-weather-note">{day.weatherSeasonalNote}</p>
        <p>{day.dayPlanB}</p>
      </section>
    </>
  );
}

function ScheduleColumn({
  day,
  days,
  season,
  onStamp,
  onInspect,
  onNotify,
  onAdd,
}: {
  day: DayPlan;
  days: DayPlan[];
  season: Season;
  onStamp: (spot: Spot) => void;
  onInspect: (id: string) => void;
  onNotify: (message: string) => void;
  onAdd: () => void;
}) {
  return (
    <div className="jt-schedule">
      <SortableTimeline
        key={`${season}-${day.day}`}
        day={day}
        days={days}
        season={season}
        onStamp={onStamp}
        onInspect={onInspect}
        onNotify={onNotify}
        onAdd={onAdd}
      />
      <WaveSeigaihaDivider className="jt-wave" height={22} />
      <TransportTickets day={day} />
      <HotelCard
        key={`${season}-${day.day}-${JSON.stringify(day.hotel)}`}
        hotel={day.hotel}
        season={season}
        day={day.day}
        onNotify={onNotify}
        onInspect={onInspect}
      />
      <PracticalNotes day={day} days={days} />
    </div>
  );
}

function MapColumn({
  day,
  onStamp,
  onOpenOutFrame,
  onInspect,
}: {
  day: DayPlan;
  onStamp: (spot: Spot) => void;
  onOpenOutFrame?: (spot: Spot) => void;
  onInspect: (id: string) => void;
}) {
  const { mapFilters, setMapFilters, resetMapFilters } = useTravelStore();

  return (
    <aside className="jt-map-column" aria-label="当日交互地图">
      <div className="jt-map-sticky">
        <div className="jt-map-header">
          <SectionHeading icon="map" aside={<span className="jt-tag">Day {dayNumber(day.day)}</span>}>
            沿线地图
          </SectionHeading>
          <div className="jt-between">
            <label className="jt-check">
              <input type="checkbox" checked={mapFilters.onlyActiveDay} onChange={(event) => setMapFilters({ onlyActiveDay: event.target.checked })} />
              仅看当日
            </label>
            <button type="button" className="jt-text-btn" onClick={resetMapFilters}>重置地图筛选</button>
          </div>
        </div>
        <div className="jt-map-host">
          <SeichiMap
            className="jt-live-map"
            heightClass="jt-map-height"
            onOpenStampModal={onStamp}
            onOpenOutFrameModal={onOpenOutFrame}
          />
        </div>
        <div className="jt-map-stations">
          <span className="jt-subtle">点选地图标记或下方站名查看详情</span>
          <div className="jt-wrap">
            {day.spots.map((item, index) => {
              const spot = POI_MAP[item.poiId];
              return spot ? (
                <button type="button" key={`${item.poiId}-${index}`} onClick={() => onInspect(spot.id)}>
                  <i>{index + 1}</i>{spot.nameZh}
                </button>
              ) : null;
            })}
          </div>
        </div>
      </div>
    </aside>
  );
}

function TripDates({
  season, start, onApplied,
}: {
  season: Season;
  start: string;
  onApplied: (message: string) => void;
}) {
  const apply = useTravelStore((state) => state.setTripStartDate);
  const [draft, setDraft] = React.useState(start);
  const valid = isTripStartDate(draft);
  const selected = valid ? draft : start;
  const suggested = nextTripStartDate(season);
  const currentYear = Number(suggested.slice(0, 4));
  const year = selected.slice(0, 4);
  const years = Array.from(new Set([
    ...Array.from({ length: 12 }, (_, offset) => String(currentYear - 3 + offset)),
    year, start.slice(0, 4),
  ])).sort();

  function changeYear(next: string) {
    const candidate = next + selected.slice(4);
    setDraft(candidate.endsWith('-02-29') && !isTripStartDate(candidate)
      ? next + '-02-28'
      : candidate);
  }

  return (
    <form id="trip-dates" className="jt-trip-dates" aria-label="设置行程日期"
      onSubmit={(event) => {
        event.preventDefault();
        if (valid && apply(season, draft)) onApplied(`已更新${season === 'winter' ? '冬季' : '夏季'}行程 · ${tripRangeLabel(draft)}`);
      }}
    >
      <div className="jt-date-range" aria-live="polite">
        <span className="jt-eyebrow">{draft === start ? '旅行日期' : '改期预览'} · 日本时间</span>
        <strong>{tripRangeLabel(selected)}</strong>
        <span>
          {valid
            ? `${tripWeekday(selected)}出发 · ${tripWeekday(tripDateAt(selected, 30))}结束`
            : '请填写完整有效的出发日期'}
        </span>
      </div>
      <label className="jt-field">出发年份
        <select value={year} onChange={(event) => changeYear(event.currentTarget.value)}>
          {years.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
      </label>
      <label className="jt-field">出发日期
        <input type="date" required min={FIRST_TRIP_DATE} max={LAST_TRIP_DATE} value={draft}
          onChange={(event) => setDraft(event.currentTarget.value)} />
      </label>
      <button className="jt-btn jt-primary" type="submit" disabled={!valid || draft === start}>应用日期</button>
      {draft !== start ? (
        <button type="button" className="jt-text-btn" onClick={() => setDraft(start)}>取消改期</button>
      ) : start !== suggested ? (
        <button type="button" className="jt-text-btn" onClick={() => setDraft(suggested)}>下个{season === 'winter' ? '冬' : '夏'}季</button>
      ) : null}
    </form>
  );
}

export function ItineraryStudioView({
  onOpenStampModal,
  onOpenOutFrameModal,
}: ItineraryStudioViewProps) {
  const {
    season,
    timeOfDay,
    selectedDay,
    selectedPoiId,
    itineraries,
    tripStartDates,
    past,
    future,
    reducedMotion,
    setSeason,
    setSelectedDay,
    setSelectedPoiId,
    resetSeasonItinerary,
    undo,
    redo,
  } = useTravelStore();

  const rootRef = React.useRef<HTMLElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const [wide, setWide] = React.useState(false);
  const [pane, setPane] = React.useState<MobilePane>('schedule');
  const [panel, setPanel] = React.useState<StudioPanel>(null);
  const [notice, setNotice] = React.useState('');
  const [noticeVersion, setNoticeVersion] = React.useState(0);

  const days = itineraries[season];
  const startDate = tripStartDates[season];
  const day = days.find((entry) => entry.day === selectedDay) ?? days[0];
  const selectedSpot = selectedPoiId ? POI_MAP[selectedPoiId] : undefined;
  const seasonLabel = season === 'winter' ? '冬季' : '夏季';

  const notify = React.useCallback((message: string) => {
    setNotice(message);
    setNoticeVersion((version) => version + 1);
  }, []);

  React.useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 4700);
    return () => window.clearTimeout(timer);
  }, [notice, noticeVersion]);

  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const measure = () => setWide(root.clientWidth >= 940);
    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(root);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const closePanel = React.useCallback(() => {
    setPanel(null);
    setSelectedPoiId(null);
  }, [setSelectedPoiId]);

  const openPanel = (target: Exclude<StudioPanel, null>) => {
    setSelectedPoiId(null);
    setPanel(target);
  };

  const inspect = React.useCallback((id: string) => {
    setPanel(null);
    setSelectedPoiId(id);
  }, [setSelectedPoiId]);

  const stamp = React.useCallback((spot: Spot) => {
    setPanel(null);
    setSelectedPoiId(null);
    onOpenStampModal(spot);
  }, [onOpenStampModal, setSelectedPoiId]);

  const openOutFrame = React.useCallback((spot: Spot) => {
    if (!onOpenOutFrameModal) return;
    setPanel(null);
    setSelectedPoiId(null);
    onOpenOutFrameModal(spot);
  }, [onOpenOutFrameModal, setSelectedPoiId]);

  const selectDay = (number: number) => {
    if (number !== day?.day) {
      setSelectedPoiId(null);
      setSelectedDay(number);
    }

    const target = contentRef.current;
    if (target && target.getBoundingClientRect().top < 65) {
      target.scrollIntoView({ block: 'start', behavior: reducedBehavior(reducedMotion) });
    }
  };

  const switchSeason = (value: Season) => {
    if (value === season) return;
    closePanel();
    setSeason(value);
  };

  const exportFile = async (extension: 'kml' | 'ics') => {
    try {
      const message = extension === 'kml'
        ? await downloadKmlFile(season, days, POI_MAP)
        : await downloadIcsFile(season, days, POI_MAP, startDate);
      notify(message ?? `已生成${seasonLabel} ${days.length} 日 .${extension} 文件。`);
    } catch (error) {
      notify(`导出失败。${messageOf(error)}`);
    }
  };

  const finishPanel = (message: string) => {
    closePanel();
    notify(message);
  };

  const dailyDistance = React.useMemo(() => {
    const ids = day?.spots.map((item) => item.poiId).filter((id) => Boolean(POI_MAP[id])) ?? [];
    return ids.length > 1 ? calculateRouteDistanceKm(ids, POI_MAP) : 0;
  }, [day]);

  return (
    <section
      className="jt-studio"
      ref={rootRef}
      data-itinerary-studio=""
      data-wide={wide}
      data-still={reducedMotion}
      data-theme={resolveThemeVariant(season, timeOfDay)}
      aria-label="旅行日程编辑工作台"
    >
      <style>{STUDIO_CSS}</style>
      <header className="jt-masthead">
        <div>
          <div className="jt-eyebrow">ITINERARY STUDIO　/　{season === 'winter' ? 'WINTER' : 'SUMMER'}</div>
          <h1>三十日行程手账</h1>
          <span lang="ja" className="jt-jp">一日ずつ、旅を綴る。</span>
        </div>
        <div className="jt-segment jt-season" role="group" aria-label="选择行程季节">
          <button type="button" aria-pressed={season === 'winter'} onClick={() => switchSeason('winter')}>冬季</button>
          <button type="button" aria-pressed={season === 'summer'} onClick={() => switchSeason('summer')}>夏季</button>
        </div>
      </header>

      {day ? (
        <>
          <TripDates key={season + startDate} season={season} start={startDate} onApplied={notify} />
          <div className="jt-nav-sticky">
            <DayRibbon
              days={days}
              activeDay={day.day}
              season={season}
              onSelect={selectDay}
              reducedMotion={reducedMotion}
            />
            {!wide && (
              <div className="jt-segment jt-mobile-tabs" role="group" aria-label="切换日程或地图">
                <button type="button" aria-pressed={pane === 'schedule'} onClick={() => setPane('schedule')}>
                  <Icon name="list" />日程
                </button>
                <button type="button" aria-pressed={pane === 'map'} onClick={() => setPane('map')}>
                  <Icon name="map" />地图
                </button>
              </div>
            )}
          </div>

          <div className="jt-toolbar" aria-label="行程编辑工具">
            <div className="jt-history">
              <button
                type="button"
                className="jt-btn"
                disabled={!past.length}
                title={`可撤销 ${past.length} 步`}
                onClick={() => { undo(); notify('已撤销上一步操作。'); }}
              >
                <Icon name="undo" />撤销 <span className="jt-count">{past.length}</span>
              </button>
              <button
                type="button"
                className="jt-btn"
                disabled={!future.length}
                title={`可重做 ${future.length} 步`}
                onClick={() => { redo(); notify('已重做一步操作。'); }}
              >
                <Icon name="redo" />重做 <span className="jt-count">{future.length}</span>
              </button>
            </div>
            <button type="button" className="jt-btn jt-primary jt-tool-optimize" onClick={() => openPanel('tsp')}>
              <Icon name="route" />动态规划一键优化路线 (TSP)
            </button>
            <button type="button" className="jt-btn jt-tool-library" onClick={() => openPanel('library')}>
              <Icon name="add" />从全量候补库增选景点
            </button>
            <div className="jt-exports">
              <button type="button" className="jt-btn" onClick={() => exportFile('kml')}><Icon name="download" />.kml</button>
              <button type="button" className="jt-btn" onClick={() => exportFile('ics')}><Icon name="download" />.ics</button>
            </div>
            <button type="button" className="jt-btn jt-tool-sync" onClick={() => openPanel('sync')}>
              <Icon name="sync" />跨设备同步 / 二维码 / JSON
            </button>
            <button type="button" className="jt-btn jt-danger-ink jt-tool-reset" onClick={() => openPanel('reset')}>
              <Icon name="reset" />重置本季
            </button>
          </div>

          <div ref={contentRef} className="jt-content-anchor">
            <header className="jt-day-cover" key={`${season}-${day.day}`}>
              <EditorialFrameCorner className="jt-cover-corner" size={52} corner="tr" />
              <div className="jt-day-no">
                <span>DAY</span>
                <strong>{dayNumber(day.day)}</strong>
                <small>/{dayNumber(days.length)}</small>
              </div>
              <div className="jt-day-copy">
                <div className="jt-day-place">
                  <span style={{ backgroundColor: season === 'winter' ? REGION_META[day.region].winterColor : REGION_META[day.region].summerColor }} />
                  {day.dateLabel}　·　{REGION_META[day.region].nameZh}　·　{day.baseCity}
                </div>
                <h2>{day.title}</h2>
                {startDate !== SAMPLE_START_DATES[season] && (
                  <p className="jt-sample-note">
                    原路线按{tripDateLabel(SAMPLE_START_DATES[season], day.day)}编写。
                    下方文字中的日期、星期、班次和节庆仅供参考，请按所选日期核对。
                  </p>
                )}
                <p>{day.subtitle}</p>
                <p className="jt-subtle">{day.paceSummary}</p>
              </div>
              <div className="jt-day-facts">
                <span><strong>{day.spots.length}</strong> 站</span>
                <span><strong>{km(dailyDistance)}</strong> 点间里程</span>
                <span><strong>{money(day.estimatedDailyCostJpy)}</strong> 当日单人预算（含整间房）</span>
              </div>
            </header>

            {hasSoyaRoute(day) && <SoyaGuide day={day} />}
            <div className="jt-panes">
              {(wide || pane === 'schedule') && (
                <ScheduleColumn
                  day={day}
                  days={days}
                  season={season}
                  onStamp={stamp}
                  onInspect={inspect}
                  onNotify={notify}
                  onAdd={() => openPanel('library')}
                />
              )}
              {(wide || pane === 'map') && (
                <MapColumn day={day} onStamp={stamp} onOpenOutFrame={onOpenOutFrameModal ? openOutFrame : undefined} onInspect={inspect} />
              )}
            </div>
          </div>

          {selectedSpot && (
            <StudioDialog
              key={`detail-${selectedSpot.id}`}
              title={selectedSpot.nameZh}
              kicker={<>FIELD GUIDE　/　<span lang="ja">{REGION_META[selectedSpot.region].nameJa}</span></>}
              onClose={closePanel}
              drawer
            >
              <SpotGuide
                spot={selectedSpot}
                day={day}
                season={season}
                onStamp={stamp}
                onOpenOutFrame={onOpenOutFrameModal ? openOutFrame : undefined}
              />
            </StudioDialog>
          )}

          {!selectedSpot && panel === 'library' && (
            <StudioDialog
              title="全量候补库"
              kicker={`ADD A STOP　/　DAY ${dayNumber(day.day)}`}
              onClose={closePanel}
              drawer
            >
              <SpotLibrary day={day} season={season} onInspect={inspect} onClose={closePanel} />
            </StudioDialog>
          )}

          {!selectedSpot && panel === 'tsp' && (
            <StudioDialog
              title="动态规划 · 路线优化"
              kicker={`ROUTE OPTIMIZER　/　DAY ${dayNumber(day.day)}`}
              onClose={closePanel}
              large
            >
              <OptimizationPanel days={days} current={day} season={season} onApplied={finishPanel} />
            </StudioDialog>
          )}

          {!selectedSpot && panel === 'sync' && (
            <StudioDialog title="跨设备同步" kicker="SHARE　/　QR　/　JSON" onClose={closePanel}>
              <SyncPanel onImported={finishPanel} />
            </StudioDialog>
          )}

          {!selectedSpot && panel === 'reset' && (
            <StudioDialog title={`恢复${seasonLabel}默认行程`} kicker="RESTORE ITINERARY" onClose={closePanel}>
              <div className="jt-stack">
                <p>将恢复{seasonLabel}全部 {days.length} 天的初始景点顺序、住宿与备注。另一季的行程保持不变。</p>
                <p className="jt-subtle">如需保留当前版本，可先在跨设备同步中导出 JSON。</p>
                <div className="jt-wrap jt-end">
                  <button type="button" className="jt-btn" onClick={closePanel}>保留当前行程</button>
                  <button
                    type="button"
                    className="jt-btn jt-danger"
                    onClick={() => {
                      resetSeasonItinerary(season);
                      finishPanel(`已恢复${seasonLabel}默认行程。`);
                    }}
                  >
                    <Icon name="reset" />确认重置
                  </button>
                </div>
              </div>
            </StudioDialog>
          )}
        </>
      ) : (
        <div className="jt-empty">
          <p>{seasonLabel}尚无可编辑的旅行日。</p>
          <button type="button" className="jt-btn jt-primary" onClick={() => resetSeasonItinerary(season)}>载入本季默认行程</button>
        </div>
      )}

      {notice && (
        <div className="jt-toast" key={noticeVersion} role="status" aria-live="polite">
          <span>{notice}</span>
          <button type="button" aria-label="关闭提示" onClick={() => setNotice('')}><Icon name="close" /></button>
        </div>
      )}
    </section>
  );
}

const STUDIO_CSS = `
.jt-studio{
 --jt-serif:var(--font-serif);
 --jt-radius:5px;
 --jt-pad:clamp(15px,2.2vw,25px);
 position:relative;isolation:isolate;min-width:0;width:100%;max-width:100%;
 color:var(--ink-primary);overflow-x:clip;overflow-wrap:anywhere;
 font-size:14px;line-height:1.7;container-type:inline-size;
 scroll-margin-top:15px;padding-bottom:48px
}
.jt-studio *,.jt-studio *:before,.jt-studio *:after{box-sizing:border-box}
.jt-studio :where(h1,h2,h3,h4,p){margin:0}
.jt-studio :where(button,input,textarea,select){font:inherit;color:inherit}
.jt-studio :where(button,select){cursor:pointer}
.jt-studio :where(button:disabled,select:disabled){opacity:.42;cursor:not-allowed}
.jt-studio :where(button,a,input,select,textarea):focus-visible{outline:2px solid var(--accent-secondary);outline-offset:3px}
.jt-studio :where(input:not([type=checkbox]),textarea,select){
 display:block;width:100%;min-width:0;max-width:100%;border:1px solid var(--border-dashed);
 background:var(--bg-elevated);border-radius:4px;padding:10px 11px;line-height:1.5;
 color:var(--ink-primary);font-size:14px
}
.jt-studio :where(input:not([type=checkbox]),select){min-height:42px}
.jt-studio textarea{resize:vertical;white-space:pre-wrap;overflow-wrap:anywhere}
.jt-studio input[type=checkbox]{width:17px;height:17px;margin:0;accent-color:var(--accent-primary);flex:none}
.jt-studio select{padding-right:24px;text-overflow:ellipsis}
.jt-studio :where(button,a){-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.jt-icon{width:17px;height:17px;flex:none;fill:none;stroke:currentColor;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round;vertical-align:middle}
.jt-btn,.jt-text-btn,.jt-icon-btn{
 display:inline-flex;align-items:center;justify-content:center;gap:7px;
 max-width:100%;min-width:0;min-height:42px;border:1px solid var(--border-hairline);
 background:var(--bg-surface);border-radius:var(--jt-radius);color:var(--ink-primary);
 padding:9px 13px;text-decoration:none;line-height:1.45;font-size:13px;font-weight:500;
 transition:background .2s,border-color .2s,box-shadow .2s,transform .2s
}
.jt-btn:not(:disabled):hover,.jt-icon-btn:not(:disabled):hover{background:var(--accent-soft);border-color:var(--border-dashed)}
.jt-btn.jt-primary{background:var(--accent-primary);color:var(--bg-elevated);border-color:var(--accent-primary)}
.jt-btn.jt-primary:not(:disabled):hover{background:var(--accent-primary);box-shadow:var(--shadow-glow);transform:translateY(-1px)}
.jt-btn.jt-danger{background:var(--accent-warm);border-color:var(--accent-warm);color:var(--bg-elevated)}
.jt-btn.jt-danger:not(:disabled):hover{background:var(--accent-warm);box-shadow:var(--shadow-ticket)}
.jt-btn.jt-danger-ink,.jt-warm{color:var(--accent-warm)}
.jt-btn.jt-small{min-height:36px;font-size:12px;padding:7px 10px;gap:5px}
.jt-btn.jt-small .jt-icon{width:15px;height:15px}
.jt-btn.jt-square,.jt-icon-btn{width:40px;height:40px;min-height:40px;padding:0;flex:none}
.jt-text-btn{background:none;border:0;color:var(--accent-primary);padding:4px 1px;min-height:34px;font-size:13px}
.jt-text-btn:hover{text-decoration:underline;text-underline-offset:4px}
.jt-full{width:100%}
.jt-between{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 13px;min-width:0}
.jt-wrap{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.jt-end{justify-content:flex-end}
.jt-centered{justify-content:center}
.jt-stack{display:flex;flex-direction:column;align-items:stretch;gap:20px;min-width:0}
.jt-stack>*{min-width:0;max-width:100%}
.jt-tight{gap:12px}
.jt-eyebrow{font:500 10px/1.65 Georgia,"Yu Mincho",serif;color:var(--accent-primary);letter-spacing:.2em}
.jt-jp{font:400 13px/1.75 var(--jt-serif);letter-spacing:.06em;color:var(--ink-secondary)}
.jt-subtle{color:var(--ink-secondary);font-size:12px;line-height:1.8}
.jt-tag,.jt-reservation{
 display:inline-flex;align-items:center;gap:5px;width:fit-content;max-width:100%;min-width:0;
 font-size:12px;line-height:1.5;color:var(--accent-primary);background:var(--accent-soft);
 border-radius:3px;padding:4px 8px
}
.jt-reservation{color:var(--accent-warm);border:1px solid currentColor;background:transparent}
.jt-check{display:inline-flex;align-items:center;gap:8px;min-height:36px;line-height:1.6;color:var(--ink-secondary);font-size:13px;cursor:pointer}
.jt-alert{
 border-left:3px solid var(--accent-warm);background:color-mix(in srgb,var(--accent-warm) 10%,var(--bg-elevated));
 padding:12px 14px;border-radius:2px;font-size:13px;color:var(--ink-primary);overflow-wrap:anywhere
}
.jt-alert>strong{color:var(--accent-warm)}
.jt-alert p{margin-top:4px}
.jt-feedback{font-size:13px;line-height:1.7;color:var(--accent-primary)}
.jt-feedback:empty{display:none}
.jt-highlight{
 display:flex;gap:9px;align-items:flex-start;background:var(--accent-soft);
 color:var(--accent-primary);padding:12px 14px;border-radius:3px;font-size:13px
}
.jt-highlight .jt-icon{margin-top:3px}
.jt-empty{padding:23px 18px;border:1px dashed var(--border-dashed);text-align:center;background:var(--bg-surface);border-radius:var(--jt-radius);color:var(--ink-secondary)}
.jt-empty p{margin-bottom:14px}
.jt-masthead{display:flex;align-items:center;justify-content:space-between;gap:17px;flex-wrap:wrap;padding:19px 0 23px;min-width:0}
.jt-masthead h1{font:500 clamp(27px,3.8vw,47px)/1.48 var(--jt-serif);letter-spacing:.14em;margin:5px 0}
.jt-segment{display:flex;align-items:stretch;gap:3px;background:var(--bg-tint);border:1px solid var(--border-hairline);border-radius:5px;padding:3px;min-width:0}
.jt-segment button{
 display:flex;align-items:center;justify-content:center;gap:6px;flex:1;min-width:0;
 padding:9px 14px;border:0;background:none;color:var(--ink-secondary);font-size:13px;
 min-height:39px;line-height:1.5;border-radius:3px;transition:background .2s,color .2s
}
.jt-segment button[aria-pressed=true]{background:var(--bg-elevated);color:var(--accent-primary);box-shadow:var(--shadow-ticket);font-weight:600}
.jt-season{min-width:148px}
.jt-trip-dates{
 display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px 14px;padding:12px 0 17px;
 border-top:1px solid var(--border-hairline);scroll-margin-top:90px
}
.jt-trip-dates .jt-field{gap:3px;font-size:12px}
.jt-trip-dates .jt-field input,.jt-trip-dates .jt-field select{padding:8px 10px;font-variant-numeric:tabular-nums}
.jt-trip-dates .jt-field select{min-width:94px}
.jt-date-range{margin-right:auto;display:grid;gap:2px;color:var(--ink-secondary);font-size:12px}
.jt-date-range strong{font:500 21px/1.4 var(--jt-serif);color:var(--ink-primary);font-variant-numeric:tabular-nums}
.jt-day-copy .jt-sample-note{border-inline-start:2px solid var(--accent-warm);padding-left:10px;font-size:12px;line-height:1.65}
.jt-day-chip time{display:block;white-space:nowrap;margin-top:3px;font-variant-numeric:tabular-nums;font-size:11px}
@container (max-width:700px){
 .jt-trip-dates{display:grid;grid-template-columns:minmax(90px,1fr) minmax(0,2fr);gap:8px}
 .jt-date-range{grid-column:1/-1}
 .jt-trip-dates .jt-field input,.jt-trip-dates .jt-field select{font-size:16px;padding:7px 6px;min-width:0}
 .jt-trip-dates .jt-btn:only-of-type{grid-column:1/-1}
}
.jt-nav-sticky{
 position:sticky;top:var(--travel-sticky-top,0px);z-index:13;min-width:0;
 background:var(--bg-glass);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);
 border-block:1px solid var(--border-hairline);padding:8px 0
}
.jt-ribbon{display:grid;grid-template-columns:38px minmax(0,1fr) 38px;gap:8px;align-items:center;min-width:0;max-width:100%}
.jt-arrow-btn{min-height:46px;padding:0;width:100%;border-color:transparent;background:var(--accent-soft);color:var(--accent-primary)}
.jt-prev svg{transform:rotate(180deg)}
.jt-day-track{
 display:flex;min-width:0;max-width:100%;overflow-x:auto;overflow-y:hidden;
 gap:7px;scroll-snap-type:x proximity;overscroll-behavior-inline:contain;
 scrollbar-width:thin;scrollbar-color:var(--border-dashed) transparent;padding:2px 2px 5px
}
.jt-day-track::-webkit-scrollbar{height:4px}
.jt-day-track::-webkit-scrollbar-thumb{background:var(--border-dashed);border-radius:3px}
.jt-day-chip{
 flex:0 0 91px;min-width:0;border:1px solid var(--border-hairline);border-radius:4px;
 background:var(--bg-surface);color:var(--ink-primary);padding:7px 8px;text-align:left;
 scroll-snap-align:center;transition:background .2s,border-color .2s;line-height:1.5
}
.jt-day-chip>span{display:flex;align-items:center;gap:6px;font:500 14px Georgia,serif;white-space:nowrap}
.jt-day-chip i,.jt-day-place>span{display:block;flex:none;width:8px;height:8px;border-radius:50%;box-shadow:0 0 0 1px var(--border-hairline)}
.jt-day-chip small{display:block;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;margin-top:4px;font-size:11px;color:var(--ink-secondary)}
.jt-day-chip[aria-current=step]{border-color:var(--accent-primary);background:var(--accent-soft);color:var(--accent-primary);box-shadow:inset 0 -2px 0 var(--accent-primary)}
.jt-day-chip:hover{border-color:var(--accent-primary)}
.jt-mobile-tabs{margin-top:6px;background:var(--bg-tint)}
.jt-mobile-tabs button{padding-block:6px;min-height:38px}
.jt-toolbar{display:flex;align-items:center;flex-wrap:wrap;gap:9px;padding:17px 0 22px;min-width:0}
.jt-history,.jt-exports{display:flex;gap:5px;min-width:0}
.jt-history .jt-btn,.jt-exports .jt-btn{padding-inline:10px}
.jt-count{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 4px;font:11px Georgia,serif;background:var(--accent-soft);border-radius:9px;color:var(--accent-primary)}
.jt-content-anchor{scroll-margin-top:105px;min-width:0}
.jt-studio[data-wide=false] .jt-content-anchor{scroll-margin-top:151px}
.jt-day-cover{
 position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto;
 gap:clamp(17px,3cqw,35px);align-items:center;padding:var(--jt-pad);
 background:var(--hero-gradient);border:1px solid var(--border-hairline);border-radius:var(--jt-radius);
 margin-bottom:25px;animation:jt-turn-page .32s ease-out;overflow:hidden
}
@keyframes jt-turn-page{from{opacity:.5;transform:translateY(5px)}to{opacity:1;transform:none}}
.jt-cover-corner{position:absolute;right:3px;top:3px;opacity:.43;color:var(--accent-primary);pointer-events:none}
.jt-day-no{display:grid;grid-template-columns:auto auto;align-items:end;color:var(--accent-primary)}
.jt-day-no>span{grid-column:1/-1;font:11px Georgia,serif;letter-spacing:.31em}
.jt-day-no strong{font:italic 57px/1.05 Georgia,serif}
.jt-day-no small{font:15px Georgia,serif;opacity:.72;margin:0 0 6px 3px}
.jt-day-copy{min-width:0}
.jt-day-place{display:flex;align-items:center;gap:7px;font-size:12px;letter-spacing:.045em;color:var(--accent-primary)}
.jt-day-copy h2{font:500 clamp(22px,2.65cqw,32px)/1.5 var(--jt-serif);letter-spacing:.09em;margin:6px 0}
.jt-day-copy p{font-size:13px;color:var(--ink-secondary)}
.jt-day-copy p+p{margin-top:5px}
.jt-day-facts{display:grid;gap:7px;padding:8px 22px 8px 20px;border-left:1px dashed var(--border-dashed);font-size:12px;color:var(--ink-secondary)}
.jt-day-facts strong{font:500 17px Georgia,serif;color:var(--accent-primary);font-variant-numeric:tabular-nums}
.jt-panes{display:grid;grid-template-columns:minmax(0,1fr);gap:25px;align-items:start;min-width:0}
.jt-studio[data-wide=true] .jt-panes{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.jt-panes>*{min-width:0;max-width:100%}
.jt-schedule{display:flex;flex-direction:column;gap:25px;min-width:0}
.jt-section-heading{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap;margin-bottom:14px}
.jt-section-heading h3{
 display:flex;align-items:center;gap:9px;font:500 20px/1.45 var(--jt-serif);
 letter-spacing:.085em;color:var(--ink-primary)
}
.jt-section-heading h3 .jt-icon{width:21px;height:21px;color:var(--accent-primary)}
.jt-timeline-help{margin:-6px 0 16px}
.jt-timeline{position:relative;display:flex;flex-direction:column;gap:20px;min-width:0}
.jt-timeline:before{content:"";position:absolute;left:15px;top:18px;bottom:25px;border-left:1px dashed var(--border-dashed)}
.jt-stop{position:relative;display:grid;grid-template-columns:32px minmax(0,1fr);gap:10px;min-width:0}
.jt-stop-marker{
 position:relative;display:grid;place-items:center;align-self:start;margin-top:9px;width:31px;height:31px;
 border:1.6px solid;border-radius:50%;font:italic 15px Georgia,serif;
 background:var(--bg-elevated);color:var(--accent-primary);z-index:1
}
.jt-stop-box{
 min-width:0;background:var(--bg-surface);border:1px solid var(--border-hairline);
 border-radius:var(--jt-radius);box-shadow:var(--shadow-ticket)
}
.jt-dragging .jt-stop-box{box-shadow:var(--shadow-glow);background:var(--bg-elevated);border-color:var(--accent-primary)}
.jt-stop-top{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:5px;align-items:center;padding:7px 9px 7px 5px}
.jt-drag-handle{
 display:inline-flex;justify-content:center;align-items:center;min-width:0;
 width:34px;height:42px;cursor:grab!important;touch-action:none!important;user-select:none;
 background:transparent;color:var(--ink-secondary);border:0;border-radius:4px;padding:0
}
.jt-drag-handle:hover{color:var(--accent-primary);background:var(--accent-soft)}
.jt-dragging .jt-drag-handle{cursor:grabbing!important}
.jt-spot-title{
 display:flex;min-width:0;max-width:100%;align-items:center;justify-content:flex-start;
 gap:7px;text-align:left;font:500 18px/1.55 var(--jt-serif)!important;letter-spacing:.045em;
 color:var(--ink-primary);padding:3px 0;background:none;border:0;overflow-wrap:anywhere
}
button.jt-spot-title:hover{color:var(--accent-primary)}
.jt-spot-title .jt-icon{width:16px;height:16px;color:var(--accent-primary);flex:none}
.jt-reorder-buttons{display:flex;gap:3px}
.jt-reorder-buttons .jt-icon-btn{width:30px;height:34px;min-height:34px;font-size:18px;line-height:1;background:transparent;border-color:transparent;color:var(--accent-primary)}
.jt-ticket{min-width:0;max-width:100%;overflow-wrap:anywhere}
.jt-ticket-time{font:500 14px/1.5 Georgia,var(--jt-serif);letter-spacing:.03em;white-space:normal}
.jt-ticket-duration{font-size:12px;line-height:1.6;white-space:normal}
.jt-ticket-summary{display:flex;flex-direction:column;align-items:flex-start;gap:8px;min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;font-size:14px;line-height:1.8;text-align:left}
.jt-ticket-summary>span{max-width:100%}
.jt-ticket-more{font-size:13px;line-height:1.85;color:var(--ink-secondary)}
.jt-ticket-more p+p{margin-top:6px}
.jt-food{display:block;padding:6px 9px;background:var(--accent-soft);color:var(--accent-primary);font-size:13px;border-radius:3px}
.jt-badges{display:flex;flex-wrap:wrap;align-items:center;gap:5px;min-width:0;max-width:100%}
.jt-badges>span{display:inline-flex;align-items:center;gap:5px;min-width:0;max-width:100%;padding:3px 7px;background:var(--accent-soft);border:1px solid var(--border-hairline);color:var(--accent-primary);font-size:11px;line-height:1.6;border-radius:3px;white-space:normal;overflow-wrap:anywhere}
.jt-badges i{display:grid;place-items:center;flex:none;width:15px;height:15px;font:italic 11px Georgia,serif;border:1px solid currentColor;border-radius:50%}
.jt-stop-edit{padding:14px;display:flex;flex-direction:column;gap:12px;min-width:0}
.jt-note-editor{display:flex;flex-direction:column;gap:7px;min-width:0}
.jt-note-editor label{display:grid;gap:6px;min-width:0}
.jt-note-editor label>span,.jt-field>span{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--ink-secondary)}
.jt-note-editor textarea{min-height:55px;font-size:13px;background:var(--bg-glass);padding:8px 10px;border-style:dashed}
.jt-stop-actions{display:flex;flex-wrap:wrap;align-items:center;gap:7px;min-width:0}
.jt-stop-actions select{width:130px;flex:1 1 114px;min-width:0;min-height:36px;font-size:12px;padding:7px 18px 7px 8px}
.jt-wave{display:block;color:var(--accent-primary);opacity:.33}
.jt-transport{min-width:0}
.jt-paper{padding:var(--jt-pad);border:1px solid var(--border-hairline);border-radius:var(--jt-radius);background:var(--bg-surface);box-shadow:var(--shadow-ticket);min-width:0}
.jt-paper h4{font:500 17px/1.65 var(--jt-serif)}
.jt-paper p{color:var(--ink-secondary);font-size:13px;line-height:1.9}
.jt-hotel-name{letter-spacing:.06em}
.jt-price{color:var(--accent-primary);font:500 17px/1.5 Georgia,var(--jt-serif)}
.jt-weather{background:var(--hero-gradient)}
.jt-weather .jt-weather-note{color:var(--accent-primary);padding-bottom:11px;margin-bottom:11px;border-bottom:1px dashed var(--border-dashed)}
.jt-map-column{min-width:0;align-self:stretch;position:relative}
.jt-map-sticky{display:flex;flex-direction:column;min-width:0;border:1px solid var(--border-hairline);border-radius:var(--jt-radius);background:var(--bg-surface);box-shadow:var(--shadow-ticket)}
.jt-studio[data-wide=true] .jt-map-sticky{position:sticky;top:calc(var(--travel-sticky-top,0px) + 102px)}
.jt-map-header{padding:15px 17px 10px}
.jt-map-header .jt-section-heading{margin-bottom:6px}
.jt-map-host{isolation:isolate;position:relative;min-width:0;width:100%;max-width:100%;overflow:hidden;background:var(--bg-tint)}
.jt-map-host .jt-live-map{max-width:100%;min-width:0}
.jt-map-host .jt-map-height{height:clamp(370px,59vh,710px);height:clamp(370px,59dvh,710px);width:100%;min-width:0}
.jt-map-stations{padding:12px 15px 15px;display:grid;gap:9px;min-width:0}
.jt-map-stations>.jt-wrap{max-height:133px;overflow-y:auto;overscroll-behavior:contain;align-content:start;padding:2px}
.jt-map-stations button{
 display:inline-flex;align-items:center;gap:5px;padding:6px 9px;
 border:1px solid var(--border-hairline);background:var(--bg-elevated);color:var(--ink-primary);
 border-radius:3px;max-width:100%;font-size:12px;line-height:1.5;text-align:left
}
.jt-map-stations button:hover{border-color:var(--accent-primary)}
.jt-map-stations i{font:italic 14px Georgia,serif;color:var(--accent-primary)}
.jt-dialog{
 position:fixed;inset:0;margin:auto;padding:0;border:1px solid var(--border-hairline);
 border-radius:8px;background:var(--bg-elevated);color:var(--ink-primary);
 width:min(600px,calc(100% - 32px));max-width:calc(100% - 32px);
 height:fit-content;max-height:90vh;max-height:90dvh;overflow:hidden;
 box-shadow:0 20px 90px #06152647;z-index:1000;overscroll-behavior:contain
}
.jt-dialog[open]{display:flex;animation:jt-modal-in .24s ease-out}
.jt-dialog::backdrop{background:rgba(8,21,37,.48);backdrop-filter:blur(4px)}
.jt-dialog-large{width:min(815px,calc(100% - 32px))}
@keyframes jt-modal-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.jt-dialog.jt-drawer{inset:0 0 0 auto;margin:0;width:min(525px,100%);max-width:100%;height:100vh;height:100dvh;max-height:100vh;max-height:100dvh;border-radius:0;border-right:0}
.jt-dialog.jt-drawer[open]{animation:jt-drawer-in .3s cubic-bezier(.2,.74,.3,1)}
@keyframes jt-drawer-in{from{transform:translateX(100%)}to{transform:none}}
.jt-dialog-body{display:flex;flex-direction:column;min-width:0;width:100%;max-height:inherit;overflow:hidden}
.jt-dialog-head{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:20px 23px 18px;background:var(--hero-gradient);border-bottom:1px solid var(--border-hairline);flex:none;min-width:0}
.jt-dialog-head>div{min-width:0}
.jt-dialog-head h2{margin:5px 0 0;font:500 23px/1.5 var(--jt-serif);letter-spacing:.07em;overflow-wrap:anywhere}
.jt-dialog-scroll{min-height:0;min-width:0;flex:1 1 auto;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding:23px;scrollbar-width:thin;scrollbar-color:var(--border-dashed) transparent}
.jt-sheet-grip{display:none}
.jt-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.jt-form-grid label,.jt-field{display:flex;flex-direction:column;gap:7px;min-width:0;max-width:100%;color:var(--ink-secondary);font-size:13px;line-height:1.6}
.jt-form-grid label>input,.jt-form-grid label>select,.jt-field>input,.jt-field>select,.jt-field>textarea{color:var(--ink-primary)}
.jt-sticky-actions{position:sticky;bottom:-23px;z-index:3;display:flex;flex-direction:column;align-items:stretch;gap:7px;padding:15px 0;background:var(--bg-elevated);border-top:1px solid var(--border-hairline)}
.jt-sticky-actions small{text-align:center;color:var(--ink-secondary);font-size:11px}
.jt-sticky-actions .jt-btn{min-height:46px}
.jt-comparison-numbers{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid var(--border-hairline);background:var(--bg-tint);border-radius:4px}
.jt-comparison-numbers>div{display:grid;gap:5px;align-content:center;padding:14px 10px;border-left:1px solid var(--border-hairline);min-width:0}
.jt-comparison-numbers>div:first-child{border-left:0}
.jt-comparison-numbers small{color:var(--ink-secondary);font-size:12px}
.jt-comparison-numbers strong{font:500 20px/1.4 Georgia,var(--jt-serif);color:var(--accent-primary);font-variant-numeric:tabular-nums}
.jt-comparison{border:1px solid var(--border-hairline);border-radius:4px;overflow:hidden}
.jt-comparison>.jt-between{padding:13px 15px;border-bottom:1px solid var(--border-hairline)}
.jt-comparison h3{font:500 17px Georgia,serif;color:var(--accent-primary)}
.jt-route-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
.jt-route-pair>div{padding:14px;min-width:0}
.jt-route-pair>div+div{background:var(--accent-soft);border-left:1px dashed var(--border-dashed)}
.jt-route-pair h4{font-size:13px;line-height:1.6;margin:0 0 10px;color:var(--ink-secondary)}
.jt-sequence{list-style:none;padding:0;margin:0;display:grid;gap:9px}
.jt-sequence li{display:flex;align-items:flex-start;gap:8px;line-height:1.6;font-size:13px;overflow-wrap:anywhere}
.jt-sequence li>span{flex:none;display:grid;place-items:center;width:21px;height:21px;border:1px solid var(--border-dashed);border-radius:50%;font:12px Georgia,serif;color:var(--accent-primary)}
.jt-library-filters{display:flex;flex-direction:column;gap:12px;min-width:0;padding-bottom:14px;border-bottom:1px dashed var(--border-dashed)}
.jt-library-results{display:grid;gap:13px;grid-template-columns:minmax(0,1fr)}
.jt-result{display:flex;flex-direction:column;gap:8px;min-width:0;border:1px solid var(--border-hairline);border-radius:4px;background:var(--bg-surface);padding:15px}
.jt-result-meta{display:flex;gap:5px 12px;flex-wrap:wrap;font-size:11px;color:var(--ink-secondary)}
.jt-result .jt-spot-title{font-size:18px!important}
.jt-result .jt-between{margin-top:5px}
.jt-sync-section{display:grid;gap:13px;grid-template-columns:minmax(0,1fr)}
.jt-sync-section+.jt-sync-section{padding-top:19px;border-top:1px dashed var(--border-dashed)}
.jt-sync-section h3,.jt-detail-block h3,.jt-stamp-preview h3{font:500 18px/1.6 var(--jt-serif);letter-spacing:.055em}
.jt-copy-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center}
.jt-copy-row input{white-space:nowrap;text-overflow:ellipsis}
.jt-qr{display:grid;justify-items:center;text-align:center;gap:12px;min-width:0;padding:7px 0}
.jt-qr img{display:block;max-width:100%;width:min(100%,270px);height:auto;aspect-ratio:1;object-fit:contain;background:white;border:8px solid #fff;box-shadow:var(--shadow-ticket);image-rendering:pixelated}
.jt-guide-top{display:flex;flex-direction:column;gap:13px;min-width:0}
.jt-address-card{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:17px;background:var(--bg-tint);border:1px dashed var(--border-dashed);border-radius:5px}
.jt-address-card small{font:13px var(--jt-serif);letter-spacing:.07em;color:var(--ink-secondary)}
.jt-address-card strong{font:500 25px/1.55 var(--jt-serif);letter-spacing:.08em;user-select:text}
.jt-coordinates{display:flex;align-items:center;gap:6px;color:var(--ink-secondary);font:14px/1.7 Georgia,serif;font-variant-numeric:tabular-nums}
.jt-detail-block{padding-top:17px;border-top:1px dashed var(--border-dashed);min-width:0}
.jt-detail-block h3{margin-bottom:11px;color:var(--accent-primary)}
.jt-detail-block>div{display:flex;flex-direction:column;align-items:stretch;gap:11px;min-width:0}
.jt-detail-block p{font-size:14px;line-height:1.95;white-space:pre-line;overflow-wrap:anywhere}
.jt-detail-block blockquote{margin:4px 0;padding:15px 17px;background:var(--bg-tint);border-left:2px solid var(--accent-secondary);font:14px/1.9 var(--jt-serif)}
.jt-detail-block blockquote p{margin:9px 0}
.jt-detail-block blockquote small{color:var(--ink-secondary)}
.jt-stamp-preview{display:grid;grid-template-columns:106px minmax(0,1fr);gap:18px;align-items:center;padding:17px;border:1px dashed var(--border-dashed);border-radius:5px;background:var(--bg-surface)}
.jt-stamp-preview svg{max-width:100%;height:auto}
.jt-stamp-preview h3{font-size:16px;margin:5px 0}
.jt-stamp-preview p{font-size:12px;color:var(--ink-secondary);margin:5px 0 9px}
.jt-guide-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.jt-toast{
 position:fixed;bottom:calc(24px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);
 display:flex;align-items:center;justify-content:space-between;gap:15px;
 width:max-content;max-width:calc(100% - 32px);z-index:100;
 padding:11px 14px 11px 18px;background:var(--ink-primary);color:var(--bg-elevated);
 border-radius:5px;box-shadow:var(--shadow-ticket);font-size:13px;line-height:1.7;
 animation:jt-toast-in .25s ease-out
}
.jt-toast button{display:grid;place-items:center;flex:none;width:28px;height:28px;border:0;background:transparent;color:inherit;padding:0}
@keyframes jt-toast-in{from{opacity:0;transform:translate(-50%,8px)}to{opacity:1;transform:translate(-50%,0)}}
@container (max-width:780px){
 .jt-day-cover{grid-template-columns:auto minmax(0,1fr);gap:15px 20px;padding:18px}
 .jt-day-facts{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:10px 21px;border-left:0;border-top:1px dashed var(--border-dashed);padding:13px 0 0}
 .jt-day-no strong{font-size:47px}
 .jt-day-no small{font-size:13px}
 .jt-map-host .jt-map-height{height:clamp(360px,61dvh,660px)}
}
@container (max-width:590px){
 .jt-masthead{gap:13px;padding:14px 0 17px}
 .jt-masthead h1{font-size:27px;letter-spacing:.095em}
 .jt-masthead .jt-jp{font-size:12px}
 .jt-eyebrow{letter-spacing:.14em;font-size:9px}
 .jt-season{min-width:122px}
 .jt-season button{padding:7px 10px;min-height:35px}
 .jt-ribbon{grid-template-columns:32px minmax(0,1fr) 32px;gap:5px}
 .jt-arrow-btn{min-height:45px}
 .jt-day-chip{flex-basis:84px;padding:7px}
 .jt-day-chip>span{font-size:13px}
 .jt-day-chip small{font-size:11px}
 .jt-day-track{gap:6px}
 .jt-nav-sticky{padding:6px 0}
 .jt-toolbar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:14px 0 18px}
 .jt-toolbar>.jt-btn{width:100%;padding:10px 7px;min-height:43px;font-size:12px;gap:6px}
 .jt-history,.jt-exports{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
 .jt-history .jt-btn,.jt-exports .jt-btn{padding:8px 4px;gap:4px;font-size:12px}
 .jt-history .jt-icon,.jt-exports .jt-icon{width:14px;height:14px}
 .jt-count{min-width:15px;height:15px;padding:0 2px;font-size:10px}
 .jt-tool-optimize{grid-row:2;grid-column:1/-1}
 .jt-tool-library{grid-row:3;grid-column:1/-1}
 .jt-tool-sync{grid-row:4;grid-column:1/-1}
 .jt-tool-reset{grid-row:5;grid-column:1/-1}
 .jt-exports{grid-column:2;grid-row:1}
 .jt-day-cover{padding:15px 13px;gap:12px}
 .jt-day-no strong{font-size:38px}
 .jt-day-no small{font-size:11px}
 .jt-day-copy h2{font-size:21px;letter-spacing:.055em}
 .jt-day-place{font-size:11px;padding-right:13px}
 .jt-day-copy p{font-size:12px}
 .jt-day-facts{gap:8px 13px;font-size:11px}
 .jt-day-facts strong{font-size:15px}
 .jt-day-cover{margin-bottom:20px}
 .jt-cover-corner{width:35px;height:35px}
 .jt-section-heading h3{font-size:19px}
 .jt-stop{grid-template-columns:25px minmax(0,1fr);gap:7px}
 .jt-stop-marker{width:25px;height:25px;font-size:12px;margin-top:15px}
 .jt-timeline:before{left:12px}
 .jt-stop-top{grid-template-columns:30px minmax(0,1fr) auto;gap:3px;padding:6px 5px 6px 3px}
 .jt-drag-handle{width:30px;height:42px}
 .jt-spot-title{font-size:16px!important;letter-spacing:.025em;gap:4px}
 .jt-spot-title .jt-icon{width:14px;height:14px}
 .jt-reorder-buttons{gap:0}
 .jt-reorder-buttons .jt-icon-btn{width:28px;height:36px;min-height:36px}
 .jt-stop-edit{padding:11px}
 .jt-stop-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
 .jt-stop-actions select{grid-column:1/-1;width:100%;min-height:42px;font-size:16px}
 .jt-stop-actions .jt-btn{width:100%;padding:8px 4px;min-height:40px;gap:4px}
 .jt-ticket-summary{font-size:13px}
 .jt-ticket-time{font-size:13px}
 .jt-ticket-duration{font-size:11px}
 .jt-note-editor textarea{font-size:16px}
 .jt-studio :where(input:not([type=checkbox]),textarea,select){font-size:16px}
 .jt-map-header{padding:14px}
 .jt-map-stations{padding:12px}
 .jt-paper{padding:16px}
 .jt-stack{gap:16px}
 .jt-tight{gap:11px}
 .jt-schedule{gap:21px}
 .jt-form-grid{gap:10px}
}
@container (max-width:355px){
 .jt-masthead{align-items:start;flex-direction:column}
 .jt-toolbar{grid-template-columns:minmax(0,1fr)}
 .jt-toolbar>*{grid-column:1!important;grid-row:auto!important}
 .jt-history .jt-btn,.jt-exports .jt-btn{padding-inline:8px}
 .jt-day-cover{grid-template-columns:minmax(0,1fr)}
 .jt-day-no{display:flex;align-items:center;gap:6px}
 .jt-day-no strong{font-size:30px}
 .jt-day-no small{margin:0}
 .jt-stop{grid-template-columns:minmax(0,1fr)}
 .jt-stop-marker{display:none}
 .jt-timeline:before{display:none}
 .jt-stop-top{gap:4px}
}
@media(max-width:640px){
 .jt-dialog,.jt-dialog-large{width:calc(100% - 20px);max-width:calc(100% - 20px);max-height:94vh;max-height:94dvh}
 .jt-dialog.jt-drawer{
  inset:auto 0 0 0;margin:0;width:100%;max-width:100%;
  height:90vh;height:90dvh;max-height:94vh;max-height:94dvh;
  border-radius:17px 17px 0 0;border-bottom:0
 }
 .jt-dialog.jt-drawer[open]{animation:jt-sheet-in .32s cubic-bezier(.2,.74,.3,1)}
 @keyframes jt-sheet-in{from{transform:translateY(100%)}to{transform:none}}
 .jt-sheet-grip{display:block;flex:none;width:42px;height:4px;margin:10px auto 3px;border-radius:5px;background:var(--border-dashed)}
 .jt-dialog-head{padding:15px 16px;gap:10px}
 .jt-dialog-head h2{font-size:21px;letter-spacing:.055em}
 .jt-dialog-scroll{padding:16px 15px calc(16px + env(safe-area-inset-bottom,0px))}
 .jt-sticky-actions{bottom:calc(-16px - env(safe-area-inset-bottom,0px));padding:13px 0 calc(13px + env(safe-area-inset-bottom,0px))}
 .jt-dialog :where(input:not([type=checkbox]),textarea,select){font-size:16px}
 .jt-dialog .jt-btn{padding-inline:11px}
 .jt-dialog .jt-btn.jt-small{font-size:12px}
 .jt-dialog .jt-segment button{font-size:13px;padding:8px}
 .jt-dialog .jt-stack{gap:17px}
 .jt-dialog .jt-tight{gap:11px}
 .jt-comparison-numbers{grid-template-columns:repeat(2,minmax(0,1fr))}
 .jt-comparison-numbers>div{padding:12px}
 .jt-comparison-numbers>div:nth-child(3){border-left:0}
 .jt-comparison-numbers>div:nth-child(n+3){border-top:1px solid var(--border-hairline)}
 .jt-comparison-numbers strong{font-size:19px}
 .jt-route-pair{grid-template-columns:minmax(0,1fr)}
 .jt-route-pair>div+div{border-left:0;border-top:1px dashed var(--border-dashed)}
 .jt-sequence{gap:7px}
 .jt-result{padding:13px}
 .jt-address-card{padding:15px}
 .jt-address-card strong{font-size:23px}
 .jt-stamp-preview{grid-template-columns:86px minmax(0,1fr);gap:13px;padding:13px}
 .jt-guide-actions{gap:7px}
 .jt-guide-actions .jt-btn{font-size:13px;padding-inline:6px;gap:5px}
 .jt-toast{bottom:calc(15px + env(safe-area-inset-bottom,0px))}
}
.jt-studio[data-still=true] *{animation:none!important;transition:none!important}
@media(prefers-reduced-motion:reduce){.jt-studio *{animation:none!important;transition:none!important}}
`;
