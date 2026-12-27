import * as React from 'react';
import { Camera, ChevronDown, Luggage, Moon, Search, Sun } from 'lucide-react';
import {
  AmbientParticleCanvas,
  ScrollTrainTrack,
  SeasonDayTransition,
  TrainWindowPreloader,
  useTravelReducedMotion,
} from '@/components/animations';
import { HeroAtlasView } from '@/components/views/HeroAtlasView';
import { HomeMap, type HomeMapHandle } from '@/components/views/HomeMap';
import { MobileBottomDock } from '@/components/mobile/MobileBottomDock';
import { TodayGlanceCard } from '@/components/mobile/TodayGlanceCard';
import { SharePendingBanner } from '@/components/extras/SharePendingBanner';
import {
  LazyChunkErrorBoundary,
  lazyRetryable,
} from '@/components/extras/LazyChunkErrorBoundary';
import {
  TOOLBOX_COUNT,
  ToolboxDrawer,
  type ToolboxModalId,
} from '@/components/extras/ToolboxDrawer';
import type { CommandPaletteTool } from '@/components/extras/CommandPaletteModal';
import {
  ALL_POIS,
  POI_MAP,
  RESOLVED_WORKS_CATALOG,
  countUniqueEntityStamps,
  findStampEntryForPoi,
} from '@/data/pois/index';
import { SUMMER_DAYS, SUMMER_LOGISTICS } from '@/data/summer/index';
import { WINTER_DAYS, WINTER_LOGISTICS } from '@/data/winter/index';
import { useTravelStore } from '@/store/useTravelStore';
import { resolveThemeVariant } from '@/types/theme';
import type { RegionId, Spot, ViewId } from '@/types/travel';
import {
  bindMobileNavigation,
  registerAndroidBackHandler,
  syncNativeStatusBar,
  triggerLightHaptic,
} from '@/utils/nativeBridge';
import { buildShareUrl } from '@/utils/share';
import {
  applyOledNightAttribute,
  buildTodayWidgetSnapshot,
  loadOledNightPreference,
  saveOledNightPreference,
  syncTodayWidgetSnapshot,
} from '@/utils/widgetSync';

/* Lazy-loaded secondary views (retryable after offline chunk failures) */
const ItineraryStudioView = lazyRetryable(() =>
  import('@/components/views/ItineraryStudioView').then((m) => ({
    default: m.ItineraryStudioView,
  })),
);
const WorksIndexWallView = lazyRetryable(() =>
  import('@/components/views/WorksIndexWallView').then((m) => ({
    default: m.WorksIndexWallView,
  })),
);
const SuzuranFeatureView = lazyRetryable(() =>
  import('@/components/views/SuzuranFeatureView').then((m) => ({
    default: m.SuzuranFeatureView,
  })),
);
const SpecialCollectionsView = lazyRetryable(() =>
  import('@/components/views/SpecialCollectionsView').then((m) => ({
    default: m.SpecialCollectionsView,
  })),
);
const StampsLogisticsView = lazyRetryable(() =>
  import('@/components/views/StampsLogisticsView').then((m) => ({
    default: m.StampsLogisticsView,
  })),
);

/* Lazy-loaded stamp & command modals */
const StampCheckinModal = lazyRetryable(() =>
  import('@/components/stamps/StampCheckinModal').then((m) => ({
    default: m.StampCheckinModal,
  })),
);
const CommandPaletteModal = lazyRetryable(() =>
  import('@/components/extras/CommandPaletteModal').then((m) => ({
    default: m.CommandPaletteModal,
  })),
);

/* Lazy-loaded 20 Toolbox modals (each gets its own split chunk) */
const OutFrameStudioModal = lazyRetryable(() =>
  import('@/components/extras/OutFrameStudioModal').then((m) => ({
    default: m.OutFrameStudioModal,
  })),
);
const QuickRideAndSocialModal = lazyRetryable(() =>
  import('@/components/extras/QuickRideAndSocialModal').then((m) => ({
    default: m.QuickRideAndSocialModal,
  })),
);
const RailTimetableModal = lazyRetryable(() =>
  import('@/components/extras/RailTimetableModal').then((m) => ({
    default: m.RailTimetableModal,
  })),
);
const RailPassCalculatorModal = lazyRetryable(() =>
  import('@/components/extras/RailPassCalculatorModal').then((m) => ({
    default: m.RailPassCalculatorModal,
  })),
);
const WeatherPlanBModal = lazyRetryable(() =>
  import('@/components/extras/WeatherPlanBModal').then((m) => ({
    default: m.WeatherPlanBModal,
  })),
);
const TravelSurvivalModal = lazyRetryable(() =>
  import('@/components/extras/TravelSurvivalModal').then((m) => ({
    default: m.TravelSurvivalModal,
  })),
);
const CameraLensOverlay = lazyRetryable(() =>
  import('@/components/extras/CameraLensOverlay').then((m) => ({
    default: m.CameraLensOverlay,
  })),
);
const PhotoCompareCollageModal = lazyRetryable(() =>
  import('@/components/extras/PhotoCompareCollageModal').then((m) => ({
    default: m.PhotoCompareCollageModal,
  })),
);
const TravelJournalModal = lazyRetryable(() =>
  import('@/components/extras/TravelJournalModal').then((m) => ({
    default: m.TravelJournalModal,
  })),
);
const GoldenHourModal = lazyRetryable(() =>
  import('@/components/extras/GoldenHourModal').then((m) => ({
    default: m.GoldenHourModal,
  })),
);
const MemoryCinemaModal = lazyRetryable(() =>
  import('@/components/extras/MemoryCinemaModal').then((m) => ({
    default: m.MemoryCinemaModal,
  })),
);
const OceanAndCampusModal = lazyRetryable(() =>
  import('@/components/extras/OceanAndCampusModal').then((m) => ({
    default: m.OceanAndCampusModal,
  })),
);
const MusicPilgrimageModal = lazyRetryable(() =>
  import('@/components/extras/MusicPilgrimageModal').then((m) => ({
    default: m.MusicPilgrimageModal,
  })),
);
const GourmetGuideModal = lazyRetryable(() =>
  import('@/components/extras/GourmetGuideModal').then((m) => ({
    default: m.GourmetGuideModal,
  })),
);
const OnsenSanctuaryModal = lazyRetryable(() =>
  import('@/components/extras/OnsenSanctuaryModal').then((m) => ({
    default: m.OnsenSanctuaryModal,
  })),
);
const SweetsTastingModal = lazyRetryable(() =>
  import('@/components/extras/SweetsTastingModal').then((m) => ({
    default: m.SweetsTastingModal,
  })),
);
const FestivalAndConstellationModal = lazyRetryable(() =>
  import('@/components/extras/FestivalAndConstellationModal').then((m) => ({
    default: m.FestivalAndConstellationModal,
  })),
);
const TripLedgerModal = lazyRetryable(() =>
  import('@/components/extras/TripLedgerModal').then((m) => ({
    default: m.TripLedgerModal,
  })),
);
const PackingAndPostcardModal = lazyRetryable(() =>
  import('@/components/extras/PackingAndPostcardModal').then((m) => ({
    default: m.PackingAndPostcardModal,
  })),
);
const PilgrimageQuizModal = lazyRetryable(() =>
  import('@/components/extras/PilgrimageQuizModal').then((m) => ({
    default: m.PilgrimageQuizModal,
  })),
);

const NAV_TABS: readonly { id: ViewId; label: string }[] = [
  { id: 'hero-atlas', label: '巡礼地图' },
  { id: 'itinerary-studio', label: '行程计划' },
  { id: 'works-wall', label: '作品索引' },
  { id: 'suzuran-feature', label: '铃兰特辑' },
  { id: 'collections', label: '主题收藏' },
  { id: 'stamps-logistics', label: '朱印与白皮书' },
];

const COMMAND_TOOL_MAP: Record<CommandPaletteTool, ToolboxModalId> = {
  photo: 'camera-lens',
  rail: 'rail-timetable',
  constellation: 'festivals',
  packing: 'packing',
  collage: 'photo-collage',
  passcalc: 'rail-pass',
  sweets: 'sweets',
  cinema: 'cinema',
};

function ViewFallback() {
  return (
    <div className="sj-lazy-fallback" role="status" aria-live="polite">
      正在展开手账章节…
    </div>
  );
}

function ModalFallback() {
  return (
    <div className="sj-modal-loading-pill" role="status" aria-live="polite">
      正在加载工具模块…
    </div>
  );
}

export default function App() {
  const season = useTravelStore((s) => s.season);
  const timeOfDay = useTravelStore((s) => s.timeOfDay);
  const activeView = useTravelStore((s) => s.activeView);
  const selectedDay = useTravelStore((s) => s.selectedDay);
  const selectedPoiId = useTravelStore((s) => s.selectedPoiId);
  const reducedMotionSetting = useTravelStore((s) => s.reducedMotion);
  const tripStartDates = useTravelStore((s) => s.tripStartDates);
  const transitioning = useTravelStore((s) => s.transitioning);
  const itineraries = useTravelStore((s) => s.itineraries);
  const collectedStamps = useTravelStore((s) => s.collectedStamps);

  const setSeason = useTravelStore((s) => s.setSeason);
  const toggleTimeOfDay = useTravelStore((s) => s.toggleTimeOfDay);
  const setActiveView = useTravelStore((s) => s.setActiveView);
  const setSelectedDay = useTravelStore((s) => s.setSelectedDay);
  const setSelectedPoiId = useTravelStore((s) => s.setSelectedPoiId);
  const jumpToRegionItinerary = useTravelStore((s) => s.jumpToRegionItinerary);
  const clearTransition = useTravelStore((s) => s.clearTransition);
  const addSpotToDay = useTravelStore((s) => s.addSpotToDay);
  const collectStamp = useTravelStore((s) => s.collectStamp);
  const setMapFilters = useTravelStore((s) => s.setMapFilters);

  const effectiveReducedMotion = useTravelReducedMotion(reducedMotionSetting);

  // Show the train once per visit, including for readers of the previous opening.
  // A reload after a service worker update should go straight back to the map.
  const [preloaderOpen, setPreloaderOpen] = React.useState(() => {
    if (effectiveReducedMotion) return false;
    try {
      return sessionStorage.getItem('sj.train-window.v2') !== 'seen';
    } catch {
      return true;
    }
  });
  const finishOpening = React.useCallback(() => {
    setPreloaderOpen(false);
    try {
      sessionStorage.setItem('sj.train-window.v2', 'seen');
    } catch {
      // A storage restriction must never block entry.
    }
    useTravelStore.getState().markPreloaderSeen();
  }, []);
  const homeRef = React.useRef<HomeMapHandle>(null);
  const [commandOpen, setCommandOpen] = React.useState(false);
  const [toolboxOpen, setToolboxOpen] = React.useState(false);
  const [activeTool, setActiveTool] = React.useState<ToolboxModalId | null>(null);
  const [stampSpot, setStampSpot] = React.useState<Spot | null>(null);
  const [outFrameContext, setOutFrameContext] = React.useState<{
    spot: Spot | null;
    workIds?: string[];
  } | null>(null);
  const [oledNight, setOledNight] = React.useState<boolean>(() => loadOledNightPreference());
  const [scrollProgress, setScrollProgress] = React.useState<number>(0);

  const seasonDays = itineraries[season];
  const activeDayPlan = React.useMemo(
    () => seasonDays.find((d) => d.day === selectedDay) ?? seasonDays[0],
    [seasonDays, selectedDay],
  );
  const activeLogistics = season === 'winter' ? WINTER_LOGISTICS : SUMMER_LOGISTICS;

  const uniqueStampCount = React.useMemo(
    () => countUniqueEntityStamps(collectedStamps),
    [collectedStamps],
  );

  const selectedSpot = selectedPoiId ? POI_MAP[selectedPoiId] ?? null : null;

  const shareUrl = React.useMemo(() => {
    if (activeTool !== 'quick-ride') return '';
    try {
      const serializeSeason = (sKey: 'winter' | 'summer') => {
        const defaults = sKey === 'winter' ? WINTER_DAYS : SUMMER_DAYS;
        return itineraries[sKey].map((plan) => {
          const baseDay = defaults.find((d) => d.day === plan.day);
          const notes: Record<string, string> = {};
          for (const sp of plan.spots) {
            const currentNote = sp.customNote ?? '';
            const baseNote = baseDay?.spots.find((b) => b.poiId === sp.poiId)?.customNote ?? '';
            if (currentNote !== baseNote) {
              notes[sp.poiId] = currentNote;
            }
          }
          return {
            day: plan.day,
            poiIds: plan.spots.map((sp) => sp.poiId),
            hotelNameZh: plan.hotel.nameZh,
            ...(Object.keys(notes).length > 0 ? { notes } : {}),
          };
        });
      };
      return buildShareUrl({
        v: 1,
        season,
        tripStartDates,
        itineraries: {
          winter: serializeSeason('winter'),
          summer: serializeSeason('summer'),
        },
        stamps: Object.values(collectedStamps),
      });
    } catch {
      // 编码失败时仅分享文案，避免转发本机地址或先前导入的行程。
      return '';
    }
  }, [activeTool, season, itineraries, collectedStamps, tripStartDates]);

  // Confirm that an Android update really mounted a usable itinerary before
  // the native host retires the fallback bundle. Never run the bridge on web.
  React.useEffect(() => {
    if (import.meta.env.VITE_APP_TARGET !== 'android' || !activeDayPlan) return;
    const frame = requestAnimationFrame(() => {
      void import('@capacitor/core').then(({ Capacitor, registerPlugin }) => {
        if (Capacitor.getPlatform() === 'android') {
          return registerPlugin<{ ready(): Promise<void> }>('SeichiUpdates').ready();
        }
      }).catch(() => { /* Older native hosts still use their bundled files. */ });
    });
    return () => cancelAnimationFrame(frame);
  }, [!!activeDayPlan]);

  /* Sync OLED night attribute + native status bar */
  React.useEffect(() => {
    const themeVariant = resolveThemeVariant(season, timeOfDay);
    applyOledNightAttribute(oledNight && timeOfDay === 'night');
    void syncNativeStatusBar(themeVariant);
  }, [season, timeOfDay, oledNight]);

  /* Sync Android home-screen widget snapshot (season-aware spotRoleLabel) */
  React.useEffect(() => {
    if (!activeDayPlan) return;
    const snapshot = buildTodayWidgetSnapshot(
      season,
      activeDayPlan,
      POI_MAP,
      uniqueStampCount,
      collectedStamps,
    );
    void syncTodayWidgetSnapshot(snapshot);
  }, [season, activeDayPlan, uniqueStampCount, collectedStamps]);

  /* Bind mobile navigation & Android hardware back button stack */
  React.useEffect(() => {
    return bindMobileNavigation(activeView, setActiveView);
  }, [activeView, setActiveView]);

  React.useEffect(() => {
    return registerAndroidBackHandler(() => {
      if (stampSpot) {
        setStampSpot(null);
        return true;
      }
      if (commandOpen) {
        setCommandOpen(false);
        return true;
      }
      if (activeTool) {
        setActiveTool(null);
        setOutFrameContext(null);
        return true;
      }
      if (toolboxOpen) {
        setToolboxOpen(false);
        return true;
      }
      // A Leaflet detail card sits below the editor in the Android back stack.
      if (import.meta.env.VITE_APP_TARGET === 'android') {
        const close = Array.from(document.querySelectorAll<HTMLAnchorElement>(
          '.scm-popup .leaflet-popup-close-button',
        )).find(button => button.getClientRects().length > 0);
        if (close) {
          close.click();
          return true;
        }
      }
      return false;
    });
  }, [stampSpot, commandOpen, activeTool, toolboxOpen]);

  /* Global Ctrl+K / Cmd+K shortcut */
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        if (document.querySelector('dialog[open]')) return;
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  /* Scroll progress for ScrollTrainTrack (passive, rAF throttled) */
  React.useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / maxScroll)));
    };
    const onScroll = () => {
      if (rafId === 0) rafId = window.requestAnimationFrame(updateProgress);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    updateProgress();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [activeView]);

  const handleToggleOled = React.useCallback(() => {
    triggerLightHaptic();
    setOledNight((prev) => {
      const next = !prev;
      saveOledNightPreference(next);
      return next;
    });
  }, []);

  const handleJumpToSpot = React.useCallback(
    (poiId: string) => {
      const targetDay = seasonDays.find((plan) =>
        plan.spots.some((item) => item.poiId === poiId),
      );
      if (targetDay) {
        setSelectedDay(targetDay.day);
      }
      setSelectedPoiId(poiId);
      setActiveTool(null);
      setToolboxOpen(false);
      setActiveView('itinerary-studio');
    },
    [seasonDays, setSelectedDay, setSelectedPoiId, setActiveView],
  );

  const handleJumpToDay = React.useCallback(
    (day: number) => {
      const clamped = Math.min(seasonDays.length, Math.max(1, Math.round(day)));
      setSelectedDay(clamped);
      setActiveTool(null);
      setToolboxOpen(false);
      setActiveView('itinerary-studio');
    },
    [seasonDays.length, setSelectedDay, setActiveView],
  );

  const handleAddSpotToActiveDay = React.useCallback(
    (poiId: string) => {
      addSpotToDay(season, selectedDay, poiId);
    },
    [addSpotToDay, season, selectedDay],
  );

  const handleSelectWorkFromQuiz = React.useCallback(
    (workId: string) => {
      setMapFilters({ workId });
      setActiveTool(null);
      setActiveView('works-wall');
    },
    [setMapFilters, setActiveView],
  );

  const handleOpenToolFromDrawer = React.useCallback((tool: ToolboxModalId) => {
    triggerLightHaptic();
    setToolboxOpen(false);
    if (tool === 'outframe-studio') {
      setOutFrameContext({ spot: null, workIds: undefined });
    }
    setActiveTool(tool);
  }, []);

  const handleOpenOutFrameStandalone = React.useCallback(() => {
    triggerLightHaptic();
    setToolboxOpen(false);
    setOutFrameContext({ spot: null, workIds: undefined });
    setActiveTool('outframe-studio');
  }, []);

  const handleOpenOutFrameForSpot = React.useCallback((spot: Spot) => {
    triggerLightHaptic();
    setToolboxOpen(false);
    setOutFrameContext({
      spot,
      workIds: spot.works.map((w) => w.workId),
    });
    setActiveTool('outframe-studio');
  }, []);

  const handleOpenOutFrameForRegion = React.useCallback(
    (_regionId: RegionId, workIds: string[]) => {
      triggerLightHaptic();
      setToolboxOpen(false);
      setOutFrameContext({ spot: null, workIds });
      setActiveTool('outframe-studio');
    },
    [],
  );

  const handleOpenToolFromCommand = React.useCallback((tool: CommandPaletteTool) => {
    setCommandOpen(false);
    setActiveTool(COMMAND_TOOL_MAP[tool]);
  }, []);

  const handleSelectView = React.useCallback(
    (view: ViewId) => {
      triggerLightHaptic();
      setActiveView(view);
      window.scrollTo({ top: 0, behavior: effectiveReducedMotion ? 'auto' : 'smooth' });
    },
    [setActiveView, effectiveReducedMotion],
  );

  const activeRegion: RegionId = activeDayPlan?.region ?? 'kanto';

  return (
    <div className="sj-app-shell app-shell" data-perf-shell="true">
      {/* Ambient Snow / Firefly Canvas (auto-pauses when hidden or reduced-motion) */}
      <AmbientParticleCanvas
        season={season}
        timeOfDay={timeOfDay}
        reducedMotion={effectiveReducedMotion}
      />

      {/* Optional train-window view */}
      <TrainWindowPreloader
        open={preloaderOpen}
        season={season}
        reducedMotion={effectiveReducedMotion}
        onFinish={finishOpening}
      />

      {/* Season / Day-Night Switch Curtain */}
      <SeasonDayTransition
        transitioning={transitioning}
        reducedMotion={effectiveReducedMotion}
        onComplete={clearTransition}
      />

      {/* Sticky Editorial Topbar */}
      <header className="sj-topbar">
        <div className="sj-topbar__inner">
          <button
            type="button"
            className="sj-brand"
            data-view="hero-atlas"
            onClick={() => handleSelectView('hero-atlas')}
          >
            <span className="sj-brand__crest" aria-hidden="true">
              巡
            </span>
            <span className="sj-brand__text">
              <span className="sj-brand__title">日本圣地巡礼</span>
              <span className="sj-brand__sub">SEICHI JUNREI</span>
            </span>
          </button>

          <nav className="sj-primary-nav" aria-label="主导航章节">
            {NAV_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-view={tab.id}
                aria-current={activeView === tab.id ? 'page' : undefined}
                className={`sj-nav-tab ${activeView === tab.id ? 'is-active' : ''}`}
                onClick={() => handleSelectView(tab.id)}
              >
                <span>{tab.label}</span>
                {tab.id === 'stamps-logistics' && uniqueStampCount > 0 && (
                  <span className="sj-nav-tab__badge">{uniqueStampCount}</span>
                )}
              </button>
            ))}
          </nav>

          <div className="sj-topbar__controls">
            <div className="sj-segmented" role="group" aria-label="冬夏双季切换">
              <button
                type="button"
                className={season === 'winter' ? 'is-active' : ''}
                aria-pressed={season === 'winter'}
                onClick={() => {
                  triggerLightHaptic();
                  setSeason('winter');
                }}
              >
                冬
              </button>
              <button
                type="button"
                className={season === 'summer' ? 'is-active' : ''}
                aria-pressed={season === 'summer'}
                onClick={() => {
                  triggerLightHaptic();
                  setSeason('summer');
                }}
              >
                夏
              </button>
            </div>

            <button
              type="button"
              className="sj-btn sj-btn--subtle"
              aria-label={timeOfDay === 'day' ? '切换到夜景模式' : '切换到日间模式'}
              onClick={() => {
                triggerLightHaptic();
                toggleTimeOfDay();
              }}
            >
              {timeOfDay === 'day' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
            </button>

            {timeOfDay === 'night' && (
              <button
                type="button"
                className={`sj-btn sj-btn--oled ${oledNight ? 'is-active' : ''}`}
                aria-pressed={oledNight}
                title="OLED 纯黑护眼模式"
                onClick={handleToggleOled}
              >
                OLED
              </button>
            )}

            {activeView !== 'hero-atlas' && (
              <button
                type="button"
                className="sj-btn sj-btn--subtle sj-desktop-only"
                onClick={() => setCommandOpen(true)}
              >
                <Search size={16} aria-hidden="true" />
                <span>搜索</span>
              </button>
            )}

            <button
              type="button"
              className="sj-btn sj-btn--subtle"
              data-action="open-outframe-standalone"
              title="打开圣地巡礼贴图出框画（2,748 张贴图，支持搜索和简单调色）"
              onClick={handleOpenOutFrameStandalone}
            >
              <Camera size={16} aria-hidden="true" /> 出框画
            </button>

            <button
              type="button"
              className="sj-btn sj-btn--primary sj-desktop-only"
              onClick={() => {
                triggerLightHaptic();
                setToolboxOpen(true);
              }}
            >
              <Luggage size={16} aria-hidden="true" /> 百宝箱
            </button>
          </div>
        </div>
      </header>

      {/* Non-destructive Share Preview & Pre-Import Backup Banner */}
      <SharePendingBanner />

      {/* Main Active View */}
      <main className="sj-main">
        {activeView === 'hero-atlas' && (
          <>
            {activeDayPlan && (
              <HomeMap
                ref={homeRef}
                activeDay={activeDayPlan}
                onSearch={() => setCommandOpen(true)}
                onOpenStampModal={setStampSpot}
                onOpenOutFrameModal={handleOpenOutFrameForSpot}
                onOpenItinerary={() => handleSelectView('itinerary-studio')}
                onOpenWorks={() => handleSelectView('works-wall')}
                onOpenOutFrame={handleOpenOutFrameStandalone}
              />
            )}
            {activeDayPlan && (
              <details className="sj-today-wrap sj-day-info">
                <summary>
                  <span><Luggage size={17} aria-hidden="true" /> 当天出行信息</span>
                  <span>首站导航、打车与住宿 <ChevronDown size={16} aria-hidden="true" /></span>
                </summary>
                <TodayGlanceCard
                  season={season}
                  timeOfDay={timeOfDay}
                  dayPlan={activeDayPlan}
                  totalDays={seasonDays.length}
                  poiMap={POI_MAP}
                  collectedStampCount={uniqueStampCount}
                  collectedStamps={collectedStamps}
                  oledNight={oledNight}
                  onToggleOledNight={handleToggleOled}
                  onPrevDay={() =>
                    setSelectedDay(selectedDay > 1 ? selectedDay - 1 : seasonDays.length)
                  }
                  onNextDay={() =>
                    setSelectedDay(selectedDay < seasonDays.length ? selectedDay + 1 : 1)
                  }
                  onJumpToItinerary={() => handleSelectView('itinerary-studio')}
                  onOpenQuickRide={() => setActiveTool('quick-ride')}
                  onOpenSurvival={() => setActiveTool('survival')}
                />
              </details>
            )}
            <HeroAtlasView
              onReplayPreloader={() => setPreloaderOpen(true)}
              onOpenOutFrameForRegion={handleOpenOutFrameForRegion}
            />
          </>
        )}

        {activeView !== 'hero-atlas' && (
          <LazyChunkErrorBoundary
            variant="view"
            moduleLabel={NAV_TABS.find((t) => t.id === activeView)?.label ?? '手账章节'}
            resetKey={activeView}
            onDismiss={() => setActiveView('hero-atlas')}
          >
            <React.Suspense fallback={<ViewFallback />}>
              {activeView === 'itinerary-studio' && (
                <ItineraryStudioView
                  onOpenStampModal={setStampSpot}
                  onOpenOutFrameModal={handleOpenOutFrameForSpot}
                />
              )}
              {activeView === 'works-wall' && (
                <WorksIndexWallView onOpenStampModal={setStampSpot} />
              )}
              {activeView === 'suzuran-feature' && (
                <SuzuranFeatureView onOpenStampModal={setStampSpot} />
              )}
              {activeView === 'collections' && (
                <SpecialCollectionsView onOpenStampModal={setStampSpot} />
              )}
              {activeView === 'stamps-logistics' && (
                <StampsLogisticsView onOpenStampModal={setStampSpot} />
              )}
            </React.Suspense>
          </LazyChunkErrorBoundary>
        )}
      </main>

      {/* Compact Editorial Footer */}
      <footer className="sj-footer">
        <div className="sj-footer__inner">
          <span>
            Seichi-Junrei · 冬夏两季各 30 天的巡礼路线（89 部作品 · 500 处地点）
          </span>
          <span>照片仅在本机处理 · Ctrl / ⌘ + K 快速搜索</span>
        </div>
      </footer>

      {/* Side Scroll Train Progress Indicator */}
      <ScrollTrainTrack
        activeRegion={activeRegion}
        trainLivery={activeDayPlan?.trainLivery ?? 'shinkansen-e5'}
        progress={scrollProgress}
        season={season}
        timeOfDay={timeOfDay}
        reducedMotion={effectiveReducedMotion}
        onSelectRegion={(region) => jumpToRegionItinerary(region)}
      />

      {/* Mobile Bottom Dock (<= 768px) */}
      <MobileBottomDock
        activeView={activeView}
        onSelectView={handleSelectView}
        onOpenToolbox={() => {
          triggerLightHaptic();
          setToolboxOpen(true);
        }}
        onOpenSearch={() => {
          triggerLightHaptic();
          setCommandOpen(true);
        }}
        season={season}
        timeOfDay={timeOfDay}
        collectedStampCount={uniqueStampCount}
        toolboxOpenCount={TOOLBOX_COUNT}
      />

      {/* 4-Group Categorized Toolbox Drawer */}
      <ToolboxDrawer
        open={toolboxOpen}
        season={season}
        activeTool={activeTool}
        onClose={() => setToolboxOpen(false)}
        onSelectTool={handleOpenToolFromDrawer}
        onOpenCommandPalette={() => setCommandOpen(true)}
      />

      {/* Lazy-Loaded Stamp Check-in Modal */}
      {stampSpot && (
        <LazyChunkErrorBoundary
          variant="modal"
          moduleLabel="车站朱印打卡"
          resetKey={stampSpot.id}
          onDismiss={() => setStampSpot(null)}
        >
          <React.Suspense fallback={<ModalFallback />}>
            <StampCheckinModal
              spot={stampSpot}
              season={season}
              existingStamp={findStampEntryForPoi(collectedStamps, stampSpot.id)}
              reducedMotion={effectiveReducedMotion}
              onCollect={(entry) => {
                collectStamp(entry);
              }}
              onClose={() => setStampSpot(null)}
            />
          </React.Suspense>
        </LazyChunkErrorBoundary>
      )}

      {/* Lazy-Loaded Command Palette (Ctrl/Cmd+K) */}
      {commandOpen && (
        <LazyChunkErrorBoundary
          variant="modal"
          moduleLabel="全局地点速查面板"
          resetKey="command-palette"
          onDismiss={() => setCommandOpen(false)}
        >
          <React.Suspense fallback={<ModalFallback />}>
            <CommandPaletteModal
              open={commandOpen}
              onClose={() => setCommandOpen(false)}
              onOpenTool={handleOpenToolFromCommand}
              onLocateSpot={activeView === 'hero-atlas'
                ? (spot) => homeRef.current?.focusSpot(spot)
                : undefined}
              onOpenStampModal={(spot) => {
                setCommandOpen(false);
                setStampSpot(spot);
              }}
            />
          </React.Suspense>
        </LazyChunkErrorBoundary>
      )}

      {/* Lazy-Loaded Active Toolbox Modal (Only 1 mounted at a time!) */}
      {activeTool && (
        <LazyChunkErrorBoundary
          variant="modal"
          moduleLabel={activeTool === 'outframe-studio' ? '圣地巡礼贴图出框画工坊' : '百宝箱扩展工具'}
          resetKey={activeTool}
          onDismiss={() => {
            setActiveTool(null);
            setOutFrameContext(null);
          }}
        >
          <React.Suspense fallback={<ModalFallback />}>
          {activeTool === 'outframe-studio' && (
            <OutFrameStudioModal
              isOpen
              onClose={() => {
                setActiveTool(null);
                setOutFrameContext(null);
              }}
              season={season}
              initialSpot={outFrameContext?.spot ?? null}
              initialWorkIds={outFrameContext?.workIds}
              worksCatalog={RESOLVED_WORKS_CATALOG}
              allPois={ALL_POIS}
            />
          )}

          {activeTool === 'quick-ride' && activeDayPlan && (
            <QuickRideAndSocialModal
              isOpen
              onClose={() => setActiveTool(null)}
              season={season}
              activeDayPlan={activeDayPlan}
              allDayPlans={seasonDays}
              poiMap={POI_MAP}
              selectedSpot={selectedSpot}
              shareUrl={shareUrl}
              collectedStampCount={uniqueStampCount}
            />
          )}

          {activeTool === 'rail-timetable' && (
            <RailTimetableModal
              open
              season={season}
              selectedDay={selectedDay}
              onClose={() => setActiveTool(null)}
              onJumpToDay={handleJumpToDay}
            />
          )}

          {activeTool === 'rail-pass' && (
            <RailPassCalculatorModal
              open
              season={season}
              itineraryDays={seasonDays}
              onClose={() => setActiveTool(null)}
            />
          )}

          {activeTool === 'weather-planb' && (
            <WeatherPlanBModal
              isOpen
              onClose={() => setActiveTool(null)}
              season={season}
              initialRegion={activeRegion}
            />
          )}

          {activeTool === 'survival' && (
            <TravelSurvivalModal
              isOpen
              onClose={() => setActiveTool(null)}
              season={season}
            />
          )}

          {activeTool === 'camera-lens' && (
            <CameraLensOverlay
              open
              initialPoiId={selectedPoiId}
              onClose={() => setActiveTool(null)}
              onJumpToSpot={handleJumpToSpot}
            />
          )}

          {activeTool === 'photo-collage' && (
            <PhotoCompareCollageModal
              open
              initialPoiId={selectedPoiId}
              allPois={ALL_POIS}
              onClose={() => setActiveTool(null)}
            />
          )}

          {activeTool === 'journal' && (
            <TravelJournalModal
              isOpen
              onClose={() => setActiveTool(null)}
              season={season}
              activeDay={selectedDay}
              dayPlans={seasonDays}
              poiMap={POI_MAP}
              collectedStamps={collectedStamps}
            />
          )}

          {activeTool === 'golden-hour' && (
            <GoldenHourModal
              isOpen
              onClose={() => setActiveTool(null)}
              season={season}
            />
          )}

          {activeTool === 'cinema' && (
            <MemoryCinemaModal
              open
              season={season}
              timeOfDay={timeOfDay}
              collectedStamps={collectedStamps}
              poiMap={POI_MAP}
              reducedMotion={effectiveReducedMotion}
              onClose={() => setActiveTool(null)}
            />
          )}

          {activeTool === 'ocean-campus' && (
            <OceanAndCampusModal
              open
              season={season}
              allPois={ALL_POIS}
              collectedStamps={collectedStamps}
              onClose={() => setActiveTool(null)}
              onAddSpotToDay={handleAddSpotToActiveDay}
              onSelectSpot={(spot) => handleJumpToSpot(spot.id)}
            />
          )}

          {activeTool === 'music-pilgrimage' && (
            <MusicPilgrimageModal
              isOpen
              onClose={() => setActiveTool(null)}
              season={season}
              allPois={ALL_POIS}
              collectedStamps={collectedStamps}
              onSelectPoi={handleJumpToSpot}
              onAddSpotToDay={handleAddSpotToActiveDay}
            />
          )}

          {activeTool === 'gourmet' && (
            <GourmetGuideModal
              isOpen
              onClose={() => setActiveTool(null)}
              season={season}
              onSelectPoi={handleJumpToSpot}
            />
          )}

          {activeTool === 'onsen' && (
            <OnsenSanctuaryModal
              isOpen
              onClose={() => setActiveTool(null)}
              season={season}
              onSelectPoi={handleJumpToSpot}
            />
          )}

          {activeTool === 'sweets' && (
            <SweetsTastingModal
              open
              season={season}
              onClose={() => setActiveTool(null)}
              onAddSpotToDay={handleAddSpotToActiveDay}
            />
          )}

          {activeTool === 'festivals' && (
            <FestivalAndConstellationModal
              open
              season={season}
              selectedDay={selectedDay}
              allPois={ALL_POIS}
              worksCatalog={RESOLVED_WORKS_CATALOG}
              collectedStamps={collectedStamps}
              onClose={() => setActiveTool(null)}
              onAddSpotToDay={handleAddSpotToActiveDay}
              onJumpToDay={handleJumpToDay}
            />
          )}

          {activeTool === 'ledger' && (
            <TripLedgerModal
              isOpen
              onClose={() => setActiveTool(null)}
              season={season}
              defaultDay={selectedDay}
              plannedTotalBudgetJpy={activeLogistics.totalBudgetJpy}
              plannedBreakdown={activeLogistics.budgetBreakdown.map((item) => ({
                category: item.category,
                label: item.labelZh,
                amountJpy: item.amountJpy,
              }))}
            />
          )}

          {activeTool === 'packing' && (
            <PackingAndPostcardModal
              open
              season={season}
              allPois={ALL_POIS}
              collectedStamps={collectedStamps}
              onClose={() => setActiveTool(null)}
            />
          )}

          {activeTool === 'quiz' && (
            <PilgrimageQuizModal
              isOpen
              onClose={() => setActiveTool(null)}
              season={season}
              onSelectWork={handleSelectWorkFromQuiz}
            />
          )}
          </React.Suspense>
        </LazyChunkErrorBoundary>
      )}
    </div>
  );
}
