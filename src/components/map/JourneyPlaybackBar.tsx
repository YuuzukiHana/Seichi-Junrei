import * as React from 'react';
import { useTravelStore } from '@/store/useTravelStore';
import { REGION_META } from '@/types/travel';
import type { DayPlan, Spot } from '@/types/travel';
import type { PlaybackState } from '@/types/store';
import {
  buildJourney,
  clampJourneyProgress,
  sampleJourney,
} from './mapMarkers';
import type { JourneyMode } from './mapMarkers';

export interface JourneyPlaybackBarProps {
  days: DayPlan[];
  poiMap: Record<string, Spot>;
  onJumpToDay: (day: number) => void;
}

const SPEED_OPTIONS: PlaybackState['speed'][] = [0.5, 1, 2];

const PLAYBACK_STYLES = `
.scm-player {
  --sp-paper: #fbfaf6;
  --sp-button: #ffffff;
  --sp-ink: #223d45;
  --sp-secondary: #59737a;
  --sp-border: #dae5e1;
  --sp-accent: #176b61;
  --sp-accent-text: #ffffff;
  --sp-soft: #e3f2ed;
  --sp-ferry: #096c99;
  --sp-ferry-bg: #e2f4ff;
  --sp-rail: #a74a2d;
  --sp-rail-bg: #fff0e3;
  position: relative;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  padding: 14px 15px 12px;
  color: var(--sp-ink);
  background: var(--sp-paper);
  border-top: 1px solid var(--sp-border);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.4;
  overflow: hidden;
  color-scheme: light;
  container-type: inline-size;
}
.scm-player[data-dark="true"] {
  --sp-paper: #12232f;
  --sp-button: #1c3546;
  --sp-ink: #eaf3f6;
  --sp-secondary: #a9c0cb;
  --sp-border: #324b5a;
  --sp-accent: #8ad7c7;
  --sp-accent-text: #112e32;
  --sp-soft: #244b4d;
  --sp-ferry: #8bdcff;
  --sp-ferry-bg: #163d56;
  --sp-rail: #ffc298;
  --sp-rail-bg: #49332d;
  color-scheme: dark;
}
.scm-player *, .scm-player *::before, .scm-player *::after {
  box-sizing: border-box;
}
.scm-player .sp-progress {
  position: absolute;
  inset: 0 0 auto;
  height: 3px;
  background: var(--sp-border);
  overflow: hidden;
}
.scm-player .sp-progress > span {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, var(--sp-accent), #d8a158);
  transform-origin: 0 50%;
  will-change: transform;
}
.scm-player .sp-caption {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 11px;
  min-width: 0;
}
.scm-player .sp-day {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 4px;
  white-space: nowrap;
  color: var(--sp-accent);
  font-size: 11px;
  font-weight: 650;
  letter-spacing: .04em;
}
.scm-player .sp-day strong {
  font-size: 25px;
  font-weight: 750;
  line-height: 1.15;
  letter-spacing: -.045em;
  font-variant-numeric: tabular-nums;
}
.scm-player .sp-copy {
  min-width: 0;
  animation: scm-caption-rise .32s ease-out both;
}
.scm-player .sp-title, .scm-player .sp-core {
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.scm-player .sp-title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: .005em;
}
.scm-player .sp-region {
  font-weight: 550;
  color: var(--sp-secondary);
}
.scm-player .sp-core {
  margin-top: 3px;
  font-size: 11px;
  color: var(--sp-secondary);
}
.scm-player .sp-separator {
  margin: 0 5px;
  opacity: .7;
}
.scm-player .sp-mode {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 9px;
  border-radius: 9px;
  background: var(--sp-rail-bg);
  color: var(--sp-rail);
  font-weight: 700;
  white-space: nowrap;
}
.scm-player .sp-mode[data-mode="ferry"] {
  background: var(--sp-ferry-bg);
  color: var(--sp-ferry);
}
.scm-player .sp-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  min-width: 0;
  margin-top: 12px;
}
.scm-player .sp-actions, .scm-player .sp-speeds {
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 5px;
}
.scm-player button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin: 0;
  min-width: 31px;
  min-height: 31px;
  padding: 5px;
  color: var(--sp-ink);
  background: var(--sp-button);
  border: 1px solid var(--sp-border);
  border-radius: 50%;
  font: inherit;
  line-height: 1;
  font-weight: 600;
  cursor: pointer;
  transition: border-color .15s, background-color .15s, transform .15s;
}
.scm-player button:hover:not(:disabled) {
  border-color: var(--sp-accent);
}
.scm-player button:active:not(:disabled) {
  transform: scale(.96);
}
.scm-player button:disabled, .scm-player input:disabled {
  opacity: .45;
  cursor: default;
}
.scm-player button:focus-visible, .scm-player input:focus-visible {
  outline: 2px solid var(--sp-accent);
  outline-offset: 2px;
}
.scm-player .sp-play {
  width: 38px;
  height: 38px;
  background: var(--sp-accent);
  color: var(--sp-accent-text);
  border-color: var(--sp-accent);
}
.scm-player .sp-speeds {
  padding: 3px;
  gap: 1px;
  background: var(--sp-button);
  border: 1px solid var(--sp-border);
  border-radius: 999px;
}
.scm-player .sp-speeds button {
  min-width: 31px;
  min-height: 26px;
  padding: 5px 7px;
  border: 0;
  background: transparent;
  border-radius: 999px;
  color: var(--sp-secondary);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.scm-player .sp-speeds button[aria-pressed="true"] {
  color: var(--sp-accent);
  background: var(--sp-soft);
  font-weight: 750;
}
.scm-player .sp-timeline {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 125px;
  min-width: 0;
}
.scm-player .sp-timeline input {
  display: block;
  appearance: none;
  -webkit-appearance: none;
  width: 100%;
  min-width: 0;
  flex: 1 1 auto;
  height: 30px;
  margin: 0;
  border: 0;
  background-color: transparent;
  background-size: 100% 5px;
  background-position: center;
  background-repeat: no-repeat;
  border-radius: 999px;
  cursor: pointer;
  accent-color: var(--sp-accent);
  touch-action: pan-y;
}
.scm-player .sp-timeline input::-webkit-slider-runnable-track {
  height: 5px;
  border-radius: 99px;
  background: transparent;
}
.scm-player .sp-timeline input::-webkit-slider-thumb {
  appearance: none;
  -webkit-appearance: none;
  width: 15px;
  height: 15px;
  margin-top: -5px;
  border-radius: 50%;
  border: 2px solid var(--sp-paper);
  background: var(--sp-accent);
  box-shadow: 0 0 0 1px var(--sp-accent), 0 2px 4px rgb(0 0 0 / 16%);
}
.scm-player .sp-timeline input::-moz-range-track {
  height: 5px;
  background: transparent;
}
.scm-player .sp-timeline input::-moz-range-thumb {
  width: 12px;
  height: 12px;
  border: 2px solid var(--sp-paper);
  border-radius: 50%;
  background: var(--sp-accent);
  box-shadow: 0 0 0 1px var(--sp-accent);
}
.scm-player .sp-number {
  flex: 0 0 auto;
  color: var(--sp-secondary);
  white-space: nowrap;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.scm-player .sp-number strong { color: var(--sp-ink); }
.scm-player .sp-empty {
  margin: 0;
  text-align: center;
  color: var(--sp-secondary);
}
@keyframes scm-caption-rise {
  from { opacity: .25; transform: translateY(3px); }
  to { opacity: 1; transform: translateY(0); }
}
@container (max-width: 440px) {
  .scm-player .sp-caption { column-gap: 8px; }
  .scm-player .sp-day { flex-direction: column; align-items: center; gap: 0; }
  .scm-player .sp-day strong { font-size: 22px; }
  .scm-player .sp-title { font-size: 12px; }
  .scm-player .sp-mode { font-size: 11px; padding: 6px 7px; }
  .scm-player .sp-controls { gap: 7px; }
  .scm-player .sp-timeline { flex-basis: 102px; gap: 6px; }
  .scm-player .sp-speeds button { min-width: 28px; padding-inline: 6px; }
}
@container (max-width: 300px) {
  .scm-player .sp-timeline { order: 3; flex-basis: 100%; }
  .scm-player .sp-speeds { margin-left: auto; }
  .scm-player .sp-mode svg { display: none; }
}
@media (max-width: 480px) {
  .scm-player { padding: 12px 10px 10px; }
  .scm-player .sp-controls { gap: 7px; }
}
@media (prefers-reduced-motion: reduce) {
  .scm-player *, .scm-player *::after {
    animation: none !important;
    transition: none !important;
  }
}
.scm-player[data-reduced="true"] *,
.scm-player[data-reduced="true"] *::after {
  animation: none !important;
  transition: none !important;
}
`;

function TransportGlyph({ mode }: { mode: JourneyMode }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {mode === 'ferry' ? (
        <>
          <path d="M4 11V8h16v3M8 8V4h8v4M12 4V2" />
          <path d="m2 12 10-3 10 3-2.5 5.5L12 20l-7.5-2.5Z" />
          <path d="M12 9v10M2 21q2.5-1.5 5 0t5 0 5 0 5 0" />
        </>
      ) : (
        <>
          <rect x="4" y="2.5" width="16" height="15" rx="3.5" />
          <path d="M4 11h16M12 5.5V11M8 5.5h8M8 17.5 4.5 22M16 17.5l3.5 4.5M6.5 20h11" />
          <circle cx="8" cy="14.3" r=".85" fill="currentColor" />
          <circle cx="16" cy="14.3" r=".85" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

export function JourneyPlaybackBar({
  days,
  poiMap,
  onJumpToDay,
}: JourneyPlaybackBarProps) {
  const playback = useTravelStore((state) => state.playback);
  const setPlayback = useTravelStore((state) => state.setPlayback);
  const dark = useTravelStore((state) => state.timeOfDay === 'night');
  const reducedMotion = useTravelStore((state) => state.reducedMotion);

  const journey = React.useMemo(
    () => buildJourney(days, poiMap),
    [days, poiMap],
  );

  const dayIndex = Math.max(
    0,
    journey.findIndex((day) => day.plan.day === playback.currentDay),
  );
  const active = journey[dayIndex];
  const first = journey[0];
  const hasStops = journey.some((day) => day.stops.length > 0);
  const progress = clampJourneyProgress(playback.progress);

  if (!active || !first) {
    return (
      <section
        className="scm-player"
        data-dark={dark}
        data-reduced={reducedMotion}
        aria-label="旅程回放"
      >
        <style>{PLAYBACK_STYLES}</style>
        <p className="sp-empty">当前季节还没有行程。</p>
      </section>
    );
  }

  const plan = active.plan;
  const sample = sampleJourney(active, progress);
  const region = REGION_META[plan.region];
  const currentLabel = String(plan.day).padStart(2, '0');
  const totalLabel = String(journey.length).padStart(2, '0');
  const finished =
    dayIndex === journey.length - 1 && progress >= 1 && !playback.isPlaying;
  const seasonProgress = (dayIndex + progress) / journey.length;
  const sliderProgress =
    journey.length > 1 ? (dayIndex / (journey.length - 1)) * 100 : 100;

  const coreLabel = active.core?.nameZh ?? plan.baseCity;
  const transportLabel = sample.mode === 'ferry' ? '跨海渡轮' : '铁道';

  function seek(index: number, play: boolean) {
    const target = journey[index];
    if (!target) return;

    onJumpToDay(target.plan.day);
    setPlayback({
      currentDay: target.plan.day,
      progress: 0,
      isPlaying: play,
    });
  }

  function togglePlayback() {
    if (playback.isPlaying) {
      setPlayback({ isPlaying: false });
      return;
    }

    if (finished) {
      seek(0, true);
      return;
    }

    setPlayback({
      currentDay: plan.day,
      isPlaying: true,
      progress,
    });
  }

  const playLabel = playback.isPlaying
    ? '暂停旅程'
    : finished
      ? '再次播放旅程'
      : '播放旅程';

  return (
    <section
      className="scm-player"
      data-dark={dark}
      data-reduced={reducedMotion}
      aria-label="旅程回放"
    >
      <style>{PLAYBACK_STYLES}</style>

      <div className="sp-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${seasonProgress})` }} />
      </div>

      <div className="sp-caption" aria-live="polite" aria-atomic="true">
        <div className="sp-day">
          <span>Day</span>
          <strong>{currentLabel}</strong>
        </div>

        <div className="sp-copy" key={`${plan.season}-${plan.day}`}>
          <div
            className="sp-title"
            title={`${region.nameZh} · ${plan.title}`}
          >
            <span className="sp-region">{region.nameZh}</span>
            <span className="sp-separator" aria-hidden="true">·</span>
            {plan.title}
          </div>
          <div
            className="sp-core"
            title={`${coreLabel} · ${plan.dateLabel}`}
          >
            {coreLabel}
            <span className="sp-separator" aria-hidden="true">·</span>
            {plan.dateLabel}
          </div>
        </div>

        <span className="sp-mode" data-mode={sample.mode}>
          <TransportGlyph mode={sample.mode} />
          {transportLabel}
        </span>
      </div>

      <div className="sp-controls">
        <div className="sp-actions">
          <button
            type="button"
            className="sp-play"
            disabled={!hasStops}
            onClick={togglePlayback}
            aria-label={playLabel}
            title={playLabel}
            aria-pressed={playback.isPlaying}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
              {playback.isPlaying ? (
                <>
                  <rect x="5.5" y="4" width="4.8" height="16" rx="1.4" fill="currentColor" />
                  <rect x="13.7" y="4" width="4.8" height="16" rx="1.4" fill="currentColor" />
                </>
              ) : (
                <path
                  d="M7.1 3.9Q5.5 3 5.5 5v14q0 2 1.6 1.1l12.1-7.05q1.6-1.05 0-2.1Z"
                  fill="currentColor"
                />
              )}
            </svg>
          </button>

          <button
            type="button"
            disabled={!hasStops}
            onClick={() => seek(0, true)}
            aria-label="从头播放"
            title="从 Day 01 重新播放"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3.5 9A9 9 0 1 1 4 16.5" />
              <path d="M3.5 3.5V9H9" />
              <path d="M10 8.8v6.4l5-3.2Z" fill="currentColor" strokeWidth="1" />
            </svg>
          </button>
        </div>

        <div className="sp-timeline">
          <input
            type="range"
            min={1}
            max={journey.length}
            step={1}
            value={dayIndex + 1}
            disabled={journey.length < 2}
            aria-label={`${journey.length} 天旅程进度，拖动跳转日期`}
            aria-valuetext={`Day ${currentLabel}，${region.nameZh}，${plan.title}`}
            onChange={(event) => {
              const index = event.currentTarget.valueAsNumber - 1;
              seek(index, playback.isPlaying);
            }}
            style={{
              backgroundImage: `linear-gradient(to right, var(--sp-accent) 0%, var(--sp-accent) ${sliderProgress}%, var(--sp-border) ${sliderProgress}%, var(--sp-border) 100%)`,
            }}
          />
          <span className="sp-number" aria-hidden="true">
            <strong>{currentLabel}</strong> / {totalLabel}
          </span>
        </div>

        <div className="sp-speeds" role="group" aria-label="播放倍速">
          {SPEED_OPTIONS.map((speed) => (
            <button
              key={speed}
              type="button"
              onClick={() => setPlayback({ speed })}
              aria-label={`${speed} 倍速`}
              aria-pressed={playback.speed === speed}
              title={`${speed} 倍速`}
            >
              {speed}x
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
