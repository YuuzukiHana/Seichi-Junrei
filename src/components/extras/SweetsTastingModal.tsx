import * as React from 'react';
import { createPortal } from 'react-dom';
import {
  SWEETS_GUIDE_AS_OF,
  SWEETS_TASTING_DOSSIERS,
} from '../../data/sweets-tasting-guide';
import type {
  SweetsChapter,
  SweetsDossier,
  SweetsFlavorProfile,
} from '../../data/sweets-tasting-guide';
import type { RegionId, Season } from '../../types/travel';

// 按内联旅行契约与 POI 索引静态核对，未执行本机编译及视口实测。

export interface SweetsTastingModalProps {
  open: boolean;
  season: Season;
  onClose: () => void;
  onAddSpotToDay?: (poiId: string) => void;
}

type ChapterFilter = 'all' | SweetsChapter;
type FlavorKey = keyof SweetsFlavorProfile;
type SortKey = 'guide' | FlavorKey;
type AddState = 'sending' | 'sent' | 'error';

interface ChapterOption {
  value: ChapterFilter;
  label: string;
}

interface RadarAxis {
  key: FlavorKey;
  label: string;
  x: number;
  y: number;
}

const CHAPTERS: readonly ChapterOption[] = [
  { value: 'all', label: '全部' },
  { value: 'uji', label: '宇治抹茶' },
  { value: 'gifu', label: '岐阜小市民' },
  { value: 'sapporo', label: '札幌深夜芭菲' },
  { value: 'otaru', label: '小樽甜品' },
  { value: 'nagasaki', label: '长崎洋果子' },
  { value: 'apple-wagashi', label: '东北苹果派与京都和果子' },
  { value: 'kanto', label: '东京与川越' },
  { value: 'dogo', label: '松山道后' },
];

const REGION_NAMES: Record<RegionId, string> = {
  hokkaido: '北海道',
  tohoku: '东北',
  kanto: '关东',
  chubu: '中部',
  kansai: '关西',
  'chugoku-shikoku': '中国·四国',
  kyushu: '九州',
};

const SEASON_NAMES: Record<Season, string> = {
  winter: '冬季',
  summer: '夏季',
};

const SORT_OPTIONS: readonly { value: SortKey; label: string }[] = [
  { value: 'guide', label: '手账顺序' },
  { value: 'queueIntensity', label: '排队热度低优先' },
  { value: 'sweetness', label: '甜度低优先' },
  { value: 'teaOrRoast', label: '茶韵焙香浓优先' },
  { value: 'creaminess', label: '奶香浓郁优先' },
  { value: 'seasonalRarity', label: '季节限定优先' },
];

const AXES: readonly RadarAxis[] = [
  { key: 'sweetness', label: '甜度', x: 170, y: 15 },
  { key: 'teaOrRoast', label: '茶韵焙香', x: 299, y: 99 },
  { key: 'creaminess', label: '奶香浓郁', x: 246, y: 238 },
  { key: 'seasonalRarity', label: '季节限定', x: 94, y: 238 },
  { key: 'queueIntensity', label: '排队热度', x: 41, y: 99 },
];

const CHAPTER_COLORS: Record<SweetsChapter, { ink: string; tint: string }> = {
  uji: { ink: '#426044', tint: '#e7efdb' },
  gifu: { ink: '#94505a', tint: '#f8e4e6' },
  sapporo: { ink: '#5c537e', tint: '#ede8f6' },
  otaru: { ink: '#3e6377', tint: '#e2eff4' },
  nagasaki: { ink: '#8b562e', tint: '#f7ead4' },
  'apple-wagashi': { ink: '#975043', tint: '#f8e4dc' },
  kanto: { ink: '#805445', tint: '#f4e3d9' },
  dogo: { ink: '#925519', tint: '#faebcf' },
};

const JPY_FORMATTER = new Intl.NumberFormat('ja-JP', {
  style: 'currency',
  currency: 'JPY',
  maximumFractionDigits: 0,
});

function yen(value: number): string {
  return JPY_FORMATTER.format(value);
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s・·／/「」『』【】《》、，。()（）［］[\]〜～\-_.]/g, '');
}

function searchableContent(shop: SweetsDossier): string {
  return normalizeSearch(
    [
      shop.nameZh,
      shop.nameJa,
      shop.city,
      REGION_NAMES[shop.region],
      shop.pairingWork,
      shop.addressJa,
      shop.searchKeywords,
      shop.instagramKeyword,
      shop.tastingNote,
      shop.winterSpecial,
      shop.summerSpecial,
      ...shop.signatureItems.map((item) => `${item.nameZh} ${item.nameJa}`),
    ].join(' '),
  );
}

const SEARCH_INDEX = new Map<string, string>(
  SWEETS_TASTING_DOSSIERS.map((shop): [string, string] => [
    shop.id,
    searchableContent(shop),
  ]),
);

const CHAPTER_COUNTS = new Map<ChapterFilter, number>(
  CHAPTERS.map((chapter): [ChapterFilter, number] => [
    chapter.value,
    chapter.value === 'all'
      ? SWEETS_TASTING_DOSSIERS.length
      : SWEETS_TASTING_DOSSIERS.filter((shop) => shop.chapter === chapter.value).length,
  ]),
);

function PatisserieMark() {
  return (
    <svg
      className="stg-mark"
      viewBox="0 0 68 78"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="32" cy="70" rx="24" ry="4" fill="#e9d9c6" />
      <path
        d="M48 31 59 9M59 9c-2-1-1-5 1-6 3-2 5 0 5 3 0 3-3 5-6 3Z"
        stroke="#8f7259"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13 29c1-8 9-13 16-11 3-9 15-9 19 0 6 1 9 6 8 11"
        fill="#f9e7d2"
        stroke="#765643"
        strokeWidth="1.8"
      />
      <circle cx="25" cy="21" r="9.5" fill="#a9bc87" stroke="#53694a" strokeWidth="1.5" />
      <circle cx="41" cy="20" r="10" fill="#f8d9dc" stroke="#a45c66" strokeWidth="1.5" />
      <path
        d="M31 12c-4-4-5-9-3-11 4 1 7 4 7 10m1 0c2-6 7-8 11-7-1 4-5 7-11 7Z"
        fill="#779661"
        stroke="#48633e"
        strokeWidth="1.4"
      />
      <circle cx="35" cy="13" r="6.7" fill="#b44c55" stroke="#793c40" strokeWidth="1.5" />
      <path d="M32 10c1-1 2-1 3-1" stroke="#fff3e3" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M10 29h48c-2 13-9 24-21 28v9l9 3H22l9-3v-9C19 53 12 42 10 29Z"
        fill="#fffbf2"
        stroke="#765643"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M14 34c10 5 17-3 26 0 5 2 10 2 14 0-1 4-2 7-4 10-11 2-23-4-32 0-2-3-3-6-4-10Z"
        fill="#c0ce9f"
      />
      <path
        d="M20 46c8-3 19 2 28 0-4 5-9 8-14 9-6-1-10-4-14-9Z"
        fill="#d69087"
      />
      <path d="M17 32c1 6 4 11 8 15" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M8 28h52" stroke="#765643" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CopyIcon({ checked = false }: { checked?: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {checked ? (
        <path d="m5 12 4 4L19 6" />
      ) : (
        <>
          <rect x="8" y="8" width="12" height="13" rx="2" />
          <path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
        </>
      )}
    </svg>
  );
}

function SeasonIcon({ season }: { season: Season }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {season === 'winter' ? (
        <>
          <path d="M12 2v20M3.34 7l17.32 10M3.34 17l17.32-10" />
          <path d="m9 4 3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4M18 19l-1-4 4-1M6 19l1-4-4-1M21 10l-4-1 1-4" />
        </>
      ) : (
        <>
          <circle cx="12" cy="12" r="4.3" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2.1 2.1M16.9 16.9 19 19M5 19l2.1-2.1M16.9 7.1 19 5" />
        </>
      )}
    </svg>
  );
}

function ExternalLink({
  href,
  children,
  className = '',
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
      <span className="stg-arrow" aria-hidden="true">↗</span>
    </a>
  );
}

interface CopyTextProps {
  value: string;
  label: string;
  prominent?: boolean;
}

function CopyText({ value, label, prominent = false }: CopyTextProps) {
  const valueRef = React.useRef<HTMLSpanElement>(null);
  const [status, setStatus] = React.useState<'idle' | 'writing' | 'copied' | 'manual'>('idle');

  React.useEffect(() => {
    if (status !== 'copied') return;

    const timer = window.setTimeout(() => setStatus('idle'), 2000);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    if (status === 'writing') return;

    setStatus('writing');

    try {
      await navigator.clipboard.writeText(value);
      if (valueRef.current?.isConnected) setStatus('copied');
    } catch {
      const element = valueRef.current;
      if (!element?.isConnected) return;

      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(element);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      setStatus('manual');
    }
  }

  return (
    <div className={`stg-copy${prominent ? ' stg-copy-large' : ''}`}>
      <span className="stg-copy-value" ref={valueRef} lang="ja">
        {value}
      </span>
      <button
        type="button"
        className="stg-copy-button"
        onClick={() => void copy()}
        disabled={status === 'writing'}
        aria-label={`${label} ${value}`}
        data-copied={status === 'copied' ? 'yes' : 'no'}
      >
        <CopyIcon checked={status === 'copied'} />
        <span>{status === 'copied' ? '已复制' : status === 'writing' ? '复制中' : label}</span>
      </button>
      <span
        className={status === 'manual' ? 'stg-copy-help' : 'stg-sr'}
        role="status"
        aria-live="polite"
      >
        {status === 'manual'
          ? '浏览器未开放剪贴板权限。请长按日文复制，或使用 Ctrl+C。'
          : status === 'copied'
            ? '日文已复制到剪贴板'
            : ''}
      </span>
    </div>
  );
}

const RADAR_CX = 170;
const RADAR_CY = 136;
const RADAR_RADIUS = 89;

function radarPoint(index: number, scale: number): { x: number; y: number } {
  const angle = -Math.PI / 2 + (index * Math.PI * 2) / AXES.length;

  return {
    x: RADAR_CX + Math.cos(angle) * RADAR_RADIUS * scale,
    y: RADAR_CY + Math.sin(angle) * RADAR_RADIUS * scale,
  };
}

function polygonPoints(scales: readonly number[]): string {
  return scales
    .map((scale, index) => {
      const point = radarPoint(index, scale);
      return `${point.x.toFixed(2)},${point.y.toFixed(2)}`;
    })
    .join(' ');
}

function FlavorRadar({
  flavor,
  shopName,
}: {
  flavor: SweetsFlavorProfile;
  shopName: string;
}) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const titleId = `stg-radar-title-${uid}`;
  const descriptionId = `stg-radar-description-${uid}`;
  const gradientId = `stg-radar-gradient-${uid}`;

  const values = AXES.map(({ key }) => flavor[key]);
  const outline = polygonPoints(values.map((value) => value / 100));
  const description = AXES.map(({ key, label }) => `${label}${flavor[key]}分`).join('，');

  return (
    <figure className="stg-radar">
      <figcaption>
        <span>五维风味雷达</span>
        <span className="stg-small-caps">01 — 100</span>
      </figcaption>
      <svg
        viewBox="0 0 340 268"
        className="stg-radar-svg"
        role="img"
        aria-labelledby={`${titleId} ${descriptionId}`}
        focusable="false"
      >
        <title id={titleId}>{shopName}的五维风味雷达</title>
        <desc id={descriptionId}>{description}。各维满分100分。</desc>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0.75" y2="1">
            <stop offset="0%" stopColor="var(--stg-accent)" stopOpacity="0.46" />
            <stop offset="100%" stopColor="var(--stg-accent)" stopOpacity="0.12" />
          </linearGradient>
        </defs>
        {[100, 80, 60, 40, 20].map((level) => (
          <polygon
            key={level}
            points={polygonPoints(AXES.map(() => level / 100))}
            fill={level === 100 ? '#fffdf7' : 'none'}
            stroke={level === 100 ? '#b9b0a1' : '#d9d1c4'}
            strokeWidth={level === 100 ? 1.25 : 1}
            strokeDasharray={level === 100 ? undefined : '3 3'}
            strokeLinejoin="round"
          />
        ))}
        {AXES.map(({ key }, index) => {
          const point = radarPoint(index, 1);

          return (
            <line
              key={key}
              x1={RADAR_CX}
              y1={RADAR_CY}
              x2={point.x}
              y2={point.y}
              stroke="#d3c8b7"
              strokeWidth="1"
            />
          );
        })}
        <polygon
          points={outline}
          fill={`url(#${gradientId})`}
          stroke="var(--stg-accent)"
          strokeWidth="2.7"
          strokeLinejoin="round"
        />
        {AXES.map(({ key }, index) => {
          const point = radarPoint(index, flavor[key] / 100);

          return (
            <circle
              key={key}
              cx={point.x}
              cy={point.y}
              r="4.1"
              fill="#fffdf7"
              stroke="var(--stg-accent)"
              strokeWidth="2.3"
            />
          );
        })}
        {AXES.map(({ key, label, x, y }) => (
          <g key={key} textAnchor="middle">
            <text x={x} y={y} fill="#65574a" fontSize="14" fontWeight="600">
              {label}
            </text>
            <text
              x={x}
              y={y + 19}
              fill="var(--stg-accent)"
              fontSize="18"
              fontWeight="700"
              fontFamily="Georgia, serif"
            >
              {flavor[key]}
            </text>
          </g>
        ))}
      </svg>
      <p className="stg-radar-note">
        每圈20分 · 编辑口味评估
        <br />
        排队热度越高，越建议预留时间。
      </p>
    </figure>
  );
}

function SeasonalCards({
  shop,
  season,
}: {
  shop: SweetsDossier;
  season: Season;
}) {
  const seasons: readonly Season[] =
    season === 'winter' ? ['winter', 'summer'] : ['summer', 'winter'];

  return (
    <section className="stg-seasons" aria-label="冬夏两季甜点推荐">
      {seasons.map((item) => (
        <article
          key={item}
          className={`stg-season stg-season-${item}`}
          data-current={season === item ? 'yes' : 'no'}
        >
          <div className="stg-season-heading">
            <SeasonIcon season={item} />
            <h4>{SEASON_NAMES[item]}</h4>
            {season === item && <span className="stg-current-season">本季</span>}
            <span className="stg-season-kind">{shop.seasonLabels[item]}</span>
          </div>
          <p>{item === 'winter' ? shop.winterSpecial : shop.summerSpecial}</p>
        </article>
      ))}
    </section>
  );
}

function SignatureMenu({ shop }: { shop: SweetsDossier }) {
  return (
    <section className="stg-menu" aria-label="招牌与价格">
      <div className="stg-section-line">
        <h4>招牌菜单</h4>
        <span>日元参考价</span>
      </div>
      <ol className="stg-dishes">
        {shop.signatureItems.map((item, index) => (
          <li key={`${item.nameJa}-${index}`} className="stg-dish">
            <div className="stg-dish-top">
              <span className="stg-dish-name">{item.nameZh}</span>
              <strong className="stg-price">{yen(item.priceJpy)}</strong>
            </div>
            <CopyText value={item.nameJa} label="复制菜名" />
            <div className="stg-dish-unit">{item.unit}</div>
          </li>
        ))}
      </ol>
      <p className="stg-price-note">
        套餐、礼盒与单品分别计价。实际金额及当日库存以门店为准。
      </p>
    </section>
  );
}

function ShopReading({
  shop,
  season,
  number,
}: {
  shop: SweetsDossier;
  season: Season;
  number: number;
}) {
  return (
    <article
      className="stg-reading"
      tabIndex={0}
      aria-label={`${shop.nameZh}的味觉档案`}
    >
      <div className="stg-reading-inner">
        <div className="stg-identity">
          <div className="stg-region-line">
            <span className="stg-number">NO. {String(number).padStart(2, '0')}</span>
            <span>{REGION_NAMES[shop.region]}</span>
            <span aria-hidden="true">·</span>
            <span>{shop.city}</span>
            <span className="stg-catalog-state">
              {shop.linkedPoiId ? '行程图鉴已收录' : '沿线增补'}
            </span>
          </div>
          <h3>{shop.nameZh}</h3>
          <div className="stg-ja-name" lang="ja">{shop.nameJa}</div>
          <div className="stg-address">
            <ExternalLink href={shop.googleMapsUrl}>
              <span lang="ja">{shop.addressJa}</span>
            </ExternalLink>
          </div>
          <div className="stg-work">
            <span>巡礼搭配</span>
            <strong>{shop.pairingWork}</strong>
          </div>
        </div>

        <section className="stg-taste">
          <span className="stg-small-caps">TASTING NOTES</span>
          <p>{shop.tastingNote}</p>
        </section>

        <div className="stg-feature">
          <SignatureMenu shop={shop} />
          <FlavorRadar flavor={shop.flavorProfile} shopName={shop.nameZh} />
        </div>

        <SeasonalCards shop={shop} season={season} />

        <section className="stg-queue">
          <div className="stg-section-line">
            <h4>取号与错峰</h4>
            <span className="stg-queue-rating">
              排队热度 {shop.flavorProfile.queueIntensity}/100
            </span>
          </div>
          <p>{shop.queueStrategy}</p>
          <div className="stg-warning">
            <strong>店休与注意事项</strong>
            <p>{shop.closedDaysWarning}</p>
          </div>
        </section>

        <section className="stg-order" aria-label="日文点单卡">
          <div className="stg-section-line">
            <h4>日文点单卡</h4>
            <span lang="ja">ご注文</span>
          </div>
          <CopyText value={shop.orderingPhraseJa} label="复制整句" prominent />
        </section>

        <section className="stg-outside" aria-label="门店外部链接">
          <div className="stg-section-line">
            <h4>去看实拍</h4>
            <span>打开新页面</span>
          </div>
          <div className="stg-links">
            <ExternalLink href={shop.tabelogUrl}>Tabelog</ExternalLink>
            <ExternalLink href={shop.xSearchUrl}>X 实拍</ExternalLink>
            <ExternalLink href={shop.instagramSearchUrl}>Instagram</ExternalLink>
            <ExternalLink href={shop.youtubeSearchUrl}>YouTube 探店</ExternalLink>
          </div>
          <div className="stg-keywords">
            <span lang="ja">{shop.searchKeywords}</span>
            <span>{shop.instagramKeyword}</span>
          </div>
        </section>

        <details className="stg-sources">
          <summary>核查资料与价格出处 · {shop.sources.length} 项</summary>
          <ul>
            {shop.sources.map((source) => (
              <li key={source.url}>
                <ExternalLink href={source.url}>{source.label}</ExternalLink>
              </li>
            ))}
            <li>
              <ExternalLink href={shop.tabelogSearchUrl}>
                Tabelog 店名检索
              </ExternalLink>
            </li>
          </ul>
        </details>

        <p className="stg-editorial">
          资料核对至 {SWEETS_GUIDE_AS_OF}。时令限定按店方销售计划标注，往季记录用于寻找复售线索。
          巡礼搭配包括同城选店。雷达数值反映编辑判断，等候情况请查看当天的门店信息。
        </p>
      </div>
    </article>
  );
}

interface BookProps {
  season: Season;
  onClose: () => void;
  onAddSpotToDay?: ((poiId: string) => void) | undefined;
}

function SweetsBook({ season, onClose, onAddSpotToDay }: BookProps) {
  const uid = React.useId();
  const titleId = `${uid}-title`;
  const descriptionId = `${uid}-description`;
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const listRef = React.useRef<HTMLElement>(null);
  const backdropStart = React.useRef(false);
  const addedOrPending = React.useRef(new Set<string>());

  const [chapter, setChapter] = React.useState<ChapterFilter>('all');
  const [city, setCity] = React.useState('');
  const [query, setQuery] = React.useState('');
  const [sort, setSort] = React.useState<SortKey>('guide');
  const [selectedId, setSelectedId] = React.useState('');
  const [addStates, setAddStates] = React.useState<Record<string, AddState>>({});

  const chapterShops = React.useMemo(
    () =>
      SWEETS_TASTING_DOSSIERS.filter(
        (shop) => chapter === 'all' || shop.chapter === chapter,
      ),
    [chapter],
  );

  const cities = React.useMemo(
    () => Array.from(new Set(chapterShops.map((shop) => shop.city))),
    [chapterShops],
  );

  const shops = React.useMemo(() => {
    const terms = query.trim().split(/\s+/).map(normalizeSearch).filter(Boolean);

    const list = chapterShops.filter((shop) => {
      if (city && shop.city !== city) return false;
      const content = SEARCH_INDEX.get(shop.id) ?? '';
      return terms.every((term) => content.includes(term));
    });

    if (sort !== 'guide') {
      const key: FlavorKey = sort;
      const direction = key === 'sweetness' || key === 'queueIntensity' ? 1 : -1;
      list.sort((first, second) => {
        const difference = first.flavorProfile[key] - second.flavorProfile[key];
        return difference * direction;
      });
    }

    return list;
  }, [chapterShops, city, query, sort]);

  const selected = shops.find((shop) => shop.id === selectedId) ?? shops[0];
  const selectedIndex = selected ? shops.indexOf(selected) : -1;
  const catalogNumber = selected ? SWEETS_TASTING_DOSSIERS.indexOf(selected) + 1 : 0;
  const selectedPoi = selected?.linkedPoiId;
  const addState = selectedPoi ? addStates[selectedPoi] : undefined;

  const colors = CHAPTER_COLORS[selected?.chapter ?? 'uji'];
  const colorStyle = {
    '--stg-accent': colors.ink,
    '--stg-tint': colors.tint,
  } as React.CSSProperties;

  React.useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const body = document.body;
    const root = document.documentElement;
    const bodyOverflow = body.style.overflow;
    const rootOverflow = root.style.overflow;
    const bodyPadding = body.style.paddingRight;
    const scrollbarWidth = Math.max(0, window.innerWidth - root.clientWidth);

    if (scrollbarWidth > 0 && root.clientWidth > 0) {
      const padding = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${padding + scrollbarWidth}px`;
    }

    body.style.overflow = 'hidden';
    root.style.overflow = 'hidden';

    let nativeModal = false;

    if (typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
        nativeModal = true;
      } catch {
        dialog.setAttribute('open', '');
      }
    } else {
      dialog.setAttribute('open', '');
    }

    closeRef.current?.focus({ preventScroll: true });

    function handleKeyboard(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeRef.current?.click();
        return;
      }

      if (event.key !== 'Tab' || !dialog) return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], summary, [tabindex="0"]',
        ),
      ).filter((element) => {
        if (element.hidden || element.getAttribute('aria-hidden') === 'true') return false;
        return element.getClientRects().length > 0;
      });

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (!first || !last) return;

      if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function keepFocusInside(event: FocusEvent) {
      if (
        !nativeModal &&
        dialog &&
        event.target instanceof Node &&
        !dialog.contains(event.target)
      ) {
        closeRef.current?.focus({ preventScroll: true });
      }
    }

    document.addEventListener('keydown', handleKeyboard, true);
    document.addEventListener('focusin', keepFocusInside);

    return () => {
      document.removeEventListener('keydown', handleKeyboard, true);
      document.removeEventListener('focusin', keepFocusInside);

      if (nativeModal && dialog.open && typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }

      body.style.overflow = bodyOverflow;
      root.style.overflow = rootOverflow;
      body.style.paddingRight = bodyPadding;

      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, []);

  React.useLayoutEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="true"]');

    if (!list || !current || list.clientHeight === 0) return;

    const listBox = list.getBoundingClientRect();
    const itemBox = current.getBoundingClientRect();

    if (itemBox.top < listBox.top) {
      list.scrollTop -= listBox.top - itemBox.top + 8;
    } else if (itemBox.bottom > listBox.bottom) {
      list.scrollTop += itemBox.bottom - listBox.bottom + 8;
    }
  }, [selected?.id, shops]);

  function changeChapter(next: ChapterFilter) {
    setChapter(next);
    setCity('');
    setQuery('');
    setSelectedId('');
  }

  function resetFilters() {
    setChapter('all');
    setCity('');
    setQuery('');
    setSort('guide');
    setSelectedId('');
  }

  function turnPage(direction: -1 | 1) {
    if (shops.length < 2) return;

    const nextIndex = (selectedIndex + direction + shops.length) % shops.length;
    const next = shops[nextIndex];

    if (next) setSelectedId(next.id);
  }

  async function addCurrentSpot() {
    if (!selectedPoi || !onAddSpotToDay || addedOrPending.current.has(selectedPoi)) return;

    const poiId = selectedPoi;

    addedOrPending.current.add(poiId);
    setAddStates((previous) => ({ ...previous, [poiId]: 'sending' }));

    try {
      await onAddSpotToDay(poiId);
      setAddStates((previous) => ({ ...previous, [poiId]: 'sent' }));
    } catch {
      addedOrPending.current.delete(poiId);
      setAddStates((previous) => ({ ...previous, [poiId]: 'error' }));
    }
  }

  const addLabel = !onAddSpotToDay
    ? '当前仅供浏览'
    : addState === 'sending'
      ? '正在提交'
      : addState === 'sent'
        ? '✓ 已提交至日程'
        : addState === 'error'
          ? '重新加入日程'
          : '＋ 加入当前日程';

  const resultCount = shops.length;
  const hasFilters = chapter !== 'all' || city !== '' || query !== '' || sort !== 'guide';

  return (
    <dialog
      ref={dialogRef}
      className="stg-dialog"
      style={colorStyle}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        backdropStart.current = event.target === event.currentTarget;
      }}
      onPointerCancel={() => {
        backdropStart.current = false;
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget && backdropStart.current) onClose();
        backdropStart.current = false;
      }}
    >
      <style>{SWEETS_STYLES}</style>
      <div className="stg-paper">
        <header className="stg-head">
          <PatisserieMark />
          <div className="stg-title-wrap">
            <div className="stg-kicker">甘味と喫茶の旅 · JAPAN</div>
            <h2 id={titleId}>甜品与咖啡馆手账</h2>
          </div>
          <div className="stg-issue">
            <span className="stg-issue-season">
              <SeasonIcon season={season} />
              {SEASON_NAMES[season]}选味
            </span>
            <small>{SWEETS_TASTING_DOSSIERS.length} 家 · 七地巡礼</small>
          </div>
          <button
            type="button"
            ref={closeRef}
            className="stg-close"
            onClick={onClose}
            aria-label="关闭甜品手账"
            title="关闭（Esc）"
          >
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M5 5l14 14M19 5 5 19" />
            </svg>
          </button>
        </header>

        <p id={descriptionId} className="stg-sr">
          按专题或城市选择店铺，查看招牌价格、风味雷达、冬夏推荐与日文点单卡。按Escape关闭。
        </p>

        <section className="stg-controls" aria-label="筛选甜品店">
          <div className="stg-chapters" role="group" aria-label="巡礼专题">
            {CHAPTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                className="stg-chip"
                aria-pressed={chapter === option.value}
                onClick={() => changeChapter(option.value)}
              >
                {option.label}
                <span>{CHAPTER_COUNTS.get(option.value) ?? 0}</span>
              </button>
            ))}
          </div>

          <div className="stg-fields">
            <select
              className="stg-mobile-chapter"
              aria-label="选择巡礼专题"
              value={chapter}
              onChange={(event) => changeChapter(event.target.value as ChapterFilter)}
            >
              {CHAPTERS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label} · {CHAPTER_COUNTS.get(option.value) ?? 0}
                </option>
              ))}
            </select>

            <select
              className="stg-city"
              aria-label="按城市筛选"
              value={city}
              onChange={(event) => {
                setCity(event.target.value);
                setSelectedId('');
              }}
            >
              <option value="">全部城市</option>
              {cities.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>

            <label className="stg-search">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="10" cy="10" r="6.5" />
                <path d="m15 15 6 6" />
              </svg>
              <span>搜索</span>
              <input
                type="search"
                value={query}
                autoComplete="off"
                aria-label="搜索店名、作品、城市或甜点"
                title="输入店名、作品、城市或甜点"
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSelectedId('');
                }}
              />
            </label>

            <select
              className="stg-sort"
              aria-label="风味排序"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as SortKey);
                setSelectedId('');
              }}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>

            <select
              className="stg-mobile-shop"
              aria-label="选择店铺"
              disabled={!selected}
              value={selected?.id ?? ''}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              {!selected && <option value="">没有符合的店铺</option>}
              {shops.map((shop, index) => (
                <option key={shop.id} value={shop.id}>
                  {index + 1}/{resultCount} · {shop.nameZh}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="stg-reset"
              disabled={!hasFilters}
              onClick={resetFilters}
            >
              重置
            </button>
          </div>
        </section>

        <div className="stg-workspace">
          <nav ref={listRef} className="stg-list" aria-label="甜品店目录">
            <div className="stg-list-heading">
              <span>本辑目录</span>
              <span>{resultCount} 家</span>
            </div>
            {shops.map((shop, index) => (
              <button
                key={shop.id}
                type="button"
                className="stg-list-item"
                aria-current={selected?.id === shop.id ? 'true' : undefined}
                aria-label={`查看${shop.nameZh}`}
                onClick={() => setSelectedId(shop.id)}
              >
                <span className="stg-list-meta">
                  <span>{String(index + 1).padStart(2, '0')} / {shop.city}</span>
                  <span>{yen(shop.signatureItems[0].priceJpy)}</span>
                </span>
                <strong>{shop.nameZh}</strong>
                <span className="stg-list-dish">
                  {shop.signatureItems[0].nameZh}
                </span>
              </button>
            ))}
          </nav>

          {selected ? (
            <div className="stg-detail">
              <span className="stg-sr" role="status" aria-live="polite" aria-atomic="true">
                {selected.nameZh}，第{selectedIndex + 1}家，共{resultCount}家
              </span>

              <ShopReading
                key={selected.id}
                shop={selected}
                season={season}
                number={catalogNumber}
              />

              <footer className="stg-footer">
                <div className="stg-turn">
                  <button
                    type="button"
                    className="stg-page"
                    disabled={resultCount < 2}
                    onClick={() => turnPage(-1)}
                    aria-label="上一家店"
                    title="上一家店"
                  >
                    <span aria-hidden="true">←</span>
                  </button>
                  <span className="stg-position">
                    {selectedIndex + 1}<span> / </span>{resultCount}
                  </span>
                  <button
                    type="button"
                    className="stg-page"
                    disabled={resultCount < 2}
                    onClick={() => turnPage(1)}
                    aria-label="下一家店"
                    title="下一家店"
                  >
                    <span aria-hidden="true">→</span>
                  </button>
                </div>

                <div className="stg-action">
                  {selectedPoi ? (
                    <button
                      type="button"
                      className="stg-add"
                      disabled={!onAddSpotToDay || addState === 'sending' || addState === 'sent'}
                      onClick={() => void addCurrentSpot()}
                      title={!onAddSpotToDay ? '当前页面未接入日程编辑' : selected.nameZh}
                      aria-live="polite"
                    >
                      {addLabel}
                    </button>
                  ) : (
                    <ExternalLink className="stg-add" href={selected.googleMapsUrl}>
                      地图找店
                    </ExternalLink>
                  )}
                  {addState === 'error' && (
                    <span className="stg-add-error" role="alert">提交失败，请重试</span>
                  )}
                </div>
              </footer>
            </div>
          ) : (
            <div className="stg-empty" role="status">
              <PatisserieMark />
              <h3>没找到合适的店</h3>
              <p>换个甜点名字，或者回到全部城市看看。</p>
              <button type="button" className="stg-add" onClick={resetFilters}>
                查看全部 {SWEETS_TASTING_DOSSIERS.length} 家
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}

export function SweetsTastingModal({
  open,
  season,
  onClose,
  onAddSpotToDay,
}: SweetsTastingModalProps) {
  if (!open || typeof document === 'undefined' || !document.body) return null;

  return createPortal(
    <SweetsBook
      season={season}
      onClose={onClose}
      onAddSpotToDay={onAddSpotToDay}
    />,
    document.body,
  );
}

const SWEETS_STYLES = `
.stg-dialog {
  --stg-paper: #fffdf7;
  --stg-ink: #392f29;
  --stg-muted: #716459;
  --stg-line: #e4d9c9;
  --stg-accent: #426044;
  --stg-tint: #e7efdb;
  --stg-serif: "Noto Serif SC", "Songti SC", "STSong", "Yu Mincho", "SimSun", Georgia, serif;
  --stg-sans: "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", "Yu Gothic", system-ui, sans-serif;
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  box-sizing: border-box;
  width: 100%;
  max-width: none;
  min-width: 0;
  height: 100%;
  height: 100dvh;
  max-height: none;
  min-height: 0;
  margin: 0;
  padding: clamp(12px, 2.4vw, 34px);
  color: var(--stg-ink);
  background: rgba(39, 34, 30, 0.55);
  border: 0;
  overflow: hidden;
  overscroll-behavior: contain;
  font: 14px/1.65 var(--stg-sans);
  text-align: left;
  color-scheme: light;
  isolation: isolate;
  -webkit-backdrop-filter: blur(7px);
  backdrop-filter: blur(7px);
}
.stg-dialog:not([open]) { display: none; }
.stg-dialog[open] {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  place-items: center;
}
.stg-dialog::backdrop { background: transparent; }
.stg-dialog *,
.stg-dialog *::before,
.stg-dialog *::after {
  box-sizing: border-box;
  min-width: 0;
}
.stg-dialog h2,
.stg-dialog h3,
.stg-dialog h4,
.stg-dialog p,
.stg-dialog figure,
.stg-dialog ol,
.stg-dialog ul {
  margin: 0;
  text-align: left;
}
.stg-dialog h2,
.stg-dialog h3,
.stg-dialog h4 {
  color: var(--stg-ink);
  font-family: var(--stg-serif);
  font-weight: 700;
  letter-spacing: .035em;
  text-transform: none;
}
.stg-dialog button,
.stg-dialog input,
.stg-dialog select {
  font: inherit;
  letter-spacing: normal;
  text-transform: none;
  color: inherit;
  max-width: 100%;
  margin: 0;
  box-shadow: none;
  background-image: none;
}
.stg-dialog button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: none;
  cursor: pointer;
  line-height: 1.4;
  touch-action: manipulation;
  white-space: normal;
  overflow-wrap: anywhere;
}
.stg-dialog button:disabled {
  cursor: default;
  opacity: .54;
}
.stg-dialog :is(button, a, input, select, summary, [tabindex]):focus-visible {
  outline: 3px solid var(--stg-accent);
  outline-offset: 3px;
}
.stg-dialog a {
  color: var(--stg-accent);
  text-decoration-line: underline;
  text-decoration-color: currentColor;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
  overflow-wrap: anywhere;
}
.stg-dialog a:hover { text-decoration-thickness: 2px; }
.stg-dialog svg { flex: none; display: block; }
.stg-dialog p,
.stg-dialog strong,
.stg-dialog h2,
.stg-dialog h3,
.stg-dialog h4,
.stg-dialog span,
.stg-dialog li {
  overflow-wrap: anywhere;
  word-break: normal;
}
.stg-dialog .stg-sr {
  position: absolute !important;
  width: 1px !important;
  height: 1px !important;
  padding: 0 !important;
  margin: -1px !important;
  overflow: hidden !important;
  clip-path: inset(50%) !important;
  white-space: nowrap !important;
  border: 0 !important;
}
.stg-dialog .stg-paper {
  width: min(1160px, 100%);
  height: min(914px, 100%);
  min-height: 0;
  max-height: 100%;
  max-width: 100%;
  margin: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto auto minmax(0, 1fr);
  overflow: hidden;
  background: var(--stg-paper);
  border: 1px solid rgba(225, 212, 193, .95);
  border-radius: 22px;
  box-shadow: 0 25px 85px rgba(32, 23, 16, .25);
}
.stg-dialog .stg-head {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 17px 25px 15px;
  background:
    radial-gradient(ellipse at 85% 0%, var(--stg-tint), transparent 64%),
    #faf4e9;
  border-bottom: 1px solid var(--stg-line);
}
.stg-dialog .stg-mark {
  width: 53px;
  height: 61px;
}
.stg-dialog .stg-title-wrap { flex: 1 1 auto; }
.stg-dialog .stg-kicker,
.stg-dialog .stg-small-caps {
  color: var(--stg-accent);
  font-family: Georgia, "Yu Mincho", serif;
  font-size: 11px;
  letter-spacing: .16em;
  font-weight: 600;
}
.stg-dialog .stg-head h2 {
  margin-top: 2px;
  font-size: clamp(22px, 2.4vw, 31px);
  line-height: 1.3;
}
.stg-dialog .stg-issue {
  display: grid;
  justify-items: end;
  gap: 2px;
  color: var(--stg-muted);
}
.stg-dialog .stg-issue-season {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  color: var(--stg-accent);
  font-weight: 700;
  font-size: 14px;
}
.stg-dialog .stg-issue small {
  font-size: 11px;
  letter-spacing: .06em;
}
.stg-dialog .stg-close {
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  border-radius: 50%;
  border: 1px solid #d8cbb9;
  background: rgba(255, 253, 247, .87);
  color: var(--stg-ink);
}
.stg-dialog .stg-close:hover { background: #fff; border-color: var(--stg-accent); }
.stg-dialog .stg-controls {
  padding: 12px 22px 13px;
  border-bottom: 1px solid var(--stg-line);
  background: #fffdf8;
}
.stg-dialog .stg-chapters {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 11px;
}
.stg-dialog .stg-chip {
  min-height: 33px;
  padding: 6px 11px;
  font-size: 12px;
  color: #64574b;
  background: #f8f3e9;
  border: 1px solid transparent;
  border-radius: 20px;
  white-space: nowrap;
  transition: background-color .15s ease, color .15s ease;
}
.stg-dialog .stg-chip span {
  font-family: Georgia, serif;
  opacity: .84;
  font-size: 12px;
}
.stg-dialog .stg-chip:hover {
  border-color: var(--stg-accent);
}
.stg-dialog .stg-chip[aria-pressed="true"] {
  background: var(--stg-accent);
  color: #fff;
  font-weight: 600;
}
.stg-dialog .stg-fields {
  display: grid;
  grid-template-columns: minmax(120px, 160px) minmax(150px, 1fr) minmax(150px, 190px) auto;
  gap: 9px;
  align-items: center;
}
.stg-dialog .stg-fields select,
.stg-dialog .stg-search,
.stg-dialog .stg-reset {
  height: 38px;
  min-height: 38px;
  border: 1px solid var(--stg-line);
  border-radius: 9px;
  font-size: 13px;
  color: var(--stg-ink);
  background-color: #fff;
}
.stg-dialog .stg-fields select {
  display: block;
  width: 100%;
  padding: 0 8px;
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
  appearance: auto;
  cursor: pointer;
}
.stg-dialog .stg-fields select.stg-mobile-chapter,
.stg-dialog .stg-fields select.stg-mobile-shop {
  display: none;
}
.stg-dialog .stg-search {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0 10px;
  color: var(--stg-muted);
}
.stg-dialog .stg-search:focus-within {
  border-color: var(--stg-accent);
  box-shadow: 0 0 0 2px var(--stg-tint);
}
.stg-dialog .stg-search > span { flex: none; }
.stg-dialog .stg-search input {
  width: 100%;
  flex: 1 1 0;
  height: 100%;
  border: 0;
  outline: 0;
  background: transparent;
  padding: 0;
  border-radius: 0;
  color: var(--stg-ink);
}
.stg-dialog .stg-search input:focus-visible { outline: none; }
.stg-dialog .stg-reset { padding: 0 15px; color: var(--stg-accent); }
.stg-dialog .stg-reset:not(:disabled):hover { background: var(--stg-tint); }
.stg-dialog .stg-workspace {
  display: grid;
  grid-template-columns: minmax(230px, 26%) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  min-height: 0;
  overflow: hidden;
}
.stg-dialog .stg-list,
.stg-dialog .stg-reading,
.stg-dialog .stg-empty {
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #cabda9 transparent;
  -webkit-overflow-scrolling: touch;
}
.stg-dialog .stg-list {
  padding: 0 11px 14px;
  background: #f7f1e6;
  border-right: 1px solid var(--stg-line);
}
.stg-dialog .stg-list-heading {
  position: sticky;
  top: 0;
  z-index: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 10px 9px;
  background: #f7f1e6;
  font-size: 12px;
  color: var(--stg-muted);
  letter-spacing: .09em;
}
.stg-dialog .stg-list-item {
  position: relative;
  display: grid;
  width: 100%;
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
  align-items: start;
  justify-items: stretch;
  padding: 12px 13px;
  margin: 0 0 6px;
  text-align: left;
  border-radius: 10px;
  border: 1px solid transparent;
  border-bottom-color: #e4d8c7;
  background: transparent;
  scroll-margin-top: 45px;
}
.stg-dialog .stg-list-item:hover { background: #fffaf0; }
.stg-dialog .stg-list-item[aria-current="true"] {
  background: #fffdf7;
  border-color: var(--stg-accent);
  box-shadow: inset 4px 0 0 var(--stg-accent);
}
.stg-dialog .stg-list-item strong {
  font-family: var(--stg-serif);
  font-size: 15px;
  font-weight: 700;
  line-height: 1.55;
}
.stg-dialog .stg-list-item[aria-current="true"] strong {
  color: var(--stg-accent);
}
.stg-dialog .stg-list-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  color: var(--stg-muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.stg-dialog .stg-list-dish { font-size: 12px; color: #746659; line-height: 1.45; }
.stg-dialog .stg-detail {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr) auto;
  overflow: hidden;
  min-height: 0;
}
.stg-dialog .stg-reading {
  width: 100%;
  background:
    radial-gradient(circle at 100% 0%, var(--stg-tint), transparent 270px),
    var(--stg-paper);
}
.stg-dialog .stg-reading:focus-visible {
  outline-offset: -4px;
}
.stg-dialog .stg-reading-inner {
  width: 100%;
  max-width: 932px;
  margin: 0 auto;
  padding: clamp(20px, 2.6vw, 35px);
}
.stg-dialog .stg-identity { margin-bottom: 19px; }
.stg-dialog .stg-region-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px 9px;
  color: var(--stg-muted);
  font-size: 12px;
  font-weight: 600;
}
.stg-dialog .stg-number {
  font-family: Georgia, serif;
  letter-spacing: .08em;
  color: var(--stg-accent);
}
.stg-dialog .stg-catalog-state {
  margin-left: auto;
  border: 1px solid currentColor;
  border-radius: 4px;
  color: var(--stg-accent);
  padding: 2px 7px;
  font-size: 11px;
  font-weight: 500;
}
.stg-dialog .stg-identity h3 {
  margin: 10px 0 5px;
  font-size: clamp(25px, 2.9vw, 38px);
  line-height: 1.35;
  letter-spacing: .02em;
}
.stg-dialog .stg-ja-name {
  color: var(--stg-muted);
  font-family: "Yu Mincho", "Hiragino Mincho ProN", var(--stg-serif);
  font-size: 15px;
  letter-spacing: .05em;
  overflow-wrap: anywhere;
}
.stg-dialog .stg-address { font-size: 12px; margin-top: 6px; }
.stg-dialog .stg-arrow {
  margin-left: 4px;
  font-size: .95em;
  display: inline;
}
.stg-dialog .stg-work {
  margin-top: 14px;
  display: flex;
  gap: 8px 10px;
  align-items: baseline;
  flex-wrap: wrap;
  font-size: 13px;
  color: var(--stg-accent);
}
.stg-dialog .stg-work > span {
  flex: none;
  padding: 3px 9px;
  border-radius: 5px;
  color: var(--stg-accent);
  background: var(--stg-tint);
  font-size: 11px;
}
.stg-dialog .stg-work strong {
  font-weight: 600;
  flex: 1 1 180px;
}
.stg-dialog .stg-taste {
  padding: 14px 17px;
  border-left: 3px solid var(--stg-accent);
  background: #f9f5ed;
  border-radius: 0 10px 10px 0;
}
.stg-dialog .stg-taste p {
  margin-top: 4px;
  font-family: var(--stg-serif);
  font-size: 16px;
  line-height: 1.95;
  color: #4b3f35;
}
.stg-dialog .stg-feature {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(253px, .92fr);
  align-items: start;
  gap: 22px;
  margin: 25px 0;
}
.stg-dialog .stg-section-line,
.stg-dialog .stg-radar figcaption {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 5px 10px;
}
.stg-dialog .stg-section-line h4,
.stg-dialog .stg-radar figcaption > span:first-child {
  color: var(--stg-ink);
  font-family: var(--stg-serif);
  font-size: 18px;
  font-weight: 700;
  line-height: 1.5;
}
.stg-dialog .stg-section-line > span {
  font-size: 11px;
  color: var(--stg-muted);
}
.stg-dialog .stg-dishes {
  list-style: none;
  padding: 0;
}
.stg-dialog .stg-dish {
  padding: 12px 0 10px;
  border-bottom: 1px dashed #d8cbbb;
}
.stg-dialog .stg-dish-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 9px;
}
.stg-dialog .stg-dish-name {
  font-size: 14px;
  font-weight: 650;
  line-height: 1.55;
}
.stg-dialog .stg-price {
  flex: none;
  white-space: nowrap;
  font: 700 18px/1.35 Georgia, serif;
  color: var(--stg-accent);
  font-variant-numeric: tabular-nums;
}
.stg-dialog .stg-copy {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 9px;
  margin-top: 3px;
}
.stg-dialog .stg-copy-value {
  flex: 1 1 130px;
  color: #625649;
  font-size: 12px;
  line-height: 1.65;
  white-space: normal;
  user-select: text;
  -webkit-user-select: text;
}
.stg-dialog .stg-copy-button {
  display: inline-flex;
  flex: 0 0 auto;
  min-height: 32px;
  padding: 5px 8px;
  border: 1px solid var(--stg-line);
  border-radius: 7px;
  color: var(--stg-accent);
  background: #fffdf8;
  font-size: 11px;
  white-space: nowrap;
}
.stg-dialog .stg-copy-button:hover,
.stg-dialog .stg-copy-button[data-copied="yes"] {
  background: var(--stg-tint);
  border-color: var(--stg-accent);
}
.stg-dialog .stg-copy-help {
  flex: 1 0 100%;
  font-size: 12px;
  color: #855134;
}
.stg-dialog .stg-dish-unit,
.stg-dialog .stg-price-note,
.stg-dialog .stg-radar-note {
  font-size: 11px;
  line-height: 1.65;
  color: var(--stg-muted);
}
.stg-dialog .stg-dish-unit { margin-top: 2px; }
.stg-dialog .stg-price-note { margin-top: 9px; }
.stg-dialog .stg-radar {
  width: 100%;
  padding: 13px 12px 12px;
  overflow: hidden;
  background: #faf8f1;
  border: 1px solid var(--stg-line);
  border-radius: 16px;
}
.stg-dialog .stg-radar figcaption {
  padding: 0 4px 7px;
}
.stg-dialog .stg-radar figcaption .stg-small-caps {
  font-size: 10px;
  letter-spacing: .1em;
}
.stg-dialog .stg-radar-svg {
  width: 100%;
  max-width: 365px;
  height: auto;
  margin: 0 auto;
  overflow: hidden;
  font-family: var(--stg-sans);
}
.stg-dialog .stg-radar-note {
  text-align: center;
  margin-top: 3px;
}
.stg-dialog .stg-seasons {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 13px;
  margin-bottom: 24px;
}
.stg-dialog .stg-season {
  position: relative;
  min-width: 0;
  border: 1px solid transparent;
  border-radius: 14px;
  padding: 15px;
}
.stg-dialog .stg-season-winter {
  --stg-season-ink: #3c6079;
  background: #edf4f8;
  border-color: #d8e6ef;
}
.stg-dialog .stg-season-summer {
  --stg-season-ink: #49683d;
  background: #eff4e6;
  border-color: #dfe9d0;
}
.stg-dialog .stg-season[data-current="yes"] {
  border-color: var(--stg-season-ink);
  box-shadow: inset 0 3px 0 var(--stg-season-ink);
}
.stg-dialog .stg-season-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 8px;
  color: var(--stg-season-ink);
}
.stg-dialog .stg-season-heading h4 {
  font-size: 17px;
  color: var(--stg-season-ink);
  line-height: 1.4;
}
.stg-dialog .stg-current-season {
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--stg-season-ink);
  color: white;
  font-size: 10px;
  font-weight: 600;
}
.stg-dialog .stg-season-kind {
  margin-left: auto;
  font-size: 11px;
  color: var(--stg-season-ink);
  font-weight: 600;
}
.stg-dialog .stg-season p,
.stg-dialog .stg-queue > p,
.stg-dialog .stg-warning p {
  margin-top: 9px;
  font-size: 14px;
  line-height: 1.9;
  color: #4c443b;
}
.stg-dialog .stg-queue {
  padding: 20px 0;
  border-top: 1px solid var(--stg-line);
}
.stg-dialog .stg-queue .stg-queue-rating {
  padding: 3px 8px;
  border-radius: 17px;
  color: var(--stg-accent);
  background: var(--stg-tint);
  font-variant-numeric: tabular-nums;
}
.stg-dialog .stg-warning {
  margin-top: 13px;
  padding: 11px 14px;
  border-radius: 8px;
  background: #faf0df;
  border-left: 3px solid #b9844c;
}
.stg-dialog .stg-warning strong {
  color: #805128;
  font-size: 13px;
}
.stg-dialog .stg-warning p {
  margin-top: 4px;
  color: #684a2f;
  font-size: 13px;
}
.stg-dialog .stg-order {
  position: relative;
  background: var(--stg-tint);
  border: 1px dashed var(--stg-accent);
  border-radius: 13px;
  padding: 16px 18px;
}
.stg-dialog .stg-order .stg-section-line h4,
.stg-dialog .stg-order .stg-section-line > span {
  color: var(--stg-accent);
}
.stg-dialog .stg-copy-large {
  margin-top: 11px;
  align-items: flex-end;
  gap: 12px;
}
.stg-dialog .stg-copy-large .stg-copy-value {
  flex-basis: 280px;
  font-family: "Yu Mincho", "Hiragino Mincho ProN", var(--stg-serif);
  font-size: 19px;
  line-height: 1.95;
  font-weight: 600;
  color: #342f28;
}
.stg-dialog .stg-copy-large .stg-copy-button {
  min-height: 42px;
  padding: 9px 13px;
  background: var(--stg-accent);
  border-color: var(--stg-accent);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
}
.stg-dialog .stg-outside { margin: 23px 0 18px; }
.stg-dialog .stg-links {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin-top: 10px;
}
.stg-dialog .stg-links a {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 9px 6px;
  border: 1px solid var(--stg-line);
  border-radius: 9px;
  background: #fff;
  text-decoration: none;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.45;
  text-align: center;
}
.stg-dialog .stg-links a:hover {
  border-color: var(--stg-accent);
  background: var(--stg-tint);
}
.stg-dialog .stg-keywords {
  display: flex;
  flex-wrap: wrap;
  gap: 5px 15px;
  margin-top: 10px;
  font-size: 12px;
  color: var(--stg-muted);
}
.stg-dialog .stg-sources {
  border-top: 1px dashed #d5c6b2;
  padding-top: 15px;
  font-size: 13px;
}
.stg-dialog .stg-sources summary {
  cursor: pointer;
  width: fit-content;
  max-width: 100%;
  color: var(--stg-accent);
  font-weight: 600;
  overflow-wrap: anywhere;
}
.stg-dialog .stg-sources ul {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 22px;
  margin-top: 10px;
  padding-left: 19px;
}
.stg-dialog .stg-sources li { padding: 3px 0; }
.stg-dialog .stg-editorial {
  margin-top: 18px;
  font-size: 12px;
  line-height: 1.85;
  color: var(--stg-muted);
}
.stg-dialog .stg-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 23px;
  background: #fffaf1;
  border-top: 1px solid var(--stg-line);
  box-shadow: 0 -5px 18px rgba(71, 52, 34, .035);
}
.stg-dialog .stg-turn,
.stg-dialog .stg-action {
  display: flex;
  align-items: center;
  gap: 10px;
}
.stg-dialog .stg-turn { flex: 0 0 auto; }
.stg-dialog .stg-action {
  flex: 1 1 auto;
  justify-content: flex-end;
  flex-wrap: wrap;
}
.stg-dialog .stg-page {
  width: 38px;
  min-height: 38px;
  flex: 0 0 38px;
  font-family: Georgia, serif;
  font-size: 21px;
  color: var(--stg-accent);
  background: #fff;
  border: 1px solid #dcd0be;
  border-radius: 50%;
}
.stg-dialog .stg-page:not(:disabled):hover {
  background: var(--stg-tint);
  border-color: var(--stg-accent);
}
.stg-dialog .stg-position {
  font: 600 15px/1 Georgia, serif;
  color: var(--stg-muted);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.stg-dialog .stg-position > span { opacity: .7; }
.stg-dialog .stg-add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  max-width: 100%;
  padding: 10px 20px;
  border-radius: 10px;
  color: #fff;
  background: var(--stg-accent);
  border: 1px solid var(--stg-accent);
  font-size: 14px;
  font-weight: 650;
  line-height: 1.45;
  text-align: center;
  text-decoration: none;
}
.stg-dialog .stg-add:not(:disabled):hover { filter: brightness(.91); }
.stg-dialog .stg-add-error {
  flex: 1 0 100%;
  color: #a14037;
  text-align: right;
  font-size: 12px;
}
.stg-dialog .stg-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 32px 20px;
}
.stg-dialog .stg-empty .stg-mark { width: 64px; height: 74px; }
.stg-dialog .stg-empty h3 { font-size: 22px; }
.stg-dialog .stg-empty p { color: var(--stg-muted); text-align: center; }

@media (max-width: 1010px) {
  .stg-dialog .stg-workspace {
    grid-template-columns: minmax(210px, 28%) minmax(0, 1fr);
  }
  .stg-dialog .stg-feature { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .stg-dialog .stg-radar-svg { max-width: 340px; }
  .stg-dialog .stg-seasons { grid-template-columns: minmax(0, 1fr); }
  .stg-dialog .stg-links { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .stg-dialog .stg-reading-inner { padding: 23px; }
}

@media (max-width: 760px), (max-height: 570px) {
  .stg-dialog {
    padding: 0;
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  .stg-dialog .stg-paper {
    width: 100%;
    height: 100%;
    max-height: 100%;
    border: 0;
    border-radius: 0;
  }
  .stg-dialog .stg-head {
    gap: 9px;
    padding: 10px 14px;
    padding-top: max(10px, env(safe-area-inset-top));
    padding-left: max(14px, env(safe-area-inset-left));
    padding-right: max(14px, env(safe-area-inset-right));
  }
  .stg-dialog .stg-head .stg-mark { width: 38px; height: 46px; }
  .stg-dialog .stg-head h2 { font-size: 21px; letter-spacing: 0; }
  .stg-dialog .stg-kicker { font-size: 9px; letter-spacing: .12em; }
  .stg-dialog .stg-issue-season { font-size: 12px; gap: 3px; }
  .stg-dialog .stg-issue-season svg { width: 16px; height: 16px; }
  .stg-dialog .stg-issue small { display: none; }
  .stg-dialog .stg-close { width: 38px; height: 38px; flex-basis: 38px; }
  .stg-dialog .stg-controls {
    padding: 9px 12px 10px;
    padding-left: max(12px, env(safe-area-inset-left));
    padding-right: max(12px, env(safe-area-inset-right));
  }
  .stg-dialog .stg-chapters,
  .stg-dialog .stg-list { display: none; }
  .stg-dialog .stg-fields {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }
  .stg-dialog .stg-fields select.stg-mobile-chapter,
  .stg-dialog .stg-fields select.stg-mobile-shop {
    display: block;
    grid-column: span 2;
  }
  .stg-dialog .stg-fields select.stg-mobile-shop {
    color: var(--stg-accent);
    background-color: var(--stg-tint);
    border-color: var(--stg-accent);
    font-weight: 600;
  }
  .stg-dialog .stg-search { grid-column: span 2; gap: 6px; padding: 0 8px; }
  .stg-dialog .stg-search input { font-size: 16px; }
  .stg-dialog .stg-fields select,
  .stg-dialog .stg-search,
  .stg-dialog .stg-reset {
    height: 38px;
    min-height: 38px;
    font-size: 12px;
    border-radius: 8px;
  }
  .stg-dialog .stg-fields select { padding: 0 5px; }
  .stg-dialog .stg-reset { padding: 0 6px; }
  .stg-dialog .stg-workspace { grid-template-columns: minmax(0, 1fr); }
  .stg-dialog .stg-reading-inner {
    padding: 20px 17px 24px;
    padding-left: max(17px, env(safe-area-inset-left));
    padding-right: max(17px, env(safe-area-inset-right));
  }
  .stg-dialog .stg-identity h3 { font-size: 26px; }
  .stg-dialog .stg-region-line { gap: 4px 7px; font-size: 11px; }
  .stg-dialog .stg-catalog-state { font-size: 10px; padding: 2px 5px; }
  .stg-dialog .stg-ja-name { font-size: 14px; }
  .stg-dialog .stg-address { line-height: 1.8; }
  .stg-dialog .stg-taste { padding: 13px 14px; }
  .stg-dialog .stg-taste p { font-size: 15px; line-height: 1.9; }
  .stg-dialog .stg-feature { grid-template-columns: minmax(0, 1fr); margin: 21px 0; }
  .stg-dialog .stg-radar { padding: 13px 8px; }
  .stg-dialog .stg-radar-svg { max-width: 340px; }
  .stg-dialog .stg-copy-button { min-height: 36px; }
  .stg-dialog .stg-copy-value { font-size: 13px; }
  .stg-dialog .stg-copy-large .stg-copy-value { font-size: 18px; flex-basis: 100%; }
  .stg-dialog .stg-copy-large .stg-copy-button { width: 100%; min-height: 44px; }
  .stg-dialog .stg-seasons { grid-template-columns: minmax(0, 1fr); }
  .stg-dialog .stg-order { padding: 15px; }
  .stg-dialog .stg-links { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .stg-dialog .stg-sources ul { grid-template-columns: minmax(0, 1fr); }
  .stg-dialog .stg-footer {
    padding: 10px 14px;
    padding-left: max(14px, env(safe-area-inset-left));
    padding-right: max(14px, env(safe-area-inset-right));
    padding-bottom: max(10px, env(safe-area-inset-bottom));
    gap: 8px;
  }
  .stg-dialog .stg-turn { gap: 8px; }
  .stg-dialog .stg-page { width: 39px; min-height: 39px; flex-basis: 39px; }
  .stg-dialog .stg-add { padding: 10px 13px; font-size: 13px; }
  .stg-dialog .stg-position { font-size: 14px; }
}

@media (max-width: 365px) {
  .stg-dialog .stg-head { gap: 7px; }
  .stg-dialog .stg-head .stg-mark { width: 31px; height: 39px; }
  .stg-dialog .stg-head h2 { font-size: 18px; }
  .stg-dialog .stg-issue { display: none; }
  .stg-dialog .stg-reading-inner { padding-left: 14px; padding-right: 14px; }
  .stg-dialog .stg-identity h3 { font-size: 23px; }
  .stg-dialog .stg-turn { gap: 5px; }
  .stg-dialog .stg-page { width: 34px; flex-basis: 34px; min-height: 36px; }
  .stg-dialog .stg-add { padding: 9px; font-size: 12px; }
  .stg-dialog .stg-footer { padding-left: 10px; padding-right: 10px; }
}

@media (max-height: 570px) and (min-width: 570px) {
  .stg-dialog .stg-head { padding-top: 5px; padding-bottom: 5px; }
  .stg-dialog .stg-head .stg-mark { width: 30px; height: 36px; }
  .stg-dialog .stg-kicker { display: none; }
  .stg-dialog .stg-head h2 { font-size: 19px; }
  .stg-dialog .stg-controls { padding-top: 6px; padding-bottom: 6px; }
  .stg-dialog .stg-fields {
    grid-template-columns: minmax(0, 1.5fr) minmax(95px, .8fr) minmax(0, 1.3fr) minmax(105px, 1fr);
    gap: 5px;
  }
  .stg-dialog .stg-fields select.stg-mobile-chapter,
  .stg-dialog .stg-search { grid-column: span 1; }
  .stg-dialog .stg-fields select.stg-mobile-shop { grid-column: span 3; }
  .stg-dialog .stg-footer { padding-top: 5px; padding-bottom: 5px; }
  .stg-dialog .stg-add { min-height: 37px; }
}

@media (max-height: 435px) and (max-width: 569px) {
  .stg-dialog .stg-head { padding-top: 4px; padding-bottom: 4px; }
  .stg-dialog .stg-head .stg-mark,
  .stg-dialog .stg-kicker,
  .stg-dialog .stg-issue { display: none; }
  .stg-dialog .stg-head h2 { font-size: 18px; }
  .stg-dialog .stg-fields select,
  .stg-dialog .stg-search,
  .stg-dialog .stg-reset { height: 32px; min-height: 32px; }
  .stg-dialog .stg-controls { padding-top: 5px; padding-bottom: 5px; }
  .stg-dialog .stg-footer { padding-top: 5px; padding-bottom: 5px; }
  .stg-dialog .stg-add { min-height: 36px; }
}

@media (prefers-reduced-motion: reduce) {
  .stg-dialog *,
  .stg-dialog *::before,
  .stg-dialog *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
`;
