import * as React from 'react';
import type { Season, DayPlan, Spot } from '../../types/travel';
import type { TimeOfDay } from '../../types/theme';
import {
  applyOledNightAttribute,
  buildTodayWidgetSnapshot,
  isAndroidWidgetHost,
  saveOledNightPreference,
  syncTodayWidgetSnapshot,
} from '../../utils/widgetSync';
import type { TodayWidgetSnapshot } from '../../utils/widgetSync';
import '../../styles/oled-night.css';

export interface TodayGlanceCardProps {
  season: Season;
  timeOfDay: TimeOfDay;
  dayPlan: DayPlan;
  totalDays: number;
  poiMap: Record<string, Spot>;
  collectedStampCount: number;
  collectedStamps?: Record<string, unknown>;
  oledNight: boolean;
  onToggleOledNight: () => void;
  onPrevDay: () => void;
  onNextDay: () => void;
  onJumpToItinerary: () => void;
  onOpenQuickRide: () => void;
  onOpenSurvival: () => void;
}

const ICON_PATHS = {
  previous: 'M15 5 8 12l7 7',
  next: 'M9 5l7 7-7 7',
  widget:
    'M3 4h7v7H3z M14 4h7v4h-7z M3 15h7v5H3z M14 12h7v8h-7z',
  pin:
    'M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  clock:
    'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z M12 7v5l3.5 2',
  car:
    'M5 10 7 5h10l2 5 M3 11l2-1h14l2 1v7H3z M5 18v2h2v-2 M17 18v2h2v-2 M6 14h2 M16 14h2 M3 8l2 2 M21 8l-2 2',
  navigate:
    'M3 10 21 3l-7 18-3-8-8-3Z M11 13 21 3',
  rideCard:
    'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z M5 9h6 M5 13h4 M5 16h5 M15 9h4v6h-4z',
  bed:
    'M3 5v15 M21 12v8 M3 16h18 M3 12h18 M7 12V8h3a2 2 0 0 1 2 2v2 M12 12V8h5a4 4 0 0 1 4 4',
  warning:
    'M10.3 4.5a2 2 0 0 1 3.4 0l8 14A1.7 1.7 0 0 1 20.2 21H3.8a1.7 1.7 0 0 1-1.5-2.5l8-14Z M12 9v5 M12 17h.01',
  stamp:
    'M8 13c0-2 1-3 1-5a3.5 3.5 0 1 1 6 0c0 2 1 3 1 5 M6 13h12a2 2 0 0 1 2 2v2H4v-2a2 2 0 0 1 2-2Z M4 21h16',
  itinerary:
    'M7 3H5a2 2 0 0 0-2 2v15a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V5a2 2 0 0 0-2-2h-2 M8 2h8v4H8z M7 11h2 M12 11h5 M7 16h2 M12 16h5',
  survival:
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M12 8v8 M8 12h8',
} as const;

type IconName = keyof typeof ICON_PATHS;

function GlanceIcon({ name }: { name: IconName }) {
  return (
    <svg
      className="glance-icon"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

function GlanceScenery({
  season,
  timeOfDay,
}: Pick<TodayGlanceCardProps, 'season' | 'timeOfDay'>) {
  return (
    <svg
      className="glance-scenery"
      viewBox="0 0 176 70"
      width="176"
      height="70"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {timeOfDay === 'night' ? (
        <>
          <path d="M143 5a11 11 0 1 0 12 15 10 10 0 0 1-12-15Z" />
          <path d="M115 8v6m-3-3h6M162 29v5m-2.5-2.5h5M41 10v5m-2.5-2.5h5" />
        </>
      ) : (
        <>
          <circle cx="144" cy="16" r="8" />
          <path d="M144 3v2m0 22v2m-13-13h2m22 0h2m-22-9 2 2m14 14 2 2m0-18-2 2m-14 14-2 2" />
        </>
      )}

      {season === 'winter' ? (
        <>
          <path d="M4 54 32 34l14 10L83 8l44 43 16-14 29 17" />
          <path d="m61 29 9-2 7 5 7-8 9 6 8-3" />
          <path d="m107 31 10-9 17 19" />
          <path d="M8 60h157M24 65h37m9 0h56m8 0h20" />
          <path d="M20 50v9m-5-5 5-8 5 8m-10 0h10M151 49v10m-6-5 6-9 6 9m-12 0h12" />
        </>
      ) : (
        <>
          <path d="M2 44c16-13 27-13 42-4l16-13 17 14 25-18 23 18 15-8 33 13" />
          <path d="M5 51c10 4 20-4 30 0s20-4 30 0 20-4 30 0 20-4 30 0 20-4 30 0 12-1 17 0" />
          <path d="M12 59c10 4 20-4 30 0s20-4 30 0 20-4 30 0 20-4 30 0 22-4 32 0" />
          <path d="M51 43h48l-6 7H58zM62 43V33h23v10M68 33v-5h9v5M67 38h2m5 0h2m5 0h1" />
        </>
      )}
    </svg>
  );
}

const WIDGET_LABELS = {
  pending: '同步中',
  synced: '已同步',
  local: '本地',
  retry: '重试',
} as const;

type WidgetPhase = keyof typeof WIDGET_LABELS;

interface WidgetReport {
  source: TodayWidgetSnapshot;
  phase: WidgetPhase;
  notice: string;
}

const INSTALL_WIDGET_MESSAGE =
  '安装 Android APK 后可添加至手机桌面小组件';

const useBeforePaint =
  typeof document === 'undefined'
    ? React.useEffect
    : React.useLayoutEffect;

function getSyncNotice(
  syncedNative: boolean,
  savedLocal: boolean,
  android: boolean,
): string {
  if (syncedNative) {
    return savedLocal
      ? '今日行程已同步到 Android 桌面小组件。'
      : '桌面小组件已更新，本机缓存未能保存。';
  }

  if (android) {
    return savedLocal
      ? '今日行程已保存到本机，未收到桌面小组件的更新确认。请点按徽章重试。'
      : '未能保存今日行程或更新桌面小组件，请稍后重试。';
  }

  return savedLocal
    ? INSTALL_WIDGET_MESSAGE
    : `当前浏览器未能保存今日行程。${INSTALL_WIDGET_MESSAGE}`;
}

function useWidgetSync(snapshot: TodayWidgetSnapshot) {
  const [report, setReport] = React.useState<WidgetReport | null>(null);
  const requestVersion = React.useRef(0);

  const synchronize = React.useCallback(
    async (manual: boolean) => {
      const version = ++requestVersion.current;

      if (manual) {
        setReport(null);
      } else {
        // 合并同一轮挂载检查，避免重复向原生插件提交相同行程。
        await Promise.resolve();

        if (version !== requestVersion.current) {
          return;
        }
      }

      const { syncedNative, savedLocal } =
        await syncTodayWidgetSnapshot({
          ...snapshot,
          updatedAt: new Date().toISOString(),
        });

      if (version !== requestVersion.current) {
        return;
      }

      const android = syncedNative || isAndroidWidgetHost();

      let phase: WidgetPhase;

      if (syncedNative) {
        phase = 'synced';
      } else if (savedLocal && !android) {
        phase = 'local';
      } else {
        phase = 'retry';
      }

      setReport({
        source: snapshot,
        phase,
        notice: manual
          ? getSyncNotice(syncedNative, savedLocal, android)
          : '',
      });
    },
    [snapshot],
  );

  React.useEffect(() => {
    void synchronize(false);

    return () => {
      requestVersion.current += 1;
    };
  }, [synchronize]);

  React.useEffect(() => {
    if (!report?.notice) {
      return;
    }

    const timer = window.setTimeout(() => {
      setReport((current) =>
        current === report
          ? { ...report, notice: '' }
          : current,
      );
    }, 6000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [report]);

  const current = report?.source === snapshot ? report : null;
  const phase: WidgetPhase = current?.phase ?? 'pending';

  return {
    phase,
    label: WIDGET_LABELS[phase],
    notice: current?.notice ?? '',
    syncNow: () => {
      void synchronize(true);
    },
  };
}

interface DestinationLinks {
  uber: string;
  maps: string;
}

function buildDestinationLinks(
  snapshot: TodayWidgetSnapshot,
): DestinationLinks | null {
  const {
    nextSpotName,
    nextSpotNameJa,
    nextSpotLat: lat,
    nextSpotLng: lng,
  } = snapshot;

  if (
    !nextSpotName ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180 ||
    (lat === 0 && lng === 0)
  ) {
    return null;
  }

  const nickname = encodeURIComponent(nextSpotNameJa || nextSpotName);

  return {
    uber:
      'https://m.uber.com/ul/?action=setPickup&pickup=my_location' +
      `&dropoff[latitude]=${lat}` +
      `&dropoff[longitude]=${lng}` +
      `&dropoff[nickname]=${nickname}`,
    maps:
      'https://www.google.com/maps/dir/?api=1' +
      `&destination=${lat},${lng}&dir_action=navigate`,
  };
}

/**
 * 在行程首屏挂载。父组件使用 loadOledNightPreference() 初始化
 * oledNight，并通过 onToggleOledNight 更新受控状态。
 */
export function TodayGlanceCard({
  season,
  timeOfDay,
  dayPlan,
  totalDays,
  poiMap,
  collectedStampCount,
  collectedStamps,
  oledNight,
  onToggleOledNight,
  onPrevDay,
  onNextDay,
  onJumpToItinerary,
  onOpenQuickRide,
  onOpenSurvival,
}: TodayGlanceCardProps) {
  const snapshot = React.useMemo(
    () =>
      buildTodayWidgetSnapshot(
        season,
        dayPlan,
        poiMap,
        collectedStampCount,
        collectedStamps,
      ),
    [season, dayPlan, poiMap, collectedStampCount, collectedStamps],
  );

  const links = React.useMemo(
    () => buildDestinationLinks(snapshot),
    [snapshot],
  );

  const widget = useWidgetSync(snapshot);

  useBeforePaint(() => {
    applyOledNightAttribute(oledNight && timeOfDay === 'night');
  }, [oledNight, timeOfDay]);

  const handleToggleOledNight = () => {
    saveOledNightPreference(!oledNight);
    onToggleOledNight();
  };

  const isFirstDay = snapshot.day <= 1;
  const isLastDay = snapshot.day >= totalDays;
  const isDaytime = timeOfDay === 'day';

  const oledDescription = isDaytime
    ? oledNight
      ? 'OLED 极夜纯黑已开启，切换至夜间主题后自动生效'
      : '开启 OLED 极夜纯黑，在夜间主题下节省屏幕耗电'
    : oledNight
      ? '关闭 OLED 极夜纯黑'
      : '开启 OLED 极夜纯黑';

  const missingSpotLabel = dayPlan.spots?.length
    ? '景点资料暂不可用'
    : '今日未安排景点';

  const hotelLabel =
    snapshot.hotelNameZh ||
    dayPlan.hotel?.area?.trim() ||
    '今晚没有住宿记录';

  return (
    <section
      className="today-glance-card"
      data-season={season}
      data-time-of-day={timeOfDay}
      aria-label="今日速览"
    >
      <header className="glance-top">
        <div className="glance-calendar">
          <div
            className="glance-pager"
            role="group"
            aria-label="切换行程日期"
          >
            <button
              type="button"
              className="glance-step"
              onClick={onPrevDay}
              disabled={isFirstDay}
              aria-label="上一天"
              title="上一天"
            >
              <GlanceIcon name="previous" />
            </button>

            <div
              className="glance-day"
              aria-live="polite"
              aria-atomic="true"
            >
              <span className="glance-today">今日</span>
              <span>
                <strong>Day {snapshot.day}</strong>
                {' / '}
                {totalDays}
              </span>
            </div>

            <button
              type="button"
              className="glance-step"
              onClick={onNextDay}
              disabled={isLastDay}
              aria-label="下一天"
              title="下一天"
            >
              <GlanceIcon name="next" />
            </button>
          </div>

          <div className="glance-meta">
            {snapshot.dateLabel && (
              <span>{snapshot.dateLabel}</span>
            )}

            {snapshot.regionLabel && (
              <span
                className={
                  snapshot.dateLabel ? 'glance-region' : undefined
                }
              >
                {snapshot.regionLabel}
              </span>
            )}
          </div>
        </div>

        <div className="glance-tools">
          <button
            type="button"
            className="glance-oled"
            role="switch"
            aria-checked={oledNight}
            aria-label="OLED 极夜纯黑"
            title={oledDescription}
            onClick={handleToggleOledNight}
          >
            <span className="glance-oled-label">
              <span>OLED 极夜</span>
              {isDaytime && (
                <small>
                  {oledNight ? '入夜自动生效' : '夜间生效'}
                </small>
              )}
            </span>

            <span className="glance-switch" aria-hidden="true" />
          </button>

          <button
            type="button"
            className="glance-widget"
            data-status={widget.phase}
            aria-label={`同步桌面小组件，${widget.label}`}
            aria-busy={widget.phase === 'pending'}
            disabled={widget.phase === 'pending'}
            title="立即同步桌面小组件"
            onClick={widget.syncNow}
          >
            <GlanceIcon name="widget" />
            <span>小组件 · {widget.label}</span>
          </button>
        </div>
      </header>

      <div
        className="glance-notice"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {widget.notice}
      </div>

      <div className="glance-heading">
        <h2>{snapshot.dayTitle}</h2>

        <span className="glance-stamps">
          <GlanceIcon name="stamp" />
          <span>集章 {snapshot.stampCount}</span>
        </span>
      </div>

      <div className="glance-grid">
        <section className="glance-stop" aria-label={snapshot.spotRoleLabel}>
          <div className="glance-stop-head">
            <span className="glance-stop-label">
              <GlanceIcon name="pin" />
              {snapshot.spotRoleLabel}
            </span>

            <span className="glance-track" aria-hidden="true" />

            {snapshot.nextSpotTimeSlot && (
              <span
                className="glance-time"
                title={`建议时段 ${snapshot.nextSpotTimeSlot}`}
              >
                <GlanceIcon name="clock" />
                <span>{snapshot.nextSpotTimeSlot}</span>
              </span>
            )}
          </div>

          <div className="glance-destination">
            <GlanceScenery
              season={season}
              timeOfDay={timeOfDay}
            />

            <h3>{snapshot.nextSpotName || missingSpotLabel}</h3>

            {snapshot.nextSpotNameJa && (
              <p className="glance-ja" lang="ja">
                {snapshot.nextSpotNameJa}
              </p>
            )}
          </div>

          {links ? (
            <div className="glance-directions">
              <a
                className="glance-uber"
                href={links.uber}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`使用 Uber 打车前往${snapshot.spotRoleLabel}：${snapshot.nextSpotName}`}
              >
                <GlanceIcon name="car" />
                <span>Uber 打车至{snapshot.spotRoleLabel}</span>
              </a>

              <a
                className="glance-maps"
                href={links.maps}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`使用 Google Maps 导航至${snapshot.spotRoleLabel}：${snapshot.nextSpotName}`}
              >
                <GlanceIcon name="navigate" />
                <span>导航至{snapshot.spotRoleLabel}</span>
              </a>
            </div>
          ) : (
            <p className="glance-no-route">
              {snapshot.nextSpotName
                ? '该景点缺少有效坐标，请在行程详情中核对目的地。'
                : '可在当日行程中查看交通和住宿安排。'}
            </p>
          )}

          <button
            type="button"
            className="glance-quick"
            onClick={onOpenQuickRide}
          >
            <GlanceIcon name="rideCard" />
            <span>快捷打车与路线分享</span>
            <GlanceIcon name="next" />
          </button>
        </section>

        <div className="glance-information">
          <section
            className="glance-detail glance-hotel"
            aria-label="今晚下榻酒店"
          >
            <span className="glance-sign" aria-hidden="true">
              <GlanceIcon name="bed" />
            </span>

            <div>
              <div className="glance-detail-title">
                <h3>今晚下榻</h3>

                {snapshot.isPrivateOnsen && (
                  <span className="glance-onsen">
                    <span aria-hidden="true">♨️</span>
                    私汤
                  </span>
                )}
              </div>

              <p className="glance-hotel-name">{hotelLabel}</p>
            </div>
          </section>

          <section
            className="glance-detail glance-alert"
            aria-label="交通与天气提醒"
          >
            <span className="glance-sign" aria-hidden="true">
              <GlanceIcon name="warning" />
            </span>

            <div>
              <h3>出行提醒</h3>
              <p className="glance-warning-text">
                {snapshot.transitWarning}
              </p>
            </div>
          </section>

          <div
            className="glance-links"
            role="group"
            aria-label="今日行程快捷入口"
          >
            <button
              type="button"
              onClick={onJumpToItinerary}
            >
              <GlanceIcon name="itinerary" />
              <span>查看当日行程</span>
            </button>

            <button
              type="button"
              onClick={onOpenSurvival}
            >
              <GlanceIcon name="survival" />
              <span>旅行生存手册</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default TodayGlanceCard;
