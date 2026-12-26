import * as React from 'react';

import { REGION_META, REGION_ORDER } from '../../types/travel';
import type { RegionId, Season } from '../../types/travel';

import {
  OFFICIAL_STATUS_LINKS,
  TICKET_REFUND_FLOW,
  TICKET_REFUND_SCENARIOS,
  WEATHER_EMERGENCY_RESOURCES,
  WEATHER_HAZARD_LABELS,
  WEATHER_HAZARD_SAFETY,
  WEATHER_LINKS_VERIFIED_ON,
  getWeatherIndoorCities,
  getWeatherPlaybook,
} from '../../data/weather-contingency';

import type {
  RegionalWeatherPlaybook,
  TicketRefundCase,
  WeatherHazardType,
  WeatherIndoorCity,
  WeatherResource,
  WeatherStatusCategory,
  WeatherStatusLinkId,
} from '../../data/weather-contingency';

export interface WeatherPlanBModalProps {
  isOpen: boolean;
  onClose: () => void;
  season: Season;
  initialRegion?: RegionId;
}

interface OpenWeatherPanelProps {
  onClose: () => void;
  season: Season;
  initialRegion: RegionId;
}

type PanelId = 'plan' | 'links' | 'refund';

type WeatherIconName =
  | WeatherHazardType
  | 'close'
  | 'external'
  | 'shield'
  | 'clock'
  | 'pin'
  | 'rail'
  | 'ship'
  | 'ropeway'
  | 'weather'
  | 'ticket'
  | 'building'
  | 'bag'
  | 'reset'
  | 'check'
  | 'arrow'
  | 'phone'
  | 'warning'
  | 'chevron'
  | 'compass';

const HAZARDS: readonly WeatherHazardType[] = [
  'blizzard',
  'heavy-rain',
  'typhoon',
  'high-wind',
];

const PANELS: readonly {
  id: PanelId;
  label: string;
  icon: WeatherIconName;
}[] = [
  { id: 'plan', label: '应急预案', icon: 'shield' },
  { id: 'links', label: '官方查验', icon: 'external' },
  { id: 'refund', label: '退改签', icon: 'ticket' },
];

const STATUS_GROUPS: readonly {
  id: WeatherStatusCategory;
  label: string;
  icon: WeatherIconName;
}[] = [
  { id: 'jr', label: 'JR 各会社', icon: 'rail' },
  { id: 'ferry', label: '渡轮与汽船', icon: 'ship' },
  { id: 'ropeway', label: '登山缆车与索道', icon: 'ropeway' },
  { id: 'weather', label: '气象与防灾', icon: 'weather' },
];

const ACTION_TIMES: readonly string[] = ['0–5 分钟', '5–15 分钟', '15–30 分钟'];

const ACTION_TITLES: readonly string[] = [
  '先确保人身安全',
  '核实去程和返程',
  '落实退改与住宿',
];

const ICON_PATHS: Record<WeatherIconName, string> = {
  blizzard:
    'M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M4 14l4 1-1 4M20 10l-4-1 1-4',
  'heavy-rain':
    'M6 14a4 4 0 0 1-.3-8A6.5 6.5 0 0 1 18 7a3.5 3.5 0 1 1 0 7H6ZM8 17l-2 4M13 17l-2 4M18 17l-2 4',
  typhoon:
    'M21 8a9 9 0 0 0-16 1c-1.8 4 1.2 8 5 8 3.5 0 5.4-3.3 4.4-5.8C13.5 9 10 9 9.5 11.6c-.5 2.3 2.4 3.9 4.9 2.9C19 12.8 19 6 14 4M3 16a9 9 0 0 0 16-1',
  'high-wind':
    'M3 7h11a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M4 17h6a2.5 2.5 0 1 1-2.5 2.5',
  close: 'M6 6l12 12M18 6 6 18',
  external: 'M14 3h7v7M21 3 10 14M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
  shield: 'M12 2 3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6l-9-4ZM8 12l3 3 5-6',
  clock: 'M12 7v5l3.5 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  rail: 'M5 17V6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2ZM5 12h14M12 3v9M8 16h.2M16 16h.2M8 19l-3 3M16 19l3 3',
  ship: 'M3 17l-1-6 10-4 10 4-1 6M6 9V5h12v4M12 5V2M12 8v8M2 20c3 2 5-2 8 0s5-2 8 0 4 0 4 0',
  ropeway: 'M2 5l20-3M12 4v4M6 8h12l3 5v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6l3-5ZM3 15h18M9 8v7M15 8v7',
  weather: 'M7 17a5 5 0 1 1 1.2-9.85A6 6 0 0 1 20 9a4 4 0 0 1-1 8H7ZM6 3v1M2 6l1 1M11 3l-1 1M9 20h6',
  ticket: 'M3 5h18v5a2 2 0 1 0 0 4v5H3v-5a2 2 0 1 0 0-4V5ZM15 5v3M15 11v2M15 16v3',
  building: 'M3 9h18M5 9v10M10 9v10M14 9v10M19 9v10M3 19h18M2 22h20M12 2 2 7h20L12 2Z',
  bag: 'M5 7h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM8 7V5a4 4 0 0 1 8 0v2M3 13h18M9 13v2M15 13v2',
  reset: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  check: 'M4 12l5 5L20 6',
  arrow: 'M4 12h16M14 6l6 6-6 6',
  phone: 'M6 3H3v4c0 7 7 14 14 14h4v-5l-5-2-2 2c-3-1-5-3-6-6l2-2-2-5H6Z',
  warning: 'M12 3 2 21h20L12 3ZM12 9v5M12 18h.01',
  chevron: 'M6 9l6 6 6-6',
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM16 8l-3 5-5 3 3-5 5-3Z',
};

function WeatherIcon({
  name,
  size = 18,
}: {
  name: WeatherIconName;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

function ExternalResource({
  resource,
  className = 'wpb-resource',
}: {
  resource: WeatherResource;
  className?: string;
}) {
  return (
    <a
      className={className}
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
      referrerPolicy="no-referrer"
    >
      <span>{resource.name}</span>
      <WeatherIcon name="external" size={14} />
      <span className="wpb-sr-only">在新窗口打开</span>
    </a>
  );
}

function getPriorityLinks(
  plan: RegionalWeatherPlaybook,
  hazard: WeatherHazardType,
): readonly WeatherStatusLinkId[] {
  const ids: WeatherStatusLinkId[] = ['jma-warning'];

  if (hazard === 'typhoon') {
    ids.push('jma-typhoon');
  }

  ids.push(...plan.priorityLinks);
  return ids;
}

function EmergencyHelp() {
  return (
    <details className="wpb-help">
      <summary>
        <WeatherIcon name="shield" size={17} />
        <span>避难等级与在日紧急求助</span>
        <span className="wpb-help-number">119 / 110</span>
        <WeatherIcon name="chevron" size={16} />
      </summary>

      <div className="wpb-help-body">
        <p className="wpb-help-intro">
          寻找安全地点优先于购票、取行李和室内观光。市町村发布的避难指示及现场工作人员的安全安排应立即执行。
        </p>

        <div className="wpb-levels">
          <div>
            <strong>警戒等级 3 · 高齢者等避難</strong>
            <p>老人、行动不便者等需要较长时间撤离的人群从危险地点避难，其他人做好准备并主动判断风险。</p>
          </div>
          <div>
            <strong>警戒等级 4 · 避難指示</strong>
            <p>危险区域内所有人应立即避难。不要等到等级 5 才开始行动。</p>
          </div>
          <div>
            <strong>警戒等级 5 · 緊急安全確保</strong>
            <p>灾害已发生或迫在眉睫，立即采取当下可行的最安全措施。外出已危险时不要强行穿越洪水或崩塌路段。</p>
          </div>
        </div>

        <p className="wpb-note">
          对于大雨、河川泛滥、滑坡及高潮，气象厅发布的相当等级是避难判断依据，市町村发布具体避难信息。即使尚未收到避难指示，发现危险也应尽早行动。
        </p>

        <div className="wpb-phone-grid">
          <a href="tel:119">
            <WeatherIcon name="phone" size={17} />
            <span><strong>119</strong> 急救与消防</span>
          </a>
          <a href="tel:110">
            <WeatherIcon name="phone" size={17} />
            <span><strong>110</strong> 紧急报警</span>
          </a>
          <a href="tel:05038162787">
            <WeatherIcon name="phone" size={17} />
            <span><strong>050-3816-2787</strong> JNTO 中文旅客援助 · 24 小时</span>
          </a>
        </div>

        <div className="wpb-japanese">
          <span>可向现场人员出示</span>
          <p lang="ja">中国語での案内をお願いします。今いる場所は安全ですか。最寄りの安全な避難場所を教えてください。</p>
        </div>

        <div className="wpb-resource-row">
          <ExternalResource resource={WEATHER_EMERGENCY_RESOURCES.warningGuide} />
          <ExternalResource resource={WEATHER_EMERGENCY_RESOURCES.riskMap} />
          <ExternalResource resource={WEATHER_EMERGENCY_RESOURCES.visitorHotline} />
        </div>
      </div>
    </details>
  );
}

interface PlanViewProps {
  plan: RegionalWeatherPlaybook;
  hazard: WeatherHazardType;
  season: Season;
  cities: readonly WeatherIndoorCity[];
  currentCity: WeatherIndoorCity;
  onCityChange: (city: string) => void;
  checks: Readonly<Record<string, boolean>>;
  onToggleCheck: (key: string) => void;
  onResetChecks: () => void;
  onOpenLinks: () => void;
  onOpenRefund: () => void;
}

function PlanView({
  plan,
  hazard,
  season,
  cities,
  currentCity,
  onCityChange,
  checks,
  onToggleCheck,
  onResetChecks,
  onOpenLinks,
  onOpenRefund,
}: PlanViewProps) {
  const citySelectRef = React.useRef<HTMLSelectElement>(null);
  const priorityIds = getPriorityLinks(plan, hazard);
  const priorityResources = priorityIds.flatMap((id) => {
    const link = OFFICIAL_STATUS_LINKS.find((item) => item.id === id);
    return link ? [link] : [];
  });

  const completedActions = plan.first30Minutes.reduce(
    (count, _item, index) => count + (checks[`action-${index}`] ? 1 : 0),
    0,
  );

  const completedGear = plan.gearChecklist.reduce(
    (count, _item, index) => count + (checks[`gear-${index}`] ? 1 : 0),
    0,
  );

  const selectedRegion = REGION_META[plan.region];
  const seasonRelevant = plan.seasonRelevance.includes(season);

  function jumpToIndoor() {
    const select = citySelectRef.current;
    if (!select) return;

    select.focus({ preventScroll: true });
    select.scrollIntoView?.({ block: 'center', behavior: 'auto' });
  }

  return (
    <div className="wpb-plan">
      <section className="wpb-alert" aria-label="预案切换条件">
        <div className="wpb-alert-icon">
          <WeatherIcon name={hazard} size={26} />
        </div>

        <div className="wpb-alert-main">
          <div className="wpb-badges">
            <span className="wpb-region-label">{selectedRegion.nameZh}</span>
            <span className="wpb-hazard-label">{WEATHER_HAZARD_LABELS[hazard]}预案</span>
            <span className="wpb-season-label">
              {seasonRelevant ? '适用于当前季节' : '跨季节预案'}
            </span>
          </div>

          <h3>{plan.headline}</h3>
          <p className="wpb-trigger">
            <strong>出现以下信号就切换：</strong>
            {plan.triggerSignal}
          </p>
          <p className="wpb-safety-line">
            <WeatherIcon name="warning" size={16} />
            <span>{WEATHER_HAZARD_SAFETY[hazard]}</span>
          </p>
        </div>
      </section>

      <div className="wpb-quick-row">
        <span className="wpb-tiny-heading">先查这几项</span>
        <div className="wpb-resource-row">
          {priorityResources.map((resource) => (
            <ExternalResource
              key={resource.id}
              resource={resource}
              className="wpb-quick-link"
            />
          ))}
          {hazard === 'heavy-rain' && (
            <ExternalResource
              resource={WEATHER_EMERGENCY_RESOURCES.riskMap}
              className="wpb-quick-link"
            />
          )}
        </div>
      </div>

      <div className="wpb-mobile-shortcuts">
        <button type="button" onClick={jumpToIndoor}>
          <WeatherIcon name="building" size={16} />
          同城室内备选
        </button>
        <button type="button" onClick={onOpenRefund}>
          <WeatherIcon name="ticket" size={16} />
          退票流程
        </button>
      </div>

      <div className="wpb-plan-grid">
        <div className="wpb-column">
          <section className="wpb-card">
            <div className="wpb-card-heading">
              <h3>
                <WeatherIcon name="clock" size={20} />
                黄金 30 分钟
              </h3>
              <span className="wpb-count" aria-live="polite">
                {completedActions} / 3
              </span>
            </div>

            <p className="wpb-note">
              先避险，再依次处理交通与住宿。发生紧急情况立即求助。
            </p>

            <div
              className="wpb-progress"
              role="progressbar"
              aria-label="应急行动完成进度"
              aria-valuenow={completedActions}
              aria-valuemin={0}
              aria-valuemax={3}
            >
              <span style={{ width: `${(completedActions / 3) * 100}%` }} />
            </div>

            <ol className="wpb-actions">
              {plan.first30Minutes.map((action, index) => {
                const checkKey = `action-${index}`;
                const checked = Boolean(checks[checkKey]);

                return (
                  <li key={checkKey} data-done={checked ? 'true' : 'false'}>
                    <label>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleCheck(checkKey)}
                        aria-label={`${ACTION_TIMES[index]} ${ACTION_TITLES[index]}`}
                      />
                      <span className="wpb-action-marker" aria-hidden="true">
                        {checked ? <WeatherIcon name="check" size={17} /> : index + 1}
                      </span>
                      <span className="wpb-action-copy">
                        <span className="wpb-action-meta">
                          <strong>{ACTION_TITLES[index]}</strong>
                          <span>{ACTION_TIMES[index]}</span>
                        </span>
                        <span className="wpb-action-text">{action}</span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ol>

            <div className="wpb-card-bottom">
              <span className="wpb-note">
                {completedActions === 3 ? '三项已确认，继续关注官方更新。' : '勾选已完成的行动'}
              </span>
              <button
                type="button"
                className="wpb-text-button"
                onClick={onResetChecks}
                disabled={completedActions + completedGear === 0}
              >
                <WeatherIcon name="reset" size={15} />
                重置清单
              </button>
            </div>
          </section>

          <section className="wpb-card wpb-transit">
            <div className="wpb-card-heading">
              <h3>
                <WeatherIcon name="rail" size={20} />
                交通恢复与加住
              </h3>
            </div>
            <p>{plan.transitRecoveryAction}</p>

            <div className="wpb-local-checks">
              <span className="wpb-tiny-heading">本地运营方直达</span>
              <div className="wpb-resource-row">
                {plan.localLinks.map((link) => (
                  <ExternalResource key={link.url} resource={link} />
                ))}
              </div>
            </div>

            <div className="wpb-button-row">
              <button type="button" className="wpb-secondary-button" onClick={onOpenLinks}>
                全部官方入口
                <WeatherIcon name="arrow" size={16} />
              </button>
              <button type="button" className="wpb-primary-button" onClick={onOpenRefund}>
                查看退改签
                <WeatherIcon name="ticket" size={16} />
              </button>
            </div>
          </section>
        </div>

        <div className="wpb-column">
          <section className="wpb-card wpb-indoor">
            <div className="wpb-card-heading">
              <h3>
                <WeatherIcon name="building" size={20} />
                同城室内备选
              </h3>
              <span className="wpb-count">{currentCity.indoorBackupSpots.length} 处</span>
            </div>

            <label className="wpb-city-label">
              <span>选择目前所在城市</span>
              <span className="wpb-select-wrap">
                <select
                  ref={citySelectRef}
                  value={currentCity.city}
                  onChange={(event) => onCityChange(event.currentTarget.value)}
                  aria-label="室内备选所在城市"
                >
                  {cities.map((city) => (
                    <option key={city.city} value={city.city}>
                      {city.city}
                    </option>
                  ))}
                </select>
                <WeatherIcon name="chevron" size={16} />
              </span>
            </label>

            <p className="wpb-indoor-caution">
              仅在警报风险下降、通道安全且场馆确认开放后前往。没有列出所在城市时，请留在当地安全地点。
            </p>

            <ul className="wpb-indoor-list" aria-live="polite">
              {currentCity.indoorBackupSpots.map((spot) => {
                const separator = spot.indexOf(' · ');
                const name = separator < 0 ? spot : spot.slice(0, separator);
                const detail = separator < 0 ? '' : spot.slice(separator + 3);

                return (
                  <li key={spot}>
                    <span className="wpb-spot-dot" aria-hidden="true" />
                    <div>
                      <strong>{name}</strong>
                      {detail && <p>{detail}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="wpb-card wpb-affected">
            <div className="wpb-card-heading">
              <h3>
                <WeatherIcon name="warning" size={19} />
                暂停或重新确认
              </h3>
            </div>

            <ul className="wpb-risk-list">
              {plan.affectedClassicSpots.map((spot) => (
                <li key={spot}>{spot}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <section className="wpb-card wpb-gear">
        <div className="wpb-card-heading">
          <h3>
            <WeatherIcon name="bag" size={19} />
            随身装备清单
          </h3>
          <span className="wpb-count" aria-live="polite">
            {completedGear} / {plan.gearChecklist.length}
          </span>
        </div>

        <div className="wpb-gear-grid">
          {plan.gearChecklist.map((item, index) => {
            const key = `gear-${index}`;

            return (
              <label key={item} data-done={checks[key] ? 'true' : 'false'}>
                <input
                  type="checkbox"
                  checked={Boolean(checks[key])}
                  onChange={() => onToggleCheck(key)}
                />
                <span>{item}</span>
              </label>
            );
          })}
        </div>

        <p className="wpb-note wpb-gear-note">
          检查已有物品即可。危险天气期间无需为补齐装备外出。
        </p>
      </section>
    </div>
  );
}

function OfficialLinksView({
  region,
  hazard,
  plan,
}: {
  region: RegionId;
  hazard: WeatherHazardType;
  plan: RegionalWeatherPlaybook;
}) {
  const [onlyRelevant, setOnlyRelevant] = React.useState(false);
  const priorityIds = getPriorityLinks(plan, hazard);

  const visibleLinks = OFFICIAL_STATUS_LINKS.filter((link) => {
    const regions: readonly RegionId[] = link.regions;

    return (
      !onlyRelevant ||
      regions.length === 0 ||
      regions.includes(region) ||
      priorityIds.includes(link.id)
    );
  });

  return (
    <div className="wpb-links-view">
      <section className="wpb-view-intro">
        <div>
          <h3>官方停运与停航查验</h3>
          <p>
            打开运营方原页，确认日本当地日期、更新时间、方向和返程班次。
            下方标记表示与本次行程的相关程度，不代表实时运行状态。
          </p>
        </div>

        <div className="wpb-view-count">
          <strong>{visibleLinks.length}</strong>
          <span>个入口</span>
        </div>
      </section>

      <div className="wpb-filter-row" role="group" aria-label="官方入口筛选">
        <button
          type="button"
          aria-pressed={!onlyRelevant}
          onClick={() => setOnlyRelevant(false)}
        >
          全部 {OFFICIAL_STATUS_LINKS.length}
        </button>
        <button
          type="button"
          aria-pressed={onlyRelevant}
          onClick={() => setOnlyRelevant(true)}
        >
          {REGION_META[region].nameZh}相关
        </button>
      </div>

      <div className="wpb-terms">
        <span><b lang="ja">運休</b> 停运</span>
        <span><b lang="ja">欠航</b> 停航</span>
        <span><b lang="ja">運転見合わせ</b> 暂停行车</span>
        <span><b lang="ja">再開見込み</b> 预计恢复</span>
        <span><b lang="ja">折返し運転</b> 区间折返</span>
      </div>

      {STATUS_GROUPS.map((group) => {
        const links = visibleLinks.filter((link) => link.category === group.id);
        if (links.length === 0) return null;

        return (
          <section className="wpb-link-group" key={group.id}>
            <div className="wpb-card-heading">
              <h3>
                <WeatherIcon name={group.icon} size={20} />
                {group.label}
              </h3>
              <span className="wpb-group-count">{links.length}</span>
            </div>

            <div className="wpb-link-grid">
              {links.map((link) => {
                const isPriority = priorityIds.includes(link.id);

                return (
                  <a
                    key={link.id}
                    className="wpb-link-tile"
                    data-priority={isPriority ? 'true' : 'false'}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    referrerPolicy="no-referrer"
                  >
                    <span className="wpb-link-top">
                      <strong>{link.name}</strong>
                      <WeatherIcon name="external" size={17} />
                    </span>
                    <span className="wpb-link-description">{link.description}</span>
                    <span className="wpb-link-foot">
                      {isPriority && <span className="wpb-priority">优先查验</span>}
                      <span className="wpb-domain">
                        {link.url.split('/')[2]}
                      </span>
                    </span>
                    <span className="wpb-sr-only">在新窗口打开</span>
                  </a>
                );
              })}
            </div>
          </section>
        );
      })}

      <section className="wpb-card wpb-local-panel">
        <div className="wpb-card-heading">
          <h3>
            <WeatherIcon name="pin" size={19} />
            当前预案的本地专线
          </h3>
        </div>
        <div className="wpb-resource-row">
          {plan.localLinks.map((link) => (
            <ExternalResource key={link.url} resource={link} />
          ))}
          {hazard === 'heavy-rain' && (
            <ExternalResource resource={WEATHER_EMERGENCY_RESOURCES.riskMap} />
          )}
        </div>
      </section>

      <p className="wpb-verification-note">
        主入口核验日期 {WEATHER_LINKS_VERIFIED_ON}。部分官网需要 JavaScript 或手动刷新，未显示信息时请向车站、码头或运营公司确认。
      </p>
    </div>
  );
}

function RefundView() {
  const [selectedCase, setSelectedCase] = React.useState<TicketRefundCase>('before');
  const scenario = TICKET_REFUND_SCENARIOS.find((item) => item.id === selectedCase);

  return (
    <div className="wpb-refund-view">
      <section className="wpb-view-intro">
        <div>
          <h3>JR 天气停运退改签指南</h3>
          <p>适用于新干线和特急的常见普通票情形。先选实际乘车状态，再按五步办理。</p>
        </div>
        <div className="wpb-view-count">
          <strong>5</strong>
          <span>个步骤</span>
        </div>
      </section>

      <div className="wpb-case-picker" role="group" aria-label="选择退票情况">
        {TICKET_REFUND_SCENARIOS.map((item) => (
          <button
            type="button"
            key={item.id}
            aria-pressed={selectedCase === item.id}
            onClick={() => setSelectedCase(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {scenario && (
        <section className="wpb-refund-summary" aria-live="polite">
          <h4>
            <WeatherIcon name="ticket" size={19} />
            {scenario.label}
          </h4>
          <p>{scenario.summary}</p>
          <div className="wpb-japanese">
            <span>给站员看</span>
            <p lang="ja">{scenario.japanese}</p>
          </div>
        </section>
      )}

      <ol className="wpb-refund-flow">
        {TICKET_REFUND_FLOW.map((step) => (
          <li key={step.step}>
            <span className="wpb-refund-number" aria-hidden="true">
              {String(step.step).padStart(2, '0')}
            </span>
            <section className="wpb-card">
              <h4>{step.title}</h4>
              <p>{step.description}</p>
              <div className="wpb-case-action">
                <WeatherIcon name="arrow" size={16} />
                <span>{step.caseActions[selectedCase]}</span>
              </div>

              <div className="wpb-resource-row">
                {step.sources.map((source) => (
                  <ExternalResource key={source.url} resource={source} />
                ))}
              </div>
            </section>
          </li>
        ))}
      </ol>

      <section className="wpb-ticket-notes">
        <h4>
          <WeatherIcon name="warning" size={18} />
          另行核对的票种与费用
        </h4>
        <ul>
          <li>JR Pass、区域周游券、优惠套票、旅行社组合产品及积分兑换票按各自条款办理。</li>
          <li>单纯因个人担忧天气提前取消，且尚无适用的特别退票措施时，可能产生正常手续费。</li>
          <li>天气停运不意味着酒店、出租车、机票和自行购买的其他交通费用均由铁路公司承担。</li>
          <li>渡轮、索道、高速巴士与 JR 独立结算，请保存各自的订单和停运凭证。</li>
        </ul>
      </section>
    </div>
  );
}

function OpenWeatherPanel({
  onClose,
  season,
  initialRegion,
}: OpenWeatherPanelProps) {
  const uid = React.useId();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const shellRef = React.useRef<HTMLDivElement>(null);
  const backdropStartRef = React.useRef<boolean | null>(null);

  const [region, setRegion] = React.useState<RegionId>(initialRegion);
  const [hazard, setHazard] = React.useState<WeatherHazardType>(
    season === 'winter' ? 'blizzard' : 'heavy-rain',
  );
  const [panel, setPanel] = React.useState<PanelId>('plan');
  const [cityOverride, setCityOverride] = React.useState<string | null>(null);
  const [checkGroups, setCheckGroups] = React.useState<
    Record<string, Record<string, boolean>>
  >({});

  const plan = React.useMemo(
    () => getWeatherPlaybook(region, hazard),
    [region, hazard],
  );

  const cities = React.useMemo(
    () => getWeatherIndoorCities(region),
    [region],
  );

  const currentCity = cities.find((city) => city.city === cityOverride) ?? plan;
  const checkGroupId = `${region}-${hazard}`;
  const currentChecks: Readonly<Record<string, boolean>> =
    checkGroups[checkGroupId] ?? {};

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const owner = dialog.ownerDocument;
    const previousFocus = owner.activeElement;
    const previousOverflow = owner.body.style.overflow;
    const previousOverscroll = owner.body.style.overscrollBehavior;

    owner.body.style.overflow = 'hidden';
    owner.body.style.overscrollBehavior = 'none';

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }

    closeRef.current?.focus({ preventScroll: true });

    return () => {
      if (dialog.open && typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }

      owner.body.style.overflow = previousOverflow;
      owner.body.style.overscrollBehavior = previousOverscroll;

      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const owner = dialog.ownerDocument;
    const view = owner.defaultView;
    if (!view) return;

    function handleKeyboard(event: KeyboardEvent) {
      if (!dialog || !dialog.open || event.defaultPrevented || event.isComposing) {
        return;
      }

      const active = owner.activeElement;

      if (
        active instanceof HTMLElement &&
        !dialog.contains(active) &&
        active !== owner.body &&
        active !== owner.documentElement
      ) {
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key !== 'Tab') return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], select:not([disabled]), input:not([disabled]), summary, [tabindex]',
        ),
      ).filter((element) => {
        if (element.tabIndex < 0 || element.closest('[hidden]')) return false;

        const details = element.closest('details:not([open])');
        if (details && element.tagName !== 'SUMMARY') return false;

        const styles = owner.defaultView?.getComputedStyle(element);
        return styles?.display !== 'none' && styles?.visibility !== 'hidden';
      });

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      if (event.shiftKey && (active === first || active === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    view.addEventListener('keydown', handleKeyboard);
    return () => view.removeEventListener('keydown', handleKeyboard);
  }, [onClose]);

  function scrollToStart() {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    if (shellRef.current) shellRef.current.scrollTop = 0;
  }

  function selectPanel(nextPanel: PanelId, moveFocus = false) {
    setPanel(nextPanel);
    scrollToStart();

    if (moveFocus) {
      const tab = dialogRef.current?.ownerDocument.getElementById(
        `${uid}-tab-${nextPanel}`,
      );
      tab?.focus({ preventScroll: true });
    }
  }

  function changeRegion(nextRegion: RegionId) {
    if (nextRegion === region) return;

    setRegion(nextRegion);
    setCityOverride(null);
    if (panel !== 'links') setPanel('plan');
    scrollToStart();
  }

  function changeHazard(nextHazard: WeatherHazardType) {
    setHazard(nextHazard);
    if (panel !== 'links') setPanel('plan');
    scrollToStart();
  }

  function toggleCheck(key: string) {
    setCheckGroups((previous) => {
      const group = previous[checkGroupId] ?? {};

      return {
        ...previous,
        [checkGroupId]: {
          ...group,
          [key]: !group[key],
        },
      };
    });
  }

  function resetChecks() {
    setCheckGroups((previous) => ({
      ...previous,
      [checkGroupId]: {},
    }));
  }

  function handleTabNavigation(
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) {
    let nextIndex = currentIndex;

    switch (event.key) {
      case 'ArrowRight':
        nextIndex = (currentIndex + 1) % PANELS.length;
        break;
      case 'ArrowLeft':
        nextIndex = (currentIndex - 1 + PANELS.length) % PANELS.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = PANELS.length - 1;
        break;
      default:
        return;
    }

    const next = PANELS[nextIndex];
    if (!next) return;

    event.preventDefault();
    selectPanel(next.id, true);
  }

  return (
    <dialog
      ref={dialogRef}
      className="wpb"
      data-season={season}
      data-hazard={hazard}
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${uid}-title`}
      aria-describedby={`${uid}-description`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        backdropStartRef.current = event.target === event.currentTarget;
      }}
      onPointerCancel={() => {
        backdropStartRef.current = null;
      }}
      onClick={(event) => {
        const startedOnBackdrop = backdropStartRef.current !== false;
        backdropStartRef.current = null;

        if (startedOnBackdrop && event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <style>{WEATHER_PANEL_STYLES}</style>

      <div className="wpb-shell" ref={shellRef}>
        <header className="wpb-header">
          <div className="wpb-brand">
            <span className="wpb-brand-icon">
              <WeatherIcon name="compass" size={25} />
            </span>
            <div>
              <div className="wpb-eyebrow">
                TRAVEL PLAN B
                <span aria-hidden="true" />
                {season === 'winter' ? '冬季' : '夏季'}
              </div>
              <h2 id={`${uid}-title`}>天气应急指挥舱</h2>
            </div>
          </div>

          <button
            ref={closeRef}
            type="button"
            className="wpb-close"
            onClick={onClose}
            aria-label="关闭天气应急指挥舱"
            title="关闭 Esc"
          >
            <WeatherIcon name="close" size={23} />
          </button>
        </header>

        <div className="wpb-control-area">
          <div className="wpb-control-caption">
            <span className="wpb-control-title">
              <span className="wpb-dot" aria-hidden="true" />
              当前实况选择器
            </span>
            <span id={`${uid}-description`}>手动选择 · 实况以官方为准</span>
          </div>

          <div className="wpb-settings">
            <label className="wpb-region-picker">
              <span className="wpb-sr-only">当前旅行地区</span>
              <span className="wpb-select-wrap">
                <WeatherIcon name="pin" size={18} />
                <select
                  aria-label="当前旅行地区"
                  value={region}
                  onChange={(event) => {
                    const selected = REGION_ORDER.find(
                      (item) => item === event.currentTarget.value,
                    );
                    if (selected) changeRegion(selected);
                  }}
                >
                  {REGION_ORDER.map((item) => (
                    <option key={item} value={item}>
                      {REGION_META[item].nameZh}
                    </option>
                  ))}
                </select>
                <WeatherIcon name="chevron" size={16} />
              </span>
            </label>

            <div className="wpb-hazards" role="group" aria-label="天气警报类型">
              {HAZARDS.map((item) => (
                <button
                  type="button"
                  key={item}
                  data-weather={item}
                  aria-pressed={item === hazard}
                  onClick={() => changeHazard(item)}
                >
                  <WeatherIcon name={item} size={19} />
                  <span>{WEATHER_HAZARD_LABELS[item]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="wpb-tabbar" role="tablist" aria-label="天气应急功能">
          {PANELS.map((item, index) => (
            <button
              key={item.id}
              type="button"
              id={`${uid}-tab-${item.id}`}
              role="tab"
              aria-selected={panel === item.id}
              aria-controls={`${uid}-panel-${item.id}`}
              tabIndex={panel === item.id ? 0 : -1}
              onClick={() => selectPanel(item.id)}
              onKeyDown={(event) => handleTabNavigation(event, index)}
            >
              <WeatherIcon name={item.icon} size={17} />
              <span>{item.label}</span>
              {item.id === 'links' && (
                <span className="wpb-tab-count">{OFFICIAL_STATUS_LINKS.length}</span>
              )}
              {item.id === 'refund' && (
                <span className="wpb-tab-count">{TICKET_REFUND_FLOW.length}</span>
              )}
            </button>
          ))}
        </div>

        <div className="wpb-scroll" ref={scrollRef}>
          <div className="wpb-sr-only" role="status" aria-live="polite" aria-atomic="true">
            {REGION_META[region].nameZh}
            {WEATHER_HAZARD_LABELS[hazard]}
            {plan.headline}
            当前室内备选城市为{currentCity.city}
          </div>

          <EmergencyHelp />

          <section
            id={`${uid}-panel-plan`}
            role="tabpanel"
            aria-labelledby={`${uid}-tab-plan`}
            hidden={panel !== 'plan'}
            tabIndex={0}
          >
            <PlanView
              plan={plan}
              hazard={hazard}
              season={season}
              cities={cities}
              currentCity={currentCity}
              onCityChange={setCityOverride}
              checks={currentChecks}
              onToggleCheck={toggleCheck}
              onResetChecks={resetChecks}
              onOpenLinks={() => selectPanel('links', true)}
              onOpenRefund={() => selectPanel('refund', true)}
            />
          </section>

          <section
            id={`${uid}-panel-links`}
            role="tabpanel"
            aria-labelledby={`${uid}-tab-links`}
            hidden={panel !== 'links'}
            tabIndex={0}
          >
            <OfficialLinksView region={region} hazard={hazard} plan={plan} />
          </section>

          <section
            id={`${uid}-panel-refund`}
            role="tabpanel"
            aria-labelledby={`${uid}-tab-refund`}
            hidden={panel !== 'refund'}
            tabIndex={0}
          >
            <RefundView />
          </section>

          <footer className="wpb-footer">
            <span>日本当地时间 JST · UTC+9</span>
            <span>7 大区域 · 21 套应急预案</span>
          </footer>
        </div>
      </div>
    </dialog>
  );
}

export function WeatherPlanBModal({
  isOpen,
  onClose,
  season,
  initialRegion = 'kanto',
}: WeatherPlanBModalProps) {
  if (!isOpen || typeof document === 'undefined') return null;

  return (
    <OpenWeatherPanel
      key={`${season}-${initialRegion}`}
      onClose={onClose}
      season={season}
      initialRegion={initialRegion}
    />
  );
}

export default WeatherPlanBModal;

/*
 * 配色优先读取宿主主题变量，提供冬季浅色、冬季深色、夏季浅色、
 * 夏季深色四套独立回退色。原生 dialog 保留所在主题容器的变量继承。
 * 本次按内联类型契约静态核对，未在本机执行编译与 390×844 浏览器实测。
 */
const WEATHER_PANEL_STYLES = `
dialog.wpb {
  --wp-light-bg: #f0f5fa;
  --wp-light-surface: #ffffff;
  --wp-light-ink: #19344b;
  --wp-light-muted: #50677d;
  --wp-light-brand: #216799;
  --wp-light-line: #d3e0eb;
  --wp-light-warn: #9b431c;
  --wp-light-warn-bg: #fff4ea;
  --wp-dark-bg: #101e2c;
  --wp-dark-surface: #192d40;
  --wp-dark-ink: #e5f0fb;
  --wp-dark-muted: #b1c6d9;
  --wp-dark-brand: #88c8ff;
  --wp-dark-line: #35506a;
  --wp-dark-warn: #ffc297;
  --wp-dark-warn-bg: #382a25;
  --wp-auto-bg: var(--wp-light-bg);
  --wp-auto-surface: var(--wp-light-surface);
  --wp-auto-ink: var(--wp-light-ink);
  --wp-auto-muted: var(--wp-light-muted);
  --wp-auto-brand: var(--wp-light-brand);
  --wp-auto-line: var(--wp-light-line);
  --wp-auto-warn: var(--wp-light-warn);
  --wp-auto-warn-bg: var(--wp-light-warn-bg);
  --wp-bg: var(--weather-bg, var(--color-bg, var(--bg-base, var(--bg, var(--wp-auto-bg)))));
  --wp-surface: var(--weather-surface, var(--color-surface, var(--surface, var(--card-bg, var(--paper, var(--wp-auto-surface))))));
  --wp-ink: var(--weather-text, var(--color-text, var(--text-primary, var(--ink, var(--text, var(--wp-auto-ink))))));
  --wp-muted: var(--weather-muted, var(--color-text-muted, var(--text-secondary, var(--muted, var(--wp-auto-muted)))));
  --wp-brand: var(--weather-accent, var(--color-primary, var(--accent, var(--primary, var(--wp-auto-brand)))));
  --wp-line: var(--weather-border, var(--color-border, var(--border-color, var(--line, var(--wp-auto-line)))));
  --wp-warn: var(--weather-warning, var(--wp-auto-warn));
  --wp-warn-bg: var(--weather-warning-bg, var(--wp-auto-warn-bg));
  --wp-tint: var(--wp-bg);
  --wp-soft: var(--wp-bg);
  --wp-highlight: var(--wp-brand);
  --wp-radius: var(--weather-radius, 18px);
  --wp-shadow: 0 28px 86px rgba(8, 22, 38, .28);
  --wp-pad: clamp(16px, 3vw, 30px);
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  width: 100%;
  max-width: none;
  min-width: 0;
  height: 100%;
  height: 100dvh;
  max-height: none;
  min-height: 0;
  margin: 0;
  padding: 18px;
  padding-top: max(18px, env(safe-area-inset-top));
  padding-right: max(18px, env(safe-area-inset-right));
  padding-bottom: max(18px, env(safe-area-inset-bottom));
  padding-left: max(18px, env(safe-area-inset-left));
  border: 0;
  border-radius: 0;
  background: rgba(8, 21, 36, .52);
  color: var(--wp-ink);
  font-family: inherit;
  font-size: 15px;
  line-height: 1.65;
  text-align: left;
  font-weight: 400;
  letter-spacing: normal;
  isolation: isolate;
  overflow: hidden;
  overscroll-behavior: contain;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}

dialog.wpb[data-season="summer"] {
  --wp-light-bg: #edf6f1;
  --wp-light-surface: #ffffff;
  --wp-light-ink: #163c35;
  --wp-light-muted: #496a60;
  --wp-light-brand: #087a64;
  --wp-light-line: #cfe3da;
  --wp-light-warn: #98411a;
  --wp-light-warn-bg: #fff3e7;
  --wp-dark-bg: #102720;
  --wp-dark-surface: #18372d;
  --wp-dark-ink: #e1f5eb;
  --wp-dark-muted: #b2d0c2;
  --wp-dark-brand: #77dfbd;
  --wp-dark-line: #34584c;
  --wp-dark-warn: #ffca9b;
  --wp-dark-warn-bg: #392c22;
}

@media (prefers-color-scheme: dark) {
  dialog.wpb {
    --wp-auto-bg: var(--wp-dark-bg);
    --wp-auto-surface: var(--wp-dark-surface);
    --wp-auto-ink: var(--wp-dark-ink);
    --wp-auto-muted: var(--wp-dark-muted);
    --wp-auto-brand: var(--wp-dark-brand);
    --wp-auto-line: var(--wp-dark-line);
    --wp-auto-warn: var(--wp-dark-warn);
    --wp-auto-warn-bg: var(--wp-dark-warn-bg);
    color-scheme: dark;
  }
}

:where([data-theme*="dark"], [data-theme*="night"], [data-color-scheme="dark"], .dark) dialog.wpb {
  --wp-auto-bg: var(--wp-dark-bg);
  --wp-auto-surface: var(--wp-dark-surface);
  --wp-auto-ink: var(--wp-dark-ink);
  --wp-auto-muted: var(--wp-dark-muted);
  --wp-auto-brand: var(--wp-dark-brand);
  --wp-auto-line: var(--wp-dark-line);
  --wp-auto-warn: var(--wp-dark-warn);
  --wp-auto-warn-bg: var(--wp-dark-warn-bg);
  color-scheme: dark;
}

:where([data-theme*="light"], [data-theme*="day"], [data-color-scheme="light"], .light) dialog.wpb {
  --wp-auto-bg: var(--wp-light-bg);
  --wp-auto-surface: var(--wp-light-surface);
  --wp-auto-ink: var(--wp-light-ink);
  --wp-auto-muted: var(--wp-light-muted);
  --wp-auto-brand: var(--wp-light-brand);
  --wp-auto-line: var(--wp-light-line);
  --wp-auto-warn: var(--wp-light-warn);
  --wp-auto-warn-bg: var(--wp-light-warn-bg);
  color-scheme: light;
}

@supports (color: color-mix(in srgb, white, black)) {
  dialog.wpb {
    --wp-tint: color-mix(in srgb, var(--wp-brand) 11%, var(--wp-surface));
    --wp-soft: color-mix(in srgb, var(--wp-brand) 5%, var(--wp-surface));
    --wp-highlight: color-mix(in srgb, var(--wp-brand) 74%, var(--wp-ink));
    --wp-warn-bg: var(--weather-warning-bg, color-mix(in srgb, var(--wp-warn) 8%, var(--wp-surface)));
  }
}

dialog.wpb,
.wpb *,
.wpb *::before,
.wpb *::after {
  box-sizing: border-box;
}

dialog.wpb:not([open]),
.wpb [hidden] {
  display: none !important;
}

dialog.wpb[open] {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  place-items: center;
}

dialog.wpb::backdrop {
  background: transparent;
}

.wpb * {
  min-width: 0;
  overflow-wrap: anywhere;
}

.wpb svg {
  display: inline-block;
  flex: 0 0 auto;
  vertical-align: middle;
  color: inherit;
}

.wpb :where(h2, h3, h4, p, ol, ul, li, label, section, footer, header, summary) {
  margin: 0;
  padding: 0;
  color: inherit;
  font-family: inherit;
}

.wpb :where(h2, h3, h4, strong, b) {
  line-height: 1.4;
  font-weight: 700;
}

.wpb :where(button, select, input, a) {
  font: inherit;
  letter-spacing: inherit;
  -webkit-tap-highlight-color: transparent;
}

.wpb button,
.wpb select {
  margin: 0;
  max-width: 100%;
  border: 1px solid var(--wp-line);
  border-radius: 11px;
  box-shadow: none;
  background: var(--wp-surface);
  color: var(--wp-ink);
  text-transform: none;
}

.wpb button,
.wpb select,
.wpb summary,
.wpb label:has(input),
.wpb input[type="checkbox"] {
  cursor: pointer;
}

.wpb button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 9px 13px;
  min-height: 42px;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
  white-space: normal;
  text-align: center;
  transition: background-color .16s ease, border-color .16s ease, color .16s ease;
}

.wpb button:disabled {
  cursor: default;
  opacity: .48;
}

.wpb a {
  max-width: 100%;
  text-decoration: none;
  color: var(--wp-highlight);
}

.wpb :where(button, select, a, input, summary, [tabindex]):focus-visible {
  outline: 3px solid var(--wp-brand);
  outline-offset: 3px;
}

.wpb [role="tabpanel"]:focus-visible {
  outline-offset: -2px;
  border-radius: 14px;
}

.wpb .wpb-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  min-width: 0;
  margin: -1px;
  padding: 0;
  clip: rect(0, 0, 0, 0);
  clip-path: inset(50%);
  overflow: hidden;
  white-space: nowrap;
  border: 0;
}

.wpb-shell {
  display: flex;
  flex-direction: column;
  position: relative;
  width: min(1080px, 100%);
  max-width: 100%;
  height: min(940px, 100%);
  max-height: 100%;
  min-height: 0;
  border: 1px solid var(--wp-line);
  border-radius: calc(var(--wp-radius) + 6px);
  background: var(--wp-auto-bg);
  background: var(--wp-bg);
  color: var(--wp-ink);
  box-shadow: var(--wp-shadow);
  overflow: hidden;
}

.wpb-header {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 20px var(--wp-pad) 15px;
  background: var(--wp-surface);
}

.wpb-brand {
  display: flex;
  align-items: center;
  gap: 13px;
}

.wpb-brand-icon,
.wpb-alert-icon {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 48px;
  height: 48px;
  background: var(--wp-tint);
  color: var(--wp-highlight);
  border-radius: 15px;
}

.wpb-eyebrow {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  font-size: 10px;
  line-height: 1.4;
  letter-spacing: .12em;
  color: var(--wp-highlight);
  font-weight: 750;
}

.wpb-eyebrow > span {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: currentColor;
}

.wpb .wpb-header h2 {
  margin-top: 3px;
  font-size: clamp(21px, 3vw, 27px);
  letter-spacing: .015em;
  line-height: 1.3;
}

.wpb .wpb-close {
  flex: 0 0 auto;
  width: 44px;
  height: 44px;
  min-height: 44px;
  padding: 0;
  border-radius: 50%;
  background: var(--wp-soft);
  color: var(--wp-muted);
}

.wpb-control-area {
  flex: 0 0 auto;
  display: grid;
  gap: 9px;
  background: var(--wp-surface);
  padding: 0 var(--wp-pad) 16px;
}

.wpb-control-caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  color: var(--wp-muted);
  font-size: 12px;
}

.wpb-control-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--wp-ink);
  font-size: 13px;
  font-weight: 700;
}

.wpb-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border: 2px solid var(--wp-brand);
  border-radius: 50%;
}

.wpb-settings {
  display: grid;
  grid-template-columns: minmax(175px, .75fr) minmax(0, 2fr);
  align-items: stretch;
  gap: 12px;
}

.wpb-region-picker,
.wpb-select-wrap {
  display: block;
  position: relative;
  width: 100%;
}

.wpb-select-wrap > svg {
  position: absolute;
  z-index: 1;
  top: 50%;
  right: 12px;
  transform: translateY(-50%);
  pointer-events: none;
  color: var(--wp-muted);
}

.wpb-region-picker .wpb-select-wrap > svg:first-child {
  left: 13px;
  right: auto;
  color: var(--wp-highlight);
}

.wpb .wpb-select-wrap select {
  display: block;
  appearance: none;
  -webkit-appearance: none;
  width: 100%;
  min-height: 46px;
  padding: 9px 36px 9px 13px;
  background: var(--wp-soft);
  line-height: 1.4;
  font-weight: 600;
  font-size: 15px;
  text-overflow: ellipsis;
}

.wpb .wpb-region-picker select {
  padding-left: 39px;
}

.wpb select option {
  background: var(--wp-surface);
  color: var(--wp-ink);
}

.wpb-hazards {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 7px;
}

.wpb .wpb-hazards button {
  padding: 8px 5px;
  min-height: 46px;
  background: var(--wp-soft);
  color: var(--wp-muted);
}

.wpb .wpb-hazards button[aria-pressed="true"],
.wpb .wpb-filter-row button[aria-pressed="true"],
.wpb .wpb-case-picker button[aria-pressed="true"] {
  border-color: var(--wp-brand);
  background: var(--wp-tint);
  color: var(--wp-highlight);
  box-shadow: inset 0 -3px 0 var(--wp-brand);
  font-weight: 750;
}

.wpb-tabbar {
  flex: 0 0 auto;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding: 0 var(--wp-pad);
  border-block: 1px solid var(--wp-line);
  background: var(--wp-surface);
}

.wpb .wpb-tabbar button {
  position: relative;
  min-height: 49px;
  gap: 8px;
  padding: 11px 5px;
  border: none;
  border-radius: 0;
  background: transparent;
  color: var(--wp-muted);
}

.wpb .wpb-tabbar button[aria-selected="true"] {
  color: var(--wp-highlight);
  font-weight: 750;
}

.wpb .wpb-tabbar button[aria-selected="true"]::after {
  content: "";
  position: absolute;
  inset-inline: 8%;
  bottom: -1px;
  height: 3px;
  border-radius: 3px 3px 0 0;
  background: var(--wp-brand);
}

.wpb-tab-count,
.wpb-count,
.wpb-group-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  min-width: 23px;
  min-height: 23px;
  padding: 2px 8px;
  border-radius: 99px;
  color: var(--wp-highlight);
  background: var(--wp-tint);
  font-size: 12px;
  line-height: 1.4;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.wpb-tab-count {
  padding: 1px 6px;
  font-size: 11px;
  min-height: 20px;
}

.wpb-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--wp-line) transparent;
  padding: 17px var(--wp-pad) 20px;
  scroll-padding-block: 18px;
  -webkit-overflow-scrolling: touch;
}

.wpb-help {
  display: block;
  margin-bottom: 14px;
  border: 1px solid var(--wp-line);
  border-radius: 12px;
  background: var(--wp-surface);
  font-size: 13px;
}

.wpb-help summary {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 43px;
  padding: 8px 14px;
  list-style: none;
  font-weight: 650;
  color: var(--wp-highlight);
}

.wpb-help summary::-webkit-details-marker {
  display: none;
}

.wpb-help summary > svg:last-child {
  transition: transform .15s ease;
}

.wpb-help[open] summary > svg:last-child {
  transform: rotate(180deg);
}

.wpb-help-number {
  margin-inline-start: auto;
  color: var(--wp-warn);
  font-weight: 750;
  font-variant-numeric: tabular-nums;
}

.wpb-help-body {
  display: grid;
  gap: 13px;
  padding: 0 15px 15px;
}

.wpb-help-intro {
  font-weight: 600;
  line-height: 1.75;
}

.wpb-levels {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.wpb-levels > div {
  padding: 13px;
  border-radius: 11px;
  background: var(--wp-warn-bg);
  border-inline-start: 3px solid var(--wp-warn);
}

.wpb-levels strong {
  color: var(--wp-warn);
}

.wpb-levels p {
  margin-top: 5px;
}

.wpb-phone-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.wpb-phone-grid a {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 13px;
  border: 1px solid var(--wp-line);
  border-radius: 10px;
  background: var(--wp-soft);
}

.wpb-phone-grid a:last-child {
  grid-column: 1 / -1;
}

.wpb-plan,
.wpb-links-view,
.wpb-refund-view {
  display: grid;
  gap: 16px;
}

.wpb-alert {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 19px;
  border: 1px solid var(--wp-line);
  border-inline-start: 4px solid var(--wp-brand);
  border-radius: var(--wp-radius);
  background: var(--wp-surface);
}

.wpb-alert-main {
  flex: 1 1 auto;
}

.wpb-badges {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 7px;
}

.wpb-badges > span {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 99px;
  font-size: 12px;
  line-height: 1.5;
  font-weight: 650;
}

.wpb-region-label,
.wpb-hazard-label {
  background: var(--wp-tint);
  color: var(--wp-highlight);
}

.wpb .wpb-season-label {
  padding-inline: 3px;
  color: var(--wp-muted);
  font-weight: 500;
}

.wpb-alert h3 {
  font-size: clamp(18px, 2.4vw, 23px);
  letter-spacing: .005em;
}

.wpb-trigger {
  font-size: 14px;
  line-height: 1.8;
  margin-top: 7px;
}

.wpb-safety-line {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  color: var(--wp-warn);
  background: var(--wp-warn-bg);
  font-size: 13px;
  font-weight: 600;
}

.wpb-safety-line > svg {
  margin-top: 3px;
}

.wpb-quick-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.wpb-tiny-heading {
  display: block;
  flex: 0 0 auto;
  font-size: 12px;
  font-weight: 700;
  color: var(--wp-muted);
  letter-spacing: .035em;
}

.wpb-resource-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.wpb-resource,
.wpb-quick-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 35px;
  padding: 7px 10px;
  background: var(--wp-soft);
  border: 1px solid var(--wp-line);
  border-radius: 9px;
  color: var(--wp-highlight);
  font-size: 12px !important;
  font-weight: 600 !important;
  line-height: 1.5 !important;
}

.wpb-quick-link {
  min-height: 39px;
  background: var(--wp-surface);
  font-size: 13px !important;
}

.wpb-mobile-shortcuts {
  display: none;
}

.wpb-plan-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, .92fr);
  align-items: start;
  gap: 16px;
}

.wpb-column {
  display: grid;
  gap: 16px;
  align-content: start;
}

.wpb-card {
  padding: 19px;
  border: 1px solid var(--wp-line);
  border-radius: var(--wp-radius);
  background: var(--wp-surface);
}

.wpb-card-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.wpb-card-heading h3,
.wpb-refund-summary h4,
.wpb-ticket-notes h4 {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 17px;
}

.wpb-card-heading h3 > svg {
  color: var(--wp-highlight);
}

.wpb-note {
  color: var(--wp-muted);
  font-size: 13px;
  line-height: 1.7;
}

.wpb-card-heading + .wpb-note {
  margin-top: 8px;
}

.wpb-progress {
  height: 6px;
  width: 100%;
  margin-block: 15px 17px;
  overflow: hidden;
  border-radius: 99px;
  background: var(--wp-line);
}

.wpb-progress > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--wp-brand);
  transition: width .2s ease;
}

.wpb-actions {
  display: grid;
  list-style: none;
}

.wpb-actions > li {
  position: relative;
  padding-bottom: 19px;
}

.wpb-actions > li:last-child {
  padding-bottom: 0;
}

.wpb-actions > li:not(:last-child)::before {
  content: "";
  position: absolute;
  top: 30px;
  bottom: 0;
  left: 14px;
  width: 2px;
  background: var(--wp-line);
}

.wpb-actions > li[data-done="true"]::before {
  background: var(--wp-brand);
}

.wpb-actions label {
  position: relative;
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr);
  align-items: start;
  gap: 12px;
  cursor: pointer;
}

.wpb-actions input[type="checkbox"] {
  position: absolute;
  top: 0;
  left: 0;
  width: 30px;
  height: 30px;
  margin: 0;
  opacity: 0;
}

.wpb-action-marker {
  position: relative;
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 1.5px solid var(--wp-brand);
  border-radius: 50%;
  background: var(--wp-surface);
  color: var(--wp-highlight);
  font-size: 13px;
  font-weight: 750;
  line-height: 1;
  pointer-events: none;
}

.wpb-actions input:focus-visible + .wpb-action-marker {
  outline: 3px solid var(--wp-brand);
  outline-offset: 3px;
}

.wpb-actions li[data-done="true"] .wpb-action-marker {
  background: var(--wp-tint);
}

.wpb-action-copy {
  display: grid;
  gap: 5px;
}

.wpb-action-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 8px;
  min-height: 30px;
}

.wpb-action-meta strong {
  font-size: 15px;
}

.wpb-action-meta > span {
  color: var(--wp-highlight);
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.wpb-action-text {
  display: block;
  font-size: 14px;
  line-height: 1.8;
}

.wpb-actions li[data-done="true"] .wpb-action-text {
  color: var(--wp-muted);
}

.wpb-card-bottom {
  display: flex;
  gap: 10px;
  justify-content: space-between;
  align-items: center;
  margin-top: 17px;
  padding-top: 11px;
  border-top: 1px solid var(--wp-line);
  flex-wrap: wrap;
}

.wpb .wpb-text-button {
  border: 0;
  background: transparent;
  color: var(--wp-highlight);
  padding: 4px 0;
  min-height: 34px;
  font-size: 13px;
}

.wpb-transit > p {
  margin-top: 11px;
  font-size: 14px;
  line-height: 1.85;
}

.wpb-local-checks {
  display: grid;
  gap: 7px;
  margin-top: 16px;
}

.wpb-button-row {
  display: flex;
  gap: 9px;
  flex-wrap: wrap;
  margin-top: 17px;
}

.wpb-button-row > button {
  flex: 1 1 125px;
  padding-inline: 9px;
}

.wpb .wpb-primary-button {
  color: var(--wp-highlight);
  border-color: var(--wp-brand);
  background: var(--wp-tint);
}

.wpb .wpb-secondary-button {
  background: var(--wp-soft);
}

.wpb-city-label {
  display: grid;
  gap: 6px;
  margin-top: 13px;
  color: var(--wp-muted);
  font-size: 12px;
  font-weight: 600;
}

.wpb-indoor-caution {
  color: var(--wp-muted);
  margin-top: 10px;
  padding: 10px 11px;
  background: var(--wp-soft);
  border-radius: 10px;
  font-size: 12.5px;
  line-height: 1.7;
}

.wpb-indoor-list {
  margin-top: 10px;
  list-style: none;
}

.wpb-indoor-list li {
  display: grid;
  grid-template-columns: 9px minmax(0, 1fr);
  gap: 11px;
  align-items: start;
  padding: 12px 0;
}

.wpb-indoor-list li + li {
  border-top: 1px solid var(--wp-line);
}

.wpb-indoor-list li:last-child {
  padding-bottom: 1px;
}

.wpb-spot-dot {
  width: 8px;
  height: 8px;
  margin-top: 7px;
  border-radius: 50%;
  background: var(--wp-brand);
}

.wpb-indoor-list strong {
  display: block;
  font-size: 14px;
}

.wpb-indoor-list p {
  margin-top: 3px;
  color: var(--wp-muted);
  font-size: 13px;
  line-height: 1.65;
}

.wpb .wpb-affected .wpb-card-heading svg {
  color: var(--wp-warn);
}

.wpb-risk-list,
.wpb-ticket-notes ul {
  display: grid;
  gap: 8px;
  padding-left: 20px;
  margin-top: 12px;
  font-size: 14px;
  line-height: 1.75;
  list-style: disc;
}

.wpb-risk-list li::marker,
.wpb-ticket-notes li::marker {
  color: var(--wp-warn);
}

.wpb-gear-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
  margin-top: 14px;
}

.wpb-gear-grid label {
  display: flex;
  align-items: center;
  gap: 9px;
  border: 1px solid var(--wp-line);
  border-radius: 10px;
  min-height: 45px;
  padding: 9px 12px;
  background: var(--wp-soft);
  font-size: 14px;
  cursor: pointer;
}

.wpb-gear-grid label[data-done="true"] {
  background: var(--wp-tint);
  border-color: var(--wp-brand);
  color: var(--wp-highlight);
}

.wpb-gear-grid input[type="checkbox"] {
  flex: 0 0 auto;
  appearance: auto;
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: var(--wp-brand);
}

.wpb-gear-note {
  margin-top: 12px;
}

.wpb-view-intro {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  border: 1px solid var(--wp-line);
  border-radius: var(--wp-radius);
  background: var(--wp-surface);
  padding: 19px;
}

.wpb-view-intro h3 {
  font-size: 21px;
}

.wpb-view-intro p {
  margin-top: 6px;
  color: var(--wp-muted);
  font-size: 14px;
  line-height: 1.75;
}

.wpb-view-count {
  flex: 0 0 auto;
  display: grid;
  justify-items: center;
  align-content: center;
  min-width: 68px;
  padding: 10px;
  background: var(--wp-tint);
  color: var(--wp-highlight);
  border-radius: 14px;
}

.wpb-view-count strong {
  font-size: 28px;
  font-variant-numeric: tabular-nums;
}

.wpb-view-count > span {
  font-size: 12px;
  font-weight: 600;
}

.wpb-filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.wpb .wpb-filter-row button {
  min-height: 40px;
  padding: 8px 15px;
}

.wpb-terms {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 15px;
  border-radius: 12px;
  background: var(--wp-surface);
  border: 1px solid var(--wp-line);
  padding: 12px 15px;
  color: var(--wp-muted);
  font-size: 12.5px;
}

.wpb-terms b {
  color: var(--wp-ink);
  margin-right: 4px;
}

.wpb-link-group {
  display: grid;
  gap: 11px;
}

.wpb-link-group .wpb-card-heading {
  justify-content: flex-start;
  gap: 9px;
}

.wpb-link-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 11px;
}

.wpb .wpb-link-tile {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 126px;
  padding: 16px;
  border: 1px solid var(--wp-line);
  border-radius: 14px;
  background: var(--wp-surface);
  color: var(--wp-ink);
  transition: border-color .15s ease, background-color .15s ease;
}

.wpb .wpb-link-tile[data-priority="true"] {
  border-color: var(--wp-brand);
  background: var(--wp-soft);
}

.wpb-link-top,
.wpb-link-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.wpb-link-top > strong {
  font-size: 15px;
}

.wpb-link-top > svg {
  color: var(--wp-highlight);
}

.wpb-link-description {
  display: block;
  font-size: 13px;
  line-height: 1.75;
  color: var(--wp-muted);
}

.wpb-link-foot {
  justify-content: flex-start;
  flex-wrap: wrap;
  margin-top: auto;
}

.wpb-priority {
  padding: 3px 7px;
  background: var(--wp-tint);
  color: var(--wp-highlight);
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
}

.wpb-domain {
  color: var(--wp-muted);
  font-size: 11px;
  line-height: 1.5;
  font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
}

.wpb-local-panel .wpb-resource-row {
  margin-top: 12px;
}

.wpb-verification-note {
  color: var(--wp-muted);
  font-size: 12px;
  line-height: 1.7;
}

.wpb-case-picker {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.wpb .wpb-case-picker button {
  padding: 10px 8px;
  min-height: 46px;
}

.wpb-refund-summary {
  padding: 17px;
  border-radius: var(--wp-radius);
  background: var(--wp-tint);
  border: 1px solid var(--wp-line);
}

.wpb-refund-summary h4 {
  color: var(--wp-highlight);
}

.wpb-refund-summary > p {
  margin-top: 9px;
  font-size: 14px;
  line-height: 1.8;
}

.wpb-japanese {
  padding: 12px 14px;
  border: 1px solid var(--wp-line);
  border-radius: 11px;
  background: var(--wp-surface);
}

.wpb-refund-summary .wpb-japanese {
  margin-top: 13px;
}

.wpb-japanese > span {
  display: block;
  color: var(--wp-muted);
  font-size: 12px;
  font-weight: 600;
}

.wpb-japanese p {
  margin-top: 5px;
  color: var(--wp-ink);
  font-size: 15px;
  line-height: 1.8;
  user-select: text;
}

.wpb-refund-flow {
  position: relative;
  display: grid;
  gap: 14px;
  list-style: none;
}

.wpb-refund-flow > li {
  position: relative;
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 13px;
  align-items: start;
}

.wpb-refund-flow > li:not(:last-child)::before {
  content: "";
  position: absolute;
  top: 42px;
  bottom: -14px;
  left: 20px;
  width: 2px;
  background: var(--wp-line);
}

.wpb-refund-number {
  position: relative;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: 1px solid var(--wp-brand);
  background: var(--wp-surface);
  color: var(--wp-highlight);
  font-size: 15px;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
}

.wpb-refund-flow h4 {
  font-size: 16px;
}

.wpb-refund-flow p {
  margin-top: 7px;
  color: var(--wp-muted);
  font-size: 14px;
  line-height: 1.8;
}

.wpb-case-action {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-block: 12px;
  padding: 11px 13px;
  border-radius: 10px;
  background: var(--wp-soft);
  color: var(--wp-ink);
  font-size: 14px;
  line-height: 1.8;
}

.wpb-case-action svg {
  margin-top: 4px;
  color: var(--wp-highlight);
}

.wpb-ticket-notes {
  padding: 18px;
  border: 1px solid var(--wp-line);
  border-radius: var(--wp-radius);
  background: var(--wp-warn-bg);
}

.wpb-ticket-notes h4 {
  color: var(--wp-warn);
  font-size: 16px;
}

.wpb-footer {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 5px 15px;
  margin-top: 20px;
  padding-top: 14px;
  border-top: 1px solid var(--wp-line);
  color: var(--wp-muted);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
}

@media (hover: hover) {
  .wpb button:not(:disabled):hover,
  .wpb .wpb-resource:hover,
  .wpb .wpb-quick-link:hover,
  .wpb .wpb-link-tile:hover,
  .wpb .wpb-phone-grid a:hover {
    background: var(--wp-tint);
    color: var(--wp-highlight);
    border-color: var(--wp-brand);
  }

  .wpb-actions label:hover .wpb-action-marker {
    background: var(--wp-tint);
  }

  .wpb-gear-grid label:hover {
    border-color: var(--wp-brand);
  }
}

@media (max-width: 820px) {
  .wpb-plan-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .wpb-mobile-shortcuts {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
  }

  .wpb-mobile-shortcuts button {
    color: var(--wp-highlight);
    padding-inline: 6px;
  }

  .wpb-quick-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 7px;
  }

  .wpb-levels {
    grid-template-columns: minmax(0, 1fr);
  }

  .wpb-settings {
    grid-template-columns: minmax(150px, .8fr) minmax(0, 2fr);
  }

  .wpb .wpb-hazards button {
    gap: 5px;
  }
}

@media (max-width: 620px) {
  dialog.wpb {
    --wp-pad: 14px;
    --wp-radius: 15px;
    padding: 8px;
    padding-top: max(8px, env(safe-area-inset-top));
    padding-right: max(8px, env(safe-area-inset-right));
    padding-bottom: max(8px, env(safe-area-inset-bottom));
    padding-left: max(8px, env(safe-area-inset-left));
    font-size: 14px;
  }

  .wpb-shell {
    width: 100%;
    height: 100%;
    border-radius: 19px;
  }

  .wpb-header {
    padding: 13px var(--wp-pad) 11px;
    gap: 10px;
  }

  .wpb-brand {
    gap: 10px;
  }

  .wpb-brand-icon {
    width: 40px;
    height: 40px;
    border-radius: 12px;
  }

  .wpb-brand-icon svg {
    width: 23px;
    height: 23px;
  }

  .wpb .wpb-header h2 {
    font-size: 21px;
  }

  .wpb-eyebrow {
    font-size: 9.5px;
  }

  .wpb .wpb-close {
    width: 42px;
    min-height: 42px;
    height: 42px;
  }

  .wpb-control-area {
    padding-bottom: 12px;
    gap: 7px;
  }

  .wpb-control-caption {
    font-size: 11px;
    gap: 4px 7px;
  }

  .wpb-control-title {
    font-size: 12px;
  }

  .wpb-settings {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }

  .wpb .wpb-select-wrap select {
    min-height: 44px;
    font-size: 16px;
    padding-block: 8px;
  }

  .wpb-hazards {
    gap: 6px;
  }

  .wpb .wpb-hazards button {
    min-height: 44px;
    padding: 8px 3px;
    gap: 5px;
    border-radius: 10px;
    font-size: 13px;
  }

  .wpb .wpb-hazards button svg {
    width: 17px;
    height: 17px;
  }

  .wpb-tabbar {
    padding-inline: 7px;
  }

  .wpb .wpb-tabbar button {
    min-height: 46px;
    padding: 9px 3px;
    gap: 4px;
    font-size: 13px;
  }

  .wpb .wpb-tabbar button > svg {
    width: 15px;
    height: 15px;
  }

  .wpb-tab-count {
    min-width: 17px;
    min-height: 18px;
    font-size: 10px;
    padding: 1px 4px;
  }

  .wpb-scroll {
    padding: 12px var(--wp-pad) 17px;
  }

  .wpb-help {
    margin-bottom: 12px;
  }

  .wpb-help summary {
    gap: 6px;
    min-height: 44px;
    padding: 8px 10px;
    font-size: 12px;
  }

  .wpb-help-body {
    padding: 0 11px 13px;
    gap: 11px;
  }

  .wpb-phone-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .wpb-plan,
  .wpb-links-view,
  .wpb-refund-view,
  .wpb-column,
  .wpb-plan-grid {
    gap: 12px;
  }

  .wpb-alert {
    display: block;
    padding: 14px;
  }

  .wpb-alert-icon {
    display: none;
  }

  .wpb-alert h3 {
    font-size: 18px;
    line-height: 1.5;
  }

  .wpb-badges {
    gap: 5px;
    margin-bottom: 6px;
  }

  .wpb-badges > span {
    font-size: 11px;
    padding: 3px 7px;
  }

  .wpb .wpb-season-label {
    padding-inline: 2px;
  }

  .wpb-trigger {
    font-size: 13.5px;
    line-height: 1.75;
  }

  .wpb-safety-line {
    padding: 9px;
    font-size: 12.5px;
    line-height: 1.7;
  }

  .wpb-card,
  .wpb-view-intro,
  .wpb-refund-summary,
  .wpb-ticket-notes {
    padding: 15px;
  }

  .wpb-card-heading h3,
  .wpb-refund-summary h4,
  .wpb-ticket-notes h4 {
    font-size: 16px;
    gap: 7px;
  }

  .wpb-note {
    font-size: 12.5px;
  }

  .wpb-actions label {
    gap: 10px;
  }

  .wpb-action-text,
  .wpb-transit > p,
  .wpb-risk-list,
  .wpb-ticket-notes ul,
  .wpb-refund-flow p,
  .wpb-case-action {
    font-size: 13.5px;
  }

  .wpb-action-meta strong {
    font-size: 14px;
  }

  .wpb-action-meta > span {
    font-size: 11.5px;
  }

  .wpb-gear-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .wpb-gear-grid label {
    padding: 9px;
    font-size: 13px;
    gap: 7px;
  }

  .wpb-resource-row {
    gap: 7px;
  }

  .wpb-resource,
  .wpb-quick-link {
    min-height: 40px;
    padding: 8px 10px;
  }

  .wpb-view-intro {
    align-items: flex-start;
    gap: 10px;
  }

  .wpb-view-intro h3 {
    font-size: 18px;
  }

  .wpb-view-intro p {
    font-size: 13px;
  }

  .wpb-view-count {
    min-width: 52px;
    padding: 8px;
    border-radius: 11px;
  }

  .wpb-view-count strong {
    font-size: 23px;
  }

  .wpb-view-count > span {
    font-size: 11px;
  }

  .wpb-link-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 9px;
  }

  .wpb .wpb-link-tile {
    min-height: 0;
    padding: 14px;
  }

  .wpb-terms {
    font-size: 12px;
    padding: 11px;
    gap: 6px 11px;
  }

  .wpb .wpb-case-picker button {
    font-size: 12.5px;
    min-height: 52px;
    padding: 8px 4px;
    border-radius: 10px;
  }

  .wpb-case-picker {
    gap: 6px;
  }

  .wpb-refund-flow > li {
    grid-template-columns: 32px minmax(0, 1fr);
    gap: 9px;
  }

  .wpb-refund-flow > li:not(:last-child)::before {
    left: 15px;
    top: 32px;
  }

  .wpb-refund-number {
    width: 32px;
    height: 32px;
    font-size: 12px;
  }

  .wpb-refund-flow .wpb-card {
    padding: 13px;
  }

  .wpb-refund-flow h4 {
    font-size: 15px;
  }

  .wpb-case-action {
    padding: 10px;
    gap: 6px;
  }

  .wpb-japanese p {
    font-size: 14px;
  }

  .wpb-footer {
    margin-top: 15px;
    font-size: 11px;
  }
}

@media (max-width: 360px) {
  dialog.wpb {
    --wp-pad: 11px;
    padding: 5px;
    padding-top: max(5px, env(safe-area-inset-top));
    padding-right: max(5px, env(safe-area-inset-right));
    padding-bottom: max(5px, env(safe-area-inset-bottom));
    padding-left: max(5px, env(safe-area-inset-left));
  }

  .wpb .wpb-tabbar button > svg {
    display: none;
  }

  .wpb .wpb-hazards button {
    gap: 4px;
    font-size: 12px;
  }

  .wpb .wpb-hazards button svg {
    width: 15px;
    height: 15px;
  }

  .wpb-card,
  .wpb-alert,
  .wpb-view-intro,
  .wpb-ticket-notes {
    padding: 12px;
  }

  .wpb-gear-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .wpb-help summary {
    flex-wrap: wrap;
  }

  .wpb-help-number {
    font-size: 11px;
  }

  .wpb-refund-flow > li {
    grid-template-columns: minmax(0, 1fr);
    gap: 7px;
  }

  .wpb-refund-flow > li:not(:last-child)::before {
    display: none;
  }

  .wpb-case-picker {
    grid-template-columns: minmax(0, 1fr);
  }

  .wpb .wpb-case-picker button {
    min-height: 42px;
  }
}

@media (max-height: 570px) {
  .wpb-shell {
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
    scrollbar-width: thin;
  }

  .wpb-header {
    position: sticky;
    top: 0;
    z-index: 5;
    padding-block: 9px;
    border-bottom: 1px solid var(--wp-line);
  }

  .wpb-control-area {
    padding-top: 10px;
  }

  .wpb-scroll {
    flex: 0 0 auto;
    min-height: auto;
    overflow: visible;
  }

  .wpb-brand-icon {
    width: 36px;
    height: 36px;
  }

  .wpb .wpb-header h2 {
    font-size: 19px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wpb *,
  .wpb *::before,
  .wpb *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}

@media (forced-colors: active) {
  .wpb :where(button, select, a, input, summary):focus-visible {
    outline: 3px solid Highlight;
  }

  .wpb button[aria-pressed="true"],
  .wpb button[aria-selected="true"],
  .wpb .wpb-link-tile[data-priority="true"],
  .wpb-gear-grid label[data-done="true"] {
    border: 2px solid Highlight;
  }

  .wpb-actions input[type="checkbox"] {
    position: relative;
    opacity: 1;
    width: 24px;
    height: 24px;
  }

  .wpb-action-marker {
    display: none;
  }

  .wpb-progress > span,
  .wpb-spot-dot {
    background: Highlight;
  }
}
`;
