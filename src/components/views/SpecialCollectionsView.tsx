import * as React from 'react';
import { ALL_POIS } from '@/data/pois/index';
import { InteractiveFerrisWheel } from '@/components/animations';
import { useTravelStore } from '@/store/useTravelStore';
import type {
  CollectionTabId,
  OnsenMeta,
  Spot,
  SpotCategory,
} from '@/types/travel';
import {
  TravelDayPicker,
  TravelJournal,
  TravelSpotActions,
  useTravelDesk,
} from './WorksIndexWallView';
import type { TravelDesk } from './WorksIndexWallView';

interface SpecialCollectionsViewProps {
  onOpenStampModal: (spot: Spot) => void;
}

interface CollectionTab {
  id: CollectionTabId;
  title: string;
  japanese: string;
  number: string;
}

const TABS: readonly CollectionTab[] = [
  {
    id: 'ferris-wheel',
    title: '摩天轮图鉴',
    japanese: '観覧車',
    number: '01',
  },
  {
    id: 'night-view',
    title: '夜景展望台',
    japanese: '夜景',
    number: '02',
  },
  {
    id: 'sweets-parfait',
    title: '甜品与美食',
    japanese: '甘味手帖',
    number: '03',
  },
  {
    id: 'private-onsen',
    title: '私汤温泉馆',
    japanese: '湯宿',
    number: '04',
  },
];

const TAB_CATEGORIES: Record<CollectionTabId, SpotCategory> = {
  'ferris-wheel': 'ferris-wheel',
  'night-view': 'night-view',
  'sweets-parfait': 'sweets',
  'private-onsen': 'private-onsen',
};

const BATH_LABELS: Record<OnsenMeta['privateBathType'], string> = {
  'in-room-rotenburo': '客室露天风吕',
  'reservable-kashikiri': '预约制贷切风吕',
  both: '客室露天与贷切风吕',
};

function belongsToCollection(spot: Spot, tab: CollectionTabId): boolean {
  const category = TAB_CATEGORIES[tab];
  if (
    spot.category === category ||
    spot.secondaryCategories?.includes(category) ||
    spot.specialThemes?.includes(tab)
  ) {
    return true;
  }
  switch (tab) {
    case 'ferris-wheel':
      return Boolean(spot.ferrisWheelMeta);
    case 'night-view':
      return Boolean(spot.nightViewMeta);
    case 'sweets-parfait':
      return Boolean(spot.sweetsMeta);
    case 'private-onsen':
      return Boolean(spot.onsenMeta);
  }
}

function collectSpots(tab: CollectionTabId): Spot[] {
  const byId = new Map<string, Spot>();
  for (const spot of ALL_POIS) {
    if (belongsToCollection(spot, tab)) byId.set(spot.id, spot);
  }
  return Array.from(byId.values());
}

const COLLECTIONS: Record<CollectionTabId, Spot[]> = {
  'ferris-wheel': collectSpots('ferris-wheel'),
  'night-view': collectSpots('night-view').sort(
    (left, right) =>
      Number(Boolean(right.nightViewMeta?.isJapanTop3)) -
      Number(Boolean(left.nightViewMeta?.isJapanTop3)),
  ),
  'sweets-parfait': collectSpots('sweets-parfait'),
  'private-onsen': collectSpots('private-onsen'),
};

type OnsenSpot = Spot & { onsenMeta: OnsenMeta };

function hasOnsenMeta(spot: Spot): spot is OnsenSpot {
  return Boolean(spot.onsenMeta);
}

const ONSEN_SPOTS = COLLECTIONS['private-onsen'].filter(hasOnsenMeta);
const ONSEN_AREAS = COLLECTIONS['private-onsen'].filter(
  (spot) => !hasOnsenMeta(spot),
);

function yen(value: number): string {
  return `¥${value.toLocaleString('ja-JP')}`;
}

function groupByCity(spots: Spot[]) {
  const groups = new Map<string, Spot[]>();
  for (const spot of spots) {
    const key = `${spot.prefecture} · ${spot.city}`;
    const entries = groups.get(key);
    if (entries) entries.push(spot);
    else groups.set(key, [spot]);
  }
  return Array.from(groups.entries());
}

const SWEET_CITIES = groupByCity(COLLECTIONS['sweets-parfait']);

function priceFloor(label: string): number | undefined {
  const normalized = label
    .normalize('NFKC')
    .replace(/[,\s]/g, '')
    .replace(/(\d+(?:\.\d+)?)(?=[~〜–—至-]\d+(?:\.\d+)?万)/g, '$1万');
  const tokens = normalized.match(/\d+(?:\.\d+)?万?/g) ?? [];
  for (const token of tokens) {
    const value = token.endsWith('万')
      ? Number(token.slice(0, -1)) * 10000
      : Number(token);
    if (Number.isFinite(value) && value >= 1000) return Math.round(value);
  }
  return undefined;
}

function NightHarbor() {
  return (
    <svg
      viewBox="0 0 520 176"
      className="co-harbor"
      aria-hidden="true"
      fill="none"
    >
      <circle cx="394" cy="41" r="23" fill="#f8dca4" opacity=".9" />
      <circle cx="403" cy="33" r="22" fill="#162f50" />
      {Array.from({ length: 48 }, (_, index) => (
        <circle
          key={index}
          cx={7 + ((index * 67) % 505)}
          cy={6 + ((index * index * 13 + index * 7) % 78)}
          r={index % 6 === 0 ? 1.5 : 0.8}
          fill={index % 4 === 0 ? '#f4dba1' : '#cce5f6'}
          opacity={0.4 + (index % 5) * 0.11}
        />
      ))}
      <path d="M0 100 52 72 93 85 146 48 207 94 258 64 313 89 340 71 411 94 463 62 520 91V140H0Z" fill="#294968" />
      <path d="M0 122 62 85 105 111 192 85 262 111 322 96 397 119 458 91 520 117V142H0Z" fill="#10243a" />
      {Array.from({ length: 41 }, (_, index) => {
        const x = 5 + index * 12.6;
        const height = 7 + ((index * 17) % 30);
        return (
          <g key={index}>
            <rect x={x} y={139 - height} width="9" height={height} fill="#0d2135" />
            <rect
              x={x + 2}
              y={142 - height}
              width="4"
              height="2.2"
              fill={index % 3 === 0 ? '#92d4ed' : '#f3c982'}
            />
            {height > 18 && (
              <rect x={x + 3} y={150 - height} width="3" height="2" fill="#f5dfab" />
            )}
          </g>
        );
      })}
      <path d="M0 141H520V176H0Z" fill="#193957" />
      {Array.from({ length: 37 }, (_, index) => (
        <path
          key={index}
          d={`M${(index * 83) % 497} ${145 + ((index * 13) % 28)}h${6 + (index % 5) * 3}`}
          stroke={index % 3 === 0 ? '#f3c982' : '#82b8d6'}
          strokeWidth={index % 4 === 0 ? 1.7 : 1}
          opacity=".55"
        />
      ))}
      <path d="M35 18Q180 83 337 24" stroke="#9cc3d9" strokeWidth="1.2" />
      <path d="M171 50V58M163 58H179L182 70H160ZM165 61V66M171 61V66M177 61V66" stroke="#f8dca4" strokeWidth="1.5" />
    </svg>
  );
}

function ParfaitDrawing() {
  return (
    <svg
      viewBox="0 0 245 188"
      className="co-still-life"
      fill="none"
      stroke="var(--j-accent)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <ellipse cx="122" cy="168" rx="99" ry="10" fill="var(--j-wash)" />
      <path d="M30 77H129L111 128Q104 140 84 140V157L110 165H49L75 157V140Q55 140 48 128Z" fill="var(--j-surface)" />
      <path d="M40 102Q60 92 79 100T119 101L111 128Q105 140 80 140T48 128Z" fill="var(--j-accent)" opacity=".24" />
      <path d="M35 88Q58 80 78 89T124 87M44 112Q60 103 83 112T116 111M50 125Q70 119 84 126 100 132 111 125" />
      <circle cx="57" cy="68" r="23" fill="var(--j-wash)" />
      <circle cx="97" cy="66" r="25" fill="var(--j-wash)" />
      <circle cx="78" cy="44" r="25" fill="var(--j-accent)" opacity=".8" />
      <path d="M78 35Q64 25 64 9Q77 12 78 35ZM78 35Q82 14 107 13Q100 33 78 35Z" fill="var(--j-wash)" />
      <path d="M109 54 129 16 142 23 119 66M123 28 136 35M119 37 132 43M115 46 127 52" />
      <circle cx="41" cy="55" r="8" fill="var(--j-warm)" stroke="var(--j-warm)" />
      <path d="M41 47Q43 33 55 27" />
      <path d="M151 111H218V144Q213 157 185 157T151 144ZM218 116Q241 111 235 129Q232 141 218 139" fill="var(--j-surface)" />
      <ellipse cx="184" cy="111" rx="33" ry="7" fill="var(--j-wash)" />
      <path d="M172 96Q163 86 172 75T171 55M187 94Q181 86 191 76T190 57M202 96Q193 86 203 77" opacity=".55" />
    </svg>
  );
}

function OnsenDrawing() {
  return (
    <svg
      viewBox="0 0 270 180"
      className="co-still-life"
      fill="none"
      stroke="var(--j-accent)"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="200" cy="45" r="25" fill="var(--j-warm)" stroke="none" opacity=".65" />
      <path d="M5 94 63 37 89 60 125 16 183 75 220 54 265 91V113H5Z" fill="var(--j-wash)" />
      <path d="M103 43 115 46 126 36 138 45 146 40M6 99Q55 78 121 94T265 95" />
      <ellipse cx="136" cy="128" rx="113" ry="37" fill="var(--j-surface)" />
      <ellipse cx="136" cy="128" rx="96" ry="26" fill="var(--j-wash)" />
      <path d="M60 125Q78 119 96 125T134 125 171 125 207 125M79 137Q95 131 114 137T154 137 188 137" />
      <path d="M101 114Q88 101 102 89T101 66M133 111Q120 94 134 81T133 57M162 114Q149 101 163 89T162 66" strokeWidth="3" opacity=".75" />
      <path d="M26 62V119M19 74 26 62 34 74M15 87 26 70 38 87M13 100 26 80 40 100M239 64V121M231 77 239 64 247 77M226 90 239 72 252 90M223 103 239 83 255 103" />
    </svg>
  );
}

function CollectionFacts({
  spot,
  tab,
}: {
  spot: Spot;
  tab: CollectionTabId;
}) {
  const wheel = spot.ferrisWheelMeta;
  const night = spot.nightViewMeta;
  const sweet = spot.sweetsMeta;
  const bath = spot.onsenMeta;

  if (tab === 'ferris-wheel' && wheel) {
    return (
      <>
        <div className="co-metrics">
          <div>
            <strong>{wheel.heightMeters}<small> m</small></strong>
            <span>设施高度</span>
          </div>
          <div>
            <strong>{wheel.rideMinutes}<small> 分</small></strong>
            <span>一圈耗时</span>
          </div>
          <div>
            <strong
              className="co-rating"
              aria-label={`夜景推荐${wheel.nightRating}星，满分5星`}
            >
              {'★'.repeat(wheel.nightRating)}
              <span aria-hidden="true">{'☆'.repeat(5 - wheel.nightRating)}</span>
            </strong>
            <span>夜景推荐</span>
          </div>
        </div>
        <dl className="j-facts">
          <div>
            <dt>涂装灯效</dt>
            <dd>{wheel.lightingPalette}</dd>
          </div>
          <div>
            <dt>座舱笔记</dt>
            <dd>{wheel.gondolaNotes}</dd>
          </div>
          <div>
            <dt>乘坐时段</dt>
            <dd>{spot.bestTime}</dd>
          </div>
        </dl>
      </>
    );
  }

  if (tab === 'night-view' && night) {
    return (
      <>
        <div className="co-elevation">
          <strong className="j-number">{night.elevationMeters} m</strong>
          <span>海拔</span>
          {night.isJapanTop3 && (
            <span className="co-top-three">日本三大夜景</span>
          )}
        </div>
        <dl className="j-facts">
          <div>
            <dt>观赏时段</dt>
            <dd>{spot.bestTime}</dd>
          </div>
          <div>
            <dt>缆车接驳</dt>
            <dd>{night.ropewayOrAccess}</dd>
          </div>
          <div>
            <dt>季节选择</dt>
            <dd>{night.bestSeasonNote}</dd>
          </div>
        </dl>
        <div className="co-wind">
          <strong>风况与停运</strong>
          <p>{night.windWarning}</p>
          <p>备选路线 · {spot.planB}</p>
        </div>
      </>
    );
  }

  if (tab === 'sweets-parfait' && sweet) {
    const pairedWorks = Array.from(
      new Set(
        [
          sweet.pairingWork,
          ...spot.works
            .filter((work) =>
              work.tags.some((tag) => tag === 'sweets' || tag === 'gourmet'),
            )
            .map((work) => work.titleZh),
        ].filter((title): title is string => Boolean(title)),
      ),
    );
    return (
      <>
        <div className="co-menu">
          <span className="j-eyebrow">Signature / 招牌</span>
          <h4>{sweet.signatureDish}</h4>
          <strong>{yen(sweet.avgBudgetJpy)} <small>／ 人均</small></strong>
        </div>
        {pairedWorks.length > 0 && (
          <div className="j-row">
            {pairedWorks.map((title) => (
              <span className="j-tag" key={title}>{title}</span>
            ))}
          </div>
        )}
        <dl className="j-facts">
          <div>
            <dt>推荐时段</dt>
            <dd>{spot.bestTime}</dd>
          </div>
          <div>
            <dt>排队提醒</dt>
            <dd className="j-warning">{sweet.queueWarning}</dd>
          </div>
        </dl>
      </>
    );
  }

  if (tab === 'private-onsen' && bath) {
    return (
      <>
        <div className="co-room-price">
          <span className="j-tag">{BATH_LABELS[bath.privateBathType]}</span>
          <strong>{bath.priceRangeJpy}</strong>
        </div>
        <dl className="j-facts">
          <div>
            <dt>温泉泉质</dt>
            <dd>{bath.springQuality}</dd>
          </div>
          <div>
            <dt>旅馆特色</dt>
            <dd>{bath.highlight}</dd>
          </div>
          <div>
            <dt>预约攻略</dt>
            <dd>{bath.bookingNotes}</dd>
          </div>
        </dl>
      </>
    );
  }

  return (
    <>
      <p className="co-scene">{spot.animeScene}</p>
      <dl className="j-facts">
        <div>
          <dt>到访时段</dt>
          <dd>{spot.bestTime}</dd>
        </div>
        <div>
          <dt>现场笔记</dt>
          <dd>{spot.tips}</dd>
        </div>
      </dl>
    </>
  );
}

function CollectionCard({
  spot,
  tab,
  desk,
  compare,
}: {
  spot: Spot;
  tab: CollectionTabId;
  desk: TravelDesk;
  compare?: {
    left: boolean;
    right: boolean;
    choose: (side: 0 | 1, id: string) => void;
  };
}) {
  const hasSpecificMeta =
    (tab === 'ferris-wheel' && Boolean(spot.ferrisWheelMeta)) ||
    (tab === 'night-view' && Boolean(spot.nightViewMeta)) ||
    (tab === 'sweets-parfait' && Boolean(spot.sweetsMeta)) ||
    (tab === 'private-onsen' && Boolean(spot.onsenMeta));

  return (
    <article className="j-card co-card" data-poi-id={spot.id}>
      <header>
        <div className="j-between">
          <span className="j-eyebrow">{spot.prefecture} / {spot.city}</span>
          {desk.stamped.has(spot.id) && (
            <span className="j-sealed">✓ 已盖印</span>
          )}
        </div>
        <h3>{spot.nameZh}</h3>
        <p className="co-card-ja" lang="ja">{spot.nameJa}</p>
      </header>
      <CollectionFacts spot={spot} tab={tab} />
      <dl className="j-facts co-access">
        <div>
          <dt>前往方式</dt>
          <dd>{spot.access}</dd>
        </div>
        <div>
          <dt>营业时间</dt>
          <dd>{spot.openingHours}</dd>
        </div>
        <div>
          <dt>定休日</dt>
          <dd>{spot.closedDays}</dd>
        </div>
        {spot.estimatedCostJpy !== undefined &&
          !(tab === 'sweets-parfait' && spot.sweetsMeta) &&
          !(tab === 'private-onsen' && spot.onsenMeta) && (
            <div>
              <dt>预估费用</dt>
              <dd>{yen(spot.estimatedCostJpy)}</dd>
            </div>
          )}
      </dl>
      {hasSpecificMeta && (
        <details className="j-details co-notes">
          <summary>展开巡礼与现场笔记</summary>
          <div className="j-stack">
            {spot.animeScene && <p>{spot.animeScene}</p>}
            <p>{spot.tips}</p>
            {tab !== 'night-view' && (
              <p className="j-small">备选安排 · {spot.planB}</p>
            )}
            {spot.recommendedDurationMin !== undefined && (
              <span className="j-tag">建议停留 {spot.recommendedDurationMin} 分钟</span>
            )}
          </div>
        </details>
      )}
      <div className="co-card-foot">
        {compare && (
          <div className="co-compare-actions">
            <button
              type="button"
              className="j-btn"
              aria-pressed={compare.left}
              onClick={() => compare.choose(0, spot.id)}
            >
              {compare.left ? '已选入 A 栏' : '放入 A 栏'}
            </button>
            <button
              type="button"
              className="j-btn"
              aria-pressed={compare.right}
              onClick={() => compare.choose(1, spot.id)}
            >
              {compare.right ? '已选入 B 栏' : '放入 B 栏'}
            </button>
          </div>
        )}
        <TravelSpotActions spot={spot} desk={desk} />
      </div>
    </article>
  );
}

type WheelSort = 'route' | 'heightMeters' | 'nightRating' | 'rideMinutes';

function FerrisCollection({ desk }: { desk: TravelDesk }) {
  const [sort, setSort] = React.useState<WheelSort>('route');
  const wheels = React.useMemo(() => {
    const result = COLLECTIONS['ferris-wheel'].slice();
    if (sort !== 'route') {
      const field = sort;
      result.sort((left, right) => {
        const a = left.ferrisWheelMeta?.[field];
        const b = right.ferrisWheelMeta?.[field];
        if (a === undefined) return b === undefined ? 0 : 1;
        if (b === undefined) return -1;
        return field === 'rideMinutes' ? a - b : b - a;
      });
    }
    return result;
  }, [sort]);

  const measured = wheels.filter((spot) => spot.ferrisWheelMeta);
  const tallest = measured.reduce<Spot | undefined>(
    (best, spot) =>
      !best ||
      (spot.ferrisWheelMeta?.heightMeters ?? 0) >
        (best.ferrisWheelMeta?.heightMeters ?? 0)
        ? spot
        : best,
    undefined,
  );

  return (
    <>
      <header className="co-feature co-wheel-feature">
        <div className="co-wheel-stage">
          <InteractiveFerrisWheel size={260} showControls />
        </div>
        <div className="co-feature-copy">
          <div className="j-eyebrow">01 / The sky wheel atlas</div>
          <h2 className="j-subtitle">日本全境摩天轮巡礼图鉴</h2>
          <p className="j-lead">
            横滨港的钟面、梅田楼顶的红色轮盘、札幌薄野的七号座舱。把城市交给一圈缓慢的上升与下降。
          </p>
          <div className="j-row">
            <span className="j-tag">全库 {wheels.length} 处</span>
            <span className="j-tag">
              已盖 {wheels.filter((spot) => desk.stamped.has(spot.id)).length} 处
            </span>
          </div>
          {tallest?.ferrisWheelMeta && (
            <div className="j-note">
              本辑最高 · {tallest.nameZh}
              <br />
              {tallest.ferrisWheelMeta.heightMeters} 米，单圈约{' '}
              {tallest.ferrisWheelMeta.rideMinutes} 分钟。
            </div>
          )}
        </div>
      </header>
      <div className="co-list-head j-between">
        <h3>从海港到城市屋顶</h3>
        <label className="j-field co-sort">
          <span>图鉴排序</span>
          <select
            className="j-input"
            value={sort}
            onChange={(event) => setSort(event.currentTarget.value as WheelSort)}
          >
            <option value="route">原始巡礼顺序</option>
            <option value="heightMeters">高度从高到低</option>
            <option value="nightRating">夜景推荐优先</option>
            <option value="rideMinutes">单圈耗时从短到长</option>
          </select>
        </label>
      </div>
      <div className="j-grid">
        {wheels.map((spot) => (
          <CollectionCard
            key={spot.id}
            spot={spot}
            tab="ferris-wheel"
            desk={desk}
          />
        ))}
      </div>
    </>
  );
}

function NightCollection({ desk }: { desk: TravelDesk }) {
  const toggleTimeOfDay = useTravelStore((state) => state.toggleTimeOfDay);
  const [onlyTopThree, setOnlyTopThree] = React.useState(false);
  const all = COLLECTIONS['night-view'];
  const displayed = onlyTopThree
    ? all.filter((spot) => spot.nightViewMeta?.isJapanTop3)
    : all;

  return (
    <div className="co-night">
      <header className="co-feature co-night-feature">
        <div className="co-feature-copy">
          <div className="j-eyebrow">02 / After sunset</div>
          <h2 className="j-subtitle">日本三大夜景与绝景展望台</h2>
          <p className="j-lead">
            先看海湾的轮廓，再等城市亮灯。函馆的两片海、稻佐山的长崎港、摩耶山脚下的神户，以及藻岩山的札幌平原，各有一段最适合停留的暮色。
          </p>
          <div className="j-row">
            <button
              type="button"
              className="j-btn j-primary"
              onClick={toggleTimeOfDay}
              aria-pressed={desk.timeOfDay === 'night'}
            >
              {desk.timeOfDay === 'night' ? '切回全局日间模式' : '开启全局夜景模式'}
            </button>
          </div>
        </div>
        <NightHarbor />
      </header>
      <div className="co-list-head j-between">
        <div>
          <h3>暮色观景廊</h3>
          <p className="j-small">出发前查阅缆车运行公告，留出下山末班车的时间。</p>
        </div>
        <div className="j-row" role="group" aria-label="夜景范围">
          <button
            type="button"
            className="j-btn"
            aria-pressed={!onlyTopThree}
            onClick={() => setOnlyTopThree(false)}
          >
            全部 {all.length}
          </button>
          <button
            type="button"
            className="j-btn"
            aria-pressed={onlyTopThree}
            onClick={() => setOnlyTopThree(true)}
          >
            日本三大夜景
          </button>
        </div>
      </div>
      <div className="j-grid">
        {displayed.map((spot) => (
          <CollectionCard key={spot.id} spot={spot} tab="night-view" desk={desk} />
        ))}
      </div>
    </div>
  );
}

function SweetsCollection({ desk }: { desk: TravelDesk }) {
  const [city, setCity] = React.useState('all');
  const groups =
    city === 'all'
      ? SWEET_CITIES
      : SWEET_CITIES.filter(([name]) => name === city);

  return (
    <>
      <header className="co-feature co-sweets-feature">
        <div className="co-feature-copy">
          <div className="j-eyebrow">03 / A table for two</div>
          <h2 className="j-subtitle">抹茶芭菲与各地甜品手账</h2>
          <p className="j-lead">
            按《小市民》的步调在岐阜找一家甜品店，或像《时光饭》那样，让一顿饭决定今天走哪条街。
          </p>
          <p className="j-small">
            宇治的抹茶芭菲，札幌的汤咖喱与深夜芭菲，小樽的 LeTAO、六花亭，还有长崎蛋糕与土耳其饭。
          </p>
          <div className="j-row">
            <span className="j-tag">{SWEET_CITIES.length} 个城市分组</span>
            <span className="j-tag">
              {COLLECTIONS['sweets-parfait'].length} 处美食记录
            </span>
          </div>
        </div>
        <ParfaitDrawing />
      </header>
      <div className="co-list-head j-between">
        <h3>按城市翻阅菜单</h3>
        <label className="j-field co-sort">
          <span>城市筛选</span>
          <select
            className="j-input"
            value={city}
            onChange={(event) => setCity(event.currentTarget.value)}
          >
            <option value="all">全部城市</option>
            {SWEET_CITIES.map(([name, spots]) => (
              <option key={name} value={name}>
                {name} · {spots.length} 处
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="j-stack">
        {groups.map(([name, spots]) => (
          <section className="co-city" key={name} aria-label={name}>
            <div className="co-city-head j-between">
              <h3>{name}</h3>
              <span className="j-small">{spots.length} 处</span>
            </div>
            <div className="j-grid">
              {spots.map((spot) => (
                <CollectionCard
                  key={spot.id}
                  spot={spot}
                  tab="sweets-parfait"
                  desk={desk}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

type BathFilter = 'all' | OnsenMeta['privateBathType'];

const COMPARE_ROWS: ReadonlyArray<{
  name: string;
  read: (spot: OnsenSpot) => string;
}> = [
  { name: '所在地区', read: (spot) => `${spot.prefecture} · ${spot.city}` },
  { name: '私汤形式', read: (spot) => BATH_LABELS[spot.onsenMeta.privateBathType] },
  { name: '预算区间', read: (spot) => spot.onsenMeta.priceRangeJpy },
  { name: '泉质', read: (spot) => spot.onsenMeta.springQuality },
  { name: '旅馆与景观', read: (spot) => spot.onsenMeta.highlight },
  { name: '预约攻略', read: (spot) => spot.onsenMeta.bookingNotes },
  { name: '交通接驳', read: (spot) => spot.access },
  { name: '营业与入浴时间', read: (spot) => spot.openingHours },
  { name: '定休日', read: (spot) => spot.closedDays },
];

function OnsenCollection({ desk }: { desk: TravelDesk }) {
  const [bathFilter, setBathFilter] = React.useState<BathFilter>('all');
  const [ceiling, setCeiling] = React.useState(0);
  const [pair, setPair] = React.useState<[string, string]>(['', '']);
  const comparisonRef = React.useRef<HTMLElement>(null);

  const filtered = React.useMemo(
    () =>
      ONSEN_SPOTS.filter((spot) => {
        const type = spot.onsenMeta.privateBathType;
        if (bathFilter !== 'all' && type !== bathFilter && type !== 'both') {
          return false;
        }
        if (ceiling > 0) {
          const price = priceFloor(spot.onsenMeta.priceRangeJpy);
          return price !== undefined && price <= ceiling;
        }
        return true;
      }),
    [bathFilter, ceiling],
  );

  const left = filtered.find((spot) => spot.id === pair[0]) ?? filtered[0];
  const right =
    filtered.find((spot) => spot.id === pair[1] && spot.id !== left?.id) ??
    filtered.find((spot) => spot.id !== left?.id);

  function choose(side: 0 | 1, id: string, scroll = false) {
    const a = left?.id ?? '';
    const b = right?.id ?? '';
    if (side === 0) {
      setPair([id, id === b ? a : b]);
    } else {
      setPair([id === a ? b : a, id]);
    }
    if (scroll) {
      comparisonRef.current?.scrollIntoView?.({
        behavior: desk.reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }

  function resetFilters() {
    setBathFilter('all');
    setCeiling(0);
  }

  return (
    <>
      <header className="co-feature co-onsen-feature">
        <div className="co-feature-copy">
          <div className="j-eyebrow">04 / Private hot springs</div>
          <h2 className="j-subtitle">私汤温泉旅馆对比馆</h2>
          <p className="j-lead">
            从支笏湖与定山溪，到越后汤泽、下吕、岚山、大原、道后、云仙和嬉野。先选泡汤方式，再看接驳、泉质和住宿预算。
          </p>
          <p className="j-small">
            客室露天风吕随房型预订。贷切风吕通常按时段独立使用，订房时一并确认预约渠道和追加费用。
          </p>
        </div>
        <OnsenDrawing />
      </header>
      <section className="j-card co-onsen-filter" aria-label="温泉旅馆筛选">
        <div>
          <div className="j-eyebrow">Bath type / 私汤形式</div>
          <div className="j-row" role="group" aria-label="私汤形式筛选">
            {([
              ['all', '全部旅馆'],
              ['in-room-rotenburo', '客室露天'],
              ['reservable-kashikiri', '贷切风吕'],
              ['both', '两种都有'],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className="j-btn"
                aria-pressed={bathFilter === value}
                onClick={() => setBathFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="j-between">
          <label className="j-field co-sort">
            <span>标价起点上限</span>
            <select
              className="j-input"
              value={ceiling}
              onChange={(event) => setCeiling(Number(event.currentTarget.value))}
            >
              <option value={0}>不限预算</option>
              {[15000, 20000, 30000, 40000, 50000, 80000].map((value) => (
                <option key={value} value={value}>{yen(value)} 以内</option>
              ))}
            </select>
          </label>
          <span className="j-small" role="status">
            符合条件 {filtered.length} / {ONSEN_SPOTS.length} 家
          </span>
          <button
            type="button"
            className="j-btn"
            disabled={bathFilter === 'all' && ceiling === 0}
            onClick={resetFilters}
          >
            重置筛选
          </button>
        </div>
        <p className="j-small">
          按各旅馆标价中的首个住宿金额筛选。原始价格区间与计价单位保留在对比表中，请同时核对入住人数、餐食和房型。
        </p>
      </section>

      {left && right && (
        <section
          className="co-comparison"
          ref={comparisonRef}
          aria-labelledby="collection-comparison-heading"
        >
          <div className="co-list-head j-between">
            <h3 id="collection-comparison-heading">两家旅馆，逐项对照</h3>
            <button
              type="button"
              className="j-btn"
              onClick={() => setPair([right.id, left.id])}
            >
              A ⇄ B 交换
            </button>
          </div>
          <div className="co-pair">
            {([left, right] as const).map((spot, index) => (
              <label className="j-field" key={index}>
                <span>{index === 0 ? 'A 栏' : 'B 栏'} · 选择旅馆</span>
                <select
                  className="j-input"
                  value={spot.id}
                  onChange={(event) =>
                    choose(index === 0 ? 0 : 1, event.currentTarget.value)
                  }
                >
                  {filtered.map((hotel) => (
                    <option key={hotel.id} value={hotel.id}>
                      {hotel.nameZh}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <table className="co-table">
            <caption>私汤旅馆横向对比</caption>
            <thead>
              <tr>
                <th scope="col">
                  <span className="j-eyebrow">A</span>
                  <br />
                  {left.nameZh}
                </th>
                <th scope="col">
                  <span className="j-eyebrow">B</span>
                  <br />
                  {right.nameZh}
                </th>
              </tr>
            </thead>
            {COMPARE_ROWS.map((row) => (
              <tbody key={row.name}>
                <tr>
                  <th colSpan={2} scope="rowgroup">{row.name}</th>
                </tr>
                <tr>
                  <td>{row.read(left)}</td>
                  <td>{row.read(right)}</td>
                </tr>
              </tbody>
            ))}
            <tbody>
              <tr>
                <th colSpan={2} scope="rowgroup">安排到旅程</th>
              </tr>
              <tr>
                {[left, right].map((hotel) => (
                  <td key={hotel.id}>
                    <div className="co-table-actions">
                      <button
                        type="button"
                        className="j-btn"
                        onClick={() => desk.locate(hotel)}
                      >
                        地图定位
                      </button>
                      <button
                        type="button"
                        className="j-btn"
                        disabled={!desk.current || desk.planned.has(hotel.id)}
                        onClick={() => desk.add(hotel)}
                      >
                        {desk.planned.has(hotel.id)
                          ? `已在 Day ${desk.selectedDay}`
                          : `＋ Day ${desk.selectedDay}`}
                      </button>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </section>
      )}

      <div className="co-list-head j-between">
        <h3>温泉旅馆名录</h3>
        <span className="j-small">选择卡片上的 A / B 栏可更换对比对象。</span>
      </div>
      {filtered.length > 0 ? (
        <div className="j-grid">
          {filtered.map((spot) => (
            <CollectionCard
              key={spot.id}
              spot={spot}
              tab="private-onsen"
              desk={desk}
              {...(left && right
                ? {
                    compare: {
                      left: left.id === spot.id,
                      right: right.id === spot.id,
                      choose: (side: 0 | 1, id: string) => choose(side, id, true),
                    },
                  }
                : {})}
            />
          ))}
        </div>
      ) : (
        <div className="j-empty">
          <h3>这一预算下暂无匹配旅馆</h3>
          <p>可提高标价上限，或同时查看两种私汤形式。</p>
          <button type="button" className="j-btn j-primary" onClick={resetFilters}>
            查看全部旅馆
          </button>
        </div>
      )}
      {bathFilter === 'all' && ceiling === 0 && ONSEN_AREAS.length > 0 && (
        <section>
          <div className="co-list-head">
            <h3>温泉街与周边接驳</h3>
          </div>
          <div className="j-grid">
            {ONSEN_AREAS.map((spot) => (
              <CollectionCard
                key={spot.id}
                spot={spot}
                tab="private-onsen"
                desk={desk}
              />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

const collectionStyles = `
.co .co-masthead{padding:6px 0 19px;border-bottom:3px double var(--j-line)}
.co .co-masthead h1{margin:6px 0 8px}
.co .co-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:19px 0}
.co .co-tab{
  display:grid;
  grid-template-columns:auto minmax(0,1fr);
  gap:4px 10px;
  align-items:center;
  min-height:86px;
  padding:13px;
  background:var(--j-surface);
  color:var(--j-ink);
  border:1px solid var(--j-line);
  border-radius:10px;
  text-align:left;
  white-space:normal;
  transition:background-color .2s,border-color .2s;
}
.co .co-tab:hover{border-color:var(--j-accent)}
.co .co-tab[aria-selected="true"]{background:var(--j-ink);color:var(--j-paper);border-color:var(--j-ink)}
.co .co-tab-num{grid-row:1/3;font-family:var(--j-serif);font-size:24px;opacity:.65;line-height:1.1}
.co .co-tab-name{font-family:var(--j-serif);font-weight:700;font-size:16px;line-height:1.4}
.co .co-tab-sub{font-size:11px;letter-spacing:.08em;opacity:.8}
.co .co-panel{min-width:0}
.co .co-feature{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;align-items:center;background:var(--j-surface);border:1px solid var(--j-line);border-radius:13px;padding:clamp(15px,2.7vw,30px)}
.co .co-feature-copy{display:grid;gap:13px}
.co .co-wheel-feature{background-image:radial-gradient(ellipse at 16% 42%,var(--j-wash),transparent 58%)}
.co .co-wheel-stage{display:grid;justify-items:center;align-items:center;grid-template-columns:minmax(0,1fr);width:100%;min-width:0;text-align:center}
.co .co-wheel-stage>*{min-width:0;max-width:100%}
.co .co-wheel-stage svg,.co .co-wheel-stage canvas{height:auto;max-width:100%}
.co .co-wheel-stage :where(button,select){white-space:normal;max-width:100%}
.co .co-still-life{display:block;width:min(100%,265px);height:auto;justify-self:center}
.co .co-sweets-feature{background-image:radial-gradient(ellipse at 90% 40%,var(--j-wash),transparent 65%)}
.co .co-onsen-feature{background-image:linear-gradient(145deg,transparent,var(--j-wash))}
.co .co-list-head{margin:23px 0 15px}
.co .co-list-head h3,.co .co-city-head h3{font-size:21px}
.co .co-sort{width:220px;flex:0 1 220px}
.co .co-sort .j-input{font-size:14px}
.co .co-card{display:flex;flex-direction:column;gap:15px}
.co .co-card h3{font-size:21px;margin:7px 0 4px}
.co .co-card-ja{font-family:var(--j-serif);font-size:14px;line-height:1.7;color:var(--j-muted)}
.co .co-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;background:var(--j-wash);padding:13px;border-radius:9px}
.co .co-metrics>div{display:grid;gap:3px}
.co .co-metrics>div:last-child{grid-column:1/-1}
.co .co-metrics strong{font-family:var(--j-mono);font-size:23px;line-height:1.4;font-weight:600;color:var(--j-accent)}
.co .co-metrics strong small{font-family:var(--j-sans);font-size:13px;font-weight:500}
.co .co-metrics>div>span{color:var(--j-muted);font-size:12px}
.co .co-metrics .co-rating{color:var(--j-gold);font-family:var(--j-sans);font-size:19px;letter-spacing:.07em}
.co .co-rating>span{opacity:.6}
.co .co-access{padding-top:13px;border-top:1px dashed var(--j-line)}
.co .co-notes{font-size:14px;line-height:1.85}
.co .co-notes .j-stack{gap:9px}
.co .co-card-foot{display:grid;gap:10px;margin-top:auto}
.co .co-scene{font-family:var(--j-serif);font-size:15px;line-height:1.9}
.co .co-night{
  --j-paper:#10223a;
  --j-surface:#19334e;
  --j-ink:#f4f1e9;
  --j-muted:#bfd1e2;
  --j-line:#395875;
  --j-accent:#a7d7f2;
  --j-wash:#24435f;
  --j-warm:#ffb8a1;
  --j-gold:#f4d290;
  --j-shadow:0 10px 28px rgba(0,0,0,.14);
  color:var(--j-ink);
  border-radius:15px;
  background-color:#10223a;
  background-image:radial-gradient(circle at 17px 18px,rgba(218,237,255,.31) 0 1px,transparent 1.5px),radial-gradient(circle at 54px 39px,rgba(235,217,178,.21) 0 1px,transparent 1.5px),linear-gradient(150deg,#172e4c,#0d1d32);
  background-size:83px 83px,121px 121px,100% 100%;
  padding:clamp(12px,2.3vw,25px);
  color-scheme:dark;
}
.co .co-night-feature{background:linear-gradient(125deg,#193757,#162f50);border-color:#42627f}
.co .co-harbor{display:block;width:100%;height:auto}
.co .co-night .co-card{background:linear-gradient(150deg,rgba(30,59,87,.98),rgba(20,43,66,.98))}
.co .co-elevation{display:flex;flex-wrap:wrap;align-items:baseline;gap:7px;font-size:13px;color:var(--j-muted)}
.co .co-elevation strong{font-size:26px;color:var(--j-gold)}
.co .co-top-three{background:#f0d295;color:#1c3043;padding:4px 8px;font-size:12px;border-radius:5px;font-weight:600}
.co .co-wind{display:grid;gap:5px;padding:12px 13px;border:1px solid #6a6370;border-radius:8px;background:rgba(109,77,71,.18);font-size:13px;line-height:1.8}
.co .co-wind strong{color:var(--j-warm)}
.co .co-city{display:grid;gap:14px}
.co .co-city-head{border-bottom:1px solid var(--j-line);padding:12px 0}
.co .co-menu{display:grid;gap:6px;padding:15px;background:var(--j-wash);border-radius:9px}
.co .co-menu h4{font-size:18px}
.co .co-menu strong{font-size:20px;color:var(--j-accent);font-family:var(--j-mono)}
.co .co-menu small{font-size:12px;font-family:var(--j-sans);font-weight:400}
.co .co-onsen-filter{display:grid;gap:17px;margin-top:16px}
.co .co-onsen-filter .j-eyebrow{margin-bottom:8px}
.co .co-room-price{display:grid;gap:8px;justify-items:start;padding-bottom:12px;border-bottom:1px solid var(--j-line)}
.co .co-room-price strong{font-family:var(--j-serif);font-size:18px;color:var(--j-accent)}
.co .co-comparison{scroll-margin-top:90px}
.co .co-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:12px}
.co .co-pair .j-input{font-size:14px;padding:8px}
.co .co-table{border-collapse:collapse;width:100%;max-width:100%;table-layout:fixed;background:var(--j-surface);font-size:14px;line-height:1.8}
.co .co-table caption{padding:0 0 9px;text-align:left;color:var(--j-muted);font-size:12px}
.co .co-table th,.co .co-table td{width:50%;padding:12px 15px;border:1px solid var(--j-line);vertical-align:top;white-space:normal;overflow-wrap:anywhere}
.co .co-table thead th{font-family:var(--j-serif);font-size:17px;text-align:left}
.co .co-table tbody th{padding:7px 12px;background:var(--j-wash);color:var(--j-accent);text-align:center;font-weight:600;font-size:13px;letter-spacing:.08em}
.co .co-table-actions{display:flex;flex-wrap:wrap;gap:7px}
.co .co-table-actions .j-btn{flex:1 1 112px}
.co .co-compare-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.co .co-compare-actions .j-btn{font-size:12px}
.co[data-reduced="true"] .co-tab{transition:none}
@container travel-journal (min-width:650px){
  .co .co-tabs{grid-template-columns:repeat(4,minmax(0,1fr))}
  .co .co-feature{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)}
  .co .co-wheel-feature{grid-template-columns:minmax(280px,.9fr) minmax(0,1.1fr)}
}
@container travel-journal (min-width:1040px){
  .co .co-metrics{grid-template-columns:repeat(3,minmax(0,1fr))}
  .co .co-metrics>div:last-child{grid-column:auto}
  .co .co-metrics .co-rating{font-size:16px;letter-spacing:0}
}
@container travel-journal (max-width:400px){
  .co .co-tab{padding:10px 9px;gap:3px 7px;min-height:76px}
  .co .co-tab-num{font-size:19px}
  .co .co-tab-name{font-size:14px}
  .co .co-tab-sub{font-size:10px}
  .co .co-table{font-size:13px}
  .co .co-table th,.co .co-table td{padding:9px 8px}
  .co .co-table thead th{font-size:15px}
  .co .co-table-actions .j-btn{padding:7px 3px;font-size:12px}
  .co .co-sort{width:100%;flex-basis:100%}
  .co .co-wheel-feature{padding:12px}
  .co .co-wheel-stage>div{max-width:100%}
  .co .co-wheel-stage :where(div,section,footer){min-width:0;max-width:100%}
  .co .co-night .co-card{padding:13px}
}
@media(prefers-reduced-motion:reduce){.co .co-tab{transition:none}}
`;

export function SpecialCollectionsView({
  onOpenStampModal,
}: SpecialCollectionsViewProps) {
  const desk = useTravelDesk(onOpenStampModal);
  const activeTab = useTravelStore((state) => state.activeCollectionTab);
  const setActiveTab = useTravelStore((state) => state.setActiveCollectionTab);
  const tabPrefix = React.useId();
  const tabRefs = React.useRef<Partial<Record<CollectionTabId, HTMLButtonElement | null>>>({});

  function handleTabsKey(event: React.KeyboardEvent<HTMLDivElement>) {
    const index = TABS.findIndex((tab) => tab.id === activeTab);
    let next = index;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = (index + 1) % TABS.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        next = (index - 1 + TABS.length) % TABS.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = TABS.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const destination = TABS[next];
    if (destination) {
      setActiveTab(destination.id);
      tabRefs.current[destination.id]?.focus();
    }
  }

  return (
    <TravelJournal desk={desk} className="co" label="四大主题收藏馆">
      <style>{collectionStyles}</style>
      <header className="co-masthead j-between">
        <div>
          <div className="j-eyebrow">03 / Special collections</div>
          <h1 className="j-title">旅途收藏馆</h1>
          <p className="j-lead">四种翻阅日本的方式，随时收进当天的行程。</p>
        </div>
        <TravelDayPicker desk={desk} />
      </header>
      <div
        className="co-tabs"
        role="tablist"
        aria-label="收藏馆主题"
        onKeyDown={handleTabsKey}
      >
        {TABS.map((tab) => (
          <button
            type="button"
            role="tab"
            key={tab.id}
            id={`${tabPrefix}-tab-${tab.id}`}
            aria-selected={activeTab === tab.id}
            aria-controls={`${tabPrefix}-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            className="co-tab"
            ref={(node) => {
              tabRefs.current[tab.id] = node;
            }}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="co-tab-num">{tab.number}</span>
            <span className="co-tab-name">{tab.title}</span>
            <span className="co-tab-sub" lang="ja">
              {tab.japanese} · {COLLECTIONS[tab.id].length}
            </span>
          </button>
        ))}
      </div>
      {TABS.map((tab) => (
        <div
          id={`${tabPrefix}-panel-${tab.id}`}
          key={tab.id}
          className="co-panel"
          role="tabpanel"
          aria-labelledby={`${tabPrefix}-tab-${tab.id}`}
          hidden={activeTab !== tab.id}
          tabIndex={activeTab === tab.id ? 0 : -1}
        >
          {activeTab === tab.id && tab.id === 'ferris-wheel' && (
            <FerrisCollection desk={desk} />
          )}
          {activeTab === tab.id && tab.id === 'night-view' && (
            <NightCollection desk={desk} />
          )}
          {activeTab === tab.id && tab.id === 'sweets-parfait' && (
            <SweetsCollection desk={desk} />
          )}
          {activeTab === tab.id && tab.id === 'private-onsen' && (
            <OnsenCollection desk={desk} />
          )}
        </div>
      ))}
    </TravelJournal>
  );
}
