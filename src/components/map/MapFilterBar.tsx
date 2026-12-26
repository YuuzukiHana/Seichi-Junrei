import * as React from 'react';
import { ALL_POIS } from '@/data/pois/index';
import { useTravelStore } from '@/store/useTravelStore';
import { REGION_META, REGION_ORDER } from '@/types/travel';
import type {
  RegionId,
  SpecialThemeId,
  SpotCategory,
  SpotWorkRef,
} from '@/types/travel';
import { CATEGORY_STYLE_MAP, filterMapSpots } from './mapMarkers';

export interface MapFilterBarProps {
  onFlyToRegion?: (region: RegionId | 'all') => void;
  visibleCount?: number;
  compact?: boolean;
}

const THEMES: ReadonlyArray<{
  id: SpecialThemeId;
  category: SpotCategory;
  label: string;
}> = [
  { id: 'ferris-wheel', category: 'ferris-wheel', label: '摩天轮' },
  { id: 'night-view', category: 'night-view', label: '三大夜景' },
  { id: 'sweets-parfait', category: 'sweets', label: '甜品芭菲' },
  { id: 'private-onsen', category: 'private-onsen', label: '私汤温泉' },
  { id: 'suzuran', category: 'suzuran', label: '铃兰特别线' },
];

const CATEGORIES = Object.keys(CATEGORY_STYLE_MAP) as SpotCategory[];

function toggleValue<T>(values: readonly T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

function collectWorks(): SpotWorkRef[] {
  const result = new Map<string, SpotWorkRef>();

  for (const spot of ALL_POIS) {
    for (const work of spot.works) {
      const previous = result.get(work.workId);
      if (!previous || work.tier < previous.tier) {
        result.set(work.workId, work);
      }
    }
  }

  return [...result.values()].sort(
    (a, b) => a.tier - b.tier || a.titleZh.localeCompare(b.titleZh, 'zh-CN'),
  );
}

const FILTER_STYLES = `
.scm-filters {
  --sf-paper: #fbfaf6;
  --sf-surface: #ffffff;
  --sf-ink: #243e46;
  --sf-muted: #61777c;
  --sf-line: #dce5e2;
  --sf-accent: #176b61;
  --sf-tint: #e3f2ed;
  --sf-active-text: #ffffff;
  box-sizing: border-box;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 7px;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  padding: 11px 13px;
  overflow: hidden;
  background: var(--sf-paper);
  color: var(--sf-ink);
  border-bottom: 1px solid var(--sf-line);
  font-family: inherit;
  font-size: 12px;
  line-height: 1.4;
  color-scheme: light;
  container-type: inline-size;
}
.scm-filters[data-dark="true"] {
  --sf-paper: #12232f;
  --sf-surface: #1b3342;
  --sf-ink: #e7f2f5;
  --sf-muted: #a7bdc9;
  --sf-line: #324957;
  --sf-accent: #89d5c6;
  --sf-tint: #244b4d;
  --sf-active-text: #102c2e;
  color-scheme: dark;
}
.scm-filters *, .scm-filters *::before, .scm-filters *::after {
  box-sizing: border-box;
}
.scm-filters[data-compact="true"] {
  gap: 5px;
  padding: 8px 10px;
}
.scm-filters .sf-top {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  max-width: 100%;
}
.scm-filters .sf-scroll {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-inline: contain;
  scroll-padding-inline: 4px;
  scrollbar-width: thin;
  scrollbar-color: var(--sf-line) transparent;
  -webkit-overflow-scrolling: touch;
  padding: 2px 1px;
}
.scm-filters .sf-scroll::-webkit-scrollbar {
  height: 3px;
}
.scm-filters .sf-scroll::-webkit-scrollbar-thumb {
  background: var(--sf-line);
  border-radius: 999px;
}
.scm-filters .sf-top .sf-scroll {
  flex: 1 1 0%;
}
.scm-filters .sf-scroll > * {
  flex: 0 0 auto;
}
.scm-filters button, .scm-filters select {
  margin: 0;
  font: inherit;
  line-height: 1.25;
  color: inherit;
}
.scm-filters button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 30px;
  padding: 6px 11px;
  border: 1px solid var(--sf-line);
  border-radius: 999px;
  background: var(--sf-surface);
  cursor: pointer;
  white-space: nowrap;
  font-weight: 550;
  user-select: none;
  transition: color .16s, background-color .16s, border-color .16s;
}
.scm-filters button:hover {
  border-color: var(--sf-accent);
}
.scm-filters button:focus-visible, .scm-filters select:focus-visible,
.scm-filters .sf-scroll:focus-visible {
  outline: 2px solid var(--sf-accent);
  outline-offset: -2px;
}
.scm-filters button[aria-pressed="true"],
.scm-filters button[aria-expanded="true"] {
  color: var(--sf-accent);
  background: var(--sf-tint);
  border-color: var(--sf-accent);
  font-weight: 700;
}
.scm-filters .sf-region[aria-pressed="true"] {
  background: var(--sf-accent);
  color: var(--sf-active-text);
}
.scm-filters .sf-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  box-shadow: 0 0 0 1px rgb(255 255 255 / 35%);
}
.scm-filters .sf-summary {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding-left: 8px;
  border-left: 1px solid var(--sf-line);
  white-space: nowrap;
}
.scm-filters .sf-count {
  font-variant-numeric: tabular-nums;
  color: var(--sf-muted);
  font-size: 11px;
}
.scm-filters .sf-count strong {
  margin-right: 3px;
  color: var(--sf-accent);
  font-size: 16px;
  font-weight: 750;
}
.scm-filters .sf-reset {
  min-width: 30px;
  padding: 5px 8px;
  background: transparent;
  color: var(--sf-muted);
}
.scm-filters .sf-switch {
  padding-inline: 8px 11px;
  background: transparent;
}
.scm-filters .sf-switch[aria-checked="true"] {
  color: var(--sf-accent);
  border-color: var(--sf-accent);
  background: var(--sf-tint);
}
.scm-filters .sf-track {
  position: relative;
  display: inline-block;
  width: 26px;
  height: 15px;
  flex: 0 0 26px;
  border-radius: 999px;
  background: var(--sf-muted);
}
.scm-filters .sf-track::after {
  content: "";
  position: absolute;
  width: 11px;
  height: 11px;
  top: 2px;
  left: 2px;
  border-radius: 50%;
  background: white;
  box-shadow: 0 1px 2px rgb(0 0 0 / 20%);
  transition: transform .18s;
}
.scm-filters .sf-switch[aria-checked="true"] .sf-track {
  background: var(--sf-accent);
}
.scm-filters .sf-switch[aria-checked="true"] .sf-track::after {
  transform: translateX(11px);
}
.scm-filters[data-dark="true"] .sf-switch[aria-checked="true"] .sf-track::after {
  background: #15323b;
}
.scm-filters .sf-day-group {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border: 1px solid var(--sf-line);
  border-radius: 999px;
  background: var(--sf-surface);
}
.scm-filters .sf-day-group button {
  min-height: 26px;
  padding: 4px 10px;
  border-color: transparent;
  background: transparent;
  color: var(--sf-muted);
}
.scm-filters .sf-day-group button[aria-pressed="true"] {
  background: var(--sf-accent);
  color: var(--sf-active-text);
}
.scm-filters .sf-divider {
  height: 17px;
  width: 1px;
  background: var(--sf-line);
  margin: 0 2px;
}
.scm-filters .sf-advanced {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 5px;
  min-width: 0;
  border-top: 1px dashed var(--sf-line);
  padding-top: 7px;
}
.scm-filters .sf-work {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
  color: var(--sf-muted);
}
.scm-filters .sf-work select {
  min-width: 0;
  width: min(390px, 100%);
  flex: 0 1 390px;
  height: 32px;
  padding: 4px 9px;
  border: 1px solid var(--sf-line);
  border-radius: 8px;
  background: var(--sf-surface);
  color: var(--sf-ink);
  cursor: pointer;
}
.scm-filters .sf-work > span {
  white-space: nowrap;
}
.scm-filters .sf-more-count {
  display: inline-grid;
  place-items: center;
  min-width: 16px;
  min-height: 16px;
  padding: 0 3px;
  border-radius: 8px;
  background: var(--sf-accent);
  color: var(--sf-active-text);
  font-size: 10px;
}
@container (max-width: 450px) {
  .scm-filters .sf-reset-text { display: none; }
  .scm-filters .sf-summary { gap: 6px; padding-left: 6px; }
  .scm-filters .sf-top { gap: 6px; }
  .scm-filters button { padding-inline: 9px; }
}
@media (max-width: 480px) {
  .scm-filters { padding: 8px 9px; gap: 5px; }
  .scm-filters .sf-reset-text { display: none; }
  .scm-filters .sf-summary { gap: 5px; padding-left: 6px; }
  .scm-filters .sf-top { gap: 6px; }
}
@media (prefers-reduced-motion: reduce) {
  .scm-filters *, .scm-filters *::after { transition: none !important; }
}
.scm-filters[data-reduced="true"] *,
.scm-filters[data-reduced="true"] *::after { transition: none !important; }
`;

export function MapFilterBar({
  onFlyToRegion,
  visibleCount,
  compact = false,
}: MapFilterBarProps) {
  const filters = useTravelStore((state) => state.mapFilters);
  const season = useTravelStore((state) => state.season);
  const selectedDay = useTravelStore((state) => state.selectedDay);
  const days = useTravelStore((state) => state.itineraries[state.season]);
  const dark = useTravelStore((state) => state.timeOfDay === 'night');
  const reducedMotion = useTravelStore((state) => state.reducedMotion);
  const setMapFilters = useTravelStore((state) => state.setMapFilters);
  const resetMapFilters = useTravelStore((state) => state.resetMapFilters);

  const [expanded, setExpanded] = React.useState(false);
  const advancedId = React.useId();
  const works = React.useMemo(collectWorks, []);

  const count = React.useMemo(
    () =>
      visibleCount ??
      filterMapSpots(ALL_POIS, days, season, selectedDay, filters).length,
    [visibleCount, days, season, selectedDay, filters],
  );

  const advancedCount =
    filters.categories.length + (filters.workId !== null ? 1 : 0);

  function chooseRegion(region: RegionId | 'all') {
    setMapFilters({ region });
    onFlyToRegion?.(region);
  }

  function reset() {
    resetMapFilters();
    setExpanded(false);
    onFlyToRegion?.('all');
  }

  return (
    <section
      className="scm-filters"
      data-dark={dark}
      data-compact={compact}
      data-reduced={reducedMotion}
      aria-label="地图筛选"
    >
      <style>{FILTER_STYLES}</style>

      <div className="sf-top">
        <div
          className="sf-scroll"
          role="group"
          aria-label="区域快捷定位"
        >
          <button
            type="button"
            className="sf-region"
            aria-pressed={filters.region === 'all'}
            onClick={() => chooseRegion('all')}
          >
            全部
          </button>

          {REGION_ORDER.map((region) => {
            const meta = REGION_META[region];

            return (
              <button
                key={region}
                type="button"
                className="sf-region"
                aria-pressed={filters.region === region}
                onClick={() => chooseRegion(region)}
                title={meta.shortDesc}
              >
                <span
                  className="sf-dot"
                  aria-hidden="true"
                  style={{
                    backgroundColor:
                      season === 'winter' ? meta.winterColor : meta.summerColor,
                  }}
                />
                {meta.nameZh}
              </button>
            );
          })}
        </div>

        <div className="sf-summary">
          <output className="sf-count" aria-live="polite" aria-atomic="true">
            <strong>{count}</strong>个点位
          </output>
          <button
            type="button"
            className="sf-reset"
            onClick={reset}
            aria-label="重置筛选"
            title="重置筛选并返回全景"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3.5 10a8.5 8.5 0 1 1 1.6 7.3" />
              <path d="M3.5 4.5V10H9" />
            </svg>
            <span className="sf-reset-text">重置</span>
          </button>
        </div>
      </div>

      <div className="sf-scroll" role="group" aria-label="专题筛选，可多选">
        {THEMES.map((theme) => {
          const active = filters.specialThemes.includes(theme.id);
          const style = CATEGORY_STYLE_MAP[theme.category];

          return (
            <button
              key={theme.id}
              type="button"
              aria-pressed={active}
              onClick={() =>
                setMapFilters({
                  specialThemes: toggleValue(filters.specialThemes, theme.id),
                })
              }
            >
              <span aria-hidden="true">{style.emoji}</span>
              {theme.label}
            </button>
          );
        })}

        <span className="sf-divider" aria-hidden="true" />

        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={advancedId}
          onClick={() => setExpanded((value) => !value)}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11" />
            <circle cx="10" cy="6" r="2" />
            <circle cx="16" cy="12" r="2" />
            <circle cx="8" cy="18" r="2" />
          </svg>
          类别与原作
          {advancedCount > 0 && (
            <span className="sf-more-count">{advancedCount}</span>
          )}
        </button>
      </div>

      <div className="sf-scroll" role="group" aria-label="行程范围与彩蛋图层">
        <div className="sf-day-group" role="group" aria-label="日期范围">
          <button
            type="button"
            aria-pressed={!filters.onlyActiveDay}
            onClick={() => setMapFilters({ onlyActiveDay: false })}
          >
            全季 {days.length || 30} 天
          </button>
          <button
            type="button"
            aria-pressed={filters.onlyActiveDay}
            onClick={() => setMapFilters({ onlyActiveDay: true })}
          >
            仅看当日 · D{String(selectedDay).padStart(2, '0')}
          </button>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={filters.showEasterEggs}
          aria-label="展开全量 Tier 3–5 彩蛋库图层"
          className="sf-switch"
          onClick={() =>
            setMapFilters({ showEasterEggs: !filters.showEasterEggs })
          }
        >
          <span className="sf-track" aria-hidden="true" />
          {filters.showEasterEggs ? '收起' : '展开'}全量 Tier 3–5 彩蛋库图层
        </button>
      </div>

      <div id={advancedId} hidden={!expanded}>
        {expanded && (
          <div className="sf-advanced">
            <div
              className="sf-scroll"
              role="group"
              aria-label="地点类别，可多选"
            >
              <button
                type="button"
                aria-pressed={filters.categories.length === 0}
                onClick={() => setMapFilters({ categories: [] })}
              >
                全部类别
              </button>
              {CATEGORIES.map((category) => {
                const style = CATEGORY_STYLE_MAP[category];

                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={filters.categories.includes(category)}
                    onClick={() =>
                      setMapFilters({
                        categories: toggleValue(filters.categories, category),
                      })
                    }
                  >
                    <span
                      className="sf-dot"
                      style={{ backgroundColor: style.color }}
                      aria-hidden="true"
                    />
                    {style.labelZh}
                  </button>
                );
              })}
            </div>

            <label className="sf-work">
              <span>关联原作</span>
              <select
                value={filters.workId ?? ''}
                onChange={(event) =>
                  setMapFilters({ workId: event.currentTarget.value || null })
                }
              >
                <option value="">全部原作</option>
                {filters.workId &&
                  !works.some((work) => work.workId === filters.workId) && (
                    <option value={filters.workId}>{filters.workId}</option>
                  )}
                {works.map((work) => (
                  <option key={work.workId} value={work.workId}>
                    Tier {work.tier} · {work.titleZh}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>
    </section>
  );
}
