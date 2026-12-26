import * as React from 'react';
import { SoyaShortcut } from './SoyaGuide';
import {
  POI_MAP,
  RESOLVED_WORKS_CATALOG,
  getEntityAliasIds,
  resolveCanonicalPoiId,
} from '@/data/pois/index';
import { useTravelStore } from '@/store/useTravelStore';
import { REGION_META, REGION_ORDER } from '@/types/travel';
import type {
  DayPlan,
  RegionId,
  Spot,
  WorkCatalogEntry,
  WorkTag,
  WorkTier,
} from '@/types/travel';

interface WorksIndexWallViewProps {
  onOpenStampModal?: (spot: Spot) => void;
}

const TIER_LABELS: Record<WorkTier, string> = {
  1: '核心主线',
  2: '重点融入',
  3: '顺路与彩蛋',
  4: '候补彩蛋',
  5: '文学铁道与彩蛋',
};

const TIERS: readonly WorkTier[] = [1, 2, 3, 4, 5];

const TAG_LABELS: Record<WorkTag, string> = {
  yuri: '百合',
  band: '乐队',
  sweets: '甜品',
  gourmet: '美食',
  kyoto: '京都',
  kyoani: '京阿尼',
  literature: '文学',
  galgame: 'Galgame',
  scenic: '风景',
  camping: '露营',
  island: '离岛',
  suzuran: '铃兰',
  music: '音乐',
  romance: '恋爱',
  mystery: '悬疑',
  cinema: '电影',
};

const TAGS = Object.keys(TAG_LABELS) as WorkTag[];

function normalizeText(value: string): string {
  return value.normalize('NFKC').toLowerCase().trim();
}

function buildCatalogEntry(work: WorkCatalogEntry, index: number) {
  const ids = work.hasVerifiedRealLocations
    ? Array.from(new Set(work.spotIds))
    : [];
  const spots = ids
    .map((id) => POI_MAP[id])
    .filter((spot): spot is Spot => Boolean(spot));
  const searchText = normalizeText(
    [
      work.id,
      work.titleZh,
      work.titleJa,
      `T${work.tier}`,
      TIER_LABELS[work.tier],
      ...work.tags.map((tag) => TAG_LABELS[tag]),
      ...work.tags,
      ...work.regions.map((region) => REGION_META[region].nameZh),
      ...work.regions.map((region) => REGION_META[region].nameJa),
      ...work.primaryCities,
      work.synopsisNote,
      work.thematicEasterEggNote ?? '',
      ...spots.map((spot) =>
        [spot.nameZh, spot.nameJa, spot.prefecture, spot.city].join(' '),
      ),
    ].join(' '),
  );
  return { work, serial: index + 1, ids, spots, searchText };
}

const CATALOG = RESOLVED_WORKS_CATALOG.map(buildCatalogEntry);

type CatalogRow = ReturnType<typeof buildCatalogEntry>;

export function useTravelDesk(onOpenStampModal?: (spot: Spot) => void) {
  const season = useTravelStore((state) => state.season);
  const timeOfDay = useTravelStore((state) => state.timeOfDay);
  const reducedMotion = useTravelStore((state) => state.reducedMotion);
  const days = useTravelStore((state) => state.itineraries[state.season]);
  const selectedDay = useTravelStore((state) => state.selectedDay);
  const collectedStamps = useTravelStore((state) => state.collectedStamps);
  const setSelectedDay = useTravelStore((state) => state.setSelectedDay);
  const setSelectedPoiId = useTravelStore((state) => state.setSelectedPoiId);
  const setActiveView = useTravelStore((state) => state.setActiveView);
  const setActiveRegionFilter = useTravelStore(
    (state) => state.setActiveRegionFilter,
  );
  const setMapFilters = useTravelStore((state) => state.setMapFilters);
  const setPlayback = useTravelStore((state) => state.setPlayback);
  const addSpotToDay = useTravelStore((state) => state.addSpotToDay);

  const current = days.find((day) => day.day === selectedDay);
  const stamped = React.useMemo(() => {
    const ids = new Set<string>();
    for (const [key, entry] of Object.entries(collectedStamps)) {
      if (!entry) continue;
      const canonical = resolveCanonicalPoiId(entry.poiId || key);
      ids.add(key);
      ids.add(entry.poiId);
      ids.add(canonical);
      for (const aliasId of getEntityAliasIds(canonical)) {
        ids.add(aliasId);
      }
    }
    return ids;
  }, [collectedStamps]);
  const planned = React.useMemo(() => {
    const ids = new Set<string>();
    for (const item of current?.spots ?? []) {
      const canonical = resolveCanonicalPoiId(item.poiId);
      ids.add(item.poiId);
      ids.add(canonical);
      for (const aliasId of getEntityAliasIds(canonical)) {
        ids.add(aliasId);
      }
    }
    return ids;
  }, [current]);

  function locate(spot: Spot) {
    const containsSpot = (day: DayPlan) =>
      day.spots.some((item) => item.poiId === spot.id) ||
      day.hotel.poiId === spot.id;
    const destination =
      current && containsSpot(current)
        ? current
        : days.find(containsSpot);

    setPlayback({ isPlaying: false });
    setActiveRegionFilter(spot.region);
    if (destination && destination.day !== selectedDay) {
      setSelectedDay(destination.day);
    }
    setMapFilters({
      region: spot.region,
      categories: [],
      specialThemes: [],
      workId: null,
      showEasterEggs: true,
      onlyActiveDay: false,
    });
    setSelectedPoiId(spot.id);
    setActiveView('itinerary-studio');
  }

  function add(spot: Spot) {
    if (current && !planned.has(spot.id)) {
      addSpotToDay(season, current.day, spot.id);
    }
  }

  return {
    season,
    timeOfDay,
    reducedMotion,
    days,
    selectedDay,
    current,
    collectedStamps,
    stamped,
    planned,
    setSelectedDay,
    locate,
    add,
    onOpenStampModal,
  };
}

export type TravelDesk = ReturnType<typeof useTravelDesk>;

const journalStyles = `
.jv,.jv *,.jv *::before,.jv *::after{box-sizing:border-box}
.jv{
  --j-paper:#f7f4ec;
  --j-surface:#fffdf7;
  --j-ink:#203a49;
  --j-muted:#566b76;
  --j-line:#d3dcd9;
  --j-accent:#296881;
  --j-wash:#e4eef2;
  --j-warm:#a44e3d;
  --j-gold:#936525;
  --j-shadow:0 9px 26px rgba(32,58,73,.055);
  --j-serif:var(--font-serif);
  --j-sans:var(--font-sans);
  --j-mono:var(--font-mono);
  --j-pad:clamp(14px,2.7vw,32px);
  width:100%;
  min-width:0;
  max-width:100%;
  margin:0 auto;
  padding:var(--j-pad);
  border:1px solid var(--j-line);
  border-radius:20px;
  background-color:var(--j-paper);
  background-image:repeating-linear-gradient(0deg,transparent 0 5px,rgba(81,100,110,.018) 5px 6px);
  color:var(--j-ink);
  font-family:var(--j-sans);
  font-size:15px;
  line-height:1.75;
  overflow-wrap:anywhere;
  word-break:normal;
  container:travel-journal / inline-size;
  isolation:isolate;
  color-scheme:light;
}
.jv[data-season="summer"]{
  --j-accent:#286c59;
  --j-wash:#e5efe7;
  --j-line:#d4ddd3;
  --j-ink:#233e38;
  --j-muted:#536b61;
}
.jv[data-night="true"]{
  --j-paper:#112434;
  --j-surface:#193143;
  --j-ink:#edf2ed;
  --j-muted:#b5c9d4;
  --j-line:#365263;
  --j-accent:#9cd5ea;
  --j-wash:#233f51;
  --j-warm:#f5aa94;
  --j-gold:#e9c17d;
  --j-shadow:0 9px 26px rgba(0,0,0,.12);
  color-scheme:dark;
}
.jv[data-night="true"][data-season="summer"]{
  --j-paper:#102c2d;
  --j-surface:#193b39;
  --j-line:#385a53;
  --j-accent:#9edbc3;
  --j-wash:#244a44;
}
.jv :where(section,article,header,footer,aside,nav,main,div,figure,figcaption,form,fieldset,ol,ul,li,dl,dd,dt,button,label,select,input,details,summary,blockquote){
  min-width:0;
  max-width:100%;
}
.jv :where(h1,h2,h3,h4,p,ol,ul,dl,dd,figure,blockquote){margin:0}
.jv :where(h1,h2,h3,h4){font-family:var(--j-serif);font-weight:700;line-height:1.4;color:inherit}
.jv :where(p,li,dd,dt,span,a,button,th,td){overflow-wrap:anywhere}
.jv :where(button,input,select){font:inherit}
.jv :where(button,a,select,summary){-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.jv :where(button:not(:disabled),select,summary){cursor:pointer}
.jv :where(button:disabled){cursor:default}
.jv :where(button,a,input,select,summary,[tabindex]):focus-visible{
  outline:3px solid var(--j-accent);
  outline-offset:3px;
}
.jv :where(img,svg,canvas){max-width:100%}
.jv .j-eyebrow{
  font-family:var(--j-mono);
  font-size:11px;
  font-weight:600;
  letter-spacing:.13em;
  line-height:1.6;
  color:var(--j-accent);
  text-transform:uppercase;
}
.jv .j-title{font-size:clamp(27px,4.6vw,48px);letter-spacing:.035em;line-height:1.3}
.jv .j-subtitle{font-size:clamp(21px,3vw,30px);letter-spacing:.035em}
.jv .j-lead{font-size:15px;line-height:1.95;color:var(--j-muted)}
.jv .j-small{font-size:13px;line-height:1.75;color:var(--j-muted)}
.jv .j-number{font-family:var(--j-mono);font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.jv .j-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.jv .j-between{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px}
.jv .j-stack{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}
.jv .j-card{
  background:var(--j-surface);
  border:1px solid var(--j-line);
  border-radius:13px;
  padding:clamp(14px,2vw,22px);
  box-shadow:var(--j-shadow);
}
.jv .j-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,315px),1fr));gap:16px}
.jv .j-rule{height:1px;border:0;border-top:1px solid var(--j-line);margin:20px 0}
.jv .j-btn{
  display:inline-flex;
  justify-content:center;
  align-items:center;
  gap:6px;
  flex-wrap:wrap;
  min-height:40px;
  padding:8px 13px;
  border-radius:8px;
  border:1px solid var(--j-line);
  background:var(--j-surface);
  color:var(--j-ink);
  font-family:var(--j-sans);
  font-size:13px;
  font-weight:600;
  line-height:1.55;
  text-align:center;
  text-decoration:none;
  white-space:normal;
  transition:background-color .18s,border-color .18s,color .18s,box-shadow .18s;
}
.jv .j-btn:not(:disabled):hover{border-color:var(--j-accent);background:var(--j-wash)}
.jv .j-btn.j-primary,.jv .j-btn[aria-pressed="true"]{background:var(--j-ink);color:var(--j-paper);border-color:var(--j-ink)}
.jv .j-btn.j-primary:not(:disabled):hover,.jv .j-btn[aria-pressed="true"]:hover{background:var(--j-accent);color:var(--j-paper);border-color:var(--j-accent)}
.jv .j-btn:disabled{background:var(--j-wash);color:var(--j-muted);border-color:var(--j-line)}
.jv .j-btn.j-stamp{border-color:var(--j-warm);color:var(--j-warm)}
.jv .j-tag{
  display:inline-flex;
  align-items:center;
  min-height:25px;
  padding:3px 9px;
  font-size:12px;
  line-height:1.5;
  border-radius:5px;
  background:var(--j-wash);
  color:var(--j-accent);
}
.jv .j-field{display:grid;grid-template-columns:minmax(0,1fr);gap:5px}
.jv .j-field>span{font-weight:600;font-size:12px;color:var(--j-muted)}
.jv .j-input{
  width:100%;
  max-width:100%;
  min-width:0;
  min-height:44px;
  border:1px solid var(--j-line);
  border-radius:8px;
  padding:9px 11px;
  background:var(--j-surface);
  color:var(--j-ink);
  font-size:16px;
  line-height:1.4;
  text-overflow:ellipsis;
}
.jv .j-day{flex:0 1 260px;width:260px}
.jv .j-day select{font-size:14px}
.jv .j-actions{display:flex;align-items:stretch;flex-wrap:wrap;gap:7px}
.jv .j-actions .j-btn{flex:1 1 auto}
.jv .j-actions.j-capsule{
  gap:5px;
  padding:6px;
  border:1px solid var(--j-line);
  border-radius:12px;
  background:var(--j-paper);
}
.jv .j-capsule .j-btn{font-size:12px;min-height:35px;padding:6px 9px}
.jv .j-capsule .j-locate{
  flex:1 1 100%;
  border:0;
  justify-content:flex-start;
  text-align:left;
  background:transparent;
  padding:4px 5px;
  color:var(--j-ink);
  font-size:13px;
}
.jv .j-pin{flex:0 0 15px;width:15px;height:18px;color:var(--j-accent)}
.jv .j-stop-name{flex:1 1 110px}
.jv .j-sealed{font-size:11px;color:var(--j-warm);font-weight:600}
.jv .j-facts{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;font-size:14px}
.jv .j-facts>div{display:grid;grid-template-columns:5.2em minmax(0,1fr);gap:9px}
.jv .j-facts dt{color:var(--j-muted);font-size:13px;font-weight:600;padding-top:1px}
.jv .j-facts dd{line-height:1.8}
.jv .j-note{border-left:3px solid var(--j-accent);background:var(--j-wash);padding:12px 15px;border-radius:0 8px 8px 0;font-size:14px;line-height:1.85}
.jv .j-warning{color:var(--j-warm);font-size:13px;line-height:1.8}
.jv .j-empty{padding:30px 18px;border:1px dashed var(--j-line);border-radius:12px;text-align:center}
.jv .j-empty p{margin:8px 0 16px;color:var(--j-muted)}
.jv .j-details>summary{font-size:14px;font-weight:600;color:var(--j-accent);padding:8px 0}
.jv .j-details[open]>summary{margin-bottom:8px}
.jv[data-reduced="true"] .j-btn{transition:none}
@container travel-journal (max-width:380px){
  .jv .j-day{width:100%;flex-basis:100%}
  .jv .j-facts>div{grid-template-columns:minmax(0,1fr);gap:2px}
  .jv .j-btn{padding-left:10px;padding-right:10px}
}
@media(prefers-reduced-motion:reduce){
  .jv .j-btn{transition:none}
}
`;

export function TravelJournal({
  desk,
  className,
  label,
  children,
}: {
  desk: TravelDesk;
  className: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`jv ${className}`}
      aria-label={label}
      data-season={desk.season}
      data-night={String(desk.timeOfDay === 'night')}
      data-reduced={String(desk.reducedMotion)}
    >
      <style>{journalStyles}</style>
      {children}
    </section>
  );
}

export function TravelDayPicker({ desk }: { desk: TravelDesk }) {
  return (
    <label className="j-field j-day">
      <span>{desk.season === 'winter' ? '冬季' : '夏季'} · 加入行程的日期</span>
      <select
        className="j-input"
        value={desk.current?.day ?? ''}
        onChange={(event) => {
          const day = Number(event.currentTarget.value);
          if (desk.days.some((entry) => entry.day === day)) {
            desk.setSelectedDay(day);
          }
        }}
      >
        {!desk.current && <option value="">选择行程日期</option>}
        {desk.days.map((day) => (
          <option key={day.day} value={day.day}>
            Day {day.day} · {day.baseCity} · {day.dateLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

export function TravelSpotActions({
  spot,
  desk,
  capsule = false,
}: {
  spot: Spot;
  desk: TravelDesk;
  capsule?: boolean;
}) {
  const added = desk.planned.has(spot.id);
  const collected = desk.stamped.has(spot.id);
  const openStamp = desk.onOpenStampModal;

  return (
    <div
      className={`j-actions${capsule ? ' j-capsule' : ''}`}
      role="group"
      aria-label={`${spot.nameZh}的旅行操作`}
    >
      <button
        type="button"
        className={`j-btn j-locate${capsule ? '' : ' j-primary'}`}
        onClick={() => desk.locate(spot)}
        aria-label={`在日程工作台地图定位${spot.nameZh}`}
        title="在日程工作台中定位"
      >
        <svg
          className="j-pin"
          viewBox="0 0 18 22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M16 8c0 5-7 12-7 12S2 13 2 8a7 7 0 1 1 14 0Z" />
          <circle cx="9" cy="8" r="2.6" />
        </svg>
        {capsule ? (
          <>
            <span className="j-stop-name">{spot.nameZh}</span>
            {collected && <span className="j-sealed">已盖印</span>}
            <span aria-hidden="true">↗</span>
          </>
        ) : (
          '工作台定位'
        )}
      </button>
      <button
        type="button"
        className="j-btn"
        disabled={added || !desk.current}
        onClick={() => desk.add(spot)}
        aria-label={
          desk.current
            ? `${spot.nameZh}${added ? '已在' : '加入'}第${desk.current.day}天行程`
            : '请先选择行程日期'
        }
      >
        {desk.current
          ? added
            ? `✓ 已在 Day ${desk.current.day}`
            : `＋ 加入 Day ${desk.current.day}`
          : '选择行程日期'}
      </button>
      {!capsule && (
        <a
          className="j-btn"
          href={spot.googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`使用 Google 地图导航至${spot.nameZh}，在新窗口打开`}
        >
          导航 ↗
        </a>
      )}
      {openStamp && (
        <button
          type="button"
          className="j-btn j-stamp"
          onClick={() => openStamp(spot)}
          aria-label={`${collected ? '查看手账' : '盖章打卡'}，${spot.nameZh}`}
        >
          {collected ? '已盖 · 手账' : '盖章打卡'}
        </button>
      )}
    </div>
  );
}

function IndexLandscape() {
  return (
    <svg
      className="ww-landscape"
      viewBox="0 0 480 174"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="358" cy="64" r="42" fill="var(--j-warm)" opacity=".72" />
      <path
        d="M0 109 75 70 98 84 159 23 226 85 255 64 334 110 385 82 480 111V146H0Z"
        fill="var(--j-accent)"
        opacity=".13"
      />
      <path
        d="M72 113 159 23 242 111M127 56 145 60 159 48 175 62 192 57"
        stroke="var(--j-accent)"
        strokeWidth="1.7"
      />
      <path
        d="M0 117Q108 101 218 118T480 114M0 127Q126 113 261 127T480 122"
        stroke="var(--j-accent)"
        strokeWidth="1.3"
        opacity=".6"
      />
      <g stroke="var(--j-ink)" strokeWidth="1.6">
        <circle cx="406" cy="85" r="45" />
        <circle cx="406" cy="85" r="39" />
        <path d="M406 85 379 145H433Z" />
        {Array.from({ length: 12 }, (_, index) => (
          <g key={index} transform={`rotate(${index * 30} 406 85)`}>
            <path d="M406 85V40" strokeWidth=".9" />
            <circle cx="406" cy="40" r="3.6" fill="var(--j-paper)" />
          </g>
        ))}
        <circle cx="406" cy="85" r="4.5" fill="var(--j-ink)" />
      </g>
      <path d="M0 146H480M0 152H480" stroke="var(--j-ink)" strokeWidth="2" />
      {Array.from({ length: 29 }, (_, index) => (
        <path
          key={index}
          d={`M${index * 17} 144v11`}
          stroke="var(--j-ink)"
          strokeWidth="1.4"
        />
      ))}
      <g transform="translate(25 96)">
        <path
          d="M1 40V8Q1 1 8 1H232Q253 1 268 17L282 32Q285 40 277 40Z"
          fill="var(--j-surface)"
          stroke="var(--j-ink)"
          strokeWidth="2"
        />
        <path d="M1 30H279" stroke="var(--j-warm)" strokeWidth="5" />
        {Array.from({ length: 10 }, (_, index) => (
          <rect
            key={index}
            x={10 + index * 22}
            y="9"
            width="16"
            height="13"
            rx="2"
            fill="var(--j-accent)"
            opacity=".78"
          />
        ))}
        <path d="M234 9H249L264 23H234Z" fill="var(--j-ink)" />
        {[25, 47, 191, 213, 250].map((x) => (
          <circle key={x} cx={x} cy="44" r="5" fill="var(--j-ink)" />
        ))}
      </g>
      <path
        d="M21 32q8-6 16 1 8-7 17-1M56 20q6-5 12 0 6-5 12 0"
        stroke="var(--j-muted)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

const worksStyles = `
.ww .ww-head{display:grid;grid-template-columns:minmax(0,1fr);align-items:center;gap:14px;padding:8px 0 20px;border-bottom:3px double var(--j-line)}
.ww .ww-head h1{margin:9px 0 11px}
.ww .ww-landscape{display:block;width:100%;height:auto;max-height:210px}
.ww .ww-stats{display:flex;flex-wrap:wrap;gap:14px 24px;margin-top:17px}
.ww .ww-stat{display:grid;gap:2px}
.ww .ww-stat strong{font-family:var(--j-serif);font-size:26px;line-height:1.2;font-weight:600}
.ww .ww-stat span{font-size:12px;color:var(--j-muted)}
.ww .ww-controls{margin:20px 0;display:grid;gap:17px}
.ww .ww-search{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-items:end}
.ww .ww-filter{display:grid;gap:8px}
.ww .ww-filter-title{font-size:13px;font-weight:600;color:var(--j-muted)}
.ww .ww-filter .j-btn{min-height:36px;padding:6px 11px}
.ww .ww-tags .j-btn{border-radius:20px;font-size:12px}
.ww .ww-results{margin:20px 0 15px;padding-bottom:12px;border-bottom:1px solid var(--j-line)}
.ww .ww-results h2{font-size:21px}
.ww .ww-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,335px),1fr));gap:17px;align-items:stretch}
.ww .ww-work{
  --w-ribbon:#28667d;
  display:flex;
  flex-direction:column;
  gap:13px;
  position:relative;
  border-top:3px solid var(--w-ribbon);
}
.ww .ww-work[data-tier="2"]{--w-ribbon:#47775e}
.ww .ww-work[data-tier="3"]{--w-ribbon:#916332}
.ww .ww-work[data-tier="4"]{--w-ribbon:#76587c}
.ww .ww-work[data-tier="5"]{--w-ribbon:#944e4c}
.ww .ww-work .ww-work-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.ww .ww-ribbon{
  padding:5px 19px 5px 10px;
  font-size:12px;
  line-height:1.55;
  color:#fff;
  background:var(--w-ribbon);
  clip-path:polygon(0 0,100% 0,calc(100% - 8px) 50%,100% 100%,0 100%);
  letter-spacing:.04em;
}
.ww .ww-serial{font-family:var(--j-mono);color:var(--j-muted);font-size:12px}
.ww .ww-work h3{font-size:clamp(20px,2.2vw,26px);letter-spacing:.025em}
.ww .ww-ja{font-family:var(--j-serif);color:var(--j-muted);font-size:14px;line-height:1.75;margin-top:5px}
.ww .ww-location{color:var(--j-accent);font-size:13px;line-height:1.7}
.ww .ww-story{font-size:14px;line-height:1.9}
.ww .ww-progress{display:grid;gap:7px;padding:12px 0;border-top:1px dashed var(--j-line);border-bottom:1px dashed var(--j-line)}
.ww .ww-progress-label{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;font-size:12px;color:var(--j-muted)}
.ww .ww-track{height:7px;background:var(--j-wash);border-radius:6px;overflow:hidden}
.ww .ww-track>span{display:block;height:100%;border-radius:inherit;background:var(--j-accent);transition:width .35s ease}
.ww .ww-complete .ww-track>span{background:var(--j-warm)}
.ww .ww-stops{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
.ww .ww-themed{
  border:3px double var(--j-warm);
  background-image:repeating-linear-gradient(135deg,transparent 0 12px,rgba(156,90,76,.032) 12px 13px);
}
.ww .ww-inspiration{margin-top:auto;border:1px solid var(--j-warm);padding:15px;border-radius:9px}
.ww .ww-inspiration h4{font-size:17px;color:var(--j-warm);margin-bottom:8px}
.ww .ww-inspiration p{font-size:14px;line-height:1.9}
.ww .ww-inspiration small{display:block;margin-top:12px;font-size:12px;color:var(--j-muted)}
.ww .ww-end{margin-top:24px;padding-top:15px;border-top:3px double var(--j-line)}
.ww[data-reduced="true"] .ww-track>span{transition:none}
@container travel-journal (min-width:610px){
  .ww .ww-head{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)}
  .ww .ww-search{grid-template-columns:minmax(0,1.8fr) minmax(0,1fr)}
}
@container travel-journal (min-width:910px){
  .ww .ww-search{grid-template-columns:minmax(0,1.65fr) minmax(0,1fr) minmax(0,1fr)}
  .ww .ww-search .j-day{width:100%}
}
@media(prefers-reduced-motion:reduce){.ww .ww-track>span{transition:none}}
`;

function WorkCard({ entry, desk }: { entry: CatalogRow; desk: TravelDesk }) {
  const { work, serial, ids, spots } = entry;
  const count = ids.filter((id) => desk.stamped.has(id)).length;
  const percentage = ids.length ? (count / ids.length) * 100 : 0;
  const thematic = !work.hasVerifiedRealLocations;

  return (
    <article
      className={`j-card ww-work${thematic ? ' ww-themed' : ''}`}
      data-tier={work.tier}
      data-work-id={work.id}
    >
      <div className="ww-work-top">
        <span className="ww-ribbon">
          T{work.tier} · {TIER_LABELS[work.tier]}
        </span>
        <span className="ww-serial">
          FILE / {String(serial).padStart(2, '0')}
        </span>
      </div>
      <header>
        <h3>{work.titleZh}</h3>
        <p className="ww-ja" lang="ja">{work.titleJa}</p>
      </header>
      <div className="j-row">
        {work.tags.map((tag) => (
          <span className="j-tag" key={tag}>{TAG_LABELS[tag]}</span>
        ))}
      </div>
      {(work.regions.length > 0 || work.primaryCities.length > 0) && (
        <p className="ww-location">
          {[
            work.regions.map((region) => REGION_META[region].nameZh).join('、'),
            work.primaryCities.join(' · '),
          ].filter(Boolean).join(' ／ ')}
        </p>
      )}
      <p className="ww-story">{work.synopsisNote}</p>
      {(work.id === 'mimosa-no-kokuhaku' || work.id === 'suzuran') && (
        <>
          {work.id === 'mimosa-no-kokuhaku' && <p className="ww-story">{work.thematicEasterEggNote}</p>}
          <SoyaShortcut />
        </>
      )}
      {thematic ? (
        <aside className="ww-inspiration">
          <h4>主题灵感 / 氛围彩蛋特辑</h4>
          {work.thematicEasterEggNote && (
            <p>{work.thematicEasterEggNote}</p>
          )}
          <small>
            暂无已核实的现实取景地。本条目不设置经纬度，也不计入实地盖章进度。
          </small>
        </aside>
      ) : (
        <>
          {ids.length > 0 && (
            <div
              className={`ww-progress${count === ids.length ? ' ww-complete' : ''}`}
            >
              <div className="ww-progress-label">
                <span>{count === ids.length ? '全站巡礼完成' : '圣地巡礼进度'}</span>
                <span className="j-number">
                  {count} / {ids.length} · {Math.round(percentage)}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={`${work.titleZh}巡礼完成度`}
                aria-valuemin={0}
                aria-valuemax={ids.length}
                aria-valuenow={count}
                aria-valuetext={`已盖章${count}处，共${ids.length}处`}
                className="ww-track"
              >
                <span style={{ width: `${percentage}%` }} />
              </div>
            </div>
          )}
          {spots.length > 0 && (
            <div className="ww-stops">
              {spots.map((spot) => (
                <TravelSpotActions
                  key={spot.id}
                  desk={desk}
                  spot={spot}
                  capsule
                />
              ))}
            </div>
          )}
        </>
      )}
    </article>
  );
}

export function WorksIndexWallView({
  onOpenStampModal,
}: WorksIndexWallViewProps) {
  const desk = useTravelDesk(onOpenStampModal);
  const [tier, setTier] = React.useState<WorkTier | 'all'>('all');
  const [region, setRegion] = React.useState<RegionId | 'all'>('all');
  const [tags, setTags] = React.useState<WorkTag[]>([]);
  const [keyword, setKeyword] = React.useState('');

  const filtered = React.useMemo(() => {
    const terms = normalizeText(keyword).split(/\s+/).filter(Boolean);
    return CATALOG.filter(({ work, searchText }) => {
      if (tier !== 'all' && work.tier !== tier) return false;
      if (region !== 'all' && !work.regions.includes(region)) return false;
      if (!tags.every((tag) => work.tags.includes(tag))) return false;
      return terms.every((term) => searchText.includes(term));
    });
  }, [tier, region, tags, keyword]);

  const progress = React.useMemo(() => {
    const allIds = new Set<string>();
    let completed = 0;
    for (const entry of CATALOG) {
      for (const id of entry.ids) allIds.add(id);
      if (
        entry.ids.length > 0 &&
        entry.ids.every((id) => desk.stamped.has(id))
      ) {
        completed += 1;
      }
    }
    return {
      completed,
      total: allIds.size,
      collected: Array.from(allIds).filter((id) => desk.stamped.has(id)).length,
    };
  }, [desk.stamped]);

  function clearFilters() {
    setTier('all');
    setRegion('all');
    setTags([]);
    setKeyword('');
  }

  function toggleTag(tag: WorkTag) {
    setTags((current) =>
      current.includes(tag)
        ? current.filter((item) => item !== tag)
        : [...current, tag],
    );
  }

  const hasFilters =
    tier !== 'all' || region !== 'all' || tags.length > 0 || keyword.length > 0;

  return (
    <TravelJournal desk={desk} className="ww" label="作品巡礼杂志索引">
      <style>{worksStyles}</style>
      <header className="ww-head">
        <div>
          <div className="j-eyebrow">01 / The pilgrimage index</div>
          <h1 className="j-title">银幕之外，下一站</h1>
          <p className="j-lead">
            从下北泽的地下演出厅，到津轻海峡的渡轮甲板。沿着作品里的街道、车站和海岸，收集自己的巡礼地图。
          </p>
          <div className="ww-stats">
            <div className="ww-stat">
              <strong>{CATALOG.length}</strong>
              <span>收录作品</span>
            </div>
            <div className="ww-stat">
              <strong>{progress.completed}</strong>
              <span>全站完成</span>
            </div>
            <div className="ww-stat">
              <strong>{progress.collected} / {progress.total}</strong>
              <span>已盖章的独立地点</span>
            </div>
          </div>
        </div>
        <IndexLandscape />
      </header>

      <section className="j-card ww-controls" aria-label="组合筛选">
        <div className="ww-search">
          <label className="j-field">
            <span>搜索作品、日文原名、城市或圣地</span>
            <input
              type="search"
              className="j-input"
              value={keyword}
              autoComplete="off"
              onChange={(event) => setKeyword(event.currentTarget.value)}
            />
          </label>
          <label className="j-field">
            <span>巡礼地区</span>
            <select
              className="j-input"
              value={region}
              onChange={(event) =>
                setRegion(event.currentTarget.value as RegionId | 'all')
              }
            >
              <option value="all">全部地区</option>
              {REGION_ORDER.map((regionId) => (
                <option key={regionId} value={regionId}>
                  {REGION_META[regionId].nameZh}
                </option>
              ))}
            </select>
          </label>
          <TravelDayPicker desk={desk} />
        </div>
        <div className="ww-filter" role="group" aria-label="作品档位">
          <div className="ww-filter-title">收录档位</div>
          <div className="j-row">
            <button
              type="button"
              className="j-btn"
              aria-pressed={tier === 'all'}
              onClick={() => setTier('all')}
            >
              全部
            </button>
            {TIERS.map((value) => (
              <button
                key={value}
                type="button"
                className="j-btn"
                aria-pressed={tier === value}
                onClick={() => setTier(value)}
              >
                T{value} {TIER_LABELS[value]}
              </button>
            ))}
          </div>
        </div>
        <div
          className="ww-filter ww-tags"
          role="group"
          aria-label="题材标签，可多选"
        >
          <div className="ww-filter-title">题材标签 · 多选时同时包含</div>
          <div className="j-row">
            <button
              type="button"
              className="j-btn"
              aria-pressed={tags.length === 0}
              onClick={() => setTags([])}
            >
              全部题材
            </button>
            {TAGS.map((tag) => (
              <button
                type="button"
                key={tag}
                className="j-btn"
                aria-pressed={tags.includes(tag)}
                onClick={() => toggleTag(tag)}
              >
                {TAG_LABELS[tag]}
              </button>
            ))}
          </div>
        </div>
        <div className="j-between">
          <p className="j-small">
            点击圣地名称定位。已排入当天的地点会自动标记，盖章记录跨季共享。
          </p>
          <button
            type="button"
            className="j-btn"
            disabled={!hasFilters}
            onClick={clearFilters}
          >
            清除筛选
          </button>
        </div>
      </section>

      <div className="ww-results j-between">
        <h2>巡礼目录</h2>
        <p className="j-small" role="status" aria-live="polite">
          找到 <strong>{filtered.length}</strong> / {CATALOG.length} 部作品
        </p>
      </div>
      {filtered.length > 0 ? (
        <div className="ww-cards">
          {filtered.map((entry) => (
            <WorkCard key={entry.work.id} entry={entry} desk={desk} />
          ))}
        </div>
      ) : (
        <div className="j-empty">
          <h3>这一组条件下没有收录作品</h3>
          <p>可以减少一个题材标签，或换用作品的日文名搜索。</p>
          <button type="button" className="j-btn j-primary" onClick={clearFilters}>
            回到全部作品
          </button>
        </div>
      )}
      <footer className="ww-end j-between">
        <span className="j-eyebrow">End of index / 作品索引</span>
        <span className="j-small">
          同一圣地出现在多部作品时，一次盖章即可同步所有相关作品。
        </span>
      </footer>
    </TravelJournal>
  );
}
