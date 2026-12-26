import * as React from 'react';

import { REGION_META } from '../../types/travel';
import type { Season } from '../../types/travel';
import { useTravelStore } from '@/store/useTravelStore';
import { FIRST_TRIP_DATE, tripDateAt, tripDayNumber, tripRangeLabel } from '@/utils/tripDates';

import {
  GOLDEN_HOUR_DATE_COUNT,
  GOLDEN_HOUR_LIGHT_LABELS,
  GOLDEN_HOUR_REFERENCES,
  GOLDEN_HOUR_SPOTS,
  MIYAJIMA_FLOAT_MIN_CM,
  MIYAJIMA_WALK_MAX_CM,
  azimuthDifference,
  calculateSunTimes,
  classifyCameraLight,
  classifyMiyajimaTide,
  compassDirection,
  formatDaylightDuration,
  formatJstTime,
  formatTideSampleHours,
  getGoldenHourAccessNotice,
  getMiyajimaTide,
  getMiyajimaTideSourceUrl,
  getSeasonalSunsetWindow,
  isCompleteSolarDay,
  normalizeAzimuth,
  shiftGoldenHourDate,
  signedAzimuthDifference,
} from '../../data/golden-hour-guide';

import type {
  BestLightWindow,
  CompleteSolarMinutes,
  GoldenHourResult,
  GoldenHourSpotEntry,
  MiyajimaTideDay,
  SolarEventKey,
  SolarPosition,
} from '../../data/golden-hour-guide';

export interface GoldenHourModalProps {
  isOpen: boolean;
  onClose: () => void;
  season: Season;
}

type CompleteDay = Omit<GoldenHourResult, 'minutes'> & {
  minutes: CompleteSolarMinutes;
};

type TimeSelection = SolarEventKey | number | null;

interface Point {
  x: number;
  y: number;
}

interface TimelinePhase {
  name: string;
  start: number;
  end: number;
  color: string;
  focus: SolarEventKey | number;
}

const SUNRISE_COLOR = '#ffd486';
const SUNSET_COLOR = '#ff9b79';
const LENS_COLOR = '#78e3df';
const NOON_COLOR = '#fff2cb';

const CARDINALS = [
  { angle: 0, text: '北 N' },
  { angle: 90, text: '东 E' },
  { angle: 180, text: '南 S' },
  { angle: 270, text: '西 W' },
] as const;

const CURSOR_DEFAULTS: Record<BestLightWindow, SolarEventKey> = {
  'dawn-sunrise': 'sunrise',
  'morning-frontlight': 'morningGoldenEnd',
  'sunset-silhouette': 'sunset',
  'blue-hour-night': 'sunset',
};

const EVENT_LABELS: Record<SolarEventKey, string> = {
  dawn: '黎明',
  morningGoldenStart: '晨间黄金开始',
  sunrise: '日出',
  morningGoldenEnd: '晨间黄金结束',
  solarNoon: '太阳正午',
  eveningGoldenStart: '傍晚黄金开始',
  sunset: '日落',
  blueHourStart: '蓝调开始',
  blueHourEnd: '蓝调结束',
};

const C = 160;
const R = 119;
const DEG = Math.PI / 180;

function fmtAngle(value: number): string {
  return `${value.toFixed(1)}°`;
}

function fmtBearing(value: number): string {
  const rounded = Math.round(normalizeAzimuth(value) * 10) / 10;
  return `${rounded === 360 ? '0.0' : rounded.toFixed(1)}°`;
}

function fmtBoundary(minute: number): string {
  return minute === 1440 ? '24:00' : formatJstTime(minute);
}

function shortDate(date: string): string {
  return date.slice(5).replace('-', '/');
}

// 15 extra days on either side of the 30-day trip. The slider covers the whole
// trip even when a different day was selected before opening the tool.
function lightCalendar(start: string, day: number) {
  const firstDate = start < '0001-01-16' ? FIRST_TRIP_DATE
    : start > '9999-11-17' ? '9999-11-02' : tripDateAt(start, -14);
  return {
    firstDate, lastDate: tripDateAt(firstDate, GOLDEN_HOUR_DATE_COUNT),
    anchor: tripDateAt(start, day),
  };
}

function dateLabel(date: string): string {
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  const value = new Date(`${date}T00:00:00Z`);
  return `${date.slice(0, 4)} 年 ${value.getUTCMonth() + 1} 月 ${value.getUTCDate()} 日 · 周${weekdays[value.getUTCDay()]}`;
}

function dayForSpot(spot: GoldenHourSpotEntry, date: string): CompleteDay {
  const day = calculateSunTimes(spot.lat, spot.lng, date);
  const minutes = day.minutes;

  if (!isCompleteSolarDay(minutes)) {
    throw new RangeError(`${spot.nameZh} 在所选日期缺少完整的太阳事件`);
  }

  return { ...day, minutes };
}

function pointAt(angle: number, radius: number): Point {
  const rad = angle * DEG;
  return {
    x: C + radius * Math.sin(rad),
    y: C - radius * Math.cos(rad),
  };
}

function projectSun(position: SolarPosition): Point {
  const altitude = Math.max(0, Math.min(90, position.altitudeDeg));
  return pointAt(position.azimuthDeg, R * (1 - altitude / 90));
}

function xy(point: Point): string {
  return `${point.x.toFixed(3)} ${point.y.toFixed(3)}`;
}

function arcPath(from: number, to: number, radius: number): string {
  const difference = signedAzimuthDifference(from, to);
  if (Math.abs(difference) < 0.03) return '';
  const first = pointAt(from, radius);
  const last = pointAt(from + difference, radius);
  return `M ${xy(first)} A ${radius} ${radius} 0 0 ${difference > 0 ? 1 : 0} ${xy(last)}`;
}

function sunPath(
  day: CompleteDay,
  from: number,
  to: number,
  samples: number,
): string {
  const path: string[] = [];
  for (let index = 0; index <= samples; index += 1) {
    const minute = from + (to - from) * index / samples;
    const point = projectSun(day.positionAt(minute));
    path.push(`${index === 0 ? 'M' : 'L'} ${xy(point)}`);
  }
  return path.join(' ');
}

function buildPhases(minutes: CompleteSolarMinutes): TimelinePhase[] {
  return [
    {
      name: '深夜',
      start: 0,
      end: minutes.dawn,
      color: '#253651',
      focus: 0,
    },
    {
      name: '黎明蓝调',
      start: minutes.dawn,
      end: minutes.morningGoldenStart,
      color: '#668bd2',
      focus: 'dawn',
    },
    {
      name: '晨间黄金',
      start: minutes.morningGoldenStart,
      end: minutes.morningGoldenEnd,
      color: '#e9ac51',
      focus: 'sunrise',
    },
    {
      name: '白昼日照',
      start: minutes.morningGoldenEnd,
      end: minutes.eveningGoldenStart,
      color: '#8dc9d6',
      focus: 'solarNoon',
    },
    {
      name: '傍晚黄金',
      start: minutes.eveningGoldenStart,
      end: minutes.blueHourStart,
      color: '#ed9864',
      focus: 'sunset',
    },
    {
      name: '蓝调夜景',
      start: minutes.blueHourStart,
      end: minutes.blueHourEnd,
      color: '#647bc4',
      focus: 'blueHourStart',
    },
    {
      name: '入夜',
      start: minutes.blueHourEnd,
      end: 1440,
      color: '#253651',
      focus: 'blueHourEnd',
    },
  ];
}

function lightHint(
  delta: number,
  altitude: number,
  minute: number,
  times: CompleteSolarMinutes,
): string {
  if (minute < times.dawn || minute >= times.blueHourEnd) {
    return '太阳已在地平线下，可利用城市灯光和天空残留亮度拍摄。';
  }
  if (minute < times.sunrise || minute > times.sunset) {
    return '日轮位于地平线下。此时观察天空颜色和反射光，图中虚线表示太阳方向。';
  }
  if (altitude > 70) {
    return '太阳接近头顶，方位夹角仅供水平构图参考。注意建筑阴影和人像眼窝阴影。';
  }
  if (delta <= 25) {
    return '镜头接近太阳方向，适合剪影、轮廓光和海面光路。先保护高光，避免直视太阳。';
  }
  if (delta < 65) {
    return '太阳位于主体斜后方，适合利用轮廓亮边增强山体、人物和建筑的层次。';
  }
  if (delta <= 115) {
    return '光线从侧面进入画面，适合表现雪坡、岩层、波纹和建筑表面的起伏。';
  }
  if (delta < 155) {
    return '太阳在摄影者斜后方，主体受光较完整，同时保留一定明暗层次。';
  }
  return '太阳接近摄影者背后，适合拍清主体颜色及纹理。低太阳高度时注意自己的影子。';
}

function ExternalLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      className="gh-link"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
      <span aria-hidden="true"> ↗</span>
    </a>
  );
}

function CompassGraphic({
  day,
  camera,
  minute,
}: {
  day: CompleteDay;
  camera: number;
  minute: number;
}) {
  const gradientId = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const m = day.minutes;
  const selected = day.positionAt(minute);
  const selectedPoint = projectSun(selected);
  const selectedRim = pointAt(selected.azimuthDeg, R);
  const sunrise = day.positionAt(m.sunrise);
  const sunset = day.positionAt(m.sunset);
  const noon = day.positionAt(m.solarNoon);
  const risePoint = projectSun(sunrise);
  const setPoint = projectSun(sunset);
  const noonPoint = projectSun(noon);
  const belowHorizon = minute < m.sunrise || minute > m.sunset;
  const difference = azimuthDifference(camera, selected.azimuthDeg);

  const paths = React.useMemo(
    () => ({
      all: sunPath(day, m.sunrise, m.sunset, 112),
      morning: sunPath(day, m.sunrise, m.morningGoldenEnd, 18),
      evening: sunPath(day, m.eveningGoldenStart, m.sunset, 18),
    }),
    [day, m],
  );

  const label = `真北朝上。日出方位 ${fmtBearing(sunrise.azimuthDeg)}，太阳正午高度 ${fmtAngle(noon.altitudeDeg)}，日落方位 ${fmtBearing(sunset.azimuthDeg)}。镜头朝向 ${fmtBearing(camera)}，与所选太阳方向夹角 ${fmtAngle(difference)}。`;

  return (
    <div className="gh-compass-frame">
      <svg
        viewBox="0 0 320 320"
        className="gh-compass"
        role="img"
        aria-label={label}
      >
        <title>{label}</title>
        <defs>
          <radialGradient id={`gh-sky-${gradientId}`} cx="50%" cy="48%" r="55%">
            <stop offset="0%" stopColor="#233e55" />
            <stop offset="72%" stopColor="#172e43" />
            <stop offset="100%" stopColor="#112538" />
          </radialGradient>
          <linearGradient id={`gh-sun-${gradientId}`} x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor={SUNRISE_COLOR} />
            <stop offset="50%" stopColor={NOON_COLOR} />
            <stop offset="100%" stopColor={SUNSET_COLOR} />
          </linearGradient>
          <radialGradient id={`gh-glow-${gradientId}`}>
            <stop offset="0%" stopColor="#ffde95" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#ffde95" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx={C} cy={C} r={R} fill={`url(#gh-sky-${gradientId})`} />
        {[30, 60].map((altitude) => (
          <circle
            key={altitude}
            cx={C}
            cy={C}
            r={R * (1 - altitude / 90)}
            stroke="#7195ae"
            strokeWidth="0.8"
            strokeDasharray="3 4"
            opacity="0.46"
            fill="none"
          />
        ))}
        {Array.from({ length: 12 }, (_, index) => {
          const angle = index * 30;
          const p = pointAt(angle, R);
          return (
            <line
              key={angle}
              x1={C}
              y1={C}
              x2={p.x}
              y2={p.y}
              stroke="#abc4d5"
              strokeWidth={angle % 90 === 0 ? 1 : 0.6}
              opacity={angle % 90 === 0 ? 0.31 : 0.12}
            />
          );
        })}

        <circle cx={C} cy={C} r={R} fill="none" stroke="#7796ac" strokeWidth="1.2" />
        {Array.from({ length: 72 }, (_, index) => {
          const angle = index * 5;
          const major = angle % 30 === 0;
          const start = pointAt(angle, R + 2);
          const end = pointAt(angle, R + (major ? 9 : 5));
          return (
            <line
              key={angle}
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              stroke={major ? '#c1d5e1' : '#6f8da4'}
              strokeWidth={major ? 1.3 : 0.7}
            />
          );
        })}

        {CARDINALS.map(({ angle, text }) => {
          const p = pointAt(angle, 141);
          return (
            <text
              key={angle}
              x={p.x}
              y={p.y + 3.5}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="600"
              fill={angle === 0 ? '#a8eee8' : '#c4d7e4'}
            >
              {text}
            </text>
          );
        })}

        {[30, 60].map((altitude) => {
          const p = pointAt(327, R * (1 - altitude / 90));
          return (
            <text
              key={altitude}
              x={p.x - 3}
              y={p.y - 4}
              textAnchor="end"
              fontSize="8.5"
              fill="#96afc2"
            >
              {altitude}°
            </text>
          );
        })}

        <path
          d={paths.all}
          fill="none"
          stroke={`url(#gh-sun-${gradientId})`}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={paths.morning}
          fill="none"
          stroke={SUNRISE_COLOR}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d={paths.evening}
          fill="none"
          stroke={SUNSET_COLOR}
          strokeWidth="5"
          strokeLinecap="round"
        />

        {Array.from({ length: 24 }, (_, hour) => {
          const at = hour * 60;
          if (at <= m.sunrise || at >= m.sunset) return null;
          const p = projectSun(day.positionAt(at));
          return (
            <circle
              key={hour}
              cx={p.x}
              cy={p.y}
              r="1.8"
              fill="#fff4cd"
              stroke="#375065"
              strokeWidth="0.6"
            >
              <title>{formatJstTime(at)}</title>
            </circle>
          );
        })}

        <line
          x1={C}
          y1={C}
          x2={selectedRim.x}
          y2={selectedRim.y}
          stroke="#ffd18b"
          strokeWidth="1.5"
          strokeDasharray={belowHorizon ? '3 5' : '6 4'}
          opacity="0.9"
        />

        <path
          d={arcPath(camera, selected.azimuthDeg, 64)}
          fill="none"
          stroke="#c1e7e5"
          strokeWidth="1.6"
          strokeDasharray="2.5 3"
          opacity="0.9"
        />

        <g transform={`rotate(${camera} ${C} ${C})`}>
          <path
            d={`M ${C} ${C} L ${C - 17} ${C - R + 6} L ${C + 17} ${C - R + 6} Z`}
            fill={LENS_COLOR}
            opacity="0.09"
          />
          <line
            x1={C}
            y1={C}
            x2={C}
            y2={C - R + 7}
            stroke={LENS_COLOR}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d={`M ${C} ${C - R - 4} L ${C - 6} ${C - R + 10} L ${C} ${C - R + 7} L ${C + 6} ${C - R + 10} Z`}
            fill={LENS_COLOR}
          />
        </g>

        <circle cx={C} cy={C} r="5" fill="#11283b" stroke={LENS_COLOR} strokeWidth="1.7" />
        <circle cx={C} cy={C} r="1.8" fill={LENS_COLOR} />

        <circle cx={risePoint.x} cy={risePoint.y} r="5.1" fill={SUNRISE_COLOR} stroke="#152d40" strokeWidth="1.6">
          <title>日出 {formatJstTime(m.sunrise)} · {fmtBearing(sunrise.azimuthDeg)}</title>
        </circle>
        <circle cx={setPoint.x} cy={setPoint.y} r="5.1" fill={SUNSET_COLOR} stroke="#152d40" strokeWidth="1.6">
          <title>日落 {formatJstTime(m.sunset)} · {fmtBearing(sunset.azimuthDeg)}</title>
        </circle>
        <circle cx={noonPoint.x} cy={noonPoint.y} r="4.4" fill={NOON_COLOR} stroke="#213d4f" strokeWidth="1.3">
          <title>太阳正午 {formatJstTime(m.solarNoon)} · 高度 {fmtAngle(noon.altitudeDeg)}</title>
        </circle>

        {!belowHorizon && (
          <circle
            cx={selectedPoint.x}
            cy={selectedPoint.y}
            r="19"
            fill={`url(#gh-glow-${gradientId})`}
          />
        )}
        <circle
          cx={selectedPoint.x}
          cy={selectedPoint.y}
          r="7"
          fill={belowHorizon ? '#192e43' : '#fff0bd'}
          stroke={belowHorizon ? '#a5bad0' : '#ffb568'}
          strokeWidth="2"
          strokeDasharray={belowHorizon ? '3 2' : undefined}
        />
      </svg>
      <div className="gh-legend" aria-hidden="true">
        <span><i style={{ background: SUNRISE_COLOR }} />日出</span>
        <span><i style={{ background: NOON_COLOR }} />正午</span>
        <span><i style={{ background: SUNSET_COLOR }} />日落</span>
        <span><i style={{ background: LENS_COLOR }} />镜头</span>
      </div>
      <div className="gh-compass-caption">外环为地平线 · 圆心为天顶 · 虚弧为水平夹角</div>
    </div>
  );
}

function CompassPanel({
  day,
  spot,
  camera,
  minute,
  selection,
  onCamera,
  onTime,
}: {
  day: CompleteDay;
  spot: GoldenHourSpotEntry;
  camera: number;
  minute: number;
  selection: TimeSelection;
  onCamera: (angle: number | null) => void;
  onTime: (selection: TimeSelection) => void;
}) {
  const times = day.minutes;
  const position = day.positionAt(minute);
  const delta = azimuthDifference(camera, position.azimuthDeg);
  const turn = signedAzimuthDifference(camera, position.azimuthDeg);
  const daylight = minute >= times.sunrise && minute <= times.sunset;
  const phase = daylight
    ? classifyCameraLight(camera, position.azimuthDeg)
    : position.altitudeDeg >= -6 ? '暮光' : '夜间';

  const selectedKey = selection ?? CURSOR_DEFAULTS[spot.bestLightWindow];
  const presets: Array<{ key: SolarEventKey; label: string }> = [
    { key: 'sunrise', label: '日出' },
    { key: 'solarNoon', label: '正午' },
    { key: 'sunset', label: '日落' },
  ];

  return (
    <section className="gh-card gh-astro">
      <div className="gh-section-title">
        <h3>太阳轨迹与拍摄朝向</h3>
        <span className="gh-micro">真北 0° · 顺时针</span>
      </div>
      <div className="gh-astro-grid">
        <CompassGraphic day={day} camera={camera} minute={minute} />
        <div className="gh-angle-panel">
          <div className="gh-preset-row" aria-label="太阳事件">
            {presets.map(({ key, label }) => {
              const value = day.positionAt(times[key]);
              return (
                <button
                  key={key}
                  type="button"
                  className="gh-preset"
                  aria-pressed={selectedKey === key}
                  onClick={() => onTime(key)}
                >
                  <span>{label}</span>
                  <strong>{formatJstTime(times[key])}</strong>
                  <small>
                    {key === 'solarNoon'
                      ? `高 ${fmtAngle(value.altitudeDeg)}`
                      : fmtBearing(value.azimuthDeg)}
                  </small>
                </button>
              );
            })}
          </div>

          <div className="gh-angle-callout">
            <div className="gh-between">
              <span className="gh-micro">
                {typeof selectedKey === 'number' ? '所选时刻' : EVENT_LABELS[selectedKey]}
                {' · '}{formatJstTime(minute)}
              </span>
              <span className="gh-light-chip">{phase}</span>
            </div>
            <div className="gh-angle-value">
              {fmtAngle(delta)}
              <span>镜头与太阳夹角</span>
            </div>
            <div className="gh-angle-pair">
              <div>
                <span>太阳方位</span>
                <strong>{fmtBearing(position.azimuthDeg)}</strong>
              </div>
              <div>
                <span>太阳高度</span>
                <strong>{fmtAngle(position.altitudeDeg)}</strong>
              </div>
            </div>
            <p className="gh-small">
              {Math.abs(turn) < 0.5
                ? '太阳与镜头近乎同向。'
                : `太阳在镜头${turn > 0 ? '右' : '左'}侧 ${fmtAngle(Math.abs(turn))}。`}
              {lightHint(delta, position.altitudeDeg, minute, times)}
            </p>
          </div>

          <div className="gh-camera-control">
            <div className="gh-between">
              <strong>镜头 {camera}° · {compassDirection(camera)}</strong>
              <button
                type="button"
                className="gh-text-button"
                onClick={() => onCamera(null)}
                disabled={camera === spot.cameraFacingDeg}
              >
                恢复推荐
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={359}
              step={1}
              value={camera}
              aria-label="镜头拍摄朝向"
              aria-valuetext={`${camera} 度，${compassDirection(camera)}`}
              onChange={(event) => onCamera(Number(event.currentTarget.value))}
            />
            <div className="gh-scale">
              <span>北 0°</span>
              <span>东 90°</span>
              <span>南 180°</span>
              <span>西 270°</span>
              <span>北</span>
            </div>
          </div>
        </div>
      </div>
      <p className="gh-composition">{spot.composition}</p>
    </section>
  );
}

function DaylightTimeline({
  day,
  minute,
  onTime,
}: {
  day: CompleteDay;
  minute: number;
  onTime: (value: TimeSelection) => void;
}) {
  const m = day.minutes;
  const phases = buildPhases(m);
  const current = phases.find((phase) => minute >= phase.start && minute < phase.end);
  const timePercent = Math.min(100, Math.max(0, minute / 14.4));

  const eventMarks = [
    { time: m.sunrise, name: '日出' },
    { time: m.solarNoon, name: '正午' },
    { time: m.sunset, name: '日落' },
  ];

  return (
    <section className="gh-card">
      <div className="gh-section-title">
        <h3>24 小时光照</h3>
        <span className="gh-micro">JST · UTC+9</span>
      </div>

      <div className="gh-timeline-readout">
        <strong>{formatJstTime(minute)}</strong>
        <span>{current?.name ?? '夜间'}</span>
        <button type="button" className="gh-text-button" onClick={() => onTime(null)}>
          回到推荐时刻
        </button>
      </div>

      <div className="gh-time-track">
        <div className="gh-time-band" aria-hidden="true">
          {phases.map((phase) => (
            <span
              key={phase.name}
              style={{
                left: `${phase.start / 14.4}%`,
                width: `${(phase.end - phase.start) / 14.4}%`,
                backgroundColor: phase.color,
              }}
            />
          ))}
          {[360, 720, 1080].map((mark) => (
            <i key={mark} className="gh-hour-mark" style={{ left: `${mark / 14.4}%` }} />
          ))}
          {eventMarks.map(({ time, name }) => (
            <i
              key={name}
              title={`${name} ${formatJstTime(time)}`}
              className="gh-event-mark"
              style={{ left: `${time / 14.4}%` }}
            />
          ))}
        </div>
        <div
          className="gh-time-pointer"
          aria-hidden="true"
          style={{ left: `${timePercent}%` }}
        />
        <input
          className="gh-time-range"
          type="range"
          min={0}
          max={1439}
          step={1}
          value={Math.max(0, Math.min(1439, Math.round(minute)))}
          aria-label="拖动时间轴查看太阳位置"
          aria-valuetext={`${formatJstTime(minute)}，${current?.name ?? '夜间'}`}
          onChange={(event) => onTime(Number(event.currentTarget.value))}
        />
      </div>
      <div className="gh-scale gh-hours">
        <span>00:00</span>
        <span>06:00</span>
        <span>12:00</span>
        <span>18:00</span>
        <span>24:00</span>
      </div>

      <div className="gh-phases">
        {phases.slice(1).map((phase) => (
          <button
            key={phase.name}
            type="button"
            className="gh-phase"
            aria-pressed={current?.name === phase.name}
            onClick={() => onTime(phase.focus)}
          >
            <span className="gh-phase-name">
              <i style={{ backgroundColor: phase.color }} />
              {phase.name}
            </span>
            <strong>{fmtBoundary(phase.start)}–{fmtBoundary(phase.end)}</strong>
            <small>{Math.round(phase.end - phase.start)} 分钟</small>
          </button>
        ))}
      </div>
      <div className="gh-event-grid">
        {eventMarks.map(({ time, name }) => (
          <div key={name}>
            <span>{name}</span>
            <strong>{formatJstTime(time)}</strong>
          </div>
        ))}
      </div>
      <p className="gh-small">
        拖动色条可按分钟查看太阳位置。黄金时段取太阳中心高度 −4° 至 +6°，蓝调取 −6° 至 −4°。
        日出、日落为标准海平面条件下的日轮上缘时刻。
      </p>
    </section>
  );
}

function TideChart({
  tide,
  minute,
  sun,
  onTime,
}: {
  tide: MiyajimaTideDay;
  minute: number;
  sun: CompleteDay;
  onTime: (value: TimeSelection) => void;
}) {
  const x = (hour: number) => 30 + hour / 23 * 314;
  const y = (cm: number) => 13 + (410 - cm) / 470 * 121;
  const selectedHour = Math.min(23, Math.max(0, Math.round(minute / 60)));
  const selectedHeight = tide.hourlyCm[selectedHour]!;
  const phase = classifyMiyajimaTide(selectedHeight);
  const points = tide.hourlyCm.map((height, hour) => `${x(hour)},${y(height)}`).join(' ');
  const sunriseX = x(Math.min(23, sun.minutes.sunrise / 60));
  const sunsetX = x(Math.min(23, sun.minutes.sunset / 60));

  return (
    <section className="gh-card gh-tide">
      <div className="gh-section-title">
        <h3>宫岛潮汐 · 广岛港</h3>
        <span className="gh-micro">气象厅 Q8 · cm</span>
      </div>
      <p className="gh-small">
        {dateLabel(tide.date)}。以下为天文潮位预报，整点数据与干满潮极值分别来自气象厅原表。
      </p>

      <div className="gh-tide-events">
        {tide.events.map((event) => (
          <button
            key={`${event.kind}-${event.minute}`}
            type="button"
            className={`gh-tide-event gh-tide-${event.kind}`}
            aria-pressed={Math.abs(event.minute - minute) < 0.5}
            onClick={() => onTime(event.minute)}
          >
            <span>{event.kind === 'high' ? '满潮' : '干潮'}</span>
            <strong>{event.time}</strong>
            <small>{event.heightCm} cm</small>
          </button>
        ))}
      </div>

      <div className="gh-tide-chart">
        <svg
          viewBox="0 0 360 158"
          role="img"
          aria-label={`广岛港 ${tide.date} 逐时潮位曲线，低位参考线 100 厘米，高位参考线 250 厘米。`}
        >
          <rect x="30" y="13" width="314" height="121" rx="4" fill="currentColor" opacity="0.035" />
          <rect
            x={sunriseX}
            y="13"
            width={Math.max(0, sunsetX - sunriseX)}
            height="121"
            fill="#eab972"
            opacity="0.13"
          />
          <rect
            x="30"
            y="13"
            width="314"
            height={y(MIYAJIMA_FLOAT_MIN_CM) - 13}
            fill="#4789c3"
            opacity="0.13"
          />
          <rect
            x="30"
            y={y(MIYAJIMA_WALK_MAX_CM)}
            width="314"
            height={134 - y(MIYAJIMA_WALK_MAX_CM)}
            fill="#31a28c"
            opacity="0.14"
          />

          {[-50, 0, 100, 250, 400].map((height) => (
            <g key={height}>
              <line
                x1="30"
                x2="344"
                y1={y(height)}
                y2={y(height)}
                stroke="currentColor"
                strokeWidth="0.7"
                strokeDasharray={height === 100 || height === 250 ? '4 3' : '2 4'}
                opacity={height === 100 || height === 250 ? 0.53 : 0.18}
              />
              <text
                x="25"
                y={y(height) + 3}
                fontSize="9"
                fill="currentColor"
                textAnchor="end"
                opacity="0.76"
              >
                {height}
              </text>
            </g>
          ))}

          {[0, 3, 6, 9, 12, 15, 18, 21, 23].map((hour) => (
            <g key={hour}>
              <line
                x1={x(hour)}
                x2={x(hour)}
                y1="13"
                y2="134"
                stroke="currentColor"
                strokeWidth="0.6"
                opacity="0.12"
              />
              <text
                x={x(hour)}
                y="149"
                textAnchor="middle"
                fontSize="9"
                fill="currentColor"
                opacity="0.8"
              >
                {String(hour).padStart(2, '0')}
              </text>
            </g>
          ))}

          <polyline
            points={points}
            fill="none"
            stroke="var(--gh-accent)"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {tide.hourlyCm.map((height, hour) => (
            <circle
              key={hour}
              cx={x(hour)}
              cy={y(height)}
              r={hour === selectedHour ? 3.8 : 1.8}
              fill="var(--gh-accent)"
            >
              <title>{formatJstTime(hour * 60)} · {height} cm</title>
            </circle>
          ))}

          {tide.events.map((event) => {
            if (event.minute > 1380) return null;
            return (
              <circle
                key={`${event.kind}-${event.minute}`}
                cx={x(event.minute / 60)}
                cy={y(event.heightCm)}
                r="3.6"
                stroke="var(--gh-panel)"
                strokeWidth="1.3"
                fill={event.kind === 'high' ? '#498cc6' : '#279a83'}
              >
                <title>{event.time} · {event.heightCm} cm</title>
              </circle>
            );
          })}

          <line
            x1={x(selectedHour)}
            x2={x(selectedHour)}
            y1="10"
            y2="134"
            stroke="var(--gh-accent)"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
        </svg>
      </div>

      <div className="gh-tide-current">
        <span>邻近整点 {formatJstTime(selectedHour * 60)}</span>
        <strong>{selectedHeight} cm</strong>
        <span>
          {phase === 'walk'
            ? '达到低潮参考值'
            : phase === 'floating'
              ? '达到浮殿参考值'
              : '处于两项参考值之间'}
        </span>
      </div>

      <div className="gh-tide-windows">
        <div>
          <strong>步行接近鸟居 · ≤100 cm</strong>
          <p>{formatTideSampleHours(tide.walkingHours)}</p>
        </div>
        <div>
          <strong>海上浮殿 · ≥250 cm</strong>
          <p>{formatTideSampleHours(tide.floatingHours)}</p>
        </div>
      </div>

      <p className="gh-small">
        上方列出达到参考值的整点，连续整点合并显示。曲线连线用于观察变化，分钟交界不能据此确定。
        低潮极值可能短暂跨过门槛，请同时检查干满潮记录。
      </p>

      <details className="gh-details">
        <summary>逐时潮位表 · 24 个观测时刻</summary>
        <div className="gh-hourly-table">
          {tide.hourlyCm.map((height, hour) => (
            <button
              type="button"
              key={hour}
              data-tide={classifyMiyajimaTide(height)}
              aria-pressed={selectedHour === hour}
              onClick={() => onTime(hour * 60)}
            >
              <span>{formatJstTime(hour * 60)}</span>
              <strong>{height}</strong>
            </button>
          ))}
        </div>
      </details>

      <div className="gh-tide-warning">
        <strong>先看实际水线，再决定是否下滩</strong>
        <p>
          严岛港潮汐可能比广岛港提前。风、气压和涌浪都会改变实际水位。
          100 cm 是观光参考值，不能视作通行许可。留足涨潮前的返岸时间，服从现场管理。
        </p>
      </div>
      <div className="gh-links">
        <ExternalLink href={tide.sourceUrl}>当日气象厅潮表</ExternalLink>
        <ExternalLink href={GOLDEN_HOUR_REFERENCES.miyajima}>宫岛查表规则</ExternalLink>
        <ExternalLink href={GOLDEN_HOUR_REFERENCES.shrineHours}>神社开放时间</ExternalLink>
      </div>
    </section>
  );
}

function SeasonComparison({
  spot,
  season,
  onSeason,
}: {
  spot: GoldenHourSpotEntry;
  season: Season;
  onSeason: (season: Season) => void;
}) {
  const starts = useTravelStore((state) => state.tripStartDates);
  const windows = React.useMemo(
    () => ({
      winter: getSeasonalSunsetWindow(spot.lat, spot.lng, 'winter', {
        comparisonStart: starts.winter, comparisonEnd: tripDateAt(starts.winter, 30),
      }),
      summer: getSeasonalSunsetWindow(spot.lat, spot.lng, 'summer', {
        comparisonStart: starts.summer, comparisonEnd: tripDateAt(starts.summer, 30),
      }),
    }),
    [spot.lat, spot.lng, starts],
  );

  return (
    <section className="gh-card">
      <div className="gh-section-title">
        <h3>双季日落对照</h3>
        <span className="gh-micro">行程 30 日 · 海平面</span>
      </div>
      <div className="gh-season-comparison">
        {(['winter', 'summer'] as const).map((value) => {
          const window = windows[value];
          if (!window) return null;

          return (
            <button
              key={value}
              type="button"
              className="gh-season-summary"
              aria-pressed={season === value}
              onClick={() => onSeason(value)}
            >
              <span>
                {value === 'winter' ? '冬季' : '夏季'}
                {' · '}{tripRangeLabel(window.fromDate)}
              </span>
              <strong>{window.earliest}–{window.latest}</strong>
              <small>
                首日 {window.firstSunset} · {fmtBearing(window.firstAzimuthDeg)}
              </small>
              <small>
                末日 {window.lastSunset} · {fmtBearing(window.lastAzimuthDeg)}
              </small>
            </button>
          );
        })}
      </div>
      <p className="gh-small">
        时间范围取窗口内每日计算结果的最早值与最晚值。首末日分别列出日落方向，便于判断太阳向哪一侧移动。
      </p>
    </section>
  );
}

function SpotNotes({
  spot,
  season,
}: {
  spot: GoldenHourSpotEntry;
  season: Season;
}) {
  const firstTip = season === 'winter' ? spot.winterTip : spot.summerTip;
  const secondTip = season === 'winter' ? spot.summerTip : spot.winterTip;

  return (
    <section className="gh-card">
      <div className="gh-section-title">
        <h3>现场拍摄手记</h3>
        <span className="gh-micro">{REGION_META[spot.region].nameZh}</span>
      </div>
      <dl className="gh-notes">
        <div>
          <dt>{season === 'winter' ? '冬季取景' : '夏季取景'}</dt>
          <dd>{firstTip}</dd>
        </div>
        <div>
          <dt>{season === 'winter' ? '夏季取景' : '冬季取景'}</dt>
          <dd>{secondTip}</dd>
        </div>
        <div>
          <dt>潮汐与地形</dt>
          <dd>{spot.tideNote}</dd>
        </div>
        <div>
          <dt>风况与器材</dt>
          <dd>{spot.windAndTripodRule}</dd>
        </div>
      </dl>
      <div className="gh-links">
        <ExternalLink href={spot.sourceUrl}>当地资料与规定</ExternalLink>
        <ExternalLink href={`https://hinodejikan.jp/${spot.calendarPath}/`}>
          当地市町日历
        </ExternalLink>
        <ExternalLink
          href={`https://www.google.com/maps/search/?api=1&query=${spot.lat},${spot.lng}`}
        >
          地图坐标
        </ExternalLink>
      </div>
    </section>
  );
}

function CalendarControl({
  season,
  date,
  config,
  onDate,
  onSeason,
}: {
  season: Season;
  date: string;
  config: ReturnType<typeof lightCalendar>;
  onDate: (date: string) => void;
  onSeason: (season: Season) => void;
}) {
  const index = tripDayNumber(config.firstDate, date) - 1;
  const [editingDate, setEditingDate] = React.useState(date);

  React.useEffect(() => {
    setEditingDate(date);
  }, [date]);

  const setIndex = (value: number) => {
    const next = Math.min(GOLDEN_HOUR_DATE_COUNT - 1, Math.max(0, value));
    onDate(shiftGoldenHourDate(config.firstDate, next));
  };

  return (
    <section className="gh-calendar" aria-label="日期与季节">
      <div className="gh-calendar-top">
        <div className="gh-season-switch" aria-label="切换旅行季节">
          {(['winter', 'summer'] as const).map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={value === season}
              onClick={() => onSeason(value)}
            >
              {value === 'winter' ? '冬季' : '夏季'}
            </button>
          ))}
        </div>

        <div className="gh-date-controls">
          <button
            type="button"
            className="gh-day-step"
            disabled={index === 0}
            aria-label="前一天"
            onClick={() => setIndex(index - 1)}
          >
            ‹
          </button>
          <input
            aria-label="拍摄日期"
            type="date"
            min={config.firstDate}
            max={config.lastDate}
            value={editingDate}
            onChange={(event) => {
              const value = event.currentTarget.value;
              setEditingDate(value);
              if (
                event.currentTarget.validity.valid
                && value >= config.firstDate
                && value <= config.lastDate
              ) {
                onDate(value);
              }
            }}
            onBlur={() => setEditingDate(date)}
          />
          <button
            type="button"
            className="gh-day-step"
            disabled={index === GOLDEN_HOUR_DATE_COUNT - 1}
            aria-label="后一天"
            onClick={() => setIndex(index + 1)}
          >
            ›
          </button>
        </div>

        <button
          type="button"
          className="gh-reset-date"
          disabled={date === config.anchor}
          onClick={() => onDate(config.anchor)}
        >
          返回 {shortDate(config.anchor)}
        </button>
      </div>

      <div className="gh-date-slider">
        <span>{shortDate(config.firstDate)}</span>
        <input
          type="range"
          min={0}
          max={GOLDEN_HOUR_DATE_COUNT - 1}
          step={1}
          value={index}
          aria-label="60 天日期滑块"
          aria-valuetext={dateLabel(date)}
          onChange={(event) => setIndex(Number(event.currentTarget.value))}
        />
        <span>{shortDate(config.lastDate)}</span>
      </div>

      <div className="gh-between gh-date-foot">
        <span>{dateLabel(date)}</span>
        <span>第 {index + 1} / {GOLDEN_HOUR_DATE_COUNT} 天</span>
      </div>
    </section>
  );
}

function SpotDirectory({
  selected,
  date,
  onSelect,
}: {
  selected: GoldenHourSpotEntry;
  date: string;
  onSelect: (spot: GoldenHourSpotEntry) => void;
}) {
  const entries = React.useMemo(
    () => GOLDEN_HOUR_SPOTS.map((spot) => ({
      spot,
      sunset: calculateSunTimes(spot.lat, spot.lng, date).sunset,
      notice: getGoldenHourAccessNotice(spot.id, date),
    })),
    [date],
  );

  return (
    <aside className="gh-directory" aria-label="24 处摄影机位">
      <div className="gh-directory-head">
        <strong>摄影机位</strong>
        <span>{GOLDEN_HOUR_SPOTS.length} 处 · 日落</span>
      </div>
      <nav className="gh-spot-list" aria-label="摄影机位列表">
        {entries.map(({ spot, sunset, notice }, index) => (
          <button
            type="button"
            key={spot.id}
            className="gh-spot-option"
            aria-pressed={spot.id === selected.id}
            onClick={() => onSelect(spot)}
          >
            <span className="gh-spot-index">{String(index + 1).padStart(2, '0')}</span>
            <span className="gh-option-copy">
              <strong>{spot.nameZh}</strong>
              <small>
                {REGION_META[spot.region].nameZh}
                {notice?.severity === 'closed'
                  ? ' · 暂停开放'
                  : notice?.severity === 'limited'
                    ? ' · 留意交通'
                    : ''}
              </small>
            </span>
            <time>{sunset}</time>
          </button>
        ))}
      </nav>
    </aside>
  );
}

function SpotSelect({
  spot,
  onSelect,
}: {
  spot: GoldenHourSpotEntry;
  onSelect: (spot: GoldenHourSpotEntry) => void;
}) {
  return (
    <label className="gh-mobile-select">
      <span>机位 · {GOLDEN_HOUR_SPOTS.length} 处</span>
      <select
        aria-label="选择摄影机位"
        value={spot.id}
        onChange={(event) => {
          const next = GOLDEN_HOUR_SPOTS.find(
            (item) => item.id === event.currentTarget.value,
          );
          if (next) onSelect(next);
        }}
      >
        {GOLDEN_HOUR_SPOTS.map((entry, index) => (
          <option key={entry.id} value={entry.id}>
            {String(index + 1).padStart(2, '0')} · {entry.nameZh}
          </option>
        ))}
      </select>
    </label>
  );
}

function GoldenHourWorkspace({
  initialSeason,
  onClose,
}: {
  initialSeason: Season;
  onClose: () => void;
}) {
  const [season, setSeason] = React.useState<Season>(initialSeason);
  const starts = useTravelStore((state) => state.tripStartDates);
  const selectedDay = useTravelStore((state) => state.selectedDay);
  const calendar = lightCalendar(starts[season], selectedDay);
  const [date, setDate] = React.useState(
    () => calendar.anchor,
  );
  const [spot, setSpot] = React.useState<GoldenHourSpotEntry>(
    () => GOLDEN_HOUR_SPOTS[0]!,
  );
  const [cameraOverride, setCameraOverride] = React.useState<number | null>(null);
  const [selection, setSelection] = React.useState<TimeSelection>(null);

  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const backdropDown = React.useRef(false);
  const onCloseRef = React.useRef(onClose);
  const titleId = React.useId();

  React.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus = document.activeElement;
    const body = document.body;
    const previousOverflow = body.style.overflow;
    const previousPadding = body.style.paddingRight;
    const scrollbar = Math.max(0, window.innerWidth - document.documentElement.clientWidth);

    if (scrollbar > 0 && document.documentElement.clientWidth > 0) {
      const currentPadding = Number.parseFloat(
        window.getComputedStyle(body).paddingRight,
      ) || 0;
      body.style.paddingRight = `${currentPadding + scrollbar}px`;
    }

    body.style.overflow = 'hidden';

    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
      dialog.dataset.fallback = 'true';
    }

    closeRef.current?.focus({ preventScroll: true });

    const handleKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !dialog.open) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab') return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),summary,[tabindex="0"]',
        ),
      ).filter((element) => (
        element.getClientRects().length > 0
        && element.getAttribute('aria-hidden') !== 'true'
      ));

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKey, true);

    return () => {
      window.removeEventListener('keydown', handleKey, true);
      if (dialog.open) {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      }
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPadding;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  const day = React.useMemo(() => dayForSpot(spot, date), [spot, date]);
  const camera = cameraOverride ?? spot.cameraFacingDeg;
  const timeKey = selection ?? CURSOR_DEFAULTS[spot.bestLightWindow];
  const minute = typeof timeKey === 'number' ? timeKey : day.minutes[timeKey];

  const notice = React.useMemo(
    () => getGoldenHourAccessNotice(spot.id, date),
    [spot.id, date],
  );

  const tide = React.useMemo(
    () => spot.id === 'miyajima-itsukushima' ? getMiyajimaTide(date) : null,
    [spot.id, date],
  );

  const switchSeason = (next: Season) => {
    if (next === season) return;
    setSeason(next);
    setDate(tripDateAt(starts[next], selectedDay));
    setSelection(null);
  };

  const chooseSpot = (next: GoldenHourSpotEntry) => {
    if (next.id === spot.id) return;
    setSpot(next);
    setCameraOverride(null);
    setSelection(null);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  };

  const handleDate = (next: string) => {
    if (next < calendar.firstDate || next > calendar.lastDate) return;
    setDate(next);
  };

  return (
    <dialog
      ref={dialogRef}
      className="gh-dialog"
      data-season={season}
      aria-labelledby={titleId}
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        backdropDown.current = event.target === event.currentTarget;
      }}
      onPointerCancel={() => {
        backdropDown.current = false;
      }}
      onClick={(event) => {
        const isBackdrop = event.target === event.currentTarget;
        if (isBackdrop && (backdropDown.current || event.detail === 0)) {
          onClose();
        }
        backdropDown.current = false;
      }}
    >
      <style>{GOLDEN_HOUR_STYLES}</style>
      <div className="gh-shell">
        <header className="gh-header">
          <div className="gh-heading">
            <svg
              className="gh-brand-icon"
              viewBox="0 0 42 42"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="21" cy="21" r="20" stroke="currentColor" strokeOpacity=".35" />
              <path d="M6 25H36M10 30H32M15 35H27" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M12 25a9 9 0 0 1 18 0" stroke="currentColor" strokeWidth="2" />
              <path d="M21 7V11M10 12L13 15M32 12L29 15M6 20H9M33 20H36" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <div>
              <h2 id={titleId}>黄金时刻</h2>
              <p>日本日出日落 · 天光与潮汐</p>
            </div>
          </div>
          <div className="gh-header-actions">
            <span className="gh-local-status"><i />离线计算</span>
            <button
              type="button"
              className="gh-close"
              ref={closeRef}
              aria-label="关闭黄金时刻"
              onClick={onClose}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </header>

        <div className="gh-body">
          <SpotDirectory selected={spot} date={date} onSelect={chooseSpot} />

          <div className="gh-main">
            <div className="gh-toolbar">
              <SpotSelect spot={spot} onSelect={chooseSpot} />
              <CalendarControl
                season={season}
                config={calendar}
                date={date}
                onDate={handleDate}
                onSeason={switchSeason}
              />
            </div>

            <div className="gh-scroll" ref={scrollRef}>
              <div className="gh-content">
                <section className="gh-overview" aria-label="所选机位天文概况">
                  <div className="gh-location">
                    <div>
                      <span className="gh-kicker">
                        {REGION_META[spot.region].nameZh} · <span lang="ja">{spot.nameJa}</span>
                      </span>
                      <h3>{spot.nameZh}</h3>
                      <p>
                        {spot.lat.toFixed(5)}° N
                        {' · '}{spot.lng.toFixed(5)}° E
                      </p>
                    </div>
                    <span className="gh-recommendation">
                      {GOLDEN_HOUR_LIGHT_LABELS[spot.bestLightWindow]}
                    </span>
                  </div>

                  <div className="gh-headline" aria-live="polite">
                    <div>
                      <span>日出</span>
                      <strong>{day.sunrise}</strong>
                      <small>{fmtBearing(day.sunriseAzimuthDeg!)} · {compassDirection(day.sunriseAzimuthDeg!)}</small>
                    </div>
                    <div>
                      <span>日落</span>
                      <strong>{day.sunset}</strong>
                      <small>{fmtBearing(day.sunsetAzimuthDeg!)} · {compassDirection(day.sunsetAzimuthDeg!)}</small>
                    </div>
                    <div>
                      <span>蓝调结束</span>
                      <strong>{day.blueHourEnd}</strong>
                      <small>太阳高度 −6°</small>
                    </div>
                  </div>
                  <div className="gh-day-meta">
                    <span>日照 {formatDaylightDuration(day.daylightDurationMin)}</span>
                    <span>太阳正午 {day.solarNoon} · {fmtAngle(day.solarNoonAltitudeDeg!)}</span>
                  </div>
                </section>

                {notice && (
                  <section className="gh-notice" data-severity={notice.severity}>
                    <strong>{notice.title}</strong>
                    <p>{notice.message}</p>
                    <ExternalLink href={notice.url}>查看运营方公告</ExternalLink>
                  </section>
                )}

                <CompassPanel
                  day={day}
                  spot={spot}
                  camera={camera}
                  minute={minute}
                  selection={selection}
                  onCamera={setCameraOverride}
                  onTime={setSelection}
                />

                <DaylightTimeline
                  day={day}
                  minute={minute}
                  onTime={setSelection}
                />

                {tide && (
                  <TideChart
                    tide={tide}
                    minute={minute}
                    sun={day}
                    onTime={setSelection}
                  />
                )}
                {spot.id === 'miyajima-itsukushima' && !tide && (
                  <section className="gh-card">
                    <h3>宫岛潮位 · 当日暂无资料</h3>
                    <p className="gh-small">
                      本地未收录 {dateLabel(date)} 的广岛港预报。请查阅出行当日的潮位表，确认潮位和现场通行条件。
                    </p>
                    <ExternalLink href={getMiyajimaTideSourceUrl(date)}>查询日本气象厅当日潮表</ExternalLink>
                  </section>
                )}

                <SeasonComparison
                  spot={spot}
                  season={season}
                  onSeason={switchSeason}
                />

                <SpotNotes spot={spot} season={season} />

                <details className="gh-method">
                  <summary>计算方法、精度与资料来源</summary>
                  <p>
                    所有时刻统一使用日本标准时间 JST。太阳位置按 NOAA 的赤纬、均时差与太阳时角计算，
                    求解太阳高度穿越各分界的时刻，再四舍五入至分钟。
                  </p>
                  <p>
                    日出和日落假设海平面、无遮挡地平线及标准大气折射。
                    实际可见时刻受地形、海拔、折射、云层与建筑遮挡影响。
                    高层展望台和山顶的可见日落可能与表中时刻不同。
                  </p>
                  <p>
                    建议镜头方向根据机位与主体的地理关系选取，属于构图建议。
                    顺逆光依据水平夹角判定，不包含主体表面倾斜、反射以及局部遮挡。
                    太阳位于地平线下时仍保留其方位供观察暮光。
                  </p>
                  <p>
                    宫岛使用广岛港 Q8 的 2027 年天文潮位表。
                    本机收录两个旅行窗口的逐时预报和干满潮记录。
                    实际水位受气压和风浪影响，请以当地公告与现场条件为准。
                  </p>
                  <p>
                    资料核对日期为 2026 年 12 月 26 日。太阳和潮位功能均可离线使用，
                    外部资料链接需要联网打开。
                  </p>
                  <div className="gh-links">
                    <ExternalLink href={GOLDEN_HOUR_REFERENCES.noaa}>NOAA 计算说明</ExternalLink>
                    <ExternalLink href={GOLDEN_HOUR_REFERENCES.equations}>太阳位置方程</ExternalLink>
                    <ExternalLink href={GOLDEN_HOUR_REFERENCES.naoj}>日本国立天文台</ExternalLink>
                    <ExternalLink href={GOLDEN_HOUR_REFERENCES.lightPhases}>摄影时段定义</ExternalLink>
                    <ExternalLink href={GOLDEN_HOUR_REFERENCES.hiroshimaHourlyPdf}>气象厅逐时潮位表</ExternalLink>
                  </div>
                </details>
              </div>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}

export function GoldenHourModal({
  isOpen,
  onClose,
  season,
}: GoldenHourModalProps) {
  if (!isOpen) return null;

  return (
    <GoldenHourWorkspace
      key={season}
      initialSeason={season}
      onClose={onClose}
    />
  );
}

export default GoldenHourModal;

/**
 * 主题优先继承宿主变量，提供冬夏两季的明暗配色。
 * 本次交付未在本机执行 TypeScript 编译及浏览器尺寸实测。
 */
const GOLDEN_HOUR_STYLES = `
.gh-dialog {
  --gh-base-bg: #edf3f8;
  --gh-base-panel: #ffffff;
  --gh-base-soft: #f1f6fa;
  --gh-base-ink: #20364b;
  --gh-base-muted: #536d81;
  --gh-base-line: #d6e2eb;
  --gh-base-accent: #28688e;
  --gh-base-tint: #e3f0f7;
  --gh-base-warm: #92501d;
  --gh-base-warn-bg: #fff4e2;
  --gh-base-danger: #a43d36;
  --gh-base-danger-bg: #fce9e6;
  --gh-base-green: #187560;
  --gh-scheme: light;
  --gh-bg: var(--bg, var(--background, var(--color-bg, var(--gh-base-bg))));
  --gh-panel: var(--surface, var(--card-bg, var(--paper, var(--gh-base-panel))));
  --gh-soft: var(--surface-soft, var(--surface-2, var(--gh-base-soft)));
  --gh-ink: var(--text-primary, var(--ink, var(--text, var(--gh-base-ink))));
  --gh-muted: var(--text-secondary, var(--muted, var(--gh-base-muted)));
  --gh-line: var(--border-color, var(--line, var(--border, var(--gh-base-line))));
  --gh-accent: var(--accent, var(--color-accent, var(--gh-base-accent)));
  --gh-tint: var(--accent-soft, var(--gh-base-tint));
  --gh-warm: var(--gh-base-warm);
  --gh-danger: var(--gh-base-danger);
  --gh-green: var(--gh-base-green);
  --gh-shadow: 0 24px 90px rgba(5, 21, 38, .30);
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  max-width: none;
  max-height: none;
  min-width: 0;
  min-height: 0;
  padding: 22px;
  padding-top: max(22px, env(safe-area-inset-top));
  padding-bottom: max(22px, env(safe-area-inset-bottom));
  margin: 0;
  border: 0;
  background: transparent;
  color: var(--gh-ink);
  color-scheme: var(--gh-scheme);
  overflow: hidden;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.55;
  text-align: left;
  font-variant-numeric: tabular-nums;
  box-sizing: border-box;
  isolation: isolate;
  z-index: 2147483000;
}

.gh-dialog[data-season="summer"] {
  --gh-base-bg: #edf5f0;
  --gh-base-panel: #ffffff;
  --gh-base-soft: #f0f7f3;
  --gh-base-ink: #183d39;
  --gh-base-muted: #4d706a;
  --gh-base-line: #d3e5dd;
  --gh-base-accent: #146f66;
  --gh-base-tint: #ddf1ea;
  --gh-base-green: #147458;
}

@media (prefers-color-scheme: dark) {
  .gh-dialog[data-season="winter"] {
    --gh-base-bg: #0f1b29;
    --gh-base-panel: #172839;
    --gh-base-soft: #1c3044;
    --gh-base-ink: #e3eff8;
    --gh-base-muted: #aec6da;
    --gh-base-line: #31485e;
    --gh-base-accent: #8bcbed;
    --gh-base-tint: #223f55;
    --gh-base-warm: #ffd098;
    --gh-base-warn-bg: #3b3026;
    --gh-base-danger: #ffb8ae;
    --gh-base-danger-bg: #412c30;
    --gh-base-green: #81d9c4;
    --gh-scheme: dark;
  }

  .gh-dialog[data-season="summer"] {
    --gh-base-bg: #0e211f;
    --gh-base-panel: #162f2d;
    --gh-base-soft: #1b3935;
    --gh-base-ink: #e0f3ec;
    --gh-base-muted: #a6c9c0;
    --gh-base-line: #30514a;
    --gh-base-accent: #80d9c6;
    --gh-base-tint: #21463f;
    --gh-base-warm: #ffd295;
    --gh-base-warn-bg: #393127;
    --gh-base-danger: #ffb8ae;
    --gh-base-danger-bg: #402b2c;
    --gh-base-green: #89e3b8;
    --gh-scheme: dark;
  }
}

:is([data-theme*="dark"], [data-theme*="night"], [data-mode="dark"], .dark, .theme-dark) .gh-dialog[data-season="winter"] {
  --gh-base-bg: #0f1b29;
  --gh-base-panel: #172839;
  --gh-base-soft: #1c3044;
  --gh-base-ink: #e3eff8;
  --gh-base-muted: #aec6da;
  --gh-base-line: #31485e;
  --gh-base-accent: #8bcbed;
  --gh-base-tint: #223f55;
  --gh-base-warm: #ffd098;
  --gh-base-warn-bg: #3b3026;
  --gh-base-danger: #ffb8ae;
  --gh-base-danger-bg: #412c30;
  --gh-base-green: #81d9c4;
  --gh-scheme: dark;
}

:is([data-theme*="dark"], [data-theme*="night"], [data-mode="dark"], .dark, .theme-dark) .gh-dialog[data-season="summer"] {
  --gh-base-bg: #0e211f;
  --gh-base-panel: #162f2d;
  --gh-base-soft: #1b3935;
  --gh-base-ink: #e0f3ec;
  --gh-base-muted: #a6c9c0;
  --gh-base-line: #30514a;
  --gh-base-accent: #80d9c6;
  --gh-base-tint: #21463f;
  --gh-base-warm: #ffd295;
  --gh-base-warn-bg: #393127;
  --gh-base-danger: #ffb8ae;
  --gh-base-danger-bg: #402b2c;
  --gh-base-green: #89e3b8;
  --gh-scheme: dark;
}

:is([data-theme*="light"], [data-theme*="day"], [data-mode="light"], .light, .theme-light) .gh-dialog[data-season="winter"] {
  --gh-base-bg: #edf3f8;
  --gh-base-panel: #fff;
  --gh-base-soft: #f1f6fa;
  --gh-base-ink: #20364b;
  --gh-base-muted: #536d81;
  --gh-base-line: #d6e2eb;
  --gh-base-accent: #28688e;
  --gh-base-tint: #e3f0f7;
  --gh-base-warm: #92501d;
  --gh-base-warn-bg: #fff4e2;
  --gh-base-danger: #a43d36;
  --gh-base-danger-bg: #fce9e6;
  --gh-base-green: #187560;
  --gh-scheme: light;
}

:is([data-theme*="light"], [data-theme*="day"], [data-mode="light"], .light, .theme-light) .gh-dialog[data-season="summer"] {
  --gh-base-bg: #edf5f0;
  --gh-base-panel: #fff;
  --gh-base-soft: #f0f7f3;
  --gh-base-ink: #183d39;
  --gh-base-muted: #4d706a;
  --gh-base-line: #d3e5dd;
  --gh-base-accent: #146f66;
  --gh-base-tint: #ddf1ea;
  --gh-base-warm: #92501d;
  --gh-base-warn-bg: #fff4e2;
  --gh-base-danger: #a43d36;
  --gh-base-danger-bg: #fce9e6;
  --gh-base-green: #147458;
  --gh-scheme: light;
}

.gh-dialog:not([open]) {
  display: none;
}

.gh-dialog[open] {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  place-items: center;
}

.gh-dialog::backdrop {
  background: rgba(7, 20, 33, .62);
  backdrop-filter: blur(5px);
}

.gh-dialog[data-fallback="true"] {
  background: rgba(7, 20, 33, .62);
}

.gh-dialog *,
.gh-dialog *::before,
.gh-dialog *::after {
  box-sizing: border-box;
}

.gh-dialog :where(h2, h3, h4, p, dl, dt, dd, figure) {
  margin: 0;
  padding: 0;
}

.gh-dialog :where(button, input, select) {
  font: inherit;
  color: inherit;
  min-width: 0;
  max-width: 100%;
  font-variant-numeric: tabular-nums;
}

.gh-dialog button {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  margin: 0;
  padding: 0;
  cursor: pointer;
  color: inherit;
  text-transform: none;
  letter-spacing: normal;
  box-shadow: none;
  white-space: normal;
  -webkit-tap-highlight-color: transparent;
}

.gh-dialog button:disabled {
  opacity: .45;
  cursor: default;
}

.gh-dialog :is(button, input, select, a, summary):focus-visible {
  outline: 3px solid var(--gh-accent);
  outline-offset: 3px;
}

.gh-dialog input[type="range"] {
  accent-color: var(--gh-accent);
  width: 100%;
  min-width: 0;
  cursor: pointer;
  margin: 0;
  padding: 0;
  height: 24px;
  box-shadow: none;
  background: transparent;
  border: 0;
}

.gh-dialog :where(h2, h3, strong, dt, dd, p, small, span, a) {
  overflow-wrap: anywhere;
}

.gh-dialog .gh-shell {
  display: flex;
  flex-direction: column;
  width: min(1160px, 100%);
  height: min(940px, 100%);
  min-height: 0;
  min-width: 0;
  max-width: 100%;
  max-height: 100%;
  background: var(--gh-bg);
  color: var(--gh-ink);
  border: 1px solid var(--gh-line);
  border-radius: 24px;
  box-shadow: var(--gh-shadow);
  overflow: hidden;
}

.gh-dialog .gh-header {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 17px 23px;
  background: var(--gh-panel);
  border-bottom: 1px solid var(--gh-line);
}

.gh-dialog .gh-heading,
.gh-dialog .gh-header-actions,
.gh-dialog .gh-local-status {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 12px;
}

.gh-dialog .gh-heading > div {
  min-width: 0;
}

.gh-dialog .gh-brand-icon {
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  color: var(--gh-accent);
}

.gh-dialog .gh-heading h2 {
  font-size: 23px;
  line-height: 1.25;
  font-weight: 750;
  color: var(--gh-ink);
  letter-spacing: .04em;
}

.gh-dialog .gh-heading p {
  font-size: 12px;
  color: var(--gh-muted);
  margin-top: 3px;
}

.gh-dialog .gh-local-status {
  gap: 6px;
  color: var(--gh-muted);
  font-size: 12px;
}

.gh-dialog .gh-local-status i {
  width: 7px;
  height: 7px;
  background: var(--gh-green);
  border-radius: 50%;
}

.gh-dialog .gh-close {
  display: grid;
  place-items: center;
  flex: 0 0 40px;
  width: 40px;
  min-height: 40px;
  border-radius: 50%;
  background: var(--gh-soft);
  border-color: var(--gh-line);
}

.gh-dialog .gh-body {
  display: grid;
  grid-template-columns: 270px minmax(0, 1fr);
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
}

.gh-dialog .gh-directory {
  display: flex;
  flex-direction: column;
  background: var(--gh-panel);
  border-right: 1px solid var(--gh-line);
  min-width: 0;
  min-height: 0;
}

.gh-dialog .gh-directory-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  padding: 20px 18px 14px;
  color: var(--gh-muted);
  font-size: 12px;
}

.gh-dialog .gh-directory-head strong {
  color: var(--gh-ink);
  font-size: 15px;
}

.gh-dialog .gh-spot-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 3px 10px 16px;
  min-height: 0;
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--gh-line) transparent;
}

.gh-dialog .gh-spot-option {
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr) 40px;
  align-items: center;
  flex: 0 0 auto;
  gap: 7px;
  width: 100%;
  text-align: left;
  padding: 12px 9px;
  border-radius: 12px;
}

.gh-dialog .gh-spot-index,
.gh-dialog .gh-spot-option time {
  font-size: 11px;
  color: var(--gh-muted);
}

.gh-dialog .gh-spot-option time {
  text-align: right;
  font-weight: 600;
}

.gh-dialog .gh-option-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 3px;
}

.gh-dialog .gh-option-copy strong {
  font-size: 13px;
  line-height: 1.45;
  font-weight: 650;
}

.gh-dialog .gh-option-copy small {
  color: var(--gh-muted);
  font-size: 11px;
  line-height: 1.4;
}

.gh-dialog .gh-spot-option[aria-pressed="true"],
.gh-dialog .gh-season-switch button[aria-pressed="true"],
.gh-dialog .gh-preset[aria-pressed="true"],
.gh-dialog .gh-phase[aria-pressed="true"],
.gh-dialog .gh-season-summary[aria-pressed="true"] {
  background: var(--gh-tint);
  color: var(--gh-accent);
  border-color: var(--gh-accent);
}

.gh-dialog .gh-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.gh-dialog .gh-toolbar {
  flex: 0 0 auto;
  min-width: 0;
  padding: 16px 23px 13px;
  background: var(--gh-panel);
  border-bottom: 1px solid var(--gh-line);
}

.gh-dialog .gh-mobile-select {
  display: none;
}

.gh-dialog .gh-calendar,
.gh-dialog .gh-calendar-top,
.gh-dialog .gh-date-slider,
.gh-dialog .gh-date-controls,
.gh-dialog .gh-season-switch {
  min-width: 0;
}

.gh-dialog .gh-calendar-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.gh-dialog .gh-season-switch {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 3px;
  border-radius: 12px;
  padding: 3px;
  background: var(--gh-soft);
}

.gh-dialog .gh-season-switch button {
  font-size: 13px;
  font-weight: 650;
  min-height: 33px;
  border-radius: 9px;
  padding: 4px 15px;
}

.gh-dialog .gh-date-controls {
  display: grid;
  grid-template-columns: 35px minmax(0, 157px) 35px;
  align-items: center;
  gap: 5px;
}

.gh-dialog .gh-day-step {
  display: grid;
  place-items: center;
  border: 1px solid var(--gh-line);
  background: var(--gh-soft);
  font-size: 23px;
  font-weight: 500;
  line-height: 1;
  border-radius: 10px;
  height: 36px;
}

.gh-dialog .gh-date-controls input[type="date"],
.gh-dialog .gh-mobile-select select {
  width: 100%;
  max-width: 100%;
  min-height: 36px;
  border-radius: 10px;
  background: var(--gh-soft);
  color: var(--gh-ink);
  border: 1px solid var(--gh-line);
  font-weight: 600;
  padding: 5px 9px;
  line-height: 1.4;
}

.gh-dialog .gh-date-controls input[type="date"] {
  font-size: 14px;
  text-align: center;
}

.gh-dialog .gh-reset-date,
.gh-dialog .gh-text-button {
  color: var(--gh-accent);
  font-size: 12px;
  font-weight: 650;
  line-height: 1.5;
  padding: 4px 1px;
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-thickness: 1px;
}

.gh-dialog .gh-date-slider {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  margin-top: 9px;
  font-size: 11px;
  color: var(--gh-muted);
}

.gh-dialog .gh-between,
.gh-dialog .gh-section-title,
.gh-dialog .gh-day-meta,
.gh-dialog .gh-location {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}

.gh-dialog .gh-date-foot {
  color: var(--gh-muted);
  font-size: 11px;
  margin-top: 2px;
}

.gh-dialog .gh-scroll {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--gh-line) transparent;
  -webkit-overflow-scrolling: touch;
}

.gh-dialog .gh-content {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  width: 100%;
  min-width: 0;
  padding: 20px 23px 28px;
}

.gh-dialog .gh-card,
.gh-dialog .gh-overview,
.gh-dialog .gh-notice,
.gh-dialog .gh-method {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  background: var(--gh-panel);
  border: 1px solid var(--gh-line);
  border-radius: 17px;
  padding: 19px;
}

.gh-dialog .gh-overview {
  background: var(--gh-panel);
}

.gh-dialog .gh-location {
  align-items: flex-start;
}

.gh-dialog .gh-location > div {
  min-width: 0;
  flex: 1 1 180px;
}

.gh-dialog .gh-kicker,
.gh-dialog .gh-location p,
.gh-dialog .gh-micro {
  font-size: 12px;
  color: var(--gh-muted);
}

.gh-dialog .gh-location h3 {
  color: var(--gh-ink);
  font-size: clamp(21px, 2.3vw, 28px);
  font-weight: 750;
  line-height: 1.32;
  margin: 4px 0;
}

.gh-dialog .gh-recommendation,
.gh-dialog .gh-light-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  background: var(--gh-tint);
  color: var(--gh-accent);
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 700;
}

.gh-dialog .gh-headline,
.gh-dialog .gh-event-grid,
.gh-dialog .gh-preset-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  min-width: 0;
}

.gh-dialog .gh-headline {
  margin-top: 18px;
  background: var(--gh-soft);
  padding: 15px 0;
  border-radius: 13px;
}

.gh-dialog .gh-headline > div,
.gh-dialog .gh-event-grid > div,
.gh-dialog .gh-angle-pair > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  text-align: center;
  padding: 0 6px;
}

.gh-dialog .gh-headline > div + div,
.gh-dialog .gh-event-grid > div + div,
.gh-dialog .gh-angle-pair > div + div {
  border-left: 1px solid var(--gh-line);
}

.gh-dialog .gh-headline span,
.gh-dialog .gh-headline small,
.gh-dialog .gh-event-grid span,
.gh-dialog .gh-angle-pair span {
  color: var(--gh-muted);
  font-size: 12px;
}

.gh-dialog .gh-headline strong {
  font-size: clamp(24px, 3vw, 35px);
  line-height: 1.3;
  color: var(--gh-ink);
  letter-spacing: -.035em;
}

.gh-dialog .gh-headline > div:nth-child(2) strong {
  color: var(--gh-warm);
}

.gh-dialog .gh-day-meta {
  font-size: 12px;
  color: var(--gh-muted);
  margin-top: 12px;
}

.gh-dialog .gh-section-title {
  margin-bottom: 16px;
}

.gh-dialog .gh-section-title h3 {
  color: var(--gh-ink);
  font-size: 17px;
  line-height: 1.4;
  font-weight: 700;
}

.gh-dialog .gh-astro-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.03fr) minmax(0, 1fr);
  align-items: center;
  gap: 20px;
  min-width: 0;
}

.gh-dialog .gh-compass-frame {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 7px 10px 14px;
  min-width: 0;
  border-radius: 15px;
  color: #d9e8f3;
  background: #112538;
  overflow: hidden;
}

.gh-dialog .gh-compass {
  display: block;
  width: 100%;
  max-width: 355px;
  height: auto;
  aspect-ratio: 1;
  overflow: visible;
  font-family: inherit;
}

.gh-dialog .gh-legend {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 7px 15px;
  font-size: 11px;
  color: #d9e8f3;
}

.gh-dialog .gh-legend span,
.gh-dialog .gh-phase-name {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.gh-dialog .gh-legend i,
.gh-dialog .gh-phase-name i {
  display: inline-block;
  width: 8px;
  height: 8px;
  flex: 0 0 8px;
  border-radius: 50%;
}

.gh-dialog .gh-compass-caption {
  font-size: 10.5px;
  line-height: 1.5;
  color: #a6bfd1;
  text-align: center;
  margin-top: 9px;
}

.gh-dialog .gh-angle-panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  min-width: 0;
}

.gh-dialog .gh-preset-row {
  gap: 6px;
}

.gh-dialog .gh-preset {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  border: 1px solid var(--gh-line);
  border-radius: 11px;
  padding: 9px 3px;
  background: var(--gh-soft);
  min-width: 0;
}

.gh-dialog .gh-preset span,
.gh-dialog .gh-preset small {
  font-size: 11px;
  color: var(--gh-muted);
}

.gh-dialog .gh-preset strong {
  font-size: 17px;
  line-height: 1.3;
  letter-spacing: -.025em;
}

.gh-dialog .gh-angle-callout {
  padding: 14px;
  background: var(--gh-soft);
  border-radius: 13px;
  min-width: 0;
}

.gh-dialog .gh-light-chip {
  padding: 3px 9px;
}

.gh-dialog .gh-angle-value {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 7px;
  font-size: 31px;
  color: var(--gh-accent);
  font-weight: 750;
  line-height: 1.35;
  margin: 5px 0 10px;
}

.gh-dialog .gh-angle-value span {
  color: var(--gh-muted);
  font-weight: 500;
  font-size: 11px;
}

.gh-dialog .gh-angle-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  min-width: 0;
}

.gh-dialog .gh-angle-pair strong {
  font-size: 16px;
}

.gh-dialog .gh-small,
.gh-dialog .gh-composition,
.gh-dialog .gh-method p {
  color: var(--gh-muted);
  font-size: 12.5px;
  line-height: 1.75;
}

.gh-dialog .gh-small {
  margin-top: 10px;
}

.gh-dialog .gh-composition {
  margin-top: 15px;
  padding-top: 13px;
  border-top: 1px solid var(--gh-line);
  font-size: 13px;
}

.gh-dialog .gh-camera-control {
  min-width: 0;
}

.gh-dialog .gh-camera-control strong {
  font-size: 13px;
}

.gh-dialog .gh-camera-control input {
  display: block;
  margin-top: 4px;
}

.gh-dialog .gh-scale {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 3px;
  min-width: 0;
  font-size: 10.5px;
  color: var(--gh-muted);
}

.gh-dialog .gh-timeline-readout {
  display: flex;
  align-items: baseline;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 4px;
}

.gh-dialog .gh-timeline-readout strong {
  font-size: 23px;
  color: var(--gh-accent);
  font-weight: 750;
}

.gh-dialog .gh-timeline-readout > span {
  color: var(--gh-muted);
  font-size: 13px;
}

.gh-dialog .gh-timeline-readout button {
  margin-left: auto;
}

.gh-dialog .gh-time-track {
  position: relative;
  min-width: 0;
  margin: 0 5px;
  height: 45px;
  border-radius: 10px;
}

.gh-dialog .gh-time-band {
  position: absolute;
  inset: 10px 0;
  border-radius: 8px;
  overflow: hidden;
  background: #253651;
}

.gh-dialog .gh-time-band > span {
  position: absolute;
  top: 0;
  bottom: 0;
}

.gh-dialog .gh-hour-mark,
.gh-dialog .gh-event-mark {
  display: block;
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: rgba(255,255,255,.34);
}

.gh-dialog .gh-event-mark {
  width: 2px;
  background: rgba(255,255,255,.93);
  box-shadow: 0 0 3px rgba(0,0,0,.18);
}

.gh-dialog .gh-time-pointer {
  position: absolute;
  transform: translateX(-50%);
  top: 4px;
  bottom: 4px;
  width: 3px;
  border-radius: 4px;
  background: var(--gh-ink);
  box-shadow: 0 0 0 2px var(--gh-panel);
  pointer-events: none;
}

.gh-dialog .gh-time-pointer::before {
  content: "";
  position: absolute;
  top: -2px;
  left: 50%;
  transform: translateX(-50%);
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--gh-ink);
  border: 2px solid var(--gh-panel);
}

.gh-dialog input.gh-time-range[type="range"] {
  position: absolute;
  inset: 0;
  opacity: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  cursor: ew-resize;
  touch-action: pan-y;
}

.gh-dialog .gh-time-track:focus-within {
  outline: 2px solid var(--gh-accent);
  outline-offset: 3px;
}

.gh-dialog .gh-hours {
  font-size: 11px;
  margin-bottom: 16px;
}

.gh-dialog .gh-phases {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.gh-dialog .gh-phase {
  display: flex;
  flex-direction: column;
  min-width: 0;
  align-items: flex-start;
  padding: 11px 12px;
  gap: 5px;
  text-align: left;
  background: var(--gh-soft);
  border: 1px solid var(--gh-line);
  border-radius: 11px;
}

.gh-dialog .gh-phase-name {
  font-size: 12px;
  color: var(--gh-muted);
}

.gh-dialog .gh-phase strong {
  font-size: 15px;
  line-height: 1.4;
}

.gh-dialog .gh-phase small {
  font-size: 11px;
  color: var(--gh-muted);
}

.gh-dialog .gh-event-grid {
  background: var(--gh-soft);
  border-radius: 10px;
  padding: 10px 0;
  margin-top: 12px;
}

.gh-dialog .gh-event-grid strong {
  font-size: 16px;
}

.gh-dialog .gh-notice {
  background: var(--gh-base-warn-bg);
  border-color: transparent;
  color: var(--gh-warm);
  font-size: 13px;
  line-height: 1.65;
  padding: 15px 17px;
}

.gh-dialog .gh-notice[data-severity="closed"] {
  color: var(--gh-danger);
  background: var(--gh-base-danger-bg);
}

.gh-dialog .gh-notice[data-severity="info"] {
  color: var(--gh-accent);
  background: var(--gh-tint);
}

.gh-dialog .gh-notice p {
  margin: 5px 0;
}

.gh-dialog .gh-notice .gh-link {
  color: inherit;
}

.gh-dialog .gh-season-comparison,
.gh-dialog .gh-tide-windows {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  min-width: 0;
  gap: 10px;
}

.gh-dialog .gh-season-summary {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
  padding: 15px;
  border-radius: 13px;
  border: 1px solid var(--gh-line);
  background: var(--gh-soft);
  text-align: left;
}

.gh-dialog .gh-season-summary span,
.gh-dialog .gh-season-summary small {
  color: var(--gh-muted);
  font-size: 12px;
}

.gh-dialog .gh-season-summary strong {
  font-size: clamp(18px, 2.4vw, 25px);
  line-height: 1.4;
  font-weight: 750;
}

.gh-dialog .gh-notes > div {
  display: grid;
  grid-template-columns: 100px minmax(0, 1fr);
  gap: 12px;
  padding: 12px 0;
}

.gh-dialog .gh-notes > div:first-child {
  padding-top: 0;
}

.gh-dialog .gh-notes > div + div {
  border-top: 1px solid var(--gh-line);
}

.gh-dialog .gh-notes dt {
  font-size: 13px;
  font-weight: 700;
  color: var(--gh-accent);
  line-height: 1.75;
}

.gh-dialog .gh-notes dd {
  font-size: 13px;
  line-height: 1.8;
  color: var(--gh-ink);
}

.gh-dialog .gh-links {
  display: flex;
  flex-wrap: wrap;
  gap: 9px 18px;
  align-items: center;
  margin-top: 14px;
  padding-top: 13px;
  border-top: 1px solid var(--gh-line);
}

.gh-dialog .gh-link {
  display: inline;
  font-size: 12px;
  font-weight: 600;
  color: var(--gh-accent);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}

.gh-dialog .gh-tide > .gh-small:first-of-type {
  margin-top: 0;
}

.gh-dialog .gh-tide-events {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
  gap: 8px;
  margin-top: 13px;
}

.gh-dialog .gh-tide-event {
  display: flex;
  flex-direction: column;
  min-width: 0;
  align-items: flex-start;
  gap: 3px;
  padding: 11px 13px;
  background: var(--gh-soft);
  border: 1px solid var(--gh-line);
  border-radius: 12px;
  text-align: left;
}

.gh-dialog .gh-tide-event span {
  font-size: 12px;
  font-weight: 650;
}

.gh-dialog .gh-tide-event strong {
  font-size: 21px;
  line-height: 1.3;
}

.gh-dialog .gh-tide-event small {
  font-size: 12px;
  color: var(--gh-muted);
}

.gh-dialog .gh-tide-high span {
  color: var(--gh-accent);
}

.gh-dialog .gh-tide-low span {
  color: var(--gh-green);
}

.gh-dialog .gh-tide-event[aria-pressed="true"] {
  border-color: var(--gh-accent);
  background: var(--gh-tint);
}

.gh-dialog .gh-tide-chart {
  display: block;
  max-width: 100%;
  min-width: 0;
  color: var(--gh-muted);
  margin: 12px 0 4px;
}

.gh-dialog .gh-tide-chart svg {
  display: block;
  width: 100%;
  max-height: 245px;
  height: auto;
  font-family: inherit;
}

.gh-dialog .gh-tide-current {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 12px;
  background: var(--gh-soft);
  color: var(--gh-muted);
  font-size: 12px;
  border-radius: 10px;
  padding: 10px 12px;
  margin-bottom: 12px;
}

.gh-dialog .gh-tide-current strong {
  font-size: 17px;
  color: var(--gh-ink);
}

.gh-dialog .gh-tide-windows > div {
  min-width: 0;
  border: 1px solid var(--gh-line);
  border-radius: 11px;
  padding: 12px;
}

.gh-dialog .gh-tide-windows strong {
  font-size: 12px;
  color: var(--gh-green);
}

.gh-dialog .gh-tide-windows > div + div strong {
  color: var(--gh-accent);
}

.gh-dialog .gh-tide-windows p {
  font-size: 14px;
  line-height: 1.6;
  font-weight: 600;
  margin-top: 6px;
}

.gh-dialog .gh-details {
  margin: 14px 0 0;
  padding: 12px 0;
  border-top: 1px solid var(--gh-line);
}

.gh-dialog .gh-details summary,
.gh-dialog .gh-method summary {
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
  color: var(--gh-ink);
  overflow-wrap: anywhere;
}

.gh-dialog .gh-hourly-table {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 5px;
  margin-top: 12px;
}

.gh-dialog .gh-hourly-table button {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  gap: 3px;
  padding: 7px 1px;
  border-radius: 8px;
  border: 1px solid var(--gh-line);
  background: var(--gh-soft);
}

.gh-dialog .gh-hourly-table span {
  font-size: 10.5px;
  color: var(--gh-muted);
}

.gh-dialog .gh-hourly-table strong {
  font-size: 14px;
}

.gh-dialog .gh-hourly-table button[data-tide="walk"] strong {
  color: var(--gh-green);
}

.gh-dialog .gh-hourly-table button[data-tide="floating"] strong {
  color: var(--gh-accent);
}

.gh-dialog .gh-hourly-table button[aria-pressed="true"] {
  border-color: var(--gh-accent);
  background: var(--gh-tint);
}

.gh-dialog .gh-tide-warning {
  background: var(--gh-base-warn-bg);
  color: var(--gh-warm);
  border-radius: 11px;
  padding: 12px 14px;
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.75;
}

.gh-dialog .gh-tide-warning p {
  margin-top: 4px;
}

.gh-dialog .gh-method {
  background: var(--gh-soft);
  padding: 15px 18px;
}

.gh-dialog .gh-method p {
  margin-top: 12px;
}

@media (hover: hover) {
  .gh-dialog .gh-spot-option:hover,
  .gh-dialog .gh-close:hover,
  .gh-dialog .gh-day-step:not(:disabled):hover,
  .gh-dialog .gh-phase:hover,
  .gh-dialog .gh-preset:hover,
  .gh-dialog .gh-season-summary:hover,
  .gh-dialog .gh-tide-event:hover,
  .gh-dialog .gh-hourly-table button:hover {
    border-color: var(--gh-accent);
    background: var(--gh-tint);
  }

  .gh-dialog .gh-link:hover,
  .gh-dialog .gh-text-button:not(:disabled):hover {
    text-decoration-thickness: 2px;
  }
}

@media (min-width: 781px) and (max-width: 1010px) {
  .gh-dialog {
    padding: 14px;
  }

  .gh-dialog .gh-body {
    grid-template-columns: 225px minmax(0, 1fr);
  }

  .gh-dialog .gh-content {
    padding: 15px;
  }

  .gh-dialog .gh-toolbar {
    padding: 13px 15px;
  }

  .gh-dialog .gh-astro-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .gh-dialog .gh-compass {
    max-width: 315px;
  }

  .gh-dialog .gh-spot-option {
    grid-template-columns: 18px minmax(0, 1fr) 35px;
    gap: 5px;
    padding: 10px 6px;
  }

  .gh-dialog .gh-phases {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .gh-dialog .gh-hourly-table {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }

  .gh-dialog .gh-calendar-top {
    gap: 7px;
  }
}

@media (max-width: 780px) {
  .gh-dialog {
    padding: 10px;
    padding-top: max(10px, env(safe-area-inset-top));
    padding-bottom: max(10px, env(safe-area-inset-bottom));
    padding-left: max(10px, env(safe-area-inset-left));
    padding-right: max(10px, env(safe-area-inset-right));
  }

  .gh-dialog .gh-shell {
    width: 100%;
    height: 100%;
    border-radius: 19px;
  }

  .gh-dialog .gh-header {
    padding: 13px 16px;
  }

  .gh-dialog .gh-body {
    display: flex;
    flex-direction: column;
  }

  .gh-dialog .gh-directory {
    display: none;
  }

  .gh-dialog .gh-main {
    flex: 1 1 auto;
  }

  .gh-dialog .gh-toolbar {
    padding: 12px 16px;
  }

  .gh-dialog .gh-mobile-select {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;
    min-width: 0;
  }

  .gh-dialog .gh-mobile-select > span {
    font-size: 12px;
    color: var(--gh-muted);
  }

  .gh-dialog .gh-mobile-select select {
    font-size: 14px;
    text-overflow: ellipsis;
  }

  .gh-dialog .gh-content {
    padding: 14px 16px 22px;
    gap: 12px;
  }

  .gh-dialog .gh-astro-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .gh-dialog .gh-compass {
    max-width: 320px;
  }

  .gh-dialog .gh-phases {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .gh-dialog .gh-hourly-table {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .gh-dialog {
    padding: 0;
  }

  .gh-dialog .gh-shell {
    border: 0;
    border-radius: 0;
  }

  .gh-dialog .gh-header {
    gap: 8px;
    padding: 12px 14px;
    padding-top: max(12px, env(safe-area-inset-top));
    padding-left: max(14px, env(safe-area-inset-left));
    padding-right: max(14px, env(safe-area-inset-right));
  }

  .gh-dialog .gh-heading {
    gap: 9px;
  }

  .gh-dialog .gh-brand-icon {
    width: 35px;
    height: 35px;
    flex-basis: 35px;
  }

  .gh-dialog .gh-heading h2 {
    font-size: 20px;
  }

  .gh-dialog .gh-heading p {
    font-size: 11px;
  }

  .gh-dialog .gh-local-status {
    display: none;
  }

  .gh-dialog .gh-toolbar {
    padding: 10px 14px;
    padding-left: max(14px, env(safe-area-inset-left));
    padding-right: max(14px, env(safe-area-inset-right));
  }

  .gh-dialog .gh-mobile-select {
    margin-bottom: 8px;
    gap: 8px;
  }

  .gh-dialog .gh-mobile-select select {
    min-height: 38px;
    font-size: 16px;
    padding: 6px 8px;
  }

  .gh-dialog .gh-calendar-top {
    display: grid;
    grid-template-columns: minmax(0, auto) minmax(0, 1fr);
    gap: 7px;
  }

  .gh-dialog .gh-season-switch {
    padding: 2px;
    gap: 2px;
  }

  .gh-dialog .gh-season-switch button {
    padding: 5px 10px;
    font-size: 12px;
    min-height: 34px;
  }

  .gh-dialog .gh-date-controls {
    width: 100%;
    grid-template-columns: 32px minmax(0, 1fr) 32px;
    gap: 4px;
  }

  .gh-dialog .gh-date-controls input[type="date"] {
    appearance: auto;
    min-width: 0;
    width: 100%;
    font-size: 14px;
    padding: 5px 3px;
    min-height: 36px;
  }

  .gh-dialog .gh-date-controls input[type="date"]::-webkit-date-and-time-value {
    text-align: center;
    min-width: 0;
    margin: 0;
  }

  .gh-dialog .gh-reset-date {
    grid-column: 1 / -1;
    justify-self: end;
    padding: 0;
    font-size: 11px;
    line-height: 1.55;
  }

  .gh-dialog .gh-date-slider {
    margin-top: 3px;
    gap: 9px;
  }

  .gh-dialog .gh-date-foot {
    margin-top: 0;
    font-size: 11px;
  }

  .gh-dialog .gh-content {
    padding: 12px;
    padding-bottom: max(24px, env(safe-area-inset-bottom));
    padding-left: max(12px, env(safe-area-inset-left));
    padding-right: max(12px, env(safe-area-inset-right));
    gap: 11px;
  }

  .gh-dialog .gh-card,
  .gh-dialog .gh-overview {
    padding: 14px;
    border-radius: 15px;
  }

  .gh-dialog .gh-location h3 {
    font-size: 22px;
  }

  .gh-dialog .gh-location p,
  .gh-dialog .gh-kicker,
  .gh-dialog .gh-micro {
    font-size: 11px;
  }

  .gh-dialog .gh-location {
    gap: 8px;
  }

  .gh-dialog .gh-location > div {
    flex-basis: 170px;
  }

  .gh-dialog .gh-recommendation {
    font-size: 11px;
    padding: 5px 9px;
  }

  .gh-dialog .gh-headline {
    margin-top: 13px;
    padding: 12px 0;
  }

  .gh-dialog .gh-headline strong {
    font-size: 24px;
  }

  .gh-dialog .gh-headline span {
    font-size: 11px;
  }

  .gh-dialog .gh-headline small {
    font-size: 10px;
  }

  .gh-dialog .gh-headline > div {
    padding: 0 3px;
  }

  .gh-dialog .gh-day-meta {
    font-size: 11px;
    gap: 5px 10px;
  }

  .gh-dialog .gh-section-title {
    margin-bottom: 12px;
  }

  .gh-dialog .gh-section-title h3 {
    font-size: 16px;
  }

  .gh-dialog .gh-compass-frame {
    padding: 5px 7px 12px;
  }

  .gh-dialog .gh-compass {
    max-width: 296px;
  }

  .gh-dialog .gh-angle-callout {
    padding: 12px;
  }

  .gh-dialog .gh-angle-value {
    font-size: 29px;
  }

  .gh-dialog .gh-preset strong {
    font-size: 17px;
  }

  .gh-dialog .gh-timeline-readout {
    gap: 7px;
  }

  .gh-dialog .gh-timeline-readout strong {
    font-size: 21px;
  }

  .gh-dialog .gh-timeline-readout > span {
    font-size: 12px;
  }

  .gh-dialog .gh-text-button {
    font-size: 11px;
  }

  .gh-dialog .gh-phase {
    padding: 10px;
    gap: 4px;
  }

  .gh-dialog .gh-phase strong {
    font-size: 14px;
  }

  .gh-dialog .gh-phase-name {
    font-size: 11px;
  }

  .gh-dialog .gh-hours {
    font-size: 10.5px;
  }

  .gh-dialog .gh-season-comparison {
    gap: 7px;
  }

  .gh-dialog .gh-season-summary {
    padding: 10px 9px;
    gap: 5px;
  }

  .gh-dialog .gh-season-summary strong {
    font-size: 17px;
    letter-spacing: -.04em;
  }

  .gh-dialog .gh-season-summary small,
  .gh-dialog .gh-season-summary span {
    font-size: 10.5px;
  }

  .gh-dialog .gh-notes > div {
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
  }

  .gh-dialog .gh-notes dd {
    font-size: 13px;
  }

  .gh-dialog .gh-tide-events {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .gh-dialog .gh-tide-event {
    padding: 10px;
  }

  .gh-dialog .gh-tide-windows {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }

  .gh-dialog .gh-hourly-table {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
  }

  .gh-dialog .gh-hourly-table button {
    min-height: 51px;
  }

  .gh-dialog .gh-method {
    padding: 14px;
  }
}

@media (max-width: 359px) {
  .gh-dialog .gh-calendar-top {
    grid-template-columns: minmax(0, 1fr);
  }

  .gh-dialog .gh-season-switch {
    width: 100%;
  }

  .gh-dialog .gh-date-controls {
    grid-template-columns: 36px minmax(0, 1fr) 36px;
  }

  .gh-dialog .gh-reset-date {
    grid-column: 1;
  }

  .gh-dialog .gh-headline strong {
    font-size: 21px;
  }

  .gh-dialog .gh-season-comparison {
    grid-template-columns: minmax(0, 1fr);
  }

  .gh-dialog .gh-phases {
    gap: 6px;
  }

  .gh-dialog .gh-phase {
    padding: 8px 7px;
  }

  .gh-dialog .gh-phase strong {
    font-size: 13px;
  }
}

@media (max-height: 600px) {
  .gh-dialog .gh-header {
    padding-top: max(7px, env(safe-area-inset-top));
    padding-bottom: 7px;
  }

  .gh-dialog .gh-heading p,
  .gh-dialog .gh-local-status,
  .gh-dialog .gh-date-foot {
    display: none;
  }

  .gh-dialog .gh-toolbar {
    padding-top: 7px;
    padding-bottom: 7px;
  }

  .gh-dialog .gh-date-slider {
    margin-top: 3px;
  }

  .gh-dialog .gh-main {
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .gh-dialog .gh-scroll {
    flex: 0 0 auto;
    overflow: visible;
  }
}

@media (prefers-reduced-motion: reduce) {
  .gh-dialog *,
  .gh-dialog *::before,
  .gh-dialog *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
}

@media (forced-colors: active) {
  .gh-dialog .gh-spot-option[aria-pressed="true"],
  .gh-dialog .gh-preset[aria-pressed="true"],
  .gh-dialog .gh-season-summary[aria-pressed="true"],
  .gh-dialog .gh-phase[aria-pressed="true"] {
    outline: 2px solid Highlight;
    outline-offset: -3px;
  }

  .gh-dialog .gh-compass,
  .gh-dialog .gh-time-band,
  .gh-dialog .gh-tide-chart svg {
    forced-color-adjust: none;
  }
}
`;
