import * as React from 'react';
import {
  ArrowRight,
  CalendarDays,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Compass,
  Film,
  LocateFixed,
  MapPinned,
  Route,
  Search,
  X,
} from 'lucide-react';
import { SeichiMap } from '@/components/map/SeichiMap';
import { hasSoyaRoute, SOYA, SOYA_DAY } from '@/data/soya-route';
import { SoyaGuide } from './SoyaGuide';
import type { HomeMapScope } from '@/components/map/mapLayout';
import { POI_MAP, resolveCanonicalPoiId } from '@/data/pois';
import { useTravelStore } from '@/store/useTravelStore';
import type { DayPlan, Spot } from '@/types/travel';
import {
  FIRST_TRIP_DATE,
  LAST_TRIP_DATE,
  isTripStartDate,
  tripRangeLabel,
} from '@/utils/tripDates';
import '@/styles/home-map.css';
import { HomeOffline } from '@/web/OfflinePanel';

export interface HomeMapHandle {
  focusSpot: (spot: Spot) => void;
}

interface HomeMapProps {
  activeDay: DayPlan;
  onSearch: () => void;
  onOpenStampModal: (spot: Spot) => void;
  onOpenOutFrameModal: (spot: Spot) => void;
  onOpenItinerary: () => void;
  onOpenWorks: () => void;
  onOpenOutFrame: () => void;
}

type Sheet = 'help' | 'date' | null;
type Target = { poiId: string | null };

function scrollToMap(element: HTMLElement | null) {
  if (!element) return;
  const rect = element.getBoundingClientRect();
  const top = document.querySelector('.sj-topbar')?.getBoundingClientRect().bottom ?? 0;
  const dock = document.querySelector('.mobile-bottom-dock')?.getBoundingClientRect().height ?? 0;
  if (rect.top < top || rect.bottom > window.innerHeight - dock) {
    element.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
}

/** The home map presents a day or the full catalogue without changing the editor's filters. */
export const HomeMap = React.forwardRef<HomeMapHandle, HomeMapProps>(function HomeMap({
  activeDay,
  onSearch,
  onOpenStampModal,
  onOpenOutFrameModal,
  onOpenItinerary,
  onOpenWorks,
  onOpenOutFrame,
}, ref) {
  const season = useTravelStore((s) => s.season);
  const days = useTravelStore((s) => s.itineraries[s.season]);
  const startDate = useTravelStore((s) => s.tripStartDates[s.season]);
  const setStartDate = useTravelStore((s) => s.setTripStartDate);
  const setDay = useTravelStore((s) => s.setSelectedDay);
  const setSelectedPoiId = useTravelStore((s) => s.setSelectedPoiId);
  const [scope, setScope] = React.useState<HomeMapScope>('day');
  const [target, setTarget] = React.useState<Target>();
  const [sheet, setSheet] = React.useState<Sheet>(null);
  const [draftDate, setDraftDate] = React.useState(startDate);
  const [dateError, setDateError] = React.useState('');
  const mapArea = React.useRef<HTMLDivElement>(null);
  const dialog = React.useRef<HTMLDialogElement>(null);
  const isWinter = season === 'winter';
  const activeNumber = activeDay.day;
  const seasonName = isWinter ? '冬季' : '夏季';
  const stops = React.useMemo(() => activeDay.spots.flatMap((item) => {
    const spot = POI_MAP[item.poiId];
    return spot ? [{ spot, item }] : [];
  }), [activeDay.spots]);

  React.useEffect(() => {
    if (sheet && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [sheet]);

  React.useEffect(() => {
    setTarget(undefined);
    setScope('day');
  }, [season, activeNumber]);

  const locate = React.useCallback((spot: Spot) => {
    const entity = resolveCanonicalPoiId(spot.id) ?? spot.id;
    const inDay = stops.some(({ spot: item }) => (resolveCanonicalPoiId(item.id) ?? item.id) === entity);
    const inSoya = !inDay && (spot.id === SOYA.cape || spot.id === SOYA.terminal ||
      spot.id === SOYA.station || spot.id === SOYA.returnStop) &&
      days[SOYA_DAY - 1]?.spots.some((item) => item.poiId === spot.id);
    if (inSoya) setDay(SOYA_DAY);
    setScope(inDay || inSoya ? 'day' : 'all');
    setTarget({ poiId: spot.id });
    window.requestAnimationFrame(() => scrollToMap(mapArea.current));
  }, [stops, days, setDay]);

  React.useImperativeHandle(ref, () => ({ focusSpot: locate }), [locate]);

  function showScope(next: HomeMapScope) {
    setScope(next);
    setTarget({ poiId: null });
  }

  function changeDay(next: number) {
    if (next < 1 || next > days.length) return;
    setSelectedPoiId(null);
    setDay(next);
    showScope('day');
  }

  function openDates() {
    setDraftDate(startDate);
    setDateError('');
    setSheet('date');
  }

  function closeSheet() {
    dialog.current?.close();
    setSheet(null);
  }

  function useShortcut(action: () => void) {
    closeSheet();
    action();
  }

  function openDay() {
    setSelectedPoiId(null);
    onOpenItinerary();
  }

  const dateLabel = activeDay.dateLabel.replace(/年/, ' · ').replace(/[（(]/, ' ').replace(/[）)]/, '');
  const dayStepper = (
    <div className="hm-days" role="group" aria-label="切换地图日期">
      <button type="button" aria-label="地图上一天" disabled={activeNumber <= 1}
        onClick={() => changeDay(activeNumber - 1)}><ChevronLeft /></button>
      <label className="hm-day-select">
        <strong>第 {activeNumber} 天</strong><ChevronDown size={14} aria-hidden="true" />
        <select aria-label="选择地图行程日" value={activeNumber}
          onChange={(event) => changeDay(Number(event.target.value))}>
          {days.map((day) => (
            <option key={day.day} value={day.day}>第 {day.day} 天 · {day.baseCity} · {day.dateLabel}</option>
          ))}
        </select>
      </label>
      <button type="button" aria-label="地图下一天" disabled={activeNumber >= days.length}
        onClick={() => changeDay(activeNumber + 1)}><ChevronRight /></button>
    </div>
  );

  return (
    <section className="hm-home" aria-labelledby="hm-heading">
      <div className="hm-heading-row">
        <div className="hm-intro">
          <h1 id="hm-heading">巡礼地图</h1>
          <span>点选地图标记，查看取景地、导航或制作出框画。</span>
        </div>
        <div className="hm-actions">
          <div className="hm-quick-tools">
            {import.meta.env.VITE_APP_TARGET !== 'android' && <HomeOffline />}
            <button type="button" onClick={() => setSheet('help')} className="hm-guide">
              <CircleHelp size={16} aria-hidden="true" />使用指南
            </button>
          </div>
          <button type="button" className="hm-search" onClick={onSearch} aria-label="搜索地点、作品或行程">
            <Search size={18} aria-hidden="true" /><span>搜索地点、作品或行程</span>
            <kbd>{typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>
          </button>
        </div>
      </div>
      <div className="hm-layout">
        <div ref={mapArea} className="hm-map">
          <div className="hm-mapbar">
            <div className="hm-scope" role="group" aria-label="地图显示范围">
              <button type="button" aria-pressed={scope === 'day'} onClick={() => showScope('day')}>
                <Route size={16} aria-hidden="true" />当日路线
              </button>
              <button type="button" aria-pressed={scope === 'all'} onClick={() => showScope('all')}>
                <MapPinned size={16} aria-hidden="true" />全部地点
              </button>
            </div>
            <button type="button" className="hm-recenter" onClick={() => showScope(scope)} aria-label="重置地图视野">
              <LocateFixed size={17} aria-hidden="true" />复位
            </button>
          </div>
          <SeichiMap
            className="hm-board" heightClass="hm-viewport"
            homeScope={scope} homeRequest={target}
            onOpenStampModal={onOpenStampModal} onOpenOutFrameModal={onOpenOutFrameModal}
            onOpenDetails={(spot) => {
              const contains = (day: DayPlan) => day.spots.some((item) => item.poiId === spot.id);
              const matchedDay = contains(activeDay) ? activeDay : days.find(contains);
              if (matchedDay) setDay(matchedDay.day);
              setSelectedPoiId(spot.id);
              onOpenItinerary();
            }}
          />
        </div>

        <aside className="hm-plan" aria-label="当日路线与日程">
          <div className="hm-plan-head">
            <div className="hm-place-row">
              <div className="hm-place" aria-live="polite">
                <span>{seasonName}</span>
                <h2>{activeDay.baseCity}</h2>
              </div>
              {dayStepper}
            </div>
            <div className="hm-calendar">
              <time dateTime={activeDay.dateISO}>{dateLabel}</time>
              <button type="button" onClick={openDates} aria-label="设置出发日期">
                <CalendarDays size={14} aria-hidden="true" />改出发日
              </button>
            </div>
          </div>
          {hasSoyaRoute(activeDay) && <SoyaGuide day={activeDay} />}
          <div className="hm-stops">
            <div className="hm-route-label">
              <span>{stops.length} 个地点</span><span>选一站，在地图上查看</span>
            </div>
            <ol key={season + activeDay.day} aria-label="当日站点">
              {stops.map(({ spot, item }, index) => (
                <li key={spot.id + '-' + index}>
                  <button type="button" className="hm-stop" data-spot={spot.id}
                    onClick={() => locate(spot)}
                    aria-label={`在地图上查看第 ${index + 1} 站，${spot.nameZh}`}>
                    <span className="hm-time">{item.timeSlot.split(/[–—~～-]/)[0]}</span>
                    <i aria-hidden="true" />
                    <span className="hm-stop-name">{spot.nameZh}</span>
                    <ChevronRight size={15} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ol>
            {stops.length === 0 && (
              <div className="hm-blank">
                <p>这天还没有安排。去全部地点挑一站吧。</p>
                <button type="button" onClick={() => showScope('all')}>浏览全部地点</button>
              </div>
            )}
          </div>
          <div className="hm-plan-end">
            <button type="button" className="hm-primary" onClick={openDay}>查看与编辑行程 <ArrowRight size={18} /></button>
          </div>
        </aside>
      </div>
      {sheet && (
        <dialog ref={dialog} className="hm-sheet" aria-labelledby="hm-sheet-name"
          onCancel={closeSheet} onClick={(e) => { if (e.target === e.currentTarget) closeSheet(); }}>
          <div className="hm-sheet-card">
            <div className="hm-sheet-header">
              <h2 id="hm-sheet-name">{sheet === 'help' ? '从哪里开始？' : `设置${seasonName}出发日`}</h2>
              <button type="button" aria-label="关闭窗口" onClick={closeSheet}><X size={20} /></button>
            </div>
            {sheet === 'help' ? (
              <div className="hm-steps">
                <button type="button" onClick={() => useShortcut(onSearch)}>
                  <Compass /><span><b>找一个地点</b>输入地名或作品名，选择地点后会在地图上打开详情。</span><ChevronRight />
                </button>
                <button type="button" onClick={openDates}>
                  <CalendarDays /><span><b>按自己的日期出发</b>先选冬季或夏季，再设置出发日。两季路线各有 30 天，可以单独调整。</span><ChevronRight />
                </button>
                <button type="button" onClick={() => useShortcut(onOpenWorks)}>
                  <Film /><span><b>按作品逛取景地</b>从作品索引查看相关地点，再把想去的地方加进行程。</span><ChevronRight />
                </button>
                {days[SOYA_DAY - 1] && hasSoyaRoute(days[SOYA_DAY - 1]!) && (
                  <button type="button" onClick={() => useShortcut(() => changeDay(SOYA_DAY))}>
                    <Route /><span><b>从稚内去宗谷岬</b>查看第 28 天两部小说的共同取景地、站牌和往返班次。</span><ChevronRight />
                  </button>
                )}
                <button type="button" onClick={() => useShortcut(onOpenOutFrame)}>
                  <Camera /><span><b>用照片做出框画</b>从地图点位进入可置顶关联番剧，也可以直接搜索其他作品的贴图。</span><ChevronRight />
                </button>
              </div>
            ) : (
              <form className="hm-date-form" onSubmit={(e) => {
                e.preventDefault();
                if (setStartDate(season, draftDate)) closeSheet();
                else setDateError('请填写有效的出发日期。');
              }}>
                <label>第 1 天的日期
                  <input type="date" required value={draftDate} min={FIRST_TRIP_DATE} max={LAST_TRIP_DATE}
                    onChange={(e) => {setDraftDate(e.target.value); setDateError('');}} />
                </label>
                <div aria-live="polite">
                  {dateError ? <p role="alert">{dateError}</p> : isTripStartDate(draftDate) && <p>行程范围　{tripRangeLabel(draftDate)}</p>}
                </div>
                <p>只调整这条路线的日期，保留已编辑的地点与备注。活动日期和开放时间请以当期公告为准。</p>
                <button type="submit" className="hm-primary">应用出发日期</button>
              </form>
            )}
          </div>
        </dialog>
      )}
    </section>
  );
});
