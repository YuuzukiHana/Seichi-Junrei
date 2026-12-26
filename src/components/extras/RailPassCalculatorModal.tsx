import * as React from 'react';
import { createPortal } from 'react-dom';
import { REGION_META, REGION_ORDER } from '../../types/travel';
import type { DayPlan, RegionId, Season, TransportMode } from '../../types/travel';
import {
  RAIL_CORRIDOR_FARES,
  RAIL_FARE_AS_OF,
  RAIL_PASS_PRODUCTS,
  RAIL_SOURCES,
  buildRailTrip,
  calculatePassStrategies,
  getRailCorridorPrice,
  getRailPassPrice,
  isAdvanceFareAvailable,
  isRailTransport,
  scanRailItinerary,
} from '../../data/rail-passes';
import type {
  RailAddedLeg,
  RailCorridorFare,
  RailFarePeriod,
  RailItinerarySnapshot,
  RailLegEdit,
  RailLegPayment,
  RailPassInput,
  RailPassOptions,
  RailPassProduct,
  RailPassStrategy,
  RailStrategyId,
  RailTripLeg,
} from '../../data/rail-passes';

export interface RailPassCalculatorModalProps {
  open: boolean;
  season: Season;
  itineraryDays: DayPlan[];
  onClose: () => void;
}

type DetailTab = 'plan' | 'legs' | 'rules' | 'fares';

interface CalculatorSettings {
  period: RailFarePeriod;
  allowEarlyBird: boolean;
  advanceDays: number;
  switchToIncludedTrains: boolean;
  nationalAgency: boolean;
  hokkaidoAtStation: boolean;
}

type FeatureKey =
  | 'includeHokkaidoNorth'
  | 'includeKyushu'
  | 'includeShikoku'
  | 'includeFerry';

const MODE_LABELS: Record<TransportMode, string> = {
  shinkansen: '新干线',
  'limited-express': '特急',
  'local-rail': '普通铁路',
  'scenic-rail': '观光铁路',
  'sleeper-train': '卧铺',
  ferry: '渡轮',
  tram: '路面电车',
  bus: '巴士',
  taxi: '出租车',
  walk: '步行',
  ropeway: '缆车',
};

const STRATEGY_SHORT: Record<RailStrategyId, string> = {
  national: '全国 JR Pass',
  regional: '区域券组合',
  single: '全程原价',
  advance: '单买＋早鸟',
};

const FEATURES: readonly {
  key: FeatureKey;
  name: string;
  sub: string;
  parent: RegionId | null;
}[] = [
  { key: 'includeHokkaidoNorth', name: '道北・道东', sub: '宗谷、稚内和网走', parent: 'hokkaido' },
  { key: 'includeKyushu', name: '九州长崎', sub: '武雄温泉换乘海鸥号', parent: 'kyushu' },
  { key: 'includeShikoku', name: '四国爱媛', sub: '冈山往返松山', parent: 'chugoku-shikoku' },
  { key: 'includeFerry', name: '跨海渡轮', sub: '青函、直岛及北方离岛', parent: null },
];

const TAB_LABELS: readonly [DetailTab, string][] = [
  ['plan', '方案明细'],
  ['legs', '逐段复核'],
  ['rules', '用券避坑'],
  ['fares', '票价库'],
];

const YEN_FORMATTER = new Intl.NumberFormat('ja-JP', {
  maximumFractionDigits: 0,
});

function yen(value: number): string {
  return `¥${YEN_FORMATTER.format(Math.round(value))}`;
}

function percentage(amount: number, baseline: number): string {
  if (baseline <= 0) return '0%';
  return `${((amount / baseline) * 100).toFixed(1).replace(/\.0$/, '')}%`;
}

function bounded(value: number, min: number, max: number): number {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value))) : min;
}

function initialInput(): RailPassInput {
  return {
    activeRegions: [...REGION_ORDER],
    totalDays: 30,
    includeHokkaidoNorth: true,
    includeKyushu: true,
    includeShikoku: true,
    includeFerry: true,
  };
}

function initialSettings(): CalculatorSettings {
  return {
    period: 'current',
    allowEarlyBird: true,
    advanceDays: 21,
    switchToIncludedTrains: false,
    nationalAgency: false,
    hokkaidoAtStation: false,
  };
}

function inputFromSnapshot(snapshot: RailItinerarySnapshot): RailPassInput {
  return {
    activeRegions: [...snapshot.activeRegions],
    totalDays: snapshot.totalDays,
    includeHokkaidoNorth: snapshot.includeHokkaidoNorth,
    includeKyushu: snapshot.includeKyushu,
    includeShikoku: snapshot.includeShikoku,
    includeFerry: snapshot.includeFerry,
  };
}

function dayRange(start: number, end: number): string {
  return start === end ? `D${start}` : `D${start}–D${end}`;
}

function differenceText(strategy: RailPassStrategy): string {
  if (!strategy.applicable) return '无适用券';
  if (strategy.differenceJpy > 0) return `省 ${yen(strategy.differenceJpy)}`;
  if (strategy.differenceJpy < 0) return `多付 ${yen(-strategy.differenceJpy)}`;
  return strategy.id === 'single' ? '单买基准' : '与基准持平';
}

function periodDescription(period: RailFarePeriod): string {
  switch (period) {
    case 'current':
      return '采用核对日票价。标明截止日期的西日本早特仅适用于 2027 年 3 月底前的乘车。';
    case 'spring-2027':
      return '按 2027 年 4 至 6 月测算。移除已公布期限届满的西日本早特，津轻海峡渡轮采用新价。';
    case 'july-2027':
      return '启用 2027 年 7 月 1 日起购票的 Nozomi／Mizuho 已公布调价。尚未公布新价格的 EX 早特 21 不参与抵扣。';
  }
}

function SourceLink({
  url,
  children,
}: {
  url: string;
  children: React.ReactNode;
}) {
  return (
    <a className="rpc-link" href={url} target="_blank" rel="noopener noreferrer">
      {children}
      <span aria-hidden="true"> ↗</span>
    </a>
  );
}

function RailGlyph({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="6" y="3" width="20" height="22" rx="5" />
      <path d="M6 15h20M16 6v9M10 29l4-4m8 4-4-4M11 8h10" />
      <circle cx="11" cy="20" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="21" cy="20" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function TicketArtwork({ winter }: { winter: boolean }) {
  return (
    <svg
      className="rpc-art"
      viewBox="0 0 290 142"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="218" cy="43" r="24" fill={winter ? '#ccefff' : '#ffdb94'} opacity=".78" />
      <path
        d="M0 115 53 76l22 12 42-46 24 24 36-35 57 53 24-9 32 33v34H0Z"
        fill="#f1ffff"
        opacity=".1"
      />
      <path
        d="m73 89 44-47 24 24 36-35 57 53"
        stroke="#e5ffff"
        strokeWidth="1.2"
        opacity=".6"
      />
      <path
        d="m160 48 17-17 19 18-12-4-6 7-8-9-10 5ZM104 56l13-14 14 15-8-2-5 5-6-7-8 3Z"
        fill="#efffff"
        opacity=".72"
      />
      <path d="M0 124h290M0 131h290" stroke="#ddffff" strokeWidth="1.4" opacity=".55" />
      <path
        d="M17 81h150c22 0 40 5 57 16l32 19c4 3 3 6-3 6H17Z"
        fill="#efffff"
        fillOpacity=".92"
      />
      <path d="M17 110h220l11 6H17Z" fill={winter ? '#55b7e7' : '#22a88a'} />
      <path d="M157 86h15c17 0 33 4 45 12h-57Z" fill="#193c54" />
      <path
        d="M29 90h19v11H29zm27 0h19v11H56zm27 0h19v11H83zm27 0h19v11h-19z"
        fill="#193c54"
        opacity=".9"
      />
      <path d="M139 86v25M24 86v25" stroke="#377084" strokeWidth="1.5" opacity=".65" />
      <path
        d="M0 94h19M3 102h13M130 72h52"
        stroke="#d6ffff"
        strokeWidth="1.5"
        opacity=".65"
      />
      {winter && (
        <g fill="#e5f8ff" opacity=".72">
          <circle cx="66" cy="37" r="2" />
          <circle cx="99" cy="22" r="1.6" />
          <circle cx="142" cy="18" r="2.3" />
          <circle cx="255" cy="63" r="2" />
          <circle cx="264" cy="19" r="1.6" />
        </g>
      )}
    </svg>
  );
}

function Toggle({
  checked,
  onChange,
  title,
  description,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  title: string;
  description: string;
}) {
  return (
    <label className="rpc-toggle">
      <span className="rpc-toggle-copy">
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.currentTarget.checked)}
        aria-label={title}
      />
      <span className="rpc-toggle-track" aria-hidden="true" />
    </label>
  );
}

function NumberEditor({
  value,
  min,
  max,
  label,
  onCommit,
  disabled = false,
}: {
  value: number;
  min: number;
  max: number;
  label: string;
  onCommit: (value: number) => void;
  disabled?: boolean;
}) {
  const [draft, setDraft] = React.useState(String(value));
  const focused = React.useRef(false);

  React.useEffect(() => {
    if (!focused.current) setDraft(String(value));
  }, [value]);

  function commit(): void {
    const numberValue = draft.trim() === '' ? value : Number(draft);
    const next = bounded(numberValue, min, max);
    setDraft(String(next));
    if (next !== value) onCommit(next);
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      className="rpc-number"
      aria-label={label}
      disabled={disabled}
      value={draft}
      onFocus={(event) => {
        focused.current = true;
        event.currentTarget.select();
      }}
      onChange={(event) => {
        const text = event.currentTarget.value.replace(/[^\d]/g, '').slice(0, 10);
        setDraft(text);
        if (text !== '') {
          const parsed = Number(text);
          if (parsed >= min && parsed <= max) onCommit(parsed);
        }
      }}
      onBlur={() => {
        focused.current = false;
        commit();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
    />
  );
}

function ComparisonChart({
  strategies,
  selected,
  onSelect,
}: {
  strategies: readonly RailPassStrategy[];
  selected: RailStrategyId;
  onSelect: (id: RailStrategyId) => void;
}) {
  const ceiling = Math.max(1, ...strategies.map((item) => item.totalCostJpy));
  return (
    <figure className="rpc-comparison">
      <figcaption className="rpc-section-head">
        <div>
          <h3>全程票价比较</h3>
          <p>按总价排序，选择横条查看费用明细</p>
        </div>
        <span className="rpc-tiny-label">JPY / 人</span>
      </figcaption>

      <div className="rpc-legend">
        <span><i className="rpc-dot rpc-dot-pass" />周游券</span>
        <span><i className="rpc-dot rpc-dot-cash" />单买及自付</span>
        <span><i className="rpc-dot rpc-dot-extra" />专用加价券</span>
      </div>

      <div className="rpc-bars">
        {strategies.map((strategy, index) => {
          const pass = (strategy.passCostJpy / ceiling) * 100;
          const cash = (strategy.uncoveredJpy / ceiling) * 100;
          const extra = (strategy.surchargeJpy / ceiling) * 100;
          return (
            <button
              key={strategy.id}
              type="button"
              className={`rpc-bar-row${selected === strategy.id ? ' is-selected' : ''}`}
              aria-pressed={selected === strategy.id}
              onClick={() => onSelect(strategy.id)}
              aria-label={`${strategy.name}，总计 ${yen(strategy.totalCostJpy)}，${differenceText(strategy)}`}
            >
              <span className="rpc-bar-top">
                <span className="rpc-bar-title">
                  <span className={`rpc-rank${strategy.recommended ? ' is-first' : ''}`}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <strong>{STRATEGY_SHORT[strategy.id]}</strong>
                </span>
                <strong className="rpc-bar-value">{yen(strategy.totalCostJpy)}</strong>
              </span>
              <svg
                className="rpc-bar-svg"
                width="100%"
                height="13"
                role="img"
                aria-label={`周游券 ${yen(strategy.passCostJpy)}，其他车船费 ${yen(strategy.uncoveredJpy)}，专用加价 ${yen(strategy.surchargeJpy)}`}
              >
                <rect x="0" y="0" width="100%" height="13" rx="5" className="rpc-bar-track" />
                <rect
                  x="0"
                  y="0"
                  width={`${pass}%`}
                  height="13"
                  className="rpc-bar-pass"
                  style={{ width: `${pass}%` }}
                />
                <rect
                  x={`${pass}%`}
                  y="0"
                  width={`${cash}%`}
                  height="13"
                  className="rpc-bar-cash"
                  style={{ width: `${cash}%` }}
                />
                <rect
                  x={`${pass + cash}%`}
                  y="0"
                  width={`${extra}%`}
                  height="13"
                  className="rpc-bar-extra"
                  style={{ width: `${extra}%` }}
                />
              </svg>
              <span className="rpc-bar-bottom">
                <span>{strategy.purchases.length ? `${strategy.purchases.length} 张券` : strategy.id === 'advance' ? '按可用配额' : '无购券成本'}</span>
                <span className={strategy.differenceJpy > 0 ? 'rpc-positive' : strategy.differenceJpy < 0 ? 'rpc-negative' : ''}>
                  {differenceText(strategy)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="rpc-axis" aria-hidden="true">
        <span>¥0</span>
        <span>{yen(ceiling / 2)}</span>
        <span>{yen(ceiling)}</span>
      </div>
    </figure>
  );
}

function StrategyDetails({
  strategy,
  totalDays,
  onReview,
}: {
  strategy: RailPassStrategy;
  totalDays: number;
  onReview: () => void;
}) {
  const paidItems = strategy.items.filter((item) => item.paidJpy > 0);
  const ferryTotal = strategy.items.reduce(
    (sum, item) => sum + (item.leg.mode === 'ferry' ? item.paidJpy : 0),
    0,
  );

  return (
    <div className="rpc-stack">
      <div className="rpc-section-head">
        <div>
          <h3>{strategy.name}</h3>
          <p>{strategy.applicable ? differenceText(strategy) : '当前区间没有可抵扣的适用券'}</p>
        </div>
        <strong className="rpc-detail-total">{yen(strategy.totalCostJpy)}</strong>
      </div>

      <dl className="rpc-cost-grid">
        <div><dt>周游券购入</dt><dd>{yen(strategy.passCostJpy)}</dd></div>
        <div><dt>单买及自付</dt><dd>{yen(strategy.uncoveredJpy)}</dd></div>
        <div><dt>专用加价券</dt><dd>{yen(strategy.surchargeJpy)}</dd></div>
        <div><dt>其中渡轮自付</dt><dd>{yen(ferryTotal)}</dd></div>
        <div><dt>已计早鸟优惠</dt><dd className="rpc-positive">{yen(strategy.advanceSavingsJpy)}</dd></div>
        <div><dt>平均每天</dt><dd>{yen(strategy.totalCostJpy / totalDays)}</dd></div>
      </dl>

      {strategy.purchases.length > 0 && (
        <div className="rpc-stack">
          <h4>建议启用日期</h4>
          {strategy.purchases.map((purchase) => {
            const unused = Math.max(0, purchase.endDay - totalDays);
            const route = strategy.items
              .filter((item) => item.passPurchaseId === purchase.id)
              .map((item) => `${item.leg.from}→${item.leg.to}`);
            return (
              <article className="rpc-ticket" key={purchase.id}>
                <div className="rpc-ticket-top">
                  <span className="rpc-validity">{dayRange(purchase.startDay, purchase.endDay)}</span>
                  <strong>{yen(purchase.priceJpy)}</strong>
                </div>
                <h4>{purchase.product.name}</h4>
                <p>{route.join(' · ')}</p>
                <div className="rpc-ticket-foot">
                  <span>抵扣 {purchase.rideCount} 段</span>
                  {purchase.product.reservationLimit !== null && (
                    <span>指定席 {purchase.reservedSeatCount}/{purchase.product.reservationLimit}</span>
                  )}
                  <span className={purchase.savedJpy >= 0 ? 'rpc-positive' : 'rpc-negative'}>
                    {purchase.savedJpy >= 0
                      ? `比可用单买价省 ${yen(purchase.savedJpy)}`
                      : `比可用单买价贵 ${yen(-purchase.savedJpy)}`}
                  </span>
                </div>
                {unused > 0 && <p>有效期超出行程 {unused} 天，已按完整券价计入。</p>}
                <SourceLink url={purchase.product.sourceUrl}>{purchase.product.purchaseMethod}</SourceLink>
              </article>
            );
          })}
        </div>
      )}

      {strategy.id === 'advance' && strategy.advanceSavingsJpy === 0 && (
        <div className="rpc-note">
          当前交通段没有符合提前天数、票价时期及列车条件的已登记早鸟票。
        </div>
      )}

      {strategy.cons.length > 0 && (
        <ul className="rpc-notes">
          {strategy.cons.map((note) => <li key={note}>{note}</li>)}
        </ul>
      )}

      <details className="rpc-disclosure">
        <summary>单买、补票和加价明细 · {paidItems.length} 段</summary>
        <div className="rpc-payment-list">
          {paidItems.length === 0 && <p>全部选中交通已由周游券抵扣。</p>}
          {paidItems.map((item) => (
            <div key={item.leg.id} className="rpc-payment">
              <div>
                <strong>D{item.leg.day} · {item.leg.from} → {item.leg.to}</strong>
                <small>{item.explanation}</small>
              </div>
              <strong>{yen(item.paidJpy)}</strong>
            </div>
          ))}
        </div>
      </details>

      <button className="rpc-outline rpc-full" type="button" onClick={onReview}>
        逐段核对乘车日、金额和适用券
      </button>
    </div>
  );
}

function ProductTable({
  options,
  selectedFamilies,
}: {
  options: RailPassOptions;
  selectedFamilies: ReadonlySet<string>;
}) {
  return (
    <div className="rpc-stack">
      <div className="rpc-section-head">
        <div>
          <h3>周游券适用范围</h3>
          <p>{RAIL_PASS_PRODUCTS.length} 种成人票，均按连续自然日计算</p>
        </div>
      </div>

      <div className="rpc-warning">
        <strong>Nozomi／Mizuho 乘车规则</strong>
        <p>
          全国 JR Pass 持有人每次乘坐前需另购专用利用券。东京至京都或新大阪
          {' '}{yen(4960)}，东京至广岛 {yen(6500)}，东京至博多 {yen(8140)}，
          新大阪至博多 {yen(4960)}。
        </p>
        <p>
          专用利用券须搭配有效全国券。符合范围的 JR 西日本区域券可按本券规则使用山阳新干线，
          无需另买全国券专用利用券。
        </p>
        <div className="rpc-link-row">
          <SourceLink url={RAIL_SOURCES.premium}>使用条件</SourceLink>
          <SourceLink url={RAIL_SOURCES.premiumTable}>全部加价区间</SourceLink>
          <SourceLink url={RAIL_SOURCES.revision2027}>2027 年调价公告</SourceLink>
        </div>
      </div>

      <table className="rpc-table">
        <caption className="rpc-visually-hidden">各周游券的价格、适用线路和不覆盖项目</caption>
        <colgroup>
          <col style={{ width: '31%' }} />
          <col style={{ width: '30%' }} />
          <col style={{ width: '39%' }} />
        </colgroup>
        <thead>
          <tr><th>券种及成人价</th><th>适用区间</th><th>不覆盖及限制</th></tr>
        </thead>
        <tbody>
          {RAIL_PASS_PRODUCTS.map((product: RailPassProduct) => (
            <tr
              key={product.id}
              className={selectedFamilies.has(product.id) ? 'rpc-current-product' : ''}
            >
              <th scope="row">
                <SourceLink url={product.sourceUrl}>{product.name}</SourceLink>
                <strong className="rpc-table-price">{yen(getRailPassPrice(product, options))}</strong>
                <small>{product.validDays} 个连续自然日</small>
                {product.alternatePriceJpy !== null && (
                  <small>{product.alternateChannel} {yen(product.alternatePriceJpy)}</small>
                )}
                {selectedFamilies.has(product.id) && <span className="rpc-in-use">当前方案</span>}
              </th>
              <td data-label="适用区间">{product.coverage}</td>
              <td data-label="不覆盖及限制">
                <ul>
                  {product.exclusions.map((text) => <li key={text}>{text}</li>)}
                </ul>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="rpc-note">
        <strong>购票前再核对</strong>
        <p>
          全国券及多数区域券要求符合相应外国旅客资格。北海道券另有护照条件。
          持券不代表自动获得指定席，全车指定席列车应提前预约。
        </p>
        <p>
          全国券官网维持原价的结束日期尚未公布。九州官网自 2026-12-04 起暂停新购，
          官网优惠价仅用于展示渠道差异。
        </p>
        <div className="rpc-link-row">
          <SourceLink url={RAIL_SOURCES.nationalRevision}>全国券价格公告</SourceLink>
          <SourceLink url={RAIL_SOURCES.kyushuNotice}>九州新购公告</SourceLink>
          <SourceLink url={RAIL_SOURCES.kyushuFaq}>指定席规则</SourceLink>
          <SourceLink url={RAIL_SOURCES.shikokuTerms}>四国券条款</SourceLink>
          <SourceLink url={RAIL_SOURCES.nationalValidity}>全国券适用线路</SourceLink>
        </div>
      </div>
    </div>
  );
}

function FareLibrary({
  options,
  totalDays,
  onAdd,
}: {
  options: RailPassOptions;
  totalDays: number;
  onAdd: (fare: RailCorridorFare, day: number, reverse: boolean) => void;
}) {
  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState<'all' | 'rail' | 'ferry'>('all');
  const [day, setDay] = React.useState(1);
  const [message, setMessage] = React.useState('');
  const effectiveDay = bounded(day, 1, totalDays);
  const filtered = RAIL_CORRIDOR_FARES.filter((fare) => {
    if (category === 'rail' && fare.mode === 'ferry') return false;
    if (category === 'ferry' && fare.mode !== 'ferry') return false;
    const search = `${fare.from} ${fare.to} ${fare.lineName} ${fare.note} ${fare.id}`.toLowerCase();
    return search.includes(query.trim().toLowerCase());
  });

  return (
    <div className="rpc-stack">
      <div className="rpc-section-head">
        <div>
          <h3>单程票价库</h3>
          <p>成人单程参考价 · {filtered.length} 条线路</p>
        </div>
      </div>
      <div className="rpc-library-controls">
        <label className="rpc-field">
          <span>搜索车站或线路</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        </label>
        <label className="rpc-field">
          <span>交通类型</span>
          <select
            value={category}
            onChange={(event) => setCategory(event.currentTarget.value as 'all' | 'rail' | 'ferry')}
          >
            <option value="all">全部</option>
            <option value="rail">铁路</option>
            <option value="ferry">渡轮</option>
          </select>
        </label>
        <label className="rpc-field">
          <span>追加日期</span>
          <select value={effectiveDay} onChange={(event) => setDay(Number(event.currentTarget.value))}>
            {Array.from({ length: totalDays }, (_, i) => (
              <option key={i + 1} value={i + 1}>D{i + 1}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="rpc-help">追加的独立交通段始终计入，可在逐段复核中移除。请避免与已有联程票重复。</p>
      <div aria-live="polite" className="rpc-positive rpc-small">{message}</div>
      {filtered.length === 0 && <p className="rpc-empty">没有匹配线路，请更换车站名或交通类型。</p>}
      {filtered.map((fare) => {
        const price = getRailCorridorPrice(fare, options);
        const offer = fare.advance;
        const available = offer && isAdvanceFareAvailable(offer, options.period ?? 'current');
        return (
          <article className="rpc-fare-card" key={fare.id}>
            <div className="rpc-fare-top">
              <div>
                <strong>{fare.from} {fare.oneWayOnly ? '→' : '↔'} {fare.to}</strong>
                <small>{fare.lineName}</small>
              </div>
              <strong className="rpc-detail-total">{yen(price)}</strong>
            </div>
            <p>{fare.note}</p>
            <div className="rpc-link-row">
              <SourceLink url={fare.sourceUrl}>票价来源</SourceLink>
              {fare.premiumJpy !== undefined && (
                <SourceLink url={RAIL_SOURCES.premiumTable}>
                  乘 Nozomi／Mizuho 加 {yen(fare.premiumJpy)}
                </SourceLink>
              )}
              {offer && (
                <SourceLink url={offer.sourceUrl}>
                  {offer.name} {yen(offer.priceJpy)}
                  {available ? ` · 提前 ${offer.daysBefore} 日` : ' · 当前时期不计'}
                </SourceLink>
              )}
            </div>
            {offer && <p className="rpc-help">{offer.note}</p>}
            <div className="rpc-fare-actions">
              <button
                type="button"
                className="rpc-outline"
                onClick={() => {
                  onAdd(fare, effectiveDay, false);
                  setMessage(`已追加 D${effectiveDay} ${fare.from} → ${fare.to}`);
                }}
              >
                ＋ {fare.from} → {fare.to}
              </button>
              {!fare.oneWayOnly && (
                <button
                  type="button"
                  className="rpc-outline"
                  onClick={() => {
                    onAdd(fare, effectiveDay, true);
                    setMessage(`已追加 D${effectiveDay} ${fare.to} → ${fare.from}`);
                  }}
                >
                  ＋ {fare.to} → {fare.from}
                </button>
              )}
            </div>
          </article>
        );
      })}
      <div className="rpc-note">
        <strong>票价口径与核对入口</strong>
        <p>
          新干线和特急以通常期指定席为主，繁忙期、最繁忙期、特别车厢及大型行李等费用另查。
          金泽至越后汤泽经直江津的路线使用分段车票，实际联运票价可能有差异。
        </p>
        <div className="rpc-link-row">
          <SourceLink url={RAIL_SOURCES.hakutaka}>北陆新干线</SourceLink>
          <SourceLink url={RAIL_SOURCES.hokuhoku}>北越急行</SourceLink>
          <SourceLink url={RAIL_SOURCES.tokimeki}>越后心跳铁道</SourceLink>
          <SourceLink url={RAIL_SOURCES.ex21}>EX 早特 21 条件</SourceLink>
          <SourceLink url={RAIL_SOURCES.exRevision}>EX 调价公告</SourceLink>
          <SourceLink url={RAIL_SOURCES.hokkaidoTerms}>北海道早鸟规则</SourceLink>
          <SourceLink url={RAIL_SOURCES.eastDiscountNotice}>东日本优惠变动</SourceLink>
          <SourceLink url={RAIL_SOURCES.shikoku2027}>四国 2027 时刻表变更</SourceLink>
        </div>
      </div>
    </div>
  );
}

function LegEditor({
  item,
  totalDays,
  edit,
  calibrated,
  onEdit,
  onRemove,
}: {
  item: RailLegPayment;
  totalDays: number;
  edit: RailLegEdit | undefined;
  calibrated: boolean;
  onEdit: (patch: RailLegEdit) => void;
  onRemove: () => void;
}) {
  const { leg } = item;
  return (
    <article className="rpc-leg">
      <div className="rpc-leg-title">
        <span className="rpc-day">D{leg.day}</span>
        <div className="rpc-leg-caption">
          <strong>{leg.from} → {leg.to}</strong>
          <small>{leg.lineName || MODE_LABELS[leg.mode]}</small>
        </div>
        <span className="rpc-source-tag">
          {leg.source === 'itinerary' ? '导入' : leg.source === 'added' ? '追加' : leg.source === 'estimate' ? '估算' : '总额'}
        </span>
      </div>

      <div className="rpc-leg-fields">
        <label className="rpc-field">
          <span>乘车日期</span>
          <select
            aria-label={`${leg.from}至${leg.to}乘车日期`}
            value={leg.day}
            onChange={(event) => onEdit({ day: Number(event.currentTarget.value) })}
          >
            {Array.from({ length: totalDays }, (_, i) => (
              <option key={i + 1} value={i + 1}>D{i + 1}</option>
            ))}
          </select>
        </label>
        <label className="rpc-field">
          <span>单买日元</span>
          <NumberEditor
            min={0}
            max={1000000000}
            value={leg.costJpy}
            disabled={calibrated}
            label={`${leg.from}至${leg.to}单买日元金额`}
            onCommit={(value) => onEdit({ costJpy: value })}
          />
        </label>
        <div className="rpc-field rpc-paid-field">
          <span>方案自付</span>
          <strong>{yen(item.paidJpy)}</strong>
        </div>
      </div>

      <div className="rpc-leg-result">
        {item.passName && <span className="rpc-pass-chip">{item.passName}</span>}
        <span>{item.explanation}</span>
        {item.surchargeJpy > 0 && <span className="rpc-negative">专用加价 {yen(item.surchargeJpy)}</span>}
        {item.advanceSavingJpy > 0 && <span className="rpc-positive">优惠 {yen(item.advanceSavingJpy)}</span>}
      </div>

      {leg.source === 'itinerary' && !leg.corridor && isRailTransport(leg.mode) && (
        <p className="rpc-help">
          {leg.passCovered
            ? '没有匹配完整票价。全国券按行程的可覆盖标记判断，区域券仅在已知线路范围内试算。'
            : '本段按自付保留。卧铺和混合交通可先移除此段，再从票价库按区间追加。'}
        </p>
      )}
      {leg.source === 'itinerary' && leg.costJpy !== leg.originalCostJpy && (
        <p className="rpc-help">原行程金额 {yen(leg.originalCostJpy)}</p>
      )}

      <div className="rpc-leg-actions">
        {leg.corridor && <SourceLink url={leg.corridor.sourceUrl}>参考票价</SourceLink>}
        {leg.corridor?.advance && (
          <label className="rpc-inline-check">
            <input
              type="checkbox"
              checked={!edit?.disableAdvance}
              onChange={(event) => onEdit({ disableAdvance: !event.currentTarget.checked })}
            />
            允许本段早鸟
          </label>
        )}
        <button type="button" className="rpc-text-button rpc-remove" onClick={onRemove}>
          移除此段
        </button>
      </div>
    </article>
  );
}

function LegReview({
  strategy,
  allLegs,
  totalDays,
  edits,
  calibrated,
  onEdit,
  onRemove,
  onRestore,
  onClear,
  onLibrary,
}: {
  strategy: RailPassStrategy;
  allLegs: readonly RailTripLeg[];
  totalDays: number;
  edits: Readonly<Record<string, RailLegEdit>>;
  calibrated: boolean;
  onEdit: (id: string, patch: RailLegEdit) => void;
  onRemove: (leg: RailTripLeg) => void;
  onRestore: (id: string) => void;
  onClear: () => void;
  onLibrary: () => void;
}) {
  const [scope, setScope] = React.useState<'all' | 'paid' | 'unknown' | 'ferry'>('all');
  const [query, setQuery] = React.useState('');
  const excluded = allLegs.filter((leg) => edits[leg.id]?.excluded);
  const visible = strategy.items.filter((item) => {
    if (scope === 'paid' && item.paidJpy <= 0) return false;
    if (scope === 'unknown' && (item.leg.corridor || !isRailTransport(item.leg.mode))) return false;
    if (scope === 'ferry' && item.leg.mode !== 'ferry') return false;
    const text = `${item.leg.from} ${item.leg.to} ${item.leg.lineName} D${item.leg.day}`;
    return text.toLowerCase().includes(query.trim().toLowerCase());
  });

  return (
    <div className="rpc-stack">
      <div className="rpc-section-head">
        <div>
          <h3>逐段复核</h3>
          <p>当前查看 {strategy.name} · {strategy.items.length} 段</p>
        </div>
        <button type="button" className="rpc-outline" onClick={onLibrary}>＋ 添加线路</button>
      </div>

      <div className="rpc-review-controls">
        <label className="rpc-field">
          <span>车站、线路或日期</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
        </label>
        <label className="rpc-field">
          <span>筛选</span>
          <select value={scope} onChange={(event) => setScope(event.currentTarget.value as typeof scope)}>
            <option value="all">全部交通</option>
            <option value="paid">仍需自付</option>
            <option value="unknown">未匹配铁路</option>
            <option value="ferry">渡轮</option>
          </select>
        </label>
      </div>

      {calibrated && (
        <p className="rpc-note">已启用全程总额校准。清除自定义总额后可编辑单段价格。</p>
      )}

      {Object.keys(edits).length > 0 && (
        <button className="rpc-text-button rpc-align-start" type="button" onClick={onClear}>
          恢复本次计算的原始日期和段价
        </button>
      )}

      {excluded.length > 0 && (
        <details className="rpc-disclosure">
          <summary>已移除 {excluded.length} 段，展开恢复</summary>
          <div className="rpc-payment-list">
            {excluded.map((leg) => (
              <div className="rpc-payment" key={leg.id}>
                <span>D{leg.day} · {leg.from} → {leg.to}</span>
                <button type="button" className="rpc-text-button" onClick={() => onRestore(leg.id)}>
                  恢复
                </button>
              </div>
            ))}
          </div>
        </details>
      )}

      {visible.length === 0 && <p className="rpc-empty">当前筛选条件下没有交通段。</p>}

      {visible.map((item) => (
        <LegEditor
          key={item.leg.id}
          item={item}
          totalDays={totalDays}
          edit={edits[item.leg.id]}
          calibrated={calibrated}
          onEdit={(patch) => onEdit(item.leg.id, patch)}
          onRemove={() => onRemove(item.leg)}
        />
      ))}
    </div>
  );
}

function CalculatorPanel({
  season,
  itineraryDays,
  onClose,
}: Omit<RailPassCalculatorModalProps, 'open'>) {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const detailRef = React.useRef<HTMLDivElement>(null);
  const counter = React.useRef(0);
  const titleId = React.useId();
  const descriptionId = React.useId();
  const [input, setInput] = React.useState<RailPassInput>(initialInput);
  const [settings, setSettings] = React.useState<CalculatorSettings>(initialSettings);
  const [snapshot, setSnapshot] = React.useState<RailItinerarySnapshot | null>(null);
  const [edits, setEdits] = React.useState<Record<string, RailLegEdit>>({});
  const [additions, setAdditions] = React.useState<RailAddedLeg[]>([]);
  const [customTotal, setCustomTotal] = React.useState('');
  const [tab, setTab] = React.useState<DetailTab>('plan');
  const [selectedId, setSelectedId] = React.useState<RailStrategyId | null>(null);
  const [status, setStatus] = React.useState('');
  const [showAllSettings, setShowAllSettings] = React.useState(false);

  const seasonDays = React.useMemo(() => {
    const matching = itineraryDays.filter((day) => day.season === season);
    return matching.length > 0 ? matching : itineraryDays;
  }, [itineraryDays, season]);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const previous = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
      dialog.setAttribute('data-fallback', 'true');
    }
    closeRef.current?.focus({ preventScroll: true });

    return () => {
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
      document.body.style.overflow = oldOverflow;
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  const customAmount = customTotal === ''
    ? undefined
    : bounded(Number(customTotal), 0, 1000000000);

  const actualInput = React.useMemo<RailPassInput>(() => ({
    ...input,
    ...(customAmount === undefined ? {} : { customSingleFareJpy: customAmount }),
  }), [input, customAmount]);

  const options = React.useMemo<RailPassOptions>(() => ({
    season,
    imported: snapshot,
    edits,
    additions,
    ...settings,
  }), [season, snapshot, edits, additions, settings]);

  const strategies = React.useMemo(
    () => calculatePassStrategies(actualInput, options),
    [actualInput, options],
  );

  const winner = strategies.find((strategy) => strategy.recommended) ?? strategies[0]!;
  const selected = strategies.find((strategy) => strategy.id === selectedId) ?? winner;
  const baseline = strategies.find((strategy) => strategy.id === 'single')!;
  const runnerUp = strategies.find((strategy) =>
    strategy.applicable && strategy.id !== winner.id,
  );
  const currentProducts = React.useMemo(
    () => new Set(selected.purchases.map((purchase) => purchase.product.id)),
    [selected],
  );

  const unfilteredLegs = React.useMemo(
    () => buildRailTrip(input, { ...options, edits: {} }),
    [input, options],
  );
  const totals = React.useMemo(() => {
    let rail = 0;
    let ferry = 0;
    let other = 0;
    let unmatched = 0;
    let estimated = 0;
    const longDistance = new Map<number, number>();
    for (const { leg } of baseline.items) {
      if (isRailTransport(leg.mode)) rail += leg.costJpy;
      else if (leg.mode === 'ferry') ferry += leg.costJpy;
      else other += leg.costJpy;
      if (!leg.corridor && isRailTransport(leg.mode) && leg.costJpy > 0) unmatched += 1;
      if (leg.source === 'estimate') estimated += 1;
      if (leg.mode === 'shinkansen' || leg.mode === 'limited-express' || leg.mode === 'ferry') {
        longDistance.set(leg.day, (longDistance.get(leg.day) ?? 0) + 1);
      }
    }
    return {
      rail,
      ferry,
      other,
      unmatched,
      estimated,
      compressed: Array.from(longDistance.values()).some((count) => count >= 4),
    };
  }, [baseline]);

  function refreshSelection(): void {
    setSelectedId(null);
    setStatus('');
  }

  function importCurrent(): void {
    const matching = itineraryDays.filter((day) => day.season === season);
    const current = matching.length > 0 ? matching : itineraryDays;
    if (!current.length) return;
    const next = scanRailItinerary(current);
    setSnapshot(next);
    setInput(inputFromSnapshot(next));
    setEdits({});
    setAdditions([]);
    setCustomTotal('');
    setSelectedId(null);
    setTab('plan');
    setStatus(`已导入 ${next.sourceDays} 天、${next.legs.length} 段交通，原始合计 ${yen(next.transportTotalJpy)}`);
  }

  function reset(): void {
    setSnapshot(null);
    setInput(initialInput());
    setSettings(initialSettings());
    setEdits({});
    setAdditions([]);
    setCustomTotal('');
    setSelectedId(null);
    setTab('plan');
    setStatus('已恢复七区 30 天线路估算。');
  }

  function toggleRegion(region: RegionId): void {
    refreshSelection();
    setInput((previous) => {
      const active = new Set(previous.activeRegions);
      if (active.has(region)) active.delete(region);
      else active.add(region);
      return {
        ...previous,
        activeRegions: REGION_ORDER.filter((id) => active.has(id)),
        includeHokkaidoNorth: active.has('hokkaido') && previous.includeHokkaidoNorth,
        includeKyushu: active.has('kyushu') && previous.includeKyushu,
        includeShikoku: active.has('chugoku-shikoku') && previous.includeShikoku,
      };
    });
  }

  function setFeature(key: FeatureKey, checked: boolean): void {
    refreshSelection();
    setInput((previous) => {
      const feature = FEATURES.find((entry) => entry.key === key);
      const active = new Set(previous.activeRegions);
      if (checked && feature?.parent) active.add(feature.parent);
      return {
        ...previous,
        activeRegions: REGION_ORDER.filter((id) => active.has(id)),
        [key]: checked,
      };
    });
  }

  function setDays(value: number): void {
    const days = bounded(value, 7, 35);
    const oldDays = input.totalDays;
    refreshSelection();
    setInput((previous) => ({ ...previous, totalDays: days }));
    if (days === oldDays) return;
    const adapt = (day: number): number =>
      bounded(1 + ((day - 1) * (days - 1)) / Math.max(1, oldDays - 1), 1, days);
    setEdits((previous) => {
      const next: Record<string, RailLegEdit> = {};
      for (const [id, edit] of Object.entries(previous)) {
        next[id] = edit.day === undefined ? edit : { ...edit, day: adapt(edit.day) };
      }
      return next;
    });
    setAdditions((previous) => previous.map((extra) => ({ ...extra, day: adapt(extra.day) })));
  }

  function setSetting<K extends keyof CalculatorSettings>(key: K, value: CalculatorSettings[K]): void {
    refreshSelection();
    setSettings((previous) => ({ ...previous, [key]: value }));
  }

  function editLeg(id: string, patch: RailLegEdit): void {
    setStatus('');
    setEdits((previous) => ({
      ...previous,
      [id]: { ...previous[id], ...patch },
    }));
  }

  function removeLeg(leg: RailTripLeg): void {
    if (leg.source === 'added') {
      setAdditions((previous) => previous.filter((item) => item.id !== leg.id));
      setEdits((previous) => {
        const next = { ...previous };
        delete next[leg.id];
        return next;
      });
    } else if (leg.source === 'unallocated') {
      setCustomTotal('');
    } else {
      editLeg(leg.id, { excluded: true });
    }
  }

  function addLeg(fare: RailCorridorFare, day: number, reverse: boolean): void {
    counter.current += 1;
    const id = `added-${counter.current}`;
    setAdditions((previous) => [
      ...previous,
      { id, corridorId: fare.id, day, reverse },
    ]);
    setStatus('');
    setSelectedId(null);
  }

  function showTab(next: DetailTab): void {
    setTab(next);
    if (detailRef.current && typeof detailRef.current.scrollIntoView === 'function') {
      detailRef.current.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }
  }

  function handleKeys(event: React.KeyboardEvent<HTMLDialogElement>): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const elements = Array.from(dialog.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex="0"]',
    )).filter((element) => element.getClientRects().length > 0 && element.tabIndex >= 0);
    const first = elements[0];
    const last = elements[elements.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const noCharges = baseline.totalCostJpy === 0;
  const currentDayCount = seasonDays.length;
  const sliderFill = `${((input.totalDays - 7) / 28) * 100}%`;

  return (
    <dialog
      ref={dialogRef}
      className={`rpc-modal rpc-${season}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={handleKeys}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom
        ) {
          onClose();
        }
      }}
    >
      <style>{CALCULATOR_STYLES}</style>
      <div className="rpc-shell">
        <header className="rpc-header">
          <div className="rpc-heading">
            <span className="rpc-logo"><RailGlyph size={27} /></span>
            <div>
              <div className="rpc-eyebrow">JAPAN RAIL · {season === 'winter' ? 'WINTER' : 'SUMMER'}</div>
              <h2 id={titleId}>铁路周游券精算</h2>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="rpc-close"
            aria-label="关闭铁路周游券精算"
            onClick={onClose}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <div className="rpc-scroll">
          <div className="rpc-body">
            <section className="rpc-import">
              <div className="rpc-import-text">
                <strong>{snapshot ? '已连接行程快照' : '直接读取你编辑过的行程'}</strong>
                <p id={descriptionId}>
                  {snapshot
                    ? `${snapshot.sourceDays} 天 · ${snapshot.legs.length} 段 · 原交通费 ${yen(snapshot.transportTotalJpy)}`
                    : '逐日读取交通段和票价，住宿、餐饮及行李寄送不计入。'}
                </p>
              </div>
              <button
                type="button"
                className="rpc-primary rpc-import-button"
                disabled={currentDayCount === 0}
                onClick={importCurrent}
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>
                  {currentDayCount > 0
                    ? `直接按当前编辑后的 ${currentDayCount} 天行程自动导入计算`
                    : '当前没有可导入的行程'}
                </span>
              </button>
            </section>

            {status && <div role="status" className="rpc-status">{status}</div>}

            {snapshot && (snapshot.invalidFareCount > 0 || snapshot.adjustedDayCount > 0) && (
              <div className="rpc-warning">
                {snapshot.invalidFareCount > 0 && <p>{snapshot.invalidFareCount} 段金额无效，已按 0 日元录入，请逐段检查。</p>}
                {snapshot.adjustedDayCount > 0 && <p>{snapshot.adjustedDayCount} 个日期已适配 7 至 35 天的计算范围。</p>}
              </div>
            )}

            <div className="rpc-grid">
              <aside className="rpc-controls rpc-card">
                <div className="rpc-controls-top">
                  <h3>行程条件</h3>
                  <button type="button" className="rpc-text-button" onClick={reset}>重置</button>
                </div>
                <div className="rpc-control-group">
                  <div className="rpc-row">
                    <label htmlFor={`${titleId}-days`} className="rpc-bold">总行程天数</label>
                    <strong className="rpc-day-count">{input.totalDays} 天</strong>
                  </div>
                  <input
                    id={`${titleId}-days`}
                    className="rpc-range"
                    type="range"
                    min={7}
                    max={35}
                    step={1}
                    value={input.totalDays}
                    aria-valuetext={`${input.totalDays} 天`}
                    style={{
                      background: `linear-gradient(to right, var(--rpc-accent) 0%, var(--rpc-accent) ${sliderFill}, var(--rpc-line) ${sliderFill}, var(--rpc-line) 100%)`,
                    }}
                    onChange={(event) => setDays(Number(event.currentTarget.value))}
                  />
                  <div className="rpc-range-labels"><span>7 天</span><span>21 天</span><span>35 天</span></div>
                  <div className="rpc-day-buttons">
                    {[7, 14, 21, 30, 35].map((days) => (
                      <button
                        type="button"
                        key={days}
                        aria-pressed={input.totalDays === days}
                        className={input.totalDays === days ? 'is-active' : ''}
                        onClick={() => setDays(days)}
                      >
                        {days}
                      </button>
                    ))}
                  </div>
                </div>

                <fieldset className="rpc-control-group">
                  <legend>旅行区域 <span>{input.activeRegions.length} / 7</span></legend>
                  <div className="rpc-regions">
                    {REGION_ORDER.map((region) => {
                      const checked = input.activeRegions.includes(region);
                      return (
                        <label key={region} className={`rpc-region${checked ? ' is-checked' : ''}`}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRegion(region)}
                          />
                          <span
                            className="rpc-region-color"
                            style={{
                              backgroundColor: season === 'winter'
                                ? REGION_META[region].winterColor
                                : REGION_META[region].summerColor,
                            }}
                            aria-hidden="true"
                          />
                          <span>{REGION_META[region].nameZh}</span>
                        </label>
                      );
                    })}
                  </div>
                  <div className="rpc-region-actions">
                    <button
                      type="button"
                      className="rpc-text-button"
                      onClick={() => {
                        refreshSelection();
                        setInput((previous) => ({ ...previous, activeRegions: [...REGION_ORDER] }));
                      }}
                    >全选</button>
                    <button
                      type="button"
                      className="rpc-text-button"
                      onClick={() => {
                        refreshSelection();
                        setInput((previous) => ({
                          ...previous,
                          activeRegions: [],
                          includeHokkaidoNorth: false,
                          includeKyushu: false,
                          includeShikoku: false,
                          includeFerry: false,
                        }));
                      }}
                    >清空区域</button>
                  </div>
                </fieldset>

                <fieldset className="rpc-control-group">
                  <legend>支线与跨海</legend>
                  {FEATURES.map((feature) => (
                    <Toggle
                      key={feature.key}
                      title={feature.name}
                      description={feature.sub}
                      checked={input[feature.key]}
                      onChange={(checked) => setFeature(feature.key, checked)}
                    />
                  ))}
                </fieldset>

                <div className="rpc-control-group">
                  <h4>购票条件</h4>
                  <Toggle
                    title="采用可用早鸟票"
                    description="券外单买也享受同一优惠"
                    checked={settings.allowEarlyBird}
                    onChange={(checked) => setSetting('allowEarlyBird', checked)}
                  />
                  {settings.allowEarlyBird && (
                    <div className="rpc-lead">
                      <div className="rpc-row">
                        <label htmlFor={`${titleId}-lead`}>出发前开始订票</label>
                        <strong>{settings.advanceDays} 天</strong>
                      </div>
                      <input
                        id={`${titleId}-lead`}
                        className="rpc-range"
                        type="range"
                        min={0}
                        max={30}
                        value={settings.advanceDays}
                        onChange={(event) => setSetting('advanceDays', Number(event.currentTarget.value))}
                      />
                      <p className="rpc-help">第 D 天的提前量为出发前天数加 D−1，按可在开售后及时购买计算。</p>
                    </div>
                  )}
                  <Toggle
                    title="全国券允许改乘"
                    description="用光号、樱号等避开专用加价"
                    checked={settings.switchToIncludedTrains}
                    onChange={(checked) => setSetting('switchToIncludedTrains', checked)}
                  />
                  <button
                    type="button"
                    className="rpc-advanced-button"
                    aria-expanded={showAllSettings}
                    onClick={() => setShowAllSettings((value) => !value)}
                  >
                    <span>购票时期与自定义总额</span>
                    <span aria-hidden="true">{showAllSettings ? '−' : '＋'}</span>
                  </button>
                  {showAllSettings && (
                    <div className="rpc-advanced">
                      <label className="rpc-field">
                        <span>票价时期</span>
                        <select
                          value={settings.period}
                          onChange={(event) => setSetting('period', event.currentTarget.value as RailFarePeriod)}
                        >
                          <option value="current">核对日现行价</option>
                          <option value="spring-2027">2027 年 4–6 月</option>
                          <option value="july-2027">2027 年 7 月起购票</option>
                        </select>
                      </label>
                      <p className="rpc-help">{periodDescription(settings.period)}</p>
                      <Toggle
                        title="全国券海外代理价"
                        description="关闭时采用官网直售价"
                        checked={settings.nationalAgency}
                        onChange={(checked) => setSetting('nationalAgency', checked)}
                      />
                      <Toggle
                        title="北海道车站现场购买"
                        description="每张比预购价高 1,000 日元"
                        checked={settings.hokkaidoAtStation}
                        onChange={(checked) => setSetting('hokkaidoAtStation', checked)}
                      />
                      <label className="rpc-field">
                        <span>自定义全程单买总额（日元）</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={customTotal}
                          onChange={(event) => {
                            refreshSelection();
                            const text = event.currentTarget.value.replace(/[^\d]/g, '').slice(0, 10);
                            setCustomTotal(text === '' ? '' : String(Math.min(Number(text), 1000000000)));
                          }}
                        />
                      </label>
                      <p className="rpc-help">
                        留空使用逐段合计。指定总额后优先保留固定自付项，其余按原价比例分配。
                      </p>
                      {customTotal !== '' && (
                        <button
                          className="rpc-text-button rpc-align-start"
                          type="button"
                          onClick={() => {
                            setCustomTotal('');
                            refreshSelection();
                          }}
                        >清除总额校准</button>
                      )}
                    </div>
                  )}
                </div>

                <div className="rpc-method">
                  <strong>{snapshot ? '行程导入模式' : '线路估算模式'}</strong>
                  {snapshot ? (
                    <p>
                      按行程日所属区域过滤，跨区段只计一次。天数变化时按比例调整乘车日。
                      新勾选的地区只补入区域内行程，新增的独立跨区交通可从票价库追加。
                      重新导入可恢复原行程金额。
                    </p>
                  ) : (
                    <p>
                      按关东、九州、中国四国、关西、中部、东北、北海道顺序连接已选区域。
                      从东京出发的多区行程含返回东京。各地包含代表性往返，逐段复核可调整。
                    </p>
                  )}
                  {snapshot && (
                    <button type="button" className="rpc-text-button" onClick={reset}>
                      切换至线路估算
                    </button>
                  )}
                </div>
              </aside>

              <section className="rpc-hero-area">
                <div className="rpc-hero">
                  <TicketArtwork winter={season === 'winter'} />
                  <div className="rpc-hero-content" aria-live="polite" aria-atomic="true">
                    <div className="rpc-champion">
                      <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                        <path d="m2 5 4 4 4-6 4 6 4-4-2 10H4L2 5Zm3 12h10" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
                      </svg>
                      {noCharges ? '等待计费' : '省钱冠军'}
                    </div>
                    <h3>{noCharges ? '选择区域或导入行程' : winner.name}</h3>
                    <div className="rpc-hero-price">{yen(winner.totalCostJpy)}</div>
                    <div className="rpc-hero-saving">
                      {noCharges
                        ? '当前没有需要计费的交通段'
                        : winner.savingsJpy > 0
                          ? `比原价省 ${yen(winner.savingsJpy)} · ${percentage(winner.savingsJpy, baseline.totalCostJpy)}`
                          : '原价单买已是最低费用'}
                    </div>
                    {!noCharges && runnerUp && (
                      <p className="rpc-hero-sub">
                        {runnerUp.totalCostJpy === winner.totalCostJpy
                          ? `与${runnerUp.name}同价`
                          : `比第二名少付 ${yen(runnerUp.totalCostJpy - winner.totalCostJpy)}`}
                      </p>
                    )}
                  </div>
                </div>
                <div className="rpc-metrics">
                  <div><span>单买基准</span><strong>{yen(baseline.totalCostJpy)}</strong></div>
                  <div><span>铁路原价</span><strong>{yen(totals.rail)}</strong></div>
                  <div><span>渡轮原价</span><strong>{yen(totals.ferry)}</strong></div>
                  <div><span>其他交通</span><strong>{yen(totals.other)}</strong></div>
                </div>
              </section>

              <main className="rpc-results">
                <div className="rpc-card rpc-chart-card">
                  <ComparisonChart
                    strategies={strategies}
                    selected={selected.id}
                    onSelect={(id) => {
                      setSelectedId(id);
                      setTab('plan');
                    }}
                  />
                </div>

                {(totals.unmatched > 0 || totals.compressed || (snapshot && totals.estimated > 0)) && (
                  <div className="rpc-warning rpc-alert-compact">
                    {totals.unmatched > 0 && (
                      <p>
                        有 {totals.unmatched} 段铁路未匹配完整票价，已保留原始金额和可用券标记。
                        <button type="button" className="rpc-text-button" onClick={() => showTab('legs')}>逐段检查</button>
                      </p>
                    )}
                    {totals.compressed && <p>部分日期集中安排了至少 4 段长途或渡轮，需核对实际接续时间。</p>}
                    {snapshot && totals.estimated > 0 && <p>已在导入行程外新增 {totals.estimated} 段区域内估算交通。</p>}
                  </div>
                )}

                <div ref={detailRef} className="rpc-card rpc-detail-card">
                  <nav className="rpc-tabs" aria-label="精算明细">
                    {TAB_LABELS.map(([id, label]) => (
                      <button
                        type="button"
                        key={id}
                        aria-pressed={tab === id}
                        className={tab === id ? 'is-active' : ''}
                        onClick={() => setTab(id)}
                      >
                        {label}
                      </button>
                    ))}
                  </nav>
                  <div className="rpc-tab-content">
                    {tab === 'plan' && (
                      <StrategyDetails
                        strategy={selected}
                        totalDays={input.totalDays}
                        onReview={() => setTab('legs')}
                      />
                    )}
                    {tab === 'legs' && (
                      <LegReview
                        strategy={selected}
                        allLegs={unfilteredLegs}
                        totalDays={input.totalDays}
                        edits={edits}
                        calibrated={customAmount !== undefined}
                        onEdit={editLeg}
                        onRemove={removeLeg}
                        onRestore={(id) => editLeg(id, { excluded: false })}
                        onClear={() => setEdits({})}
                        onLibrary={() => setTab('fares')}
                      />
                    )}
                    {tab === 'rules' && (
                      <ProductTable options={options} selectedFamilies={currentProducts} />
                    )}
                    {tab === 'fares' && (
                      <FareLibrary options={options} totalDays={input.totalDays} onAdd={addLeg} />
                    )}
                  </div>
                </div>

                <details className="rpc-card rpc-method-details">
                  <summary>计算方法、价格有效期与数据范围</summary>
                  <div className="rpc-stack">
                    <p>
                      单买基准为当前选择的全部交通费用。节省金额等于原价单买总额减方案总额，
                      负差额单独显示为多付。渡轮、巴士、出租车等自付费用不会被重复加到总价。
                    </p>
                    <p>
                      全国券与区域券分别比较不同启用日、连续有效期、券种组合及券外单买费用。
                      有可抵扣区间时，即使购券更贵，也展示该类中成本最低的购券方案。
                      同一张联程票只使用一张券，跨界组合可在票价库按分界站拆分。
                    </p>
                    <p>
                      导入时读取每个交通段的 costJpy，未计住宿、餐饮、景点及行李寄送。
                      私铁、卧铺及不能确认适用范围的混合线路按已知条件保留自付。
                      单段票价为零时不会自动补入参考原价。
                    </p>
                    <p>
                      早鸟方案假设有符合要求的剩余席位，不查询售票库存。北海道浮动早鸟采用公布区间上端。
                      早鸟优惠只作用于实际单买的交通段。全国券改乘选项可能增加换乘及旅行时间。
                    </p>
                    <p>
                      {periodDescription(settings.period)}
                      {' '}2027 年尚未公布的后续变更不自动推定为新票价。
                      夏季模式对青函渡轮采用 6 至 9 月票价，导入金额以原行程为准。
                    </p>
                    <p>
                      线路估算用于比较预算，未执行车次时刻、停运、换乘时间和座席库存核验。
                      机场及码头接驳仅在行程中已有记录或手动追加时计入。
                    </p>
                    <div className="rpc-link-row">
                      <SourceLink url={RAIL_SOURCES.national}>全国券</SourceLink>
                      <SourceLink url={RAIL_SOURCES.eastRevision}>东日本新版券</SourceLink>
                      <SourceLink url={RAIL_SOURCES.westRevision}>西日本区域券</SourceLink>
                      <SourceLink url={RAIL_SOURCES.shikoku}>四国新版券</SourceLink>
                      <SourceLink url={RAIL_SOURCES.kyushu}>九州券</SourceLink>
                      <SourceLink url={RAIL_SOURCES.hokkaido}>北海道券</SourceLink>
                    </div>
                  </div>
                </details>
              </main>
            </div>

            <footer className="rpc-footer">
              <span>票价核对于 {RAIL_FARE_AS_OF} · 成人普通车 · 日元</span>
              <span>实时本地计算 · 购票时以运营商最终报价为准</span>
            </footer>
          </div>
        </div>
      </div>
    </dialog>
  );
}

export function RailPassCalculatorModal({
  open,
  season,
  itineraryDays,
  onClose,
}: RailPassCalculatorModalProps) {
  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <CalculatorPanel
      key={season}
      season={season}
      itineraryDays={itineraryDays}
      onClose={onClose}
    />,
    document.body,
  );
}

const CALCULATOR_STYLES = `
.rpc-modal {
  --rpc-accent: #087967;
  --rpc-accent-dark: #07594e;
  --rpc-soft: #e5f5ee;
  --rpc-hero-a: #103e41;
  --rpc-hero-b: #087566;
  --rpc-ink: #1d343e;
  --rpc-muted: #526b77;
  --rpc-line: #dae5e7;
  --rpc-bg: #f3f7f7;
  --rpc-paper: #fff;
  --rpc-cash: #9cbac6;
  --rpc-gold: #e9a343;
  --rpc-positive: #08745d;
  --rpc-negative: #a54822;
  --rpc-radius: 17px;
  position: fixed;
  inset: 0;
  width: min(1140px, calc(100% - 36px));
  max-width: calc(100% - 36px);
  height: min(920px, calc(100vh - 36px));
  height: min(920px, calc(100dvh - 36px));
  max-height: calc(100vh - 36px);
  max-height: calc(100dvh - 36px);
  margin: auto;
  padding: 0;
  border: 1px solid rgba(255,255,255,.7);
  border-radius: 25px;
  background: var(--rpc-bg);
  color: var(--rpc-ink);
  box-shadow: 0 28px 100px rgba(7,32,43,.3);
  font-family: "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif;
  font-size: 14px;
  line-height: 1.6;
  text-align: left;
  color-scheme: light;
  overflow: hidden;
  isolation: isolate;
  font-variant-numeric: tabular-nums;
  -webkit-text-size-adjust: 100%;
}
.rpc-modal.rpc-winter {
  --rpc-accent: #23668e;
  --rpc-accent-dark: #174d71;
  --rpc-soft: #e8f3fb;
  --rpc-hero-a: #15364f;
  --rpc-hero-b: #286b91;
  --rpc-bg: #f1f5f8;
  --rpc-cash: #a4bdcd;
}
.rpc-modal::backdrop {
  background: rgba(10,31,42,.57);
  backdrop-filter: blur(5px);
}
.rpc-modal[data-fallback="true"] {
  z-index: 2147483000;
  box-shadow: 0 0 0 100vmax rgba(10,31,42,.65), 0 28px 100px rgba(7,32,43,.3);
}
.rpc-modal:not([open]) { display: none; }
.rpc-modal, .rpc-modal *, .rpc-modal *::before, .rpc-modal *::after {
  box-sizing: border-box;
}
.rpc-modal * {
  min-width: 0;
  overflow-wrap: anywhere;
}
.rpc-modal :where(p, h2, h3, h4, figure, dl, dt, dd, fieldset, legend, ul) {
  margin: 0;
}
.rpc-modal :where(button, input, select) {
  font: inherit;
  color: inherit;
  letter-spacing: normal;
  max-width: 100%;
  margin: 0;
  text-transform: none;
}
.rpc-modal button {
  cursor: pointer;
  border: 0;
  background: transparent;
  padding: 0;
  text-align: inherit;
  line-height: 1.45;
  white-space: normal;
  -webkit-tap-highlight-color: transparent;
  transition: background-color .18s ease, border-color .18s ease, color .18s ease, box-shadow .18s ease;
}
.rpc-modal button:disabled, .rpc-modal input:disabled {
  opacity: .55;
  cursor: not-allowed;
}
.rpc-modal :where(button, input, select, a, summary):focus-visible {
  outline: 3px solid #e7a23f;
  outline-offset: 3px;
}
.rpc-modal :where(input[type="checkbox"], input[type="range"]) {
  accent-color: var(--rpc-accent);
  cursor: pointer;
}
.rpc-modal :where(input[type="text"], input[type="search"], select) {
  display: block;
  border: 1px solid #c8d8dd;
  background: #fff;
  color: var(--rpc-ink);
  border-radius: 9px;
  width: 100%;
  height: 40px;
  padding: 7px 9px;
  line-height: 1.35;
  font-variant-numeric: tabular-nums;
}
.rpc-modal select {
  appearance: auto;
}
.rpc-modal :where(h2,h3,h4) {
  color: var(--rpc-ink);
  font-weight: 750;
  line-height: 1.4;
}
.rpc-modal h2 { font-size: 22px; letter-spacing: -.035em; }
.rpc-modal h3 { font-size: 17px; letter-spacing: -.025em; }
.rpc-modal h4 { font-size: 14px; }
.rpc-modal p { color: var(--rpc-muted); font-size: 13px; line-height: 1.75; }
.rpc-modal small, .rpc-modal .rpc-small { font-size: 12px; line-height: 1.6; }
.rpc-modal small { display: block; color: var(--rpc-muted); }
.rpc-modal strong { font-weight: 730; }
.rpc-modal svg { display: block; flex-shrink: 0; }
.rpc-modal .rpc-shell {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  width: 100%;
}
.rpc-modal .rpc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: none;
  gap: 14px;
  min-height: 78px;
  background: var(--rpc-paper);
  border-bottom: 1px solid var(--rpc-line);
  padding: 14px 25px;
}
.rpc-modal .rpc-heading {
  display: flex;
  align-items: center;
  gap: 13px;
}
.rpc-modal .rpc-logo {
  display: grid;
  place-items: center;
  flex: 0 0 46px;
  width: 46px;
  height: 46px;
  border-radius: 14px;
  color: var(--rpc-accent);
  background: var(--rpc-soft);
}
.rpc-modal .rpc-eyebrow {
  font-size: 10px;
  color: var(--rpc-accent);
  font-weight: 800;
  letter-spacing: .17em;
  line-height: 1.5;
}
.rpc-modal .rpc-close {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  border-radius: 50%;
  background: var(--rpc-bg);
  color: var(--rpc-muted);
}
.rpc-modal .rpc-close:hover { background: var(--rpc-soft); color: var(--rpc-accent); }
.rpc-modal .rpc-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  -webkit-overflow-scrolling: touch;
}
.rpc-modal .rpc-body {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 21px 23px 24px;
  width: 100%;
  margin: 0 auto;
}
.rpc-modal .rpc-card {
  background: var(--rpc-paper);
  border: 1px solid var(--rpc-line);
  border-radius: var(--rpc-radius);
  box-shadow: 0 3px 8px rgba(27,59,68,.025);
}
.rpc-modal .rpc-import {
  background: var(--rpc-soft);
  border-radius: var(--rpc-radius);
  border: 1px solid color-mix(in srgb, var(--rpc-accent) 15%, white);
  padding: 15px 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 18px;
}
.rpc-modal .rpc-import-text strong {
  font-size: 15px;
  color: var(--rpc-accent-dark);
}
.rpc-modal .rpc-import-text p { margin-top: 3px; }
.rpc-modal .rpc-primary {
  display: inline-flex;
  flex-shrink: 0;
  gap: 8px;
  justify-content: center;
  align-items: center;
  background: var(--rpc-accent);
  color: #fff;
  font-weight: 700;
  font-size: 13px;
  text-align: center;
  border-radius: 11px;
  padding: 13px 16px;
  min-height: 46px;
  max-width: 100%;
}
.rpc-modal .rpc-primary:not(:disabled):hover { background: var(--rpc-accent-dark); }
.rpc-modal .rpc-status {
  background: #e5f5ee;
  color: #12614f;
  border-radius: 11px;
  padding: 10px 14px;
  font-weight: 650;
  font-size: 13px;
}
.rpc-modal .rpc-grid {
  display: grid;
  grid-template-columns: minmax(265px, 306px) minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  grid-template-areas: "controls hero" "controls results";
  align-items: start;
  gap: 18px;
}
.rpc-modal .rpc-controls {
  grid-area: controls;
  padding: 19px 17px;
}
.rpc-modal .rpc-hero-area {
  grid-area: hero;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.rpc-modal .rpc-results {
  grid-area: results;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.rpc-modal .rpc-controls-top,
.rpc-modal .rpc-row,
.rpc-modal .rpc-section-head,
.rpc-modal .rpc-ticket-top,
.rpc-modal .rpc-fare-top,
.rpc-modal .rpc-bar-top,
.rpc-modal .rpc-bar-bottom,
.rpc-modal .rpc-leg-title,
.rpc-modal .rpc-payment {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.rpc-modal .rpc-control-group {
  display: block;
  border: 0;
  padding: 17px 0 0;
  margin: 17px 0 0;
  border-top: 1px solid var(--rpc-line);
  width: 100%;
}
.rpc-modal .rpc-control-group legend {
  display: flex;
  align-items: center;
  justify-content: space-between;
  float: left;
  width: 100%;
  padding: 0;
  margin-bottom: 10px;
  font-weight: 730;
  font-size: 14px;
}
.rpc-modal .rpc-control-group legend + * { clear: both; }
.rpc-modal .rpc-control-group legend span {
  color: var(--rpc-accent);
  font-size: 12px;
}
.rpc-modal .rpc-bold { font-weight: 730; }
.rpc-modal .rpc-day-count {
  color: var(--rpc-accent);
  font-size: 20px;
}
.rpc-modal .rpc-range {
  display: block;
  width: 100%;
  height: 6px;
  margin: 18px 0 12px;
  padding: 0;
  appearance: none;
  border-radius: 100px;
  background: var(--rpc-line);
  border: 0;
}
.rpc-modal .rpc-range::-webkit-slider-thumb {
  appearance: none;
  background: #fff;
  width: 20px;
  height: 20px;
  border: 5px solid var(--rpc-accent);
  border-radius: 50%;
  box-shadow: 0 2px 5px rgba(20,60,69,.18);
}
.rpc-modal .rpc-range::-moz-range-thumb {
  background: #fff;
  width: 11px;
  height: 11px;
  border: 5px solid var(--rpc-accent);
  border-radius: 50%;
}
.rpc-modal .rpc-range-labels,
.rpc-modal .rpc-axis {
  display: flex;
  justify-content: space-between;
  gap: 6px;
  color: var(--rpc-muted);
  font-size: 11px;
}
.rpc-modal .rpc-day-buttons {
  display: grid;
  grid-template-columns: repeat(5, minmax(0,1fr));
  gap: 6px;
  margin-top: 12px;
}
.rpc-modal .rpc-day-buttons button {
  padding: 7px 2px;
  background: var(--rpc-bg);
  border-radius: 8px;
  font-weight: 650;
  color: var(--rpc-muted);
  text-align: center;
}
.rpc-modal .rpc-day-buttons button.is-active {
  color: #fff;
  background: var(--rpc-accent);
}
.rpc-modal .rpc-regions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}
.rpc-modal .rpc-region {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 7px;
  background: #fff;
  border: 1px solid var(--rpc-line);
  border-radius: 9px;
  cursor: pointer;
  color: var(--rpc-muted);
  font-size: 12px;
  font-weight: 650;
  line-height: 1.4;
}
.rpc-modal .rpc-region.is-checked {
  background: var(--rpc-soft);
  border-color: color-mix(in srgb, var(--rpc-accent) 38%, white);
  color: var(--rpc-accent-dark);
}
.rpc-modal .rpc-region input,
.rpc-modal .rpc-inline-check input {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  margin: 0;
}
.rpc-modal .rpc-region-color {
  display: block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}
.rpc-modal .rpc-region-actions {
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
}
.rpc-modal .rpc-text-button {
  display: inline-flex;
  align-items: center;
  color: var(--rpc-accent);
  font-weight: 650;
  padding: 3px 0;
  font-size: 12px;
}
.rpc-modal .rpc-text-button:hover { text-decoration: underline; }
.rpc-modal .rpc-toggle {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 51px;
  padding: 8px 0;
  cursor: pointer;
}
.rpc-modal .rpc-toggle-copy {
  flex: 1 1 auto;
  line-height: 1.45;
}
.rpc-modal .rpc-toggle-copy strong { font-size: 13px; }
.rpc-modal .rpc-toggle-copy small { margin-top: 2px; font-size: 11px; }
.rpc-modal .rpc-toggle input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.rpc-modal .rpc-toggle-track {
  position: relative;
  display: block;
  flex: 0 0 38px;
  width: 38px;
  height: 23px;
  border-radius: 20px;
  background: #c5d3d9;
  transition: background .2s ease;
}
.rpc-modal .rpc-toggle-track::after {
  content: "";
  position: absolute;
  width: 17px;
  height: 17px;
  top: 3px;
  left: 3px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 4px rgba(23,48,61,.2);
  transition: transform .2s ease;
}
.rpc-modal .rpc-toggle input:checked + .rpc-toggle-track {
  background: var(--rpc-accent);
}
.rpc-modal .rpc-toggle input:checked + .rpc-toggle-track::after {
  transform: translateX(15px);
}
.rpc-modal .rpc-toggle input:focus-visible + .rpc-toggle-track {
  outline: 3px solid #e7a23f;
  outline-offset: 3px;
}
.rpc-modal .rpc-lead {
  background: var(--rpc-bg);
  padding: 12px;
  border-radius: 10px;
  font-size: 12px;
  margin: 4px 0 8px;
}
.rpc-modal .rpc-lead .rpc-range { margin-top: 15px; margin-bottom: 15px; }
.rpc-modal .rpc-help {
  font-size: 12px;
  line-height: 1.65;
  color: var(--rpc-muted);
}
.rpc-modal .rpc-advanced-button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 11px 0;
  color: var(--rpc-accent);
  font-size: 13px;
  font-weight: 700;
  border-top: 1px dashed var(--rpc-line);
  margin-top: 9px;
}
.rpc-modal .rpc-advanced-button > span:last-child { font-size: 18px; }
.rpc-modal .rpc-advanced,
.rpc-modal .rpc-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.rpc-modal .rpc-advanced { gap: 9px; }
.rpc-modal .rpc-method {
  background: var(--rpc-bg);
  padding: 13px;
  margin-top: 12px;
  border-radius: 12px;
}
.rpc-modal .rpc-method strong { font-size: 12px; color: var(--rpc-accent-dark); }
.rpc-modal .rpc-method p { font-size: 12px; margin-top: 5px; }
.rpc-modal .rpc-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 12px;
  color: var(--rpc-muted);
}
.rpc-modal .rpc-field > span { font-weight: 650; }
.rpc-modal .rpc-field input, .rpc-modal .rpc-field select { font-size: 13px; }
.rpc-modal .rpc-hero {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  overflow: hidden;
  padding: 23px 25px;
  min-height: 218px;
  border-radius: 19px;
  color: #fff;
  background: linear-gradient(119deg,var(--rpc-hero-a),var(--rpc-hero-b));
}
.rpc-modal .rpc-hero-content {
  position: relative;
  z-index: 1;
  width: 100%;
}
.rpc-modal .rpc-art {
  position: absolute;
  right: 0;
  bottom: 8px;
  width: 44%;
  max-width: 300px;
  height: auto;
  opacity: .77;
  z-index: 0;
  pointer-events: none;
}
.rpc-modal .rpc-champion {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid rgba(255,222,155,.55);
  border-radius: 50px;
  background: rgba(255,227,169,.13);
  color: #ffe3a9;
  font-weight: 750;
  line-height: 1.35;
  font-size: 12px;
  padding: 5px 10px;
}
.rpc-modal .rpc-hero h3 {
  color: white;
  font-size: 20px;
  margin-top: 10px;
  letter-spacing: -.03em;
}
.rpc-modal .rpc-hero-price {
  font-size: clamp(34px, 4.5vw, 48px);
  font-weight: 810;
  line-height: 1.2;
  letter-spacing: -.045em;
  margin: 5px 0;
  font-variant-numeric: tabular-nums;
}
.rpc-modal .rpc-hero-saving {
  font-size: 14px;
  font-weight: 650;
  color: #e7fff8;
}
.rpc-modal .rpc-hero-sub {
  color: #d3e7ec;
  font-size: 12px;
  margin-top: 4px;
}
.rpc-modal .rpc-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0,1fr));
  gap: 9px;
}
.rpc-modal .rpc-metrics > div {
  background: #fff;
  border: 1px solid var(--rpc-line);
  border-radius: 12px;
  padding: 11px 12px;
}
.rpc-modal .rpc-metrics span {
  display: block;
  color: var(--rpc-muted);
  font-size: 11px;
}
.rpc-modal .rpc-metrics strong {
  display: block;
  color: var(--rpc-ink);
  font-size: clamp(14px, 1.8vw, 18px);
  letter-spacing: -.035em;
  line-height: 1.5;
}
.rpc-modal .rpc-chart-card { padding: 18px 19px; }
.rpc-modal .rpc-section-head { align-items: flex-start; }
.rpc-modal .rpc-section-head p { margin-top: 3px; font-size: 12px; }
.rpc-modal .rpc-tiny-label {
  flex-shrink: 0;
  font-size: 10px;
  font-weight: 750;
  color: var(--rpc-muted);
  border: 1px solid var(--rpc-line);
  border-radius: 6px;
  padding: 3px 8px;
  letter-spacing: .04em;
}
.rpc-modal .rpc-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 7px 16px;
  margin: 14px 0;
  color: var(--rpc-muted);
  font-size: 11px;
}
.rpc-modal .rpc-legend > span { display: inline-flex; align-items: center; gap: 5px; }
.rpc-modal .rpc-dot { width: 9px; height: 9px; border-radius: 3px; }
.rpc-modal .rpc-dot-pass { background: var(--rpc-accent); }
.rpc-modal .rpc-dot-cash { background: var(--rpc-cash); }
.rpc-modal .rpc-dot-extra { background: var(--rpc-gold); }
.rpc-modal .rpc-bars { display: flex; flex-direction: column; gap: 6px; }
.rpc-modal .rpc-bar-row {
  display: flex;
  flex-direction: column;
  gap: 7px;
  width: 100%;
  padding: 10px 11px;
  border-radius: 11px;
  border: 1px solid transparent;
}
.rpc-modal .rpc-bar-row:hover { background: var(--rpc-bg); }
.rpc-modal .rpc-bar-row.is-selected {
  border-color: color-mix(in srgb,var(--rpc-accent) 35%,white);
  background: var(--rpc-soft);
}
.rpc-modal .rpc-bar-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.rpc-modal .rpc-rank {
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  height: 21px;
  min-width: 24px;
  background: #e9eff1;
  border-radius: 6px;
  color: #48616e;
  font-size: 10px;
  font-weight: 800;
}
.rpc-modal .rpc-rank.is-first { background: var(--rpc-accent); color: white; }
.rpc-modal .rpc-bar-value {
  font-size: 16px;
  letter-spacing: -.035em;
  text-align: right;
}
.rpc-modal .rpc-bar-svg {
  width: 100%;
  height: 13px;
  border-radius: 5px;
  overflow: hidden;
}
.rpc-modal .rpc-bar-svg rect {
  transition: width .34s cubic-bezier(.22,.7,.28,1), x .34s cubic-bezier(.22,.7,.28,1);
}
.rpc-modal .rpc-bar-track { fill: #e8eff1; }
.rpc-modal .rpc-bar-pass { fill: var(--rpc-accent); }
.rpc-modal .rpc-bar-cash { fill: var(--rpc-cash); }
.rpc-modal .rpc-bar-extra { fill: var(--rpc-gold); }
.rpc-modal .rpc-bar-bottom {
  color: var(--rpc-muted);
  font-size: 11px;
  font-weight: 560;
}
.rpc-modal .rpc-bar-bottom > span:last-child { text-align: right; }
.rpc-modal .rpc-axis { margin: 12px 12px 0; }
.rpc-modal .rpc-positive { color: var(--rpc-positive); font-weight: 700; }
.rpc-modal .rpc-negative { color: var(--rpc-negative); font-weight: 700; }
.rpc-modal .rpc-tabs {
  display: grid;
  grid-template-columns: repeat(4,minmax(0,1fr));
  padding: 7px;
  gap: 5px;
  border-bottom: 1px solid var(--rpc-line);
}
.rpc-modal .rpc-tabs button {
  text-align: center;
  font-size: 13px;
  color: var(--rpc-muted);
  font-weight: 650;
  border-radius: 9px;
  min-height: 40px;
  padding: 9px 3px;
}
.rpc-modal .rpc-tabs button:hover { background: var(--rpc-bg); }
.rpc-modal .rpc-tabs button.is-active { color: var(--rpc-accent-dark); background: var(--rpc-soft); }
.rpc-modal .rpc-tab-content { padding: 18px 19px 20px; }
.rpc-modal .rpc-detail-total {
  color: var(--rpc-accent-dark);
  font-size: 19px;
  line-height: 1.4;
  letter-spacing: -.035em;
  text-align: right;
}
.rpc-modal .rpc-cost-grid {
  display: grid;
  grid-template-columns: repeat(3,minmax(0,1fr));
  border: 1px solid var(--rpc-line);
  border-radius: 12px;
  background: var(--rpc-line);
  overflow: hidden;
  gap: 1px;
}
.rpc-modal .rpc-cost-grid > div {
  background: #f9fbfc;
  padding: 11px 12px;
}
.rpc-modal .rpc-cost-grid dt { font-size: 11px; color: var(--rpc-muted); }
.rpc-modal .rpc-cost-grid dd { font-size: 16px; font-weight: 750; letter-spacing: -.025em; }
.rpc-modal .rpc-ticket,
.rpc-modal .rpc-leg,
.rpc-modal .rpc-fare-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  border-radius: 12px;
  border: 1px solid var(--rpc-line);
  background: #fff;
}
.rpc-modal .rpc-ticket {
  border-left: 4px solid var(--rpc-accent);
  background: linear-gradient(110deg,var(--rpc-soft),#fff 85%);
}
.rpc-modal .rpc-ticket .rpc-ticket-top > strong { font-size: 16px; }
.rpc-modal .rpc-validity,
.rpc-modal .rpc-day {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--rpc-accent);
  color: #fff;
  border-radius: 6px;
  padding: 3px 8px;
  line-height: 1.5;
  font-size: 12px;
  font-weight: 750;
}
.rpc-modal .rpc-ticket-foot,
.rpc-modal .rpc-leg-result,
.rpc-modal .rpc-link-row,
.rpc-modal .rpc-fare-actions,
.rpc-modal .rpc-leg-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px 13px;
  font-size: 12px;
}
.rpc-modal .rpc-ticket-foot {
  border-top: 1px dashed #c2d8dc;
  padding-top: 10px;
}
.rpc-modal .rpc-link {
  display: inline;
  color: var(--rpc-accent-dark);
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb,var(--rpc-accent) 35%,transparent);
  text-underline-offset: 3px;
  font-weight: 650;
  font-size: 12px;
}
.rpc-modal .rpc-link:hover { text-decoration-color: currentColor; }
.rpc-modal .rpc-notes {
  padding-left: 18px;
  color: var(--rpc-muted);
  font-size: 12px;
}
.rpc-modal .rpc-notes li + li { margin-top: 4px; }
.rpc-modal .rpc-outline {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  border: 1px solid #c9dbe0;
  background: white;
  color: var(--rpc-accent-dark);
  min-height: 37px;
  border-radius: 9px;
  font-weight: 650;
  font-size: 12px;
  line-height: 1.45;
  padding: 8px 12px;
  text-align: center;
}
.rpc-modal .rpc-outline:hover { background: var(--rpc-soft); border-color: var(--rpc-accent); }
.rpc-modal .rpc-full { width: 100%; }
.rpc-modal .rpc-align-start { align-self: flex-start; }
.rpc-modal .rpc-disclosure {
  padding: 11px 13px;
  background: var(--rpc-bg);
  border-radius: 10px;
}
.rpc-modal summary {
  cursor: pointer;
  color: var(--rpc-ink);
  font-size: 13px;
  font-weight: 700;
  line-height: 1.65;
}
.rpc-modal .rpc-payment-list { display: flex; flex-direction: column; gap: 0; }
.rpc-modal .rpc-payment {
  border-top: 1px solid var(--rpc-line);
  padding: 10px 0;
  font-size: 12px;
}
.rpc-modal .rpc-payment:first-child { margin-top: 10px; }
.rpc-modal .rpc-payment > strong { text-align: right; }
.rpc-modal .rpc-note,
.rpc-modal .rpc-warning {
  display: flex;
  flex-direction: column;
  gap: 5px;
  border-radius: 12px;
  background: var(--rpc-soft);
  color: var(--rpc-accent-dark);
  padding: 13px 14px;
  font-size: 13px;
  line-height: 1.7;
}
.rpc-modal .rpc-note p { color: var(--rpc-accent-dark); font-size: 12px; }
.rpc-modal .rpc-warning {
  background: #fff6e6;
  color: #87591f;
  border: 1px solid #f1dfbd;
}
.rpc-modal .rpc-warning p { color: #795220; font-size: 12px; }
.rpc-modal .rpc-alert-compact { padding: 10px 13px; }
.rpc-modal .rpc-alert-compact .rpc-text-button { margin-left: 5px; }
.rpc-modal .rpc-table {
  border-collapse: separate;
  border-spacing: 0;
  width: 100%;
  table-layout: fixed;
  font-size: 12px;
  line-height: 1.65;
  border: 1px solid var(--rpc-line);
  border-radius: 11px;
  overflow: hidden;
}
.rpc-modal .rpc-table th,
.rpc-modal .rpc-table td {
  text-align: left;
  vertical-align: top;
  padding: 10px;
  border-bottom: 1px solid var(--rpc-line);
  white-space: normal;
  word-break: normal;
  overflow-wrap: anywhere;
}
.rpc-modal .rpc-table thead th {
  background: var(--rpc-bg);
  font-weight: 750;
  color: var(--rpc-muted);
}
.rpc-modal .rpc-table tbody tr:last-child > * { border-bottom: 0; }
.rpc-modal .rpc-table tbody th { font-weight: 600; }
.rpc-modal .rpc-table ul { padding-left: 15px; }
.rpc-modal .rpc-table li + li { margin-top: 4px; }
.rpc-modal .rpc-table td { color: var(--rpc-muted); }
.rpc-modal .rpc-table-price {
  display: block;
  font-weight: 800;
  font-size: 15px;
  margin: 4px 0 1px;
}
.rpc-modal .rpc-table small { font-size: 11px; font-weight: 500; }
.rpc-modal .rpc-current-product { background: var(--rpc-soft); }
.rpc-modal .rpc-in-use,
.rpc-modal .rpc-pass-chip,
.rpc-modal .rpc-source-tag {
  display: inline-flex;
  align-items: center;
  background: var(--rpc-soft);
  border-radius: 5px;
  padding: 3px 7px;
  color: var(--rpc-accent-dark);
  font-size: 11px;
  font-weight: 700;
}
.rpc-modal .rpc-in-use { margin-top: 6px; background: var(--rpc-accent); color: #fff; }
.rpc-modal .rpc-library-controls {
  display: grid;
  grid-template-columns: minmax(0,1.7fr) minmax(0,1fr) minmax(0,1fr);
  gap: 9px;
}
.rpc-modal .rpc-review-controls {
  display: grid;
  grid-template-columns: minmax(0,1.5fr) minmax(0,1fr);
  gap: 9px;
}
.rpc-modal .rpc-fare-top { align-items: flex-start; }
.rpc-modal .rpc-fare-top > div { flex: 1; }
.rpc-modal .rpc-fare-top > div strong { font-size: 14px; }
.rpc-modal .rpc-fare-top small { margin-top: 3px; }
.rpc-modal .rpc-fare-card p { font-size: 12px; }
.rpc-modal .rpc-fare-actions { margin-top: 2px; }
.rpc-modal .rpc-fare-actions .rpc-outline { flex: 1 1 145px; }
.rpc-modal .rpc-leg-title { align-items: flex-start; }
.rpc-modal .rpc-day { flex: 0 0 auto; }
.rpc-modal .rpc-leg-caption { flex: 1; }
.rpc-modal .rpc-leg-caption strong { font-size: 14px; line-height: 1.5; }
.rpc-modal .rpc-leg-caption small { margin-top: 3px; }
.rpc-modal .rpc-source-tag { flex-shrink: 0; background: var(--rpc-bg); color: var(--rpc-muted); }
.rpc-modal .rpc-leg-fields {
  display: grid;
  grid-template-columns: minmax(0,.8fr) minmax(0,1fr) minmax(0,1fr);
  gap: 9px;
  margin-top: 4px;
}
.rpc-modal .rpc-paid-field strong {
  display: flex;
  align-items: center;
  min-height: 40px;
  font-size: 16px;
  letter-spacing: -.025em;
  color: var(--rpc-accent-dark);
}
.rpc-modal .rpc-leg-result {
  background: var(--rpc-bg);
  padding: 9px 10px;
  border-radius: 8px;
  color: var(--rpc-muted);
}
.rpc-modal .rpc-leg-actions { justify-content: space-between; }
.rpc-modal .rpc-remove { color: var(--rpc-negative); }
.rpc-modal .rpc-inline-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  cursor: pointer;
}
.rpc-modal .rpc-empty {
  text-align: center;
  padding: 24px 10px;
  border: 1px dashed #cbdce1;
  border-radius: 11px;
}
.rpc-modal .rpc-method-details { padding: 15px 18px; }
.rpc-modal .rpc-method-details > .rpc-stack { margin-top: 12px; }
.rpc-modal .rpc-method-details p { font-size: 12px; }
.rpc-modal .rpc-footer {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 5px 12px;
  font-size: 11px;
  color: var(--rpc-muted);
  padding: 0 2px;
}
.rpc-modal .rpc-visually-hidden {
  position: absolute;
  height: 1px;
  width: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0,0,0,0);
  white-space: nowrap;
  border: 0;
}
@media (max-width: 980px) {
  .rpc-modal .rpc-grid {
    grid-template-columns: minmax(240px, 274px) minmax(0,1fr);
    gap: 14px;
  }
  .rpc-modal .rpc-body { padding: 16px; gap: 14px; }
  .rpc-modal .rpc-import { align-items: stretch; flex-direction: column; gap: 10px; }
  .rpc-modal .rpc-import-button { align-self: flex-start; }
  .rpc-modal .rpc-metrics { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .rpc-modal .rpc-hero { padding: 20px; }
  .rpc-modal .rpc-art { opacity: .38; width: 45%; }
  .rpc-modal .rpc-controls { padding: 16px 13px; }
  .rpc-modal .rpc-table th, .rpc-modal .rpc-table td { padding: 8px; }
  .rpc-modal .rpc-tab-content { padding: 15px; }
  .rpc-modal .rpc-chart-card { padding: 15px; }
  .rpc-modal .rpc-cost-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
}
@media (max-width: 790px) {
  .rpc-modal {
    width: calc(100% - 20px);
    max-width: calc(100% - 20px);
    height: calc(100vh - 20px);
    height: calc(100dvh - 20px);
    max-height: calc(100vh - 20px);
    max-height: calc(100dvh - 20px);
    border-radius: 19px;
  }
  .rpc-modal .rpc-grid {
    grid-template-columns: minmax(0,1fr);
    grid-template-rows: auto;
    grid-template-areas: "hero" "controls" "results";
  }
  .rpc-modal .rpc-header { min-height: 66px; padding: 11px 16px; }
  .rpc-modal .rpc-controls { padding: 17px; }
  .rpc-modal .rpc-regions { grid-template-columns: repeat(3,minmax(0,1fr)); }
  .rpc-modal .rpc-region { font-size: 13px; padding: 9px; }
  .rpc-modal .rpc-hero { min-height: 194px; }
  .rpc-modal .rpc-art { width: 43%; opacity: .6; }
  .rpc-modal .rpc-metrics { grid-template-columns: repeat(4,minmax(0,1fr)); }
  .rpc-modal .rpc-import-button { align-self: stretch; }
  .rpc-modal .rpc-scroll { scrollbar-gutter: auto; }
  .rpc-modal .rpc-toggle { min-height: 54px; }
  .rpc-modal .rpc-toggle-copy strong { font-size: 14px; }
  .rpc-modal .rpc-toggle-copy small { font-size: 12px; }
  .rpc-modal .rpc-section-head { flex-wrap: wrap; }
  .rpc-modal .rpc-library-controls { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .rpc-modal .rpc-library-controls > :first-child { grid-column: 1 / -1; }
}
@media (max-width: 620px) {
  .rpc-modal .rpc-table, .rpc-modal .rpc-table tbody,
  .rpc-modal .rpc-table tr, .rpc-modal .rpc-table th, .rpc-modal .rpc-table td {
    display: block;
    width: 100%;
  }
  .rpc-modal .rpc-table colgroup { display: none; }
  .rpc-modal .rpc-table thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0,0,0,0);
  }
  .rpc-modal .rpc-table {
    border: 0;
    border-radius: 0;
    overflow: visible;
  }
  .rpc-modal .rpc-table tbody {
    display: flex;
    flex-direction: column;
    gap: 11px;
  }
  .rpc-modal .rpc-table tr {
    border: 1px solid var(--rpc-line);
    border-radius: 12px;
    padding: 12px;
  }
  .rpc-modal .rpc-table th,
  .rpc-modal .rpc-table td {
    border: 0;
    padding: 0;
  }
  .rpc-modal .rpc-table td { margin-top: 10px; }
  .rpc-modal .rpc-table td::before {
    content: attr(data-label);
    display: block;
    font-weight: 750;
    color: var(--rpc-ink);
    margin-bottom: 3px;
  }
  .rpc-modal .rpc-table th .rpc-link { font-size: 14px; }
  .rpc-modal .rpc-table-price { font-size: 18px; }
  .rpc-modal .rpc-metrics { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .rpc-modal .rpc-regions { grid-template-columns: repeat(2,minmax(0,1fr)); }
}
@media (max-width: 480px) {
  .rpc-modal {
    width: 100%;
    max-width: 100%;
    height: 100vh;
    height: 100dvh;
    max-height: 100vh;
    max-height: 100dvh;
    border-width: 0;
    border-radius: 0;
  }
  .rpc-modal .rpc-header {
    padding: max(11px,env(safe-area-inset-top)) 14px 11px;
    gap: 10px;
  }
  .rpc-modal .rpc-heading { gap: 10px; }
  .rpc-modal .rpc-logo { width: 40px; height: 40px; flex-basis: 40px; border-radius: 12px; }
  .rpc-modal .rpc-eyebrow { font-size: 9px; letter-spacing: .12em; }
  .rpc-modal h2 { font-size: 19px; }
  .rpc-modal h3 { font-size: 16px; }
  .rpc-modal .rpc-body {
    padding: 13px 12px calc(22px + env(safe-area-inset-bottom));
    gap: 12px;
  }
  .rpc-modal .rpc-grid,
  .rpc-modal .rpc-results { gap: 12px; }
  .rpc-modal .rpc-import { padding: 14px; gap: 12px; }
  .rpc-modal .rpc-import-text strong { font-size: 14px; }
  .rpc-modal .rpc-import-text p { font-size: 12px; }
  .rpc-modal .rpc-primary { padding: 12px 10px; font-size: 13px; min-height: 48px; }
  .rpc-modal .rpc-hero { min-height: 185px; padding: 18px; border-radius: 16px; }
  .rpc-modal .rpc-hero h3 { font-size: 18px; }
  .rpc-modal .rpc-hero-price { font-size: clamp(30px, 9vw, 38px); }
  .rpc-modal .rpc-hero-saving { font-size: 13px; }
  .rpc-modal .rpc-art { opacity: .3; width: 50%; bottom: 10px; }
  .rpc-modal .rpc-metrics { gap: 8px; }
  .rpc-modal .rpc-metrics > div { padding: 10px 12px; }
  .rpc-modal .rpc-metrics strong { font-size: 17px; }
  .rpc-modal .rpc-controls { padding: 15px; }
  .rpc-modal .rpc-control-group { margin-top: 15px; padding-top: 15px; }
  .rpc-modal .rpc-region { font-size: 12px; padding: 8px; min-height: 43px; }
  .rpc-modal .rpc-chart-card { padding: 15px 12px; }
  .rpc-modal .rpc-bar-row { padding: 10px 8px; }
  .rpc-modal .rpc-bar-title { font-size: 13px; gap: 6px; }
  .rpc-modal .rpc-bar-value { font-size: 15px; }
  .rpc-modal .rpc-bar-top { gap: 6px; }
  .rpc-modal .rpc-legend { gap: 6px 12px; }
  .rpc-modal .rpc-tiny-label { padding: 3px 6px; }
  .rpc-modal .rpc-tabs { gap: 3px; padding: 6px; }
  .rpc-modal .rpc-tabs button { font-size: 12px; min-height: 42px; padding: 9px 2px; }
  .rpc-modal .rpc-tab-content { padding: 14px 12px; }
  .rpc-modal .rpc-ticket, .rpc-modal .rpc-fare-card, .rpc-modal .rpc-leg { padding: 12px; }
  .rpc-modal .rpc-ticket-foot { gap: 5px 10px; }
  .rpc-modal .rpc-detail-total { font-size: 18px; }
  .rpc-modal .rpc-leg-fields {
    grid-template-columns: minmax(0,.84fr) minmax(0,1.15fr) minmax(0,1fr);
    gap: 7px;
  }
  .rpc-modal .rpc-leg-title { gap: 7px; }
  .rpc-modal .rpc-leg-caption strong { font-size: 13px; }
  .rpc-modal .rpc-leg-caption small { font-size: 11px; }
  .rpc-modal .rpc-paid-field strong { font-size: 14px; }
  .rpc-modal .rpc-field input, .rpc-modal .rpc-field select {
    font-size: 16px;
    height: 43px;
    padding: 7px;
  }
  .rpc-modal .rpc-leg-fields .rpc-field input,
  .rpc-modal .rpc-leg-fields .rpc-field select { padding: 6px; }
  .rpc-modal .rpc-day-buttons button { min-height: 38px; }
  .rpc-modal .rpc-hero-sub { max-width: 80%; }
  .rpc-modal .rpc-method-details { padding: 14px; }
  .rpc-modal .rpc-footer { padding-inline: 3px; }
}
@media (max-width: 350px) {
  .rpc-modal .rpc-body { padding-inline: 9px; }
  .rpc-modal .rpc-controls { padding-inline: 12px; }
  .rpc-modal .rpc-region { padding-inline: 6px; font-size: 11px; gap: 5px; }
  .rpc-modal .rpc-region-color { display: none; }
  .rpc-modal .rpc-tabs button { font-size: 11px; }
  .rpc-modal .rpc-day-count { font-size: 18px; }
  .rpc-modal .rpc-leg-fields { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .rpc-modal .rpc-paid-field { grid-column: 1/-1; flex-direction: row; align-items: center; justify-content: space-between; }
  .rpc-modal .rpc-paid-field strong { min-height: 24px; }
  .rpc-modal .rpc-bar-title { font-size: 12px; }
  .rpc-modal .rpc-bar-value { font-size: 14px; }
  .rpc-modal .rpc-rank { min-width: 21px; }
  .rpc-modal .rpc-hero { padding: 15px; }
  .rpc-modal .rpc-hero-price { font-size: 29px; }
}
@media (prefers-reduced-motion: reduce) {
  .rpc-modal *, .rpc-modal *::before, .rpc-modal *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
}
@media (forced-colors: active) {
  .rpc-modal .rpc-toggle-track { border: 1px solid ButtonText; }
  .rpc-modal .rpc-toggle-track::after { background: ButtonText; }
  .rpc-modal .rpc-toggle input:checked + .rpc-toggle-track { background: Highlight; }
  .rpc-modal .rpc-bar-pass { fill: Highlight; }
  .rpc-modal .rpc-bar-cash { fill: CanvasText; }
  .rpc-modal .rpc-bar-extra { fill: LinkText; }
}
`;
