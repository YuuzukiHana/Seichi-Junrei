import * as React from 'react';
import type { Season } from '../../types/travel';
import {
  calculateLockerFit,
  calculateLuggageReport,
  getTaxExportDeadline,
  JAPAN_MISSIONS,
  LOCKER_SIZES,
  LUGGAGE_RULES,
  parseSurvivalMeasurement,
  PRINT_COMPARISON,
  SURVIVAL_MODULES,
  SURVIVAL_VERIFIED_ON,
  TAX_RULES,
} from '../../data/travel-survival';
import type {
  ChineseMission,
  LockerFit,
  LuggageDimensions,
  LuggageReport,
  SurvivalCard,
  SurvivalModule,
  SurvivalModuleId,
  SurvivalPhone,
  SurvivalSource,
} from '../../data/travel-survival';

export interface TravelSurvivalModalProps {
  isOpen: boolean;
  onClose: () => void;
  season: Season;
}

type IconName =
  | SurvivalModuleId
  | 'close'
  | 'search'
  | 'copy'
  | 'check'
  | 'phone'
  | 'external'
  | 'book'
  | 'arrow'
  | 'up'
  | 'pin';

const ICON_PATHS: Record<IconName, string> = {
  transit:
    'M6 3h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM3 12h18M12 3v9M7 16h.01M17 16h.01M8 19l-2 3M16 19l2 3',
  luggage:
    'M5 6h14a2 2 0 0 1 2 2v11H3V8a2 2 0 0 1 2-2ZM9 6V3h6v3M8 6v13M16 6v13M6 19v2M18 19v2',
  essentials:
    'M3 8a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0M9 16a5 5 0 0 1 6 0M12 20h.01',
  convenience:
    'M4 10v11h16V10M3 4h18l1 5a3 3 0 0 1-5 2 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-5-2l1-5ZM9 21v-6h6v6',
  emergency:
    'M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z',
  tsunami:
    'M2 16q3-3 6 0t6 0t6 0M2 21q3-3 6 0t6 0t6 0M5 12l7-9 7 9M12 3v8M9 8l3 3 3-3',
  close: 'M6 6l12 12M18 6 6 18',
  search: 'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  copy:
    'M9 8h10a2 2 0 0 1 2 2v10H9a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2ZM15 8V4H3v12h4',
  check: 'M4 12l5 5L20 6',
  phone:
    'M6 3H3v3c0 8 7 15 15 15h3v-5l-5-2-2 3a17 17 0 0 1-7-7l3-2-2-5H6Z',
  external: 'M14 3h7v7M21 3 10 14M11 5H4v15h15v-7',
  book:
    'M12 6C9 3 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2ZM12 6v15',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  up: 'M5 15l7-7 7 7',
  pin:
    'M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
};

function Icon({
  name,
  size = 18,
}: {
  name: IconName;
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
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

function sourceParts(source: SurvivalSource): {
  label: string;
  href: string;
} {
  const boundary = source.indexOf('](');
  return {
    label: source.slice(1, boundary),
    href: source.slice(boundary + 2, -1),
  };
}

function phoneHref(number: string): string {
  return `tel:${number.replace(/[^\d+]/g, '')}`;
}

function dimensionsText(dimensions: LuggageDimensions): string {
  return `${dimensions[0]} × ${dimensions[1]} × ${dimensions[2]}`;
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[‐‑‒–—―−]/g, '-')
    .replace(/驫/g, '骉')
    .replace(/灘/g, '滩')
    .replace(/函館/g, '函馆')
    .replace(/長崎/g, '长崎')
    .replace(/東京/g, '东京')
    .replace(/福岡/g, '福冈')
    .replace(/駅/g, '站')
    .replace(/機場/g, '机场')
    .replace(/預約/g, '预约')
    .replace(/緊急/g, '紧急')
    .replace(/電話/g, '电话')
    .replace(/護照/g, '护照')
    .replace(/退稅/g, '退税')
    .replace(/免稅/g, '免税')
    .replace(/\s+/g, ' ')
    .trim();
}

function compactSearch(value: string): string {
  return normalizeSearch(value).replace(
    /[\s.,，、·:：/\\+()（）\-×「」《》]/g,
    '',
  );
}

interface SearchEntry {
  module: SurvivalModule;
  card: SurvivalCard;
  heading: string;
  content: string;
  compact: string;
  telephone: string;
}

function buildSearchEntry(
  module: SurvivalModule,
  card: SurvivalCard,
): SearchEntry {
  const mission = card.mission;
  const numbers: string[] = [];
  const parts: string[] = [
    module.tab,
    module.title,
    module.summary,
    card.title,
    card.lead ?? '',
    card.keywords ?? '',
  ];

  card.rows?.forEach(([label, description]) => {
    parts.push(label, description);
  });

  card.phones?.forEach((phone) => {
    parts.push(
      phone.name,
      phone.number,
      phone.description,
      phone.international ?? '',
    );
    numbers.push(phone.number, phone.international ?? '');
  });

  if (mission) {
    parts.push(
      mission.name,
      mission.region,
      mission.address,
      mission.addressLabel,
      mission.additionalAddress ?? '',
      mission.additionalAddressLabel ?? '',
      mission.protectionPhone,
      mission.internationalPhone,
      mission.documentPhone,
      mission.note ?? '',
      mission.aliases,
    );
    numbers.push(
      mission.protectionPhone,
      mission.internationalPhone,
      mission.documentPhone,
    );
  }

  if (card.tool === 'luggage') {
    LOCKER_SIZES.forEach((locker) => {
      parts.push(
        locker.id,
        locker.name,
        locker.price,
        locker.luggage,
        dimensionsText(locker.dimensions),
      );
    });
    parts.push(
      LUGGAGE_RULES.reservationLines,
      LUGGAGE_RULES.otherLines,
      '55 65 160 200 250 30kg 25kg 特大荷物スペースつき座席',
    );
  }

  if (card.tool === 'print-chart') {
    PRINT_COMPARISON.forEach((paper) => {
      parts.push(
        paper.name,
        paper.usage,
        `${paper.widthMm} × ${paper.heightMm} mm`,
        `${paper.sevenYen}円`,
        `${paper.sharpYen}円`,
      );
    });
  }

  card.sources.forEach((source) => {
    parts.push(sourceParts(source).label);
  });

  const content = normalizeSearch(parts.join(' '));

  return {
    module,
    card,
    heading: normalizeSearch(`${card.title} ${card.keywords ?? ''}`),
    content,
    compact: compactSearch(content),
    telephone: numbers.map((number) => compactSearch(number)).join(' '),
  };
}

const SEARCH_INDEX: readonly SearchEntry[] = SURVIVAL_MODULES.reduce<
  SearchEntry[]
>((entries, module) => {
  module.cards.forEach((card) => {
    entries.push(buildSearchEntry(module, card));
  });
  return entries;
}, []);

function findSurvivalEntries(query: string): SearchEntry[] {
  const terms = normalizeSearch(query).split(' ').filter(Boolean);

  if (terms.length === 0) {
    return [];
  }

  const matches: Array<{
    entry: SearchEntry;
    score: number;
    position: number;
  }> = [];

  SEARCH_INDEX.forEach((entry, position) => {
    let score = 0;

    for (const term of terms) {
      const compact = compactSearch(term);
      const isPhone = /^\+?[\d\-()]{3,}$/.test(term);

      if (isPhone && compact && entry.telephone.includes(compact)) {
        score += 40;
        continue;
      }

      if (entry.heading.includes(term)) {
        score += 12;
        continue;
      }

      if (entry.content.includes(term)) {
        score += 5;
        continue;
      }

      if (
        compact.length > 1 &&
        !/^\d+$/.test(compact) &&
        entry.compact.includes(compact)
      ) {
        score += 2;
        continue;
      }

      return;
    }

    if (entry.card.urgent) {
      score += 1;
    }

    matches.push({ entry, score, position });
  });

  matches.sort(
    (left, right) =>
      right.score - left.score || left.position - right.position,
  );

  return matches.map(({ entry }) => entry);
}

function Sources({ sources }: { sources: readonly SurvivalSource[] }) {
  if (sources.length === 0) {
    return null;
  }

  return (
    <details className="tvs-sources">
      <summary>资料来源 · {sources.length} 项联网链接</summary>
      <div className="tvs-source-list">
        {sources.map((source) => {
          const { label, href } = sourceParts(source);
          return (
            <a
              key={source}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
            >
              <span>{label}</span>
              <Icon name="external" size={14} />
            </a>
          );
        })}
      </div>
    </details>
  );
}

function PhoneGrid({
  phones,
}: {
  phones: readonly SurvivalPhone[];
}) {
  return (
    <div className="tvs-phone-grid">
      {phones.map((phone) => (
        <a
          className={`tvs-phone${phone.urgent ? ' is-urgent' : ''}`}
          key={`${phone.name}-${phone.number}`}
          href={phoneHref(phone.number)}
          aria-label={`拨打${phone.name} ${phone.number}`}
        >
          <span className="tvs-phone-label">
            <Icon name="phone" size={16} />
            {phone.name}
          </span>
          <strong
            className={phone.number.length <= 3 ? 'is-short-number' : ''}
            dir="ltr"
          >
            {phone.number}
          </strong>
          {phone.international && (
            <span className="tvs-overseas" dir="ltr">
              {phone.international}
            </span>
          )}
          <span className="tvs-phone-detail">{phone.description}</span>
        </a>
      ))}
    </div>
  );
}

function selectAddress(node: HTMLElement): void {
  const selection = window.getSelection();

  if (!selection) {
    return;
  }

  const range = document.createRange();
  range.selectNodeContents(node);
  selection.removeAllRanges();
  selection.addRange(range);
}

/**
 * 部分内嵌 WebView 没有可用的异步剪贴板接口。
 * 临时文本控件必须位于当前对话框内部，否则原生模态层会阻止聚焦。
 */
async function copyAddressText(
  address: string,
  visibleNode: HTMLElement,
): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(address);
      return true;
    }
  } catch {
    // 继续使用当前页面的文本选择能力。
  }

  if (!visibleNode.isConnected) {
    return false;
  }

  const container = visibleNode.closest('dialog') ?? visibleNode.parentElement;

  if (!container) {
    return false;
  }

  const previous =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  const helper = document.createElement('textarea');

  helper.value = address;
  helper.readOnly = true;
  helper.tabIndex = -1;
  helper.setAttribute('aria-label', '待复制地址');
  helper.style.cssText =
    'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;font-size:16px;';

  let copied = false;

  try {
    container.appendChild(helper);
    helper.focus({ preventScroll: true });
    helper.select();
    helper.setSelectionRange(0, address.length);
    copied =
      typeof document.execCommand === 'function' &&
      document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    helper.remove();
    if (previous?.isConnected) {
      previous.focus({ preventScroll: true });
    }
  }

  if (!copied && visibleNode.isConnected) {
    try {
      selectAddress(visibleNode);
    } catch {
      return false;
    }
  }

  return copied;
}

function AddressBlock({
  label,
  address,
}: {
  label: string;
  address: string;
}) {
  const addressRef = React.useRef<HTMLSpanElement>(null);
  const [status, setStatus] = React.useState<
    'idle' | 'copying' | 'copied' | 'manual'
  >('idle');

  React.useEffect(() => {
    if (status !== 'copied') {
      return;
    }

    const timer = window.setTimeout(() => setStatus('idle'), 2600);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function handleCopy(): Promise<void> {
    const node = addressRef.current;
    if (!node) {
      return;
    }

    setStatus('copying');

    try {
      const copied = await copyAddressText(address, node);
      if (addressRef.current === node) {
        setStatus(copied ? 'copied' : 'manual');
      }
    } catch {
      if (addressRef.current === node) {
        setStatus('manual');
      }
    }
  }

  return (
    <div className="tvs-address">
      <div className="tvs-address-heading">
        <span>
          <Icon name="pin" size={16} />
          {label}
        </span>
        <button
          type="button"
          className="tvs-small-action"
          disabled={status === 'copying'}
          onClick={() => {
            void handleCopy();
          }}
          aria-label={`复制${label}地址`}
        >
          <Icon name={status === 'copied' ? 'check' : 'copy'} size={15} />
          {status === 'copied'
            ? '已复制'
            : status === 'copying'
              ? '复制中'
              : '复制地址'}
        </button>
      </div>
      <span ref={addressRef} className="tvs-address-text" lang="ja">
        {address}
      </span>
      <span className="tvs-copy-result" role="status" aria-live="polite">
        {status === 'manual'
          ? '系统未允许自动复制，请长按上方地址复制。'
          : status === 'copied'
            ? '地址已复制到剪贴板。'
            : ''}
      </span>
    </div>
  );
}

function MissionPanel({ mission }: { mission: ChineseMission }) {
  return (
    <div className="tvs-mission">
      <p className="tvs-region">
        <strong>领区</strong>
        {mission.region}
      </p>

      <div className="tvs-mission-phones">
        <a
          className="tvs-call-button is-protection"
          href={phoneHref(mission.protectionPhone)}
          aria-label={`拨打${mission.name}领保电话 ${mission.protectionPhone}`}
        >
          <span>
            <Icon name="phone" size={15} />
            领保求助
          </span>
          <strong dir="ltr">{mission.protectionPhone}</strong>
        </a>
        <a
          className="tvs-call-button"
          href={phoneHref(mission.documentPhone)}
          aria-label={`拨打${mission.name}证件咨询电话 ${mission.documentPhone}`}
        >
          <span>
            <Icon name="phone" size={15} />
            证件咨询
          </span>
          <strong dir="ltr">{mission.documentPhone}</strong>
        </a>
      </div>

      <a
        className="tvs-international"
        href={phoneHref(mission.internationalPhone)}
      >
        国际领保拨号
        <span dir="ltr">{mission.internationalPhone}</span>
        <Icon name="phone" size={14} />
      </a>

      <AddressBlock
        label={mission.addressLabel}
        address={mission.address}
      />

      {mission.additionalAddress && (
        <AddressBlock
          label={mission.additionalAddressLabel ?? '其他办公地点'}
          address={mission.additionalAddress}
        />
      )}

      {mission.note && <p className="tvs-note">{mission.note}</p>}
    </div>
  );
}

interface MeasurementState {
  length: string;
  width: string;
  height: string;
  weight: string;
  boxWidth: string;
  boxHeight: string;
  boxDepth: string;
  shallow: boolean;
}

const EMPTY_MEASUREMENTS: MeasurementState = {
  length: '',
  width: '',
  height: '',
  weight: '',
  boxWidth: '',
  boxHeight: '',
  boxDepth: '',
  shallow: false,
};

type MeasurementKey = Exclude<keyof MeasurementState, 'shallow'>;

const CASE_FIELDS: readonly (readonly [MeasurementKey, string])[] = [
  ['length', '长'],
  ['width', '宽'],
  ['height', '高'],
  ['weight', '重量'],
];

const LOCKER_FIELDS: readonly (readonly [MeasurementKey, string])[] = [
  ['boxWidth', '柜宽'],
  ['boxHeight', '柜高'],
  ['boxDepth', '柜深'],
];

type SetMeasurements = React.Dispatch<
  React.SetStateAction<MeasurementState>
>;

function readDimensions(
  first: string,
  second: string,
  third: string,
): LuggageDimensions | null {
  const a = parseSurvivalMeasurement(first);
  const b = parseSurvivalMeasurement(second);
  const c = parseSurvivalMeasurement(third);

  if (a === null || b === null || c === null) {
    return null;
  }

  return [a, b, c];
}

function MeasureFields({
  fields,
  values,
  setValues,
}: {
  fields: readonly (readonly [MeasurementKey, string])[];
  values: MeasurementState;
  setValues: SetMeasurements;
}) {
  return (
    <div
      className={`tvs-measures${fields.length === 3 ? ' is-three' : ''}`}
    >
      {fields.map(([field, label]) => {
        const raw = values[field];
        const invalid =
          raw.trim() !== '' && parseSurvivalMeasurement(raw) === null;
        const weight = field === 'weight';

        return (
          <label key={field} className="tvs-measure">
            <span>
              {label}
              <small>{weight ? 'kg' : 'cm'}</small>
            </span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              value={raw}
              aria-label={`${label}，${weight ? '千克，选填' : '厘米'}`}
              aria-invalid={invalid}
              onChange={(event) => {
                const value = event.currentTarget.value;
                setValues((previous) => ({
                  ...previous,
                  [field]: value,
                }));
              }}
            />
          </label>
        );
      })}
    </div>
  );
}

function LockerDrawing({
  box,
  fit,
}: {
  box: LuggageDimensions;
  fit: LockerFit | null;
}) {
  const [width, height, depth] = box;
  const packed: LuggageDimensions = fit?.orientation ?? [0, 0, 0];
  const [bagWidth, bagHeight, bagDepth] = packed;

  const frontExtent = Math.max(width, bagWidth);
  const sideExtent = Math.max(depth, bagDepth);
  const verticalExtent = Math.max(height, bagHeight);
  const scale = Math.min(
    100 / (frontExtent + sideExtent),
    65 / verticalExtent,
  );

  const frontX =
    (124 - (frontExtent + sideExtent) * scale - 10) / 2;
  const sideX = frontX + frontExtent * scale + 10;
  const baseline = 71;

  const panels = [
    {
      key: 'front',
      left: frontX,
      extent: frontExtent,
      opening: width,
      bag: bagWidth,
      text: '正面',
    },
    {
      key: 'side',
      left: sideX,
      extent: sideExtent,
      opening: depth,
      bag: bagDepth,
      text: '侧面',
    },
  ] as const;

  return (
    <svg
      className="tvs-locker-drawing"
      viewBox="0 0 124 90"
      aria-hidden="true"
      focusable="false"
    >
      {panels.map((panel) => {
        const outerWidth = panel.opening * scale;
        const outerHeight = height * scale;
        const caseWidth = panel.bag * scale;
        const caseHeight = bagHeight * scale;
        const center = panel.left + (panel.extent * scale) / 2;
        const left = center - outerWidth / 2;
        const top = baseline - outerHeight;

        return (
          <g key={panel.key}>
            <rect
              x={left}
              y={top}
              width={outerWidth}
              height={outerHeight}
              rx={Math.min(2, outerWidth / 5, outerHeight / 5)}
              className="tvs-locker-outline"
            />
            {!fit && outerWidth > 8 && outerHeight > 12 && (
              <path
                d={`M${left + 3} ${top + 4}h${Math.max(
                  2,
                  outerWidth - 6,
                )}M${left + 3} ${top + 7}h${Math.max(
                  2,
                  outerWidth - 6,
                )}`}
                className="tvs-locker-vent"
              />
            )}
            {fit && (
              <rect
                x={center - caseWidth / 2}
                y={baseline - caseHeight}
                width={caseWidth}
                height={caseHeight}
                rx={Math.min(2.5, caseWidth / 5, caseHeight / 5)}
                className={`tvs-locker-case${
                  !fit.fits ? ' is-over' : fit.tight ? ' is-tight' : ''
                }`}
              />
            )}
            <text
              x={center}
              y={85}
              textAnchor="middle"
              className="tvs-svg-label"
            >
              {panel.text}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function FitDescription({ fit }: { fit: LockerFit }) {
  if (fit.fits) {
    return (
      <>
        <strong className={fit.tight ? 'tvs-warning' : 'tvs-positive'}>
          {fit.tight ? '尺寸压线，先试柜' : '尺寸可容纳'}
        </strong>
        <span>摆放 {dimensionsText(fit.orientation)} cm</span>
        <span>最窄处余量 {fit.minimumClearance} cm</span>
      </>
    );
  }

  const axes = ['宽', '高', '深'] as const;
  const excess = fit.clearance
    .map((clearance, index) =>
      clearance < 0 ? `${axes[index]}超 ${Math.abs(clearance)} cm` : '',
    )
    .filter(Boolean);

  return (
    <>
      <strong className="tvs-negative">无法正向放入</strong>
      <span>{excess.join('，')}</span>
    </>
  );
}

function LockerResult({
  name,
  code,
  box,
  cost,
  note,
  fit,
}: {
  name: string;
  code: string;
  box: LuggageDimensions;
  cost: string;
  note: string;
  fit: LockerFit | null;
}) {
  return (
    <div
      className={`tvs-locker-row${
        fit?.fits ? (fit.tight ? ' is-tight' : ' is-fit') : ''
      }`}
    >
      <div className="tvs-locker-meta">
        <strong>
          <span className="tvs-size-code">{code}</span>
          {name}
        </strong>
        {cost && <span className="tvs-price">{cost}</span>}
      </div>
      <div className="tvs-locker-body">
        <LockerDrawing box={box} fit={fit} />
        <div className="tvs-locker-text">
          <b>{dimensionsText(box)} cm</b>
          {fit ? <FitDescription fit={fit} /> : <span>{note}</span>}
        </div>
      </div>
      {fit && note && <p className="tvs-locker-hint">{note}</p>}
    </div>
  );
}

function TrainReport({
  report,
  weight,
  weightInvalid,
}: {
  report: LuggageReport;
  weight: number | null;
  weightInvalid: boolean;
}) {
  const { trainStatus, forwardingStatus } = report;
  const isBlocked = trainStatus === 'prohibited';
  const mustReserve = trainStatus === 'reservation';

  return (
    <div className="tvs-train-report">
      <div className="tvs-metric-row">
        <div>
          <span>三边之和</span>
          <strong>
            {report.totalCm}
            <small> cm</small>
          </strong>
        </div>
        <div>
          <span>最长单边</span>
          <strong>
            {report.longestCm}
            <small> cm</small>
          </strong>
        </div>
        <div>
          <span>单件重量</span>
          <strong>
            {weightInvalid ? '有误' : weight === null ? '未填' : weight}
            {weight !== null && <small> kg</small>}
          </strong>
        </div>
      </div>

      {weightInvalid ? (
        <p className="tvs-negative">
          请修正重量。铁路和宅急便判断将在输入有效后更新。
        </p>
      ) : (
        <>
          <div
            className={`tvs-verdict${
              isBlocked ? ' is-bad' : mustReserve ? ' is-caution' : ' is-good'
            }`}
          >
            <span>{LUGGAGE_RULES.reservationLines}</span>
            <strong>
              {isBlocked
                ? '超出普通随身行李上限'
                : mustReserve
                  ? '必须提前预约特大行李席'
                  : '按尺寸无需预约特大行李席'}
            </strong>
            <p>
              {isBlocked
                ? `${report.railViolations.join('、')}。请拆分或另找运输服务。`
                : mustReserve
                  ? '选择附带特大行李空间的指定席。未预约携带上车收取 1,000 円手续费。'
                  : '三边和不超过 160 cm。请使用能够安全收纳的位置。'}
            </p>
          </div>

          <div className="tvs-result-line">
            <strong>{LUGGAGE_RULES.otherLines}</strong>
            <p>
              {isBlocked
                ? '同样超过一般携带上限，不能按普通行李携带。'
                : '公共行李空间无需预约，按空余情况使用。'}
            </p>
          </div>

          <div className="tvs-result-line">
            <strong>黑猫宅急便</strong>
            <p>
              {forwardingStatus === 'oversize'
                ? '超出普通宅急便尺寸或重量上限，需拆分或咨询其他承运服务。'
                : forwardingStatus === 'office'
                  ? '超过便利店受理范围，优先联系黑猫营业所。'
                  : '尺寸符合普通 7-Eleven／FamilyMart 寄件范围，交件时再确认重量、内容物及末班集货。'}
            </p>
          </div>

          <p className="tvs-note">
            {weight === null
              ? '尚未填写重量。铁路单件上限 30 kg，便利店黑猫寄件上限 25 kg。'
              : '已计入所填重量。'}
            铁路一般每人最多携带 2 件普通行李。
          </p>
        </>
      )}
    </div>
  );
}

function LuggageCalculator({
  values,
  setValues,
}: {
  values: MeasurementState;
  setValues: SetMeasurements;
}) {
  const bag = readDimensions(values.length, values.width, values.height);
  const customBox = readDimensions(
    values.boxWidth,
    values.boxHeight,
    values.boxDepth,
  );
  const weight = parseSurvivalMeasurement(values.weight);
  const weightInvalid =
    values.weight.trim() !== '' && weight === null;

  const hasCaseError = [values.length, values.width, values.height].some(
    (value) =>
      value.trim() !== '' && parseSurvivalMeasurement(value) === null,
  );

  const hasCustomError = [
    values.boxWidth,
    values.boxHeight,
    values.boxDepth,
  ].some(
    (value) =>
      value.trim() !== '' && parseSurvivalMeasurement(value) === null,
  );

  const report = bag ? calculateLuggageReport(bag, weight) : null;

  const lockers = LOCKER_SIZES.map((locker) => {
    const box: LuggageDimensions = [
      locker.dimensions[0],
      locker.dimensions[1],
      values.shallow
        ? LUGGAGE_RULES.shallowLockerDepthCm
        : locker.dimensions[2],
    ];

    return {
      locker,
      box,
      fit: bag ? calculateLockerFit(bag, box) : null,
    };
  });

  const smallest = lockers.find(({ fit }) => fit?.fits);
  const comfortable = lockers.find(
    ({ fit }) => fit?.fits && !fit.tight,
  );

  const customFit =
    bag && customBox ? calculateLockerFit(bag, customBox) : null;

  return (
    <div className="tvs-calculator">
      <div className="tvs-calculator-heading">
        <strong>箱体最大外尺寸</strong>
        <button
          type="button"
          className="tvs-small-action"
          onClick={() => setValues({ ...EMPTY_MEASUREMENTS })}
        >
          清空重算
        </button>
      </div>

      <MeasureFields
        fields={CASE_FIELDS}
        values={values}
        setValues={setValues}
      />

      <p className="tvs-input-help">
        三条边必填，重量选填。支持正数和两位小数。
      </p>

      <div className="tvs-live-report" aria-live="polite" aria-atomic="true">
        {hasCaseError ? (
          <p className="tvs-negative">
            尺寸须大于零，整数部分最多四位，小数部分最多两位。
          </p>
        ) : !bag || !report ? (
          <p className="tvs-pending">
            输入完整长宽高，即可同时判断寄存柜、新干线与宅急便。
          </p>
        ) : (
          <>
            <div
              className={`tvs-recommendation${
                !smallest
                  ? ' is-bad'
                  : smallest.fit?.tight
                    ? ' is-caution'
                    : ' is-good'
              }`}
            >
              <span>寄存柜判断</span>
              <strong>
                {!smallest
                  ? 'S／M／L 均放不下'
                  : `最小可用尺寸为 ${smallest.locker.id} 柜`}
              </strong>
              <p>
                {!smallest
                  ? '寻找 LW 宽柜、人工寄存处或提供行李寄送的柜台。'
                  : smallest.fit?.tight
                    ? comfortable
                      ? `最小柜余量不足 1 cm，优先选择 ${comfortable.locker.id} 柜。`
                      : '余量不足 1 cm，建议现场试柜或改用人工寄存。'
                    : '按下方摆放方向放入，确认柜门可以自然关闭。'}
              </p>
            </div>
            <TrainReport
              report={report}
              weight={weight}
              weightInvalid={weightInvalid}
            />
          </>
        )}
      </div>

      <div className="tvs-locker-header">
        <strong>柜体尺寸对照</strong>
        <span>宽 × 高 × 深</span>
      </div>

      <label className="tvs-checkbox">
        <input
          type="checkbox"
          checked={values.shallow}
          onChange={(event) => {
            const shallow = event.currentTarget.checked;
            setValues((previous) => ({ ...previous, shallow }));
          }}
        />
        <span>使用预约专用浅柜尺寸 · 深 55 cm</span>
      </label>

      <p className="tvs-input-help">
        图中外框为柜体，填色区域为箱体。正面显示宽高，侧面显示深高。
      </p>

      <div className="tvs-locker-list">
        {lockers.map(({ locker, box, fit }) => (
          <LockerResult
            key={locker.id}
            code={locker.id}
            name={locker.name}
            box={box}
            cost={locker.price}
            note={locker.luggage}
            fit={fit}
          />
        ))}
      </div>

      <details className="tvs-custom">
        <summary>输入现场寄存柜的实际净尺寸</summary>
        <p className="tvs-input-help">
          取柜门开口与柜内空间中较小的有效宽高，深度扣除门锁突出部分。
        </p>
        <MeasureFields
          fields={LOCKER_FIELDS}
          values={values}
          setValues={setValues}
        />
        <div aria-live="polite">
          {hasCustomError ? (
            <p className="tvs-negative">请输入有效的柜体净尺寸。</p>
          ) : customBox ? (
            <LockerResult
              name="现场柜体"
              code="实测"
              box={customBox}
              cost=""
              note={bag ? '' : '请先输入上方行李箱长宽高。'}
              fit={customFit}
            />
          ) : (
            <p className="tvs-input-help">填完柜宽、柜高和柜深后自动计算。</p>
          )}
        </div>
      </details>
    </div>
  );
}

function TaxDateCalculator({
  purchaseDate,
  setPurchaseDate,
}: {
  purchaseDate: string;
  setPurchaseDate: React.Dispatch<React.SetStateAction<string>>;
}) {
  const deadline = getTaxExportDeadline(purchaseDate);
  const inRange =
    purchaseDate >= '2026-01-01' && purchaseDate <= '2027-12-31';
  const oldRules = inRange && purchaseDate < TAX_RULES.refundStart;
  const temporaryFoodRate =
    purchaseDate >= TAX_RULES.foodRateStart &&
    purchaseDate <= TAX_RULES.foodRateEnd;

  return (
    <div className="tvs-tax-tool">
      <div className="tvs-calculator-heading">
        <strong>按日本当地购买日计算</strong>
        <button
          type="button"
          className="tvs-small-action"
          onClick={() => setPurchaseDate('')}
        >
          清空日期
        </button>
      </div>

      <label className="tvs-date-field">
        <span>购买日期</span>
        <input
          type="date"
          min="2026-01-01"
          max="2027-12-31"
          value={purchaseDate}
          onChange={(event) => setPurchaseDate(event.currentTarget.value)}
        />
      </label>

      <div className="tvs-date-result" role="status" aria-live="polite">
        {!purchaseDate ? (
          <p>选择 2026 或 2027 年的购物日期，查看适用制度和离境确认期限。</p>
        ) : !inRange ? (
          <p className="tvs-negative">请选择 2026 或 2027 年内的日期。</p>
        ) : oldRules ? (
          <>
            <strong>适用购买时免税的原制度</strong>
            <p>旧制消耗品须遵守密封包装要求，新制 90 天计算不适用于这笔购买。</p>
          </>
        ) : deadline ? (
          <>
            <span>最晚完成离境海关确认的日期</span>
            <strong className="tvs-deadline" dir="ltr">
              {deadline}
            </strong>
            <p>
              从购买次日开始计算 90 天。请在该日或之前实际离境并完成确认，
              办妥手续后再交托行李。
            </p>
            <p>
              {temporaryFoodRate
                ? '当日适用临时食品税率制度，符合范围的食品和饮料销售税率为 1%。'
                : '当日适用原食品减税税率时，符合范围的食品和饮料销售税率为 8%。'}
            </p>
          </>
        ) : (
          <p className="tvs-negative">日期无效，请重新选择。</p>
        )}
      </div>
    </div>
  );
}

function PrintChart() {
  return (
    <figure className="tvs-print-chart">
      <div className="tvs-paper-visuals" aria-hidden="true">
        {PRINT_COMPARISON.map((paper) => {
          const width = (paper.widthMm / 210) * 76;
          const height = (paper.heightMm / 297) * 108;
          const x = (92 - width) / 2;
          const y = 112 - height;

          return (
            <div key={paper.name} className="tvs-paper">
              <svg
                viewBox="0 0 92 120"
                preserveAspectRatio="xMidYMax meet"
                focusable="false"
              >
                <rect
                  x={x}
                  y={y}
                  width={width}
                  height={height}
                  rx={2}
                  className="tvs-paper-sheet"
                />
                <rect
                  x={x + 3}
                  y={y + 3}
                  width={width - 6}
                  height={(height - 6) * 0.56}
                  className="tvs-paper-sky"
                />
                <circle
                  cx={x + width * 0.69}
                  cy={y + height * 0.23}
                  r={width * 0.105}
                  className="tvs-paper-sun"
                />
                <path
                  d={`M${x + 3} ${y + height * 0.45}
                      L${x + width * 0.32} ${y + height * 0.31}
                      L${x + width * 0.52} ${y + height * 0.47}
                      L${x + width - 3} ${y + height * 0.39}
                      V${y + height * 0.65}H${x + 3}Z`}
                  className="tvs-paper-hill"
                />
                <rect
                  x={x + 3}
                  y={y + height * 0.54}
                  width={width - 6}
                  height={height * 0.46 - 3}
                  className="tvs-paper-sea"
                />
                <path
                  d={`M${x + width * 0.25} ${y + height * 0.69}
                      h${width * 0.38}M${x + width * 0.45}
                      ${y + height * 0.79}h${width * 0.29}`}
                  className="tvs-paper-wave"
                />
              </svg>
              <strong>{paper.name}</strong>
            </div>
          );
        })}
      </div>

      <figcaption>网络打印 · 单张含税参考价</figcaption>

      <table className="tvs-print-table">
        <thead>
          <tr>
            <th scope="col">纸张规格</th>
            <th scope="col">7-Eleven</th>
            <th scope="col">Lawson<br />FamilyMart</th>
          </tr>
        </thead>
        <tbody>
          {PRINT_COMPARISON.map((paper) => (
            <tr key={paper.name}>
              <th scope="row">
                <strong>{paper.name}</strong>
                <small>
                  {paper.widthMm} × {paper.heightMm} mm
                </small>
              </th>
              <td>{paper.sevenYen}円</td>
              <td>{paper.sharpYen}円</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="tvs-print-usage">
        {PRINT_COMPARISON.map((paper) => (
          <p key={paper.name}>
            <b>{paper.name}</b>
            {paper.usage}
          </p>
        ))}
      </div>
    </figure>
  );
}

interface GuideCardProps {
  card: SurvivalCard;
  elementId: string;
  moduleLabel?: string;
  measurements: MeasurementState;
  setMeasurements: SetMeasurements;
  purchaseDate: string;
  setPurchaseDate: React.Dispatch<React.SetStateAction<string>>;
  openCalculator: () => void;
}

function GuideCard({
  card,
  elementId,
  moduleLabel,
  measurements,
  setMeasurements,
  purchaseDate,
  setPurchaseDate,
  openCalculator,
}: GuideCardProps) {
  return (
    <article
      id={elementId}
      tabIndex={-1}
      className={`tvs-card${card.urgent ? ' is-priority' : ''}`}
      aria-labelledby={`${elementId}-heading`}
    >
      {moduleLabel && (
        <span className="tvs-card-category">{moduleLabel}</span>
      )}
      <h4 id={`${elementId}-heading`}>{card.title}</h4>

      {card.lead && <p className="tvs-lead">{card.lead}</p>}

      {card.phones && <PhoneGrid phones={card.phones} />}

      {card.mission && <MissionPanel mission={card.mission} />}

      {card.tool === 'luggage' && (
        <LuggageCalculator
          values={measurements}
          setValues={setMeasurements}
        />
      )}

      {card.tool === 'tax-date' && (
        <TaxDateCalculator
          purchaseDate={purchaseDate}
          setPurchaseDate={setPurchaseDate}
        />
      )}

      {card.tool === 'print-chart' && <PrintChart />}

      {card.id === 'shinkansen-baggage' && (
        <button
          type="button"
          className="tvs-primary-action"
          onClick={openCalculator}
        >
          <Icon name="luggage" size={18} />
          输入行李尺寸判断是否需要预约
          <Icon name="arrow" size={17} />
        </button>
      )}

      {card.rows && card.numbered && (
        <ol className="tvs-steps">
          {card.rows.map(([label, description], index) => (
            <li key={label}>
              <span className="tvs-step-number" aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <strong>{label}</strong>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ol>
      )}

      {card.rows && !card.numbered && (
        <dl className="tvs-rows">
          {card.rows.map(([label, description]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      )}

      <Sources sources={card.sources} />
    </article>
  );
}

const DARK_COLORS = `
  --tvs-base-bg: #111b28;
  --tvs-base-surface: #192635;
  --tvs-base-ink: #edf4fb;
  --tvs-base-muted: #b0c1d2;
  --tvs-base-line: #35485d;
  --tvs-base-accent: #9dd4ff;
  --tvs-base-tint: #203b53;
  --tvs-base-danger: #ffb4ae;
  --tvs-base-danger-bg: #42272d;
  --tvs-base-good: #8de4be;
  --tvs-base-good-bg: #163b35;
  --tvs-base-warn: #f7d187;
  --tvs-base-warn-bg: #40351f;
  color-scheme: dark;
`;

const DARK_SUMMER_COLORS = `
  --tvs-base-bg: #101f1d;
  --tvs-base-surface: #192d29;
  --tvs-base-ink: #edf8f3;
  --tvs-base-muted: #b3cec4;
  --tvs-base-line: #355149;
  --tvs-base-accent: #85e1c7;
  --tvs-base-tint: #20483d;
`;

/*
 * 宿主提供 Season。色彩优先继承宿主主题变量，缺省提供冬夏各自的明暗色板。
 * 原生 dialog 保留所在 DOM 树的 CSS 变量，并由浏览器置于顶层。
 */
const SURVIVAL_STYLES = `
.tvs-dialog {
  --tvs-base-bg: #eef4fa;
  --tvs-base-surface: #ffffff;
  --tvs-base-ink: #192f47;
  --tvs-base-muted: #50667d;
  --tvs-base-line: #d5e1eb;
  --tvs-base-accent: #245d8b;
  --tvs-base-tint: #e4f0fb;
  --tvs-base-danger: #a62d36;
  --tvs-base-danger-bg: #fff0ee;
  --tvs-base-good: #136548;
  --tvs-base-good-bg: #e7f6ed;
  --tvs-base-warn: #815008;
  --tvs-base-warn-bg: #fff3d8;

  --tvs-bg: var(--theme-bg, var(--color-bg, var(--bg-primary, var(--bg, var(--tvs-base-bg)))));
  --tvs-surface: var(--theme-surface, var(--color-surface, var(--surface, var(--bg-card, var(--tvs-base-surface)))));
  --tvs-ink: var(--theme-text, var(--text-primary, var(--color-text, var(--ink, var(--tvs-base-ink)))));
  --tvs-muted: var(--theme-muted, var(--text-secondary, var(--color-muted, var(--muted, var(--tvs-base-muted)))));
  --tvs-line: var(--theme-border, var(--color-border, var(--border-color, var(--line, var(--tvs-base-line)))));
  --tvs-accent: var(--theme-accent, var(--color-accent, var(--accent-strong, var(--accent, var(--tvs-base-accent)))));
  --tvs-tint: var(--accent-soft, var(--tvs-base-tint));
  --tvs-danger: var(--tvs-base-danger);
  --tvs-danger-bg: var(--tvs-base-danger-bg);
  --tvs-good: var(--tvs-base-good);
  --tvs-good-bg: var(--tvs-base-good-bg);
  --tvs-warn: var(--tvs-base-warn);
  --tvs-warn-bg: var(--tvs-base-warn-bg);

  position: fixed;
  z-index: 2147483000;
  inset: 0;
  top: var(--tvs-view-top, 0px);
  box-sizing: border-box;
  margin: 0;
  border: 0;
  width: 100%;
  height: 100%;
  height: 100dvh;
  max-width: none;
  max-height: none;
  padding: 12px;
  padding-top: calc(12px + env(safe-area-inset-top, 0px));
  padding-bottom: calc(12px + env(safe-area-inset-bottom, 0px));
  padding-left: calc(12px + env(safe-area-inset-left, 0px));
  padding-right: calc(12px + env(safe-area-inset-right, 0px));
  overflow: hidden;
  background: rgba(10, 21, 36, .56);
  color: var(--tvs-ink);
  color-scheme: light;
  font-family: inherit;
  font-size: 15px;
  line-height: 1.65;
  text-align: left;
  letter-spacing: normal;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
  overscroll-behavior: contain;
  isolation: isolate;
}
.tvs-dialog:not([open]) {
  display: none;
}
.tvs-dialog[open] {
  display: flex;
  align-items: center;
  justify-content: center;
}
.tvs-dialog::backdrop {
  background: transparent;
}
.tvs-dialog[data-season="summer"] {
  --tvs-base-bg: #edf6f1;
  --tvs-base-ink: #17372f;
  --tvs-base-muted: #48685e;
  --tvs-base-line: #d0e3d9;
  --tvs-base-accent: #126b56;
  --tvs-base-tint: #dff2e9;
}
@media (prefers-color-scheme: dark) {
  .tvs-dialog:not([data-appearance="light"]) {
    ${DARK_COLORS}
  }
  .tvs-dialog[data-season="summer"]:not([data-appearance="light"]) {
    ${DARK_SUMMER_COLORS}
  }
}
.tvs-dialog[data-appearance="dark"] {
  ${DARK_COLORS}
}
.tvs-dialog[data-appearance="dark"][data-season="summer"] {
  ${DARK_SUMMER_COLORS}
}
@supports (color: color-mix(in srgb, black 10%, white)) {
  .tvs-dialog {
    --tvs-tint: color-mix(in srgb, var(--tvs-accent) 11%, var(--tvs-surface));
  }
}
.tvs-dialog *,
.tvs-dialog *::before,
.tvs-dialog *::after {
  box-sizing: border-box;
  min-width: 0;
}
.tvs-dialog :where(h2, h3, h4, p, ol, dl, dt, dd, figure) {
  margin: 0;
}
.tvs-dialog :where(button, input) {
  margin: 0;
  font: inherit;
  color: inherit;
  letter-spacing: normal;
}
.tvs-dialog :where(button, a, summary) {
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}
.tvs-dialog button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 0;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
  background: transparent;
  box-shadow: none;
  text-transform: none;
  white-space: normal;
}
.tvs-dialog button:disabled {
  cursor: default;
  opacity: .6;
}
.tvs-dialog a {
  color: inherit;
  text-decoration: none;
}
.tvs-dialog :where(a, button, input, summary, [tabindex]):focus-visible {
  outline: 3px solid var(--tvs-accent);
  outline-offset: 3px;
}
.tvs-dialog svg {
  flex: none;
  display: block;
  max-width: 100%;
}
.tvs-dialog .tvs-shell {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 820px;
  height: 100%;
  max-height: 940px;
  min-height: 0;
  overflow: hidden;
  background: var(--tvs-bg);
  border: 1px solid var(--tvs-line);
  border-radius: 24px;
  box-shadow: 0 24px 85px rgba(4, 19, 34, .27);
  overflow-wrap: anywhere;
  word-break: normal;
}
.tvs-dialog .tvs-top {
  flex: none;
  padding: 17px 20px 0;
  background: var(--tvs-surface);
  border-bottom: 1px solid var(--tvs-line);
}
.tvs-dialog .tvs-title-row,
.tvs-dialog .tvs-heading-group,
.tvs-dialog .tvs-header-actions,
.tvs-dialog .tvs-search,
.tvs-dialog .tvs-calculator-heading,
.tvs-dialog .tvs-locker-meta,
.tvs-dialog .tvs-locker-header,
.tvs-dialog .tvs-address-heading,
.tvs-dialog .tvs-section-heading,
.tvs-dialog .tvs-result-heading {
  display: flex;
  align-items: center;
  gap: 10px;
}
.tvs-dialog .tvs-title-row,
.tvs-dialog .tvs-calculator-heading,
.tvs-dialog .tvs-locker-meta,
.tvs-dialog .tvs-locker-header,
.tvs-dialog .tvs-address-heading,
.tvs-dialog .tvs-section-heading,
.tvs-dialog .tvs-result-heading {
  justify-content: space-between;
}
.tvs-dialog .tvs-heading-group {
  flex: 1 1 auto;
}
.tvs-dialog .tvs-book-icon {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 42px;
  height: 42px;
  border-radius: 14px;
  color: var(--tvs-accent);
  background: var(--tvs-tint);
}
.tvs-dialog .tvs-heading-group h2 {
  font-size: 21px;
  line-height: 1.3;
  font-weight: 800;
  color: var(--tvs-ink);
}
.tvs-dialog .tvs-stamp {
  display: block;
  margin-top: 3px;
  font-size: 11px;
  line-height: 1.45;
  color: var(--tvs-muted);
  font-variant-numeric: tabular-nums;
}
.tvs-dialog .tvs-header-actions {
  flex: none;
  gap: 8px;
}
.tvs-dialog .tvs-close {
  width: 42px;
  height: 42px;
  flex: none;
  background: var(--tvs-bg);
  border: 1px solid var(--tvs-line);
  color: var(--tvs-ink);
  border-radius: 50%;
}
.tvs-dialog .tvs-small-action,
.tvs-dialog .tvs-quick {
  min-height: 38px;
  padding: 6px 11px;
  border: 1px solid var(--tvs-line);
  background: var(--tvs-surface);
  color: var(--tvs-ink);
  font-size: 13px;
  font-weight: 650;
  line-height: 1.45;
}
.tvs-dialog .tvs-measure-shortcut {
  min-height: 42px;
  background: var(--tvs-tint);
  border-color: transparent;
}
.tvs-dialog .tvs-search {
  min-height: 46px;
  margin: 15px 0 10px;
  padding: 0 10px;
  background: var(--tvs-bg);
  border: 1px solid var(--tvs-line);
  border-radius: 13px;
  gap: 8px;
}
.tvs-dialog .tvs-search:focus-within {
  border-color: var(--tvs-accent);
  box-shadow: 0 0 0 2px var(--tvs-tint);
}
.tvs-dialog .tvs-search label {
  display: inline-flex;
  flex: none;
  gap: 6px;
  align-items: center;
  font-size: 13px;
  font-weight: 700;
  color: var(--tvs-muted);
}
.tvs-dialog .tvs-search input {
  flex: 1 1 auto;
  width: 0;
  height: 42px;
  padding: 0;
  border: 0;
  border-radius: 0;
  outline: 0;
  font-size: 16px;
  background: transparent;
  box-shadow: none;
  -webkit-appearance: none;
  appearance: none;
}
.tvs-dialog .tvs-search .tvs-search-clear {
  flex: none;
  width: 36px;
  height: 36px;
  color: var(--tvs-muted);
}
.tvs-dialog .tvs-search-hint {
  font-size: 12px;
  color: var(--tvs-muted);
  pointer-events: none;
}
.tvs-dialog .tvs-tabs {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 6px;
  padding: 0 0 12px;
}
.tvs-dialog .tvs-tab {
  position: relative;
  min-height: 46px;
  padding: 7px 4px;
  gap: 5px;
  border: 1px solid transparent;
  color: var(--tvs-muted);
  font-size: 13px;
  line-height: 1.4;
  font-weight: 650;
}
.tvs-dialog .tvs-tab[data-topic="emergency"],
.tvs-dialog .tvs-tab[data-topic="tsunami"] {
  color: var(--tvs-danger);
}
.tvs-dialog .tvs-tab[aria-selected="true"] {
  color: var(--tvs-ink);
  background: var(--tvs-tint);
  border-color: var(--tvs-line);
  font-weight: 800;
}
.tvs-dialog .tvs-tab[aria-selected="true"]::after {
  content: "";
  position: absolute;
  left: 29%;
  right: 29%;
  bottom: 1px;
  height: 3px;
  border-radius: 4px;
  background: var(--tvs-accent);
}
.tvs-dialog .tvs-tab[data-topic="emergency"][aria-selected="true"],
.tvs-dialog .tvs-tab[data-topic="tsunami"][aria-selected="true"] {
  color: var(--tvs-danger);
  background: var(--tvs-danger-bg);
}
.tvs-dialog .tvs-tab[data-topic="emergency"][aria-selected="true"]::after,
.tvs-dialog .tvs-tab[data-topic="tsunami"][aria-selected="true"]::after {
  background: var(--tvs-danger);
}
.tvs-dialog .tvs-scroll {
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 20px;
  overscroll-behavior: contain;
  scroll-padding-block: 14px;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: thin;
}
.tvs-dialog .tvs-section-heading h3,
.tvs-dialog .tvs-result-heading h3 {
  font-size: 20px;
  font-weight: 800;
  line-height: 1.4;
  color: var(--tvs-ink);
}
.tvs-dialog .tvs-count {
  flex: none;
  padding: 3px 9px;
  border-radius: 20px;
  border: 1px solid var(--tvs-line);
  background: var(--tvs-surface);
  color: var(--tvs-muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.tvs-dialog .tvs-summary {
  margin-top: 6px;
  margin-bottom: 15px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--tvs-muted);
}
.tvs-dialog .tvs-jump-list {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-bottom: 14px;
}
.tvs-dialog .tvs-card-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
}
.tvs-dialog .tvs-card {
  position: relative;
  padding: 18px;
  border-radius: 17px;
  background: var(--tvs-surface);
  border: 1px solid var(--tvs-line);
  scroll-margin-top: 12px;
  outline: none;
}
.tvs-dialog .tvs-card.is-priority {
  border-inline-start: 4px solid var(--tvs-danger);
}
.tvs-dialog .tvs-card-category {
  display: inline-flex;
  align-items: center;
  margin-bottom: 7px;
  padding: 3px 8px;
  background: var(--tvs-tint);
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
}
.tvs-dialog .tvs-card h4 {
  font-size: 17px;
  line-height: 1.5;
  font-weight: 800;
  color: var(--tvs-ink);
}
.tvs-dialog .tvs-lead {
  margin-top: 8px;
  font-size: 14px;
  font-weight: 550;
  line-height: 1.75;
}
.tvs-dialog .tvs-card.is-priority > .tvs-lead {
  color: var(--tvs-danger);
}
.tvs-dialog .tvs-rows {
  margin-top: 13px;
}
.tvs-dialog .tvs-rows > div {
  display: grid;
  grid-template-columns: minmax(88px, 23%) minmax(0, 1fr);
  gap: 12px;
  padding: 10px 0;
  border-top: 1px solid var(--tvs-line);
}
.tvs-dialog .tvs-rows dt,
.tvs-dialog .tvs-steps strong {
  font-weight: 750;
  line-height: 1.6;
  color: var(--tvs-ink);
  font-size: 14px;
}
.tvs-dialog .tvs-rows dd,
.tvs-dialog .tvs-steps p {
  font-size: 14px;
  line-height: 1.8;
  color: var(--tvs-ink);
}
.tvs-dialog .tvs-steps {
  display: grid;
  gap: 14px;
  margin-top: 15px;
  list-style: none;
  padding: 0;
}
.tvs-dialog .tvs-steps li {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr);
  gap: 10px;
  align-items: start;
}
.tvs-dialog .tvs-step-number {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  font-size: 13px;
  line-height: 1;
  border-radius: 50%;
  background: var(--tvs-tint);
  color: var(--tvs-ink);
  font-weight: 800;
}
.tvs-dialog .is-priority .tvs-step-number {
  background: var(--tvs-danger-bg);
  color: var(--tvs-danger);
}
.tvs-dialog .tvs-steps p {
  margin-top: 3px;
}
.tvs-dialog .tvs-note,
.tvs-dialog .tvs-input-help,
.tvs-dialog .tvs-locker-hint {
  color: var(--tvs-muted);
  font-size: 12px;
  line-height: 1.7;
}
.tvs-dialog .tvs-note {
  margin-top: 10px;
}
.tvs-dialog .tvs-sources {
  margin-top: 12px;
  border-top: 1px solid var(--tvs-line);
  padding-top: 5px;
}
.tvs-dialog .tvs-sources summary,
.tvs-dialog .tvs-custom summary {
  cursor: pointer;
  padding: 8px 0;
  font-size: 12px;
  line-height: 1.55;
  font-weight: 650;
  color: var(--tvs-muted);
}
.tvs-dialog .tvs-source-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  margin-top: 4px;
}
.tvs-dialog .tvs-source-list a,
.tvs-dialog .tvs-international {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  line-height: 1.5;
  text-decoration: underline;
  text-underline-offset: 3px;
  padding: 5px 0;
  color: var(--tvs-ink);
}
.tvs-dialog .tvs-source-list a {
  max-width: 100%;
}
.tvs-dialog .tvs-source-list a svg {
  color: var(--tvs-accent);
}
.tvs-dialog .tvs-primary-action {
  display: flex;
  width: 100%;
  margin-top: 13px;
  min-height: 46px;
  padding: 10px 14px;
  background: var(--tvs-tint);
  color: var(--tvs-ink);
  border: 1px solid var(--tvs-line);
  font-size: 14px;
  font-weight: 750;
}
.tvs-dialog .tvs-phone-grid,
.tvs-dialog .tvs-mission-phones {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin: 14px 0 10px;
}
.tvs-dialog .tvs-phone,
.tvs-dialog .tvs-call-button {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-start;
  gap: 6px;
  padding: 13px;
  background: var(--tvs-tint);
  color: var(--tvs-ink);
  border-radius: 13px;
  border: 1px solid var(--tvs-line);
  font-variant-numeric: tabular-nums;
  user-select: text;
  -webkit-user-select: text;
}
.tvs-dialog .tvs-phone.is-urgent,
.tvs-dialog .tvs-call-button.is-protection {
  color: var(--tvs-danger);
  background: var(--tvs-danger-bg);
  border-color: transparent;
}
.tvs-dialog .tvs-phone-label,
.tvs-dialog .tvs-call-button > span,
.tvs-dialog .tvs-address-heading > span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-weight: 700;
  font-size: 13px;
  line-height: 1.55;
}
.tvs-dialog .tvs-phone strong,
.tvs-dialog .tvs-call-button strong {
  display: block;
  max-width: 100%;
  font-size: 18px;
  font-weight: 800;
  line-height: 1.3;
  letter-spacing: -.2px;
  overflow-wrap: anywhere;
}
.tvs-dialog .tvs-phone strong.is-short-number {
  font-size: 29px;
  line-height: 1.15;
}
.tvs-dialog .tvs-phone-detail,
.tvs-dialog .tvs-overseas {
  display: block;
  font-size: 12px;
  line-height: 1.6;
  color: inherit;
}
.tvs-dialog .tvs-region {
  margin: 9px 0 0;
  font-size: 14px;
}
.tvs-dialog .tvs-region strong {
  display: inline-block;
  margin-right: 7px;
}
.tvs-dialog .tvs-international {
  flex-wrap: wrap;
}
.tvs-dialog .tvs-address {
  margin-top: 12px;
  padding: 11px 12px;
  background: var(--tvs-bg);
  border-radius: 12px;
  border: 1px solid var(--tvs-line);
}
.tvs-dialog .tvs-address-heading {
  flex-wrap: wrap;
  gap: 6px;
}
.tvs-dialog .tvs-address-text {
  display: block;
  margin-top: 5px;
  font-weight: 600;
  font-size: 14px;
  line-height: 1.8;
  user-select: text;
  -webkit-user-select: text;
  overflow-wrap: anywhere;
}
.tvs-dialog .tvs-copy-result {
  display: block;
  font-size: 12px;
  color: var(--tvs-muted);
}
.tvs-dialog .tvs-copy-result:empty {
  display: none;
}
.tvs-dialog .tvs-calculator,
.tvs-dialog .tvs-tax-tool {
  margin-top: 15px;
  padding: 14px;
  border: 1px solid var(--tvs-line);
  background: var(--tvs-bg);
  border-radius: 15px;
}
.tvs-dialog .tvs-calculator-heading {
  margin-bottom: 10px;
  flex-wrap: wrap;
}
.tvs-dialog .tvs-calculator-heading > strong,
.tvs-dialog .tvs-locker-header > strong {
  font-size: 15px;
  line-height: 1.5;
}
.tvs-dialog .tvs-measures {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.tvs-dialog .tvs-measures.is-three {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.tvs-dialog .tvs-measure {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 5px;
}
.tvs-dialog .tvs-measure > span {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  align-items: baseline;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.4;
}
.tvs-dialog .tvs-measure small {
  font-size: 11px;
  font-weight: 500;
  color: var(--tvs-muted);
}
.tvs-dialog .tvs-measure input,
.tvs-dialog .tvs-date-field input {
  width: 100%;
  max-width: 100%;
  height: 45px;
  padding: 6px 8px;
  border-radius: 9px;
  border: 1px solid var(--tvs-line);
  background: var(--tvs-surface);
  color: var(--tvs-ink);
  font-weight: 650;
  font-size: 16px;
  line-height: 1.3;
  font-variant-numeric: tabular-nums;
  box-shadow: none;
}
.tvs-dialog .tvs-measure input {
  text-align: center;
}
.tvs-dialog .tvs-measure input[aria-invalid="true"] {
  color: var(--tvs-danger);
  border-color: var(--tvs-danger);
}
.tvs-dialog .tvs-input-help {
  margin-top: 7px;
}
.tvs-dialog .tvs-live-report {
  margin-top: 12px;
}
.tvs-dialog .tvs-pending {
  padding: 12px;
  border-radius: 10px;
  font-size: 13px;
  color: var(--tvs-muted);
  border: 1px dashed var(--tvs-line);
  background: var(--tvs-surface);
}
.tvs-dialog .tvs-recommendation,
.tvs-dialog .tvs-verdict {
  padding: 12px;
  border-radius: 12px;
  font-size: 13px;
  line-height: 1.6;
  border: 1px solid transparent;
}
.tvs-dialog .tvs-recommendation > span,
.tvs-dialog .tvs-verdict > span {
  display: block;
  font-size: 12px;
  font-weight: 700;
}
.tvs-dialog .tvs-recommendation > strong,
.tvs-dialog .tvs-verdict > strong {
  display: block;
  margin: 4px 0;
  font-size: 16px;
  line-height: 1.45;
}
.tvs-dialog .is-good {
  background: var(--tvs-good-bg);
  color: var(--tvs-good);
}
.tvs-dialog .is-caution {
  background: var(--tvs-warn-bg);
  color: var(--tvs-warn);
}
.tvs-dialog .is-bad {
  background: var(--tvs-danger-bg);
  color: var(--tvs-danger);
}
.tvs-dialog .tvs-positive {
  color: var(--tvs-good);
}
.tvs-dialog .tvs-negative {
  color: var(--tvs-danger);
  font-size: 13px;
  line-height: 1.65;
  font-weight: 700;
}
.tvs-dialog .tvs-warning {
  color: var(--tvs-warn);
}
.tvs-dialog .tvs-metric-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  margin: 10px 0;
}
.tvs-dialog .tvs-metric-row > div {
  padding: 9px 5px;
  border-radius: 10px;
  background: var(--tvs-surface);
  border: 1px solid var(--tvs-line);
  text-align: center;
}
.tvs-dialog .tvs-metric-row span,
.tvs-dialog .tvs-metric-row strong {
  display: block;
  line-height: 1.45;
}
.tvs-dialog .tvs-metric-row span {
  font-size: 11px;
  color: var(--tvs-muted);
}
.tvs-dialog .tvs-metric-row strong {
  margin-top: 3px;
  font-size: 17px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.tvs-dialog .tvs-metric-row small {
  font-size: 11px;
  font-weight: 600;
}
.tvs-dialog .tvs-result-line {
  margin-top: 10px;
  font-size: 13px;
  line-height: 1.65;
}
.tvs-dialog .tvs-result-line strong {
  display: block;
  margin-bottom: 2px;
}
.tvs-dialog .tvs-locker-header {
  margin-top: 19px;
  margin-bottom: 7px;
  flex-wrap: wrap;
}
.tvs-dialog .tvs-locker-header > span {
  font-size: 12px;
  color: var(--tvs-muted);
}
.tvs-dialog .tvs-checkbox {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 5px 0;
  font-size: 13px;
  line-height: 1.5;
}
.tvs-dialog .tvs-checkbox input {
  flex: none;
  width: 19px;
  height: 19px;
  accent-color: var(--tvs-accent);
}
.tvs-dialog .tvs-locker-list {
  display: grid;
  gap: 9px;
  margin-top: 12px;
}
.tvs-dialog .tvs-locker-row {
  padding: 11px;
  background: var(--tvs-surface);
  border-radius: 12px;
  border: 1px solid var(--tvs-line);
}
.tvs-dialog .tvs-locker-row.is-fit {
  border-color: var(--tvs-good);
}
.tvs-dialog .tvs-locker-row.is-tight {
  border-color: var(--tvs-warn);
}
.tvs-dialog .tvs-locker-meta {
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 5px;
}
.tvs-dialog .tvs-locker-meta > strong {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 14px;
  font-weight: 750;
}
.tvs-dialog .tvs-size-code {
  display: inline-grid;
  place-items: center;
  min-width: 27px;
  height: 27px;
  padding: 0 5px;
  background: var(--tvs-tint);
  color: var(--tvs-ink);
  border-radius: 7px;
  font-size: 13px;
  font-weight: 800;
}
.tvs-dialog .tvs-price {
  color: var(--tvs-muted);
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.tvs-dialog .tvs-locker-body {
  display: grid;
  grid-template-columns: minmax(75px, 34%) minmax(0, 1fr);
  align-items: center;
  gap: 10px;
}
.tvs-dialog .tvs-locker-drawing {
  width: 100%;
  max-width: 135px;
  height: auto;
  justify-self: center;
}
.tvs-dialog .tvs-locker-outline {
  fill: var(--tvs-bg);
  stroke: var(--tvs-muted);
  stroke-width: 1.3;
  vector-effect: non-scaling-stroke;
}
.tvs-dialog .tvs-locker-vent {
  fill: none;
  stroke: var(--tvs-muted);
  stroke-width: 1;
}
.tvs-dialog .tvs-locker-case {
  fill: var(--tvs-good);
  fill-opacity: .3;
  stroke: var(--tvs-good);
  stroke-width: 1.4;
  vector-effect: non-scaling-stroke;
}
.tvs-dialog .tvs-locker-case.is-tight {
  fill: var(--tvs-warn);
  stroke: var(--tvs-warn);
}
.tvs-dialog .tvs-locker-case.is-over {
  fill: var(--tvs-danger);
  stroke: var(--tvs-danger);
  stroke-dasharray: 3 2;
}
.tvs-dialog .tvs-svg-label {
  fill: var(--tvs-muted);
  font-size: 10px;
  font-family: inherit;
}
.tvs-dialog .tvs-locker-text {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 12px;
  line-height: 1.55;
}
.tvs-dialog .tvs-locker-text b {
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
.tvs-dialog .tvs-locker-hint {
  margin-top: 6px;
}
.tvs-dialog .tvs-custom {
  margin-top: 12px;
  border-top: 1px solid var(--tvs-line);
}
.tvs-dialog .tvs-custom summary {
  font-size: 13px;
  color: var(--tvs-ink);
}
.tvs-dialog .tvs-custom .tvs-measures,
.tvs-dialog .tvs-custom .tvs-locker-row {
  margin-top: 10px;
}
.tvs-dialog .tvs-date-field {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
  font-size: 13px;
  font-weight: 700;
}
.tvs-dialog .tvs-date-field input {
  min-height: 45px;
}
.tvs-dialog .tvs-date-result {
  padding: 12px;
  margin-top: 12px;
  border-radius: 11px;
  background: var(--tvs-surface);
  font-size: 13px;
  line-height: 1.7;
}
.tvs-dialog .tvs-date-result > span {
  color: var(--tvs-muted);
}
.tvs-dialog .tvs-date-result > p + p {
  margin-top: 7px;
}
.tvs-dialog .tvs-deadline {
  display: block;
  margin: 2px 0 7px;
  font-size: 24px;
  font-variant-numeric: tabular-nums;
  color: var(--tvs-ink);
}
.tvs-dialog .tvs-print-chart {
  margin-top: 14px;
  border-radius: 14px;
  padding: 12px;
  background: var(--tvs-bg);
  border: 1px solid var(--tvs-line);
}
.tvs-dialog .tvs-paper-visuals {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  align-items: end;
  max-width: 400px;
  margin: 0 auto 15px;
}
.tvs-dialog .tvs-paper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  font-size: 12px;
}
.tvs-dialog .tvs-paper svg {
  width: 100%;
  max-width: 108px;
  height: auto;
}
.tvs-dialog .tvs-paper-sheet {
  fill: #fffefa;
  stroke: #a1b4c2;
  stroke-width: .9;
}
.tvs-dialog .tvs-paper-sky {
  fill: #aedbe7;
}
.tvs-dialog .tvs-paper-sun {
  fill: #f7c181;
}
.tvs-dialog .tvs-paper-hill {
  fill: #639d84;
}
.tvs-dialog .tvs-paper-sea {
  fill: #407f9e;
}
.tvs-dialog .tvs-paper-wave {
  fill: none;
  stroke: #e6f8fa;
  stroke-width: 1.3;
  stroke-linecap: round;
}
.tvs-dialog .tvs-print-chart figcaption {
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 750;
}
.tvs-dialog .tvs-print-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  background: var(--tvs-surface);
  font-size: 13px;
  text-align: center;
  color: var(--tvs-ink);
}
.tvs-dialog .tvs-print-table th,
.tvs-dialog .tvs-print-table td {
  border: 1px solid var(--tvs-line);
  padding: 8px 4px;
  text-align: center;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
}
.tvs-dialog .tvs-print-table thead th {
  background: var(--tvs-tint);
  font-size: 12px;
}
.tvs-dialog .tvs-print-table tbody td {
  font-size: 15px;
  font-weight: 750;
}
.tvs-dialog .tvs-print-table small {
  display: block;
  font-size: 10px;
  font-weight: 500;
  color: var(--tvs-muted);
}
.tvs-dialog .tvs-print-usage {
  margin-top: 10px;
  display: grid;
  gap: 4px;
  font-size: 12px;
  color: var(--tvs-muted);
}
.tvs-dialog .tvs-print-usage b {
  display: inline-block;
  margin-right: 7px;
  color: var(--tvs-ink);
}
.tvs-dialog .tvs-empty {
  padding: 28px 16px;
  text-align: center;
  border-radius: 16px;
  border: 1px solid var(--tvs-line);
  background: var(--tvs-surface);
}
.tvs-dialog .tvs-empty > svg {
  margin: 0 auto 12px;
  color: var(--tvs-muted);
}
.tvs-dialog .tvs-empty strong {
  font-size: 16px;
}
.tvs-dialog .tvs-empty p {
  margin: 8px 0 14px;
  color: var(--tvs-muted);
  font-size: 13px;
}
.tvs-dialog .tvs-empty .tvs-jump-list {
  justify-content: center;
  margin: 0;
}
.tvs-dialog .tvs-end {
  margin: 18px 0 2px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--tvs-muted);
  text-align: center;
  font-size: 12px;
  line-height: 1.65;
}
.tvs-dialog .tvs-end button {
  min-height: 40px;
  padding: 7px 14px;
  font-weight: 700;
  background: var(--tvs-surface);
  border: 1px solid var(--tvs-line);
}
@media (hover: hover) {
  .tvs-dialog .tvs-tab:hover,
  .tvs-dialog .tvs-small-action:hover,
  .tvs-dialog .tvs-quick:hover,
  .tvs-dialog .tvs-close:hover,
  .tvs-dialog .tvs-end button:hover {
    background: var(--tvs-tint);
  }
  .tvs-dialog .tvs-phone:hover,
  .tvs-dialog .tvs-call-button:hover {
    outline: 2px solid currentColor;
    outline-offset: 1px;
  }
}
@media (max-width: 650px) {
  .tvs-dialog {
    padding: 7px;
    padding-top: calc(7px + env(safe-area-inset-top, 0px));
    padding-bottom: calc(7px + env(safe-area-inset-bottom, 0px));
    padding-left: calc(7px + env(safe-area-inset-left, 0px));
    padding-right: calc(7px + env(safe-area-inset-right, 0px));
  }
  .tvs-dialog .tvs-shell {
    border-radius: 19px;
  }
  .tvs-dialog .tvs-top {
    padding: 12px 12px 0;
  }
  .tvs-dialog .tvs-title-row {
    gap: 6px;
  }
  .tvs-dialog .tvs-heading-group {
    gap: 7px;
  }
  .tvs-dialog .tvs-heading-group h2 {
    font-size: 18px;
  }
  .tvs-dialog .tvs-book-icon {
    width: 35px;
    height: 35px;
    border-radius: 11px;
  }
  .tvs-dialog .tvs-stamp {
    font-size: 10.5px;
  }
  .tvs-dialog .tvs-header-actions {
    gap: 5px;
  }
  .tvs-dialog .tvs-close {
    width: 40px;
    height: 40px;
  }
  .tvs-dialog .tvs-measure-shortcut {
    min-height: 40px;
    padding: 6px 9px;
    font-size: 12px;
  }
  .tvs-dialog .tvs-search {
    margin: 11px 0 8px;
    min-height: 44px;
  }
  .tvs-dialog .tvs-search-hint {
    font-size: 11px;
  }
  .tvs-dialog .tvs-tabs {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
    padding-bottom: 9px;
  }
  .tvs-dialog .tvs-tab {
    min-height: 42px;
    font-size: 13px;
    gap: 5px;
  }
  .tvs-dialog .tvs-scroll {
    padding: 13px 11px;
  }
  .tvs-dialog .tvs-section-heading h3,
  .tvs-dialog .tvs-result-heading h3 {
    font-size: 18px;
  }
  .tvs-dialog .tvs-card-list {
    gap: 11px;
  }
  .tvs-dialog .tvs-card {
    padding: 14px 13px;
    border-radius: 15px;
  }
  .tvs-dialog .tvs-card h4 {
    font-size: 16px;
  }
  .tvs-dialog .tvs-rows > div {
    grid-template-columns: minmax(0, 1fr);
    gap: 3px;
  }
  .tvs-dialog .tvs-rows dd,
  .tvs-dialog .tvs-steps p,
  .tvs-dialog .tvs-lead {
    font-size: 14px;
  }
  .tvs-dialog .tvs-calculator,
  .tvs-dialog .tvs-tax-tool {
    padding: 10px;
  }
  .tvs-dialog .tvs-measures {
    gap: 5px;
  }
  .tvs-dialog .tvs-measure input {
    padding-inline: 3px;
    font-size: 16px;
  }
  .tvs-dialog .tvs-measure > span {
    font-size: 12px;
    gap: 3px;
  }
  .tvs-dialog .tvs-metric-row strong {
    font-size: 15px;
  }
  .tvs-dialog .tvs-locker-body {
    gap: 8px;
  }
  .tvs-dialog .tvs-locker-row {
    padding: 9px;
  }
  .tvs-dialog .tvs-phone-grid,
  .tvs-dialog .tvs-mission-phones {
    gap: 7px;
  }
  .tvs-dialog .tvs-phone,
  .tvs-dialog .tvs-call-button {
    padding: 10px 8px;
  }
  .tvs-dialog .tvs-phone strong,
  .tvs-dialog .tvs-call-button strong {
    font-size: 15px;
  }
  .tvs-dialog .tvs-phone strong.is-short-number {
    font-size: 27px;
  }
  .tvs-dialog .tvs-phone-label,
  .tvs-dialog .tvs-call-button > span {
    font-size: 12px;
  }
  .tvs-dialog .tvs-phone-detail,
  .tvs-dialog .tvs-overseas {
    font-size: 11.5px;
  }
  .tvs-dialog .tvs-address {
    padding: 10px;
  }
  .tvs-dialog .tvs-steps li {
    gap: 8px;
    grid-template-columns: 25px minmax(0, 1fr);
  }
  .tvs-dialog .tvs-step-number {
    width: 25px;
    height: 25px;
  }
}
@media (max-width: 355px) {
  .tvs-dialog .tvs-book-icon,
  .tvs-dialog .tvs-search-hint {
    display: none;
  }
  .tvs-dialog .tvs-tab {
    font-size: 12px;
    gap: 3px;
  }
  .tvs-dialog .tvs-tab svg {
    width: 15px;
    height: 15px;
  }
  .tvs-dialog .tvs-measures:not(.is-three) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tvs-dialog .tvs-phone-grid,
  .tvs-dialog .tvs-mission-phones {
    grid-template-columns: minmax(0, 1fr);
  }
  .tvs-dialog .tvs-locker-body {
    grid-template-columns: minmax(0, 1fr);
  }
  .tvs-dialog .tvs-locker-drawing {
    max-width: 112px;
  }
}
@media (max-height: 550px) {
  .tvs-dialog .tvs-top {
    padding-top: 7px;
  }
  .tvs-dialog .tvs-stamp,
  .tvs-dialog .tvs-book-icon {
    display: none;
  }
  .tvs-dialog .tvs-search {
    margin: 6px 0;
  }
  .tvs-dialog .tvs-tabs {
    padding-bottom: 6px;
  }
  .tvs-dialog .tvs-tab {
    min-height: 36px;
  }
}
.tvs-dialog[data-compact="true"] .tvs-top {
  padding-top: 7px;
}
.tvs-dialog[data-compact="true"] .tvs-stamp,
.tvs-dialog[data-compact="true"] .tvs-book-icon {
  display: none;
}
.tvs-dialog[data-compact="true"] .tvs-search {
  margin: 6px 0;
}
.tvs-dialog[data-compact="true"] .tvs-tabs {
  padding-bottom: 5px;
}
.tvs-dialog[data-compact="true"] .tvs-tab {
  min-height: 35px;
  padding-block: 5px;
}
@media (prefers-reduced-motion: reduce) {
  .tvs-dialog *,
  .tvs-dialog *::before,
  .tvs-dialog *::after {
    scroll-behavior: auto !important;
    transition: none !important;
    animation: none !important;
  }
}
@media (forced-colors: active) {
  .tvs-dialog .tvs-tab[aria-selected="true"],
  .tvs-dialog .tvs-phone,
  .tvs-dialog .tvs-call-button,
  .tvs-dialog .tvs-card.is-priority {
    border: 2px solid currentColor;
  }
}
`;

function readHostAppearance(
  dialog: HTMLDialogElement,
): 'light' | 'dark' | 'auto' {
  let current: HTMLElement | null = dialog.parentElement;

  while (current) {
    const declared = [
      current.getAttribute('data-theme'),
      current.getAttribute('data-mode'),
      current.getAttribute('data-color-scheme'),
      current.getAttribute('data-appearance'),
    ]
      .filter((value): value is string => Boolean(value))
      .join(' ')
      .toLowerCase();

    if (
      current.classList.contains('dark') ||
      /(?:^|[\s_-])(?:dark|night)(?:$|[\s_-])/.test(declared)
    ) {
      return 'dark';
    }

    if (
      current.classList.contains('light') ||
      /(?:^|[\s_-])(?:light|day)(?:$|[\s_-])/.test(declared)
    ) {
      return 'light';
    }

    current = current.parentElement;
  }

  return 'auto';
}

function getFocusableElements(element: HTMLElement): HTMLElement[] {
  const nodes = element.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex="0"]',
  );

  return Array.from(nodes).filter((node) => {
    if (node.tabIndex < 0 || node.hasAttribute('hidden')) {
      return false;
    }

    const closedDetails = node.closest('details:not([open])');

    if (
      closedDetails &&
      (node.tagName !== 'SUMMARY' || node.parentElement !== closedDetails)
    ) {
      return false;
    }

    return node.getClientRects().length > 0;
  });
}

function useModalEnvironment(
  dialogRef: React.RefObject<HTMLDialogElement | null>,
  closeRef: React.RefObject<HTMLButtonElement | null>,
  onClose: () => void,
): void {
  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const root = document.documentElement;
    const body = document.body;
    const oldRootOverflow = root.style.overflow;
    const oldBodyOverflow = body.style.overflow;

    root.style.overflow = 'hidden';
    body.style.overflow = 'hidden';

    function syncAppearance(): void {
      if (dialog) {
        dialog.dataset.appearance = readHostAppearance(dialog);
      }
    }

    syncAppearance();

    const observer =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(syncAppearance)
        : null;

    if (observer) {
      let ancestor: HTMLElement | null = dialog.parentElement;
      while (ancestor) {
        observer.observe(ancestor, {
          attributes: true,
          attributeFilter: [
            'class',
            'data-theme',
            'data-mode',
            'data-appearance',
            'data-color-scheme',
          ],
        });
        ancestor = ancestor.parentElement;
      }
    }

    try {
      if (typeof dialog.showModal === 'function' && !dialog.open) {
        dialog.showModal();
      } else if (!dialog.open) {
        dialog.setAttribute('open', '');
      }
    } catch {
      dialog.setAttribute('open', '');
    }

    const viewport = window.visualViewport;

    function fitViewport(): void {
      if (!dialog) {
        return;
      }

      if (viewport && Math.abs(viewport.scale - 1) < 0.02) {
        dialog.style.height = `${Math.max(1, viewport.height)}px`;
        dialog.style.setProperty(
          '--tvs-view-top',
          `${Math.max(0, viewport.offsetTop)}px`,
        );
        dialog.dataset.compact = String(viewport.height < 520);
      } else {
        dialog.style.removeProperty('height');
        dialog.style.removeProperty('--tvs-view-top');
        dialog.dataset.compact = String(window.innerHeight < 520);
      }
    }

    fitViewport();
    viewport?.addEventListener('resize', fitViewport);
    viewport?.addEventListener('scroll', fitViewport);
    window.addEventListener('resize', fitViewport);

    closeRef.current?.focus({ preventScroll: true });

    return () => {
      observer?.disconnect();
      viewport?.removeEventListener('resize', fitViewport);
      viewport?.removeEventListener('scroll', fitViewport);
      window.removeEventListener('resize', fitViewport);

      if (root.style.overflow === 'hidden') {
        root.style.overflow = oldRootOverflow;
      }

      if (body.style.overflow === 'hidden') {
        body.style.overflow = oldBodyOverflow;
      }

      if (dialog.open && typeof dialog.close === 'function') {
        try {
          dialog.close();
        } catch {
          dialog.removeAttribute('open');
        }
      } else {
        dialog.removeAttribute('open');
      }

      if (previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [dialogRef, closeRef]);

  React.useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      const dialog = dialogRef.current;

      if (!dialog || !dialog.hasAttribute('open') || event.isComposing) {
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
        if (
          event.target.type !== 'checkbox' &&
          event.target.type !== 'date'
        ) {
          event.preventDefault();
          event.target.blur();
        }
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const focusable = getFocusableElements(dialog);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const current = document.activeElement;

      if (!current || !dialog.contains(current)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      if (event.shiftKey && (current === first || current === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [dialogRef, onClose]);
}

interface OpenGuideProps {
  onClose: () => void;
  season: Season;
}

function OpenTravelSurvivalGuide({ onClose, season }: OpenGuideProps) {
  const uid = React.useId();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const tabListRef = React.useRef<HTMLDivElement>(null);
  const pendingJump = React.useRef<string | null>(null);
  const pointerStartedOnMask = React.useRef(false);

  const [active, setActive] = React.useState<SurvivalModule>(
    SURVIVAL_MODULES[0],
  );
  const [query, setQuery] = React.useState('');
  const [measurements, setMeasurements] = React.useState<MeasurementState>(
    () => ({ ...EMPTY_MEASUREMENTS }),
  );
  const [purchaseDate, setPurchaseDate] = React.useState('');

  useModalEnvironment(dialogRef, closeRef, onClose);

  const normalizedQuery = normalizeSearch(query);
  const searching = normalizedQuery.length > 0;

  const results = React.useMemo(
    () => findSurvivalEntries(normalizedQuery),
    [normalizedQuery],
  );

  const panelId = `${uid}-guide-panel`;
  const titleId = `${uid}-guide-title`;
  const searchId = `${uid}-guide-search`;
  const resultHeadingId = `${uid}-search-heading`;

  function cardElementId(cardId: string): string {
    return `${uid}-card-${cardId}`;
  }

  function focusCard(cardId: string): void {
    const node = document.getElementById(cardElementId(cardId));
    const scroller = scrollRef.current;

    if (!node || !scroller || !scroller.contains(node)) {
      return;
    }

    const top =
      node.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top +
      scroller.scrollTop -
      10;

    scroller.scrollTop = Math.max(0, top);
    node.focus({ preventScroll: true });
  }

  React.useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) {
      return;
    }

    const target = pendingJump.current;
    pendingJump.current = null;

    if (target && !normalizedQuery) {
      const node = document.getElementById(`${uid}-card-${target}`);

      if (node && scroller.contains(node)) {
        const top =
          node.getBoundingClientRect().top -
          scroller.getBoundingClientRect().top +
          scroller.scrollTop -
          10;
        scroller.scrollTop = Math.max(0, top);
        node.focus({ preventScroll: true });
        return;
      }
    }

    scroller.scrollTop = 0;
  }, [active.id, normalizedQuery, uid]);

  function openModule(
    id: SurvivalModuleId,
    targetCard?: string,
  ): void {
    const next = SURVIVAL_MODULES.find((item) => item.id === id);

    if (!next) {
      return;
    }

    if (active.id === id && !searching) {
      if (targetCard) {
        focusCard(targetCard);
      } else if (scrollRef.current) {
        scrollRef.current.scrollTop = 0;
      }
      if (query) {
        setQuery('');
      }
      return;
    }

    pendingJump.current = targetCard ?? null;
    setActive(next);
    setQuery('');
  }

  function openCalculator(): void {
    openModule('luggage', 'luggage-calculator');
  }

  function clearSearch(): void {
    setQuery('');
    searchRef.current?.focus({ preventScroll: true });
  }

  function handleTabKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ): void {
    const count = SURVIVAL_MODULES.length;
    let nextIndex = index;

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        nextIndex = (index + 1) % count;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        nextIndex = (index - 1 + count) % count;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = count - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const next = SURVIVAL_MODULES[nextIndex];

    if (next) {
      openModule(next.id);
      const buttons =
        tabListRef.current?.querySelectorAll<HTMLButtonElement>(
          '[role="tab"]',
        );
      buttons?.[nextIndex]?.focus({ preventScroll: true });
    }
  }

  function renderGuideCard(
    card: SurvivalCard,
    moduleLabel?: string,
  ): React.ReactElement {
    return (
      <GuideCard
        key={card.id}
        card={card}
        elementId={cardElementId(card.id)}
        {...(moduleLabel ? { moduleLabel } : {})}
        measurements={measurements}
        setMeasurements={setMeasurements}
        purchaseDate={purchaseDate}
        setPurchaseDate={setPurchaseDate}
        openCalculator={openCalculator}
      />
    );
  }

  return (
    <dialog
      ref={dialogRef}
      className="tvs-dialog"
      data-season={season}
      aria-modal="true"
      aria-labelledby={titleId}
      lang="zh-CN"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        pointerStartedOnMask.current = event.target === event.currentTarget;
      }}
      onPointerCancel={() => {
        pointerStartedOnMask.current = false;
      }}
      onClick={(event) => {
        event.stopPropagation();
        const onMask = event.target === event.currentTarget;
        const eligible =
          pointerStartedOnMask.current || event.detail === 0;
        pointerStartedOnMask.current = false;

        if (onMask && eligible) {
          onClose();
        }
      }}
    >
      <style>{SURVIVAL_STYLES}</style>

      <div className="tvs-shell">
        <header className="tvs-top">
          <div className="tvs-title-row">
            <div className="tvs-heading-group">
              <span className="tvs-book-icon">
                <Icon name="book" size={23} />
              </span>
              <div>
                <h2 id={titleId}>日本实地手册</h2>
                <span className="tvs-stamp">
                  {season === 'winter' ? '冬季' : '夏季'} · 离线可查 ·{' '}
                  {SURVIVAL_VERIFIED_ON}
                </span>
              </div>
            </div>

            <div className="tvs-header-actions">
              <button
                type="button"
                className="tvs-small-action tvs-measure-shortcut"
                onClick={openCalculator}
                aria-label="打开行李箱尺寸计算器"
              >
                <Icon name="luggage" size={17} />
                量行李
              </button>
              <button
                ref={closeRef}
                type="button"
                className="tvs-close"
                onClick={onClose}
                aria-label="关闭实地手册"
                title="关闭 · Esc"
              >
                <Icon name="close" size={21} />
              </button>
            </div>
          </div>

          <div className="tvs-search" role="search">
            <label htmlFor={searchId}>
              <Icon name="search" size={17} />
              搜全册
            </label>

            <input
              id={searchId}
              ref={searchRef}
              type="text"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              value={query}
              aria-label="全文检索全部六个模块"
              aria-controls={panelId}
              onChange={(event) => {
                pendingJump.current = null;
                setQuery(event.currentTarget.value);
              }}
            />

            {query ? (
              <button
                type="button"
                className="tvs-search-clear"
                onClick={clearSearch}
                aria-label="清除搜索内容"
              >
                <Icon name="close" size={18} />
              </button>
            ) : (
              <span
                className="tvs-search-hint"
                aria-hidden="true"
                onClick={() => searchRef.current?.focus()}
              >
                站名、电话、退税
              </span>
            )}
          </div>

          <div
            ref={tabListRef}
            className="tvs-tabs"
            role="tablist"
            aria-label="实地手册六大模块"
          >
            {SURVIVAL_MODULES.map((module, index) => (
              <button
                key={module.id}
                id={`${uid}-tab-${module.id}`}
                type="button"
                role="tab"
                className="tvs-tab"
                data-topic={module.id}
                aria-selected={!searching && active.id === module.id}
                aria-controls={panelId}
                tabIndex={active.id === module.id ? 0 : -1}
                onClick={() => openModule(module.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                <Icon name={module.id} size={17} />
                <span>{module.tab}</span>
              </button>
            ))}
          </div>
        </header>

        <div
          id={panelId}
          ref={scrollRef}
          className="tvs-scroll"
          role={searching ? 'region' : 'tabpanel'}
          aria-labelledby={
            searching ? resultHeadingId : `${uid}-tab-${active.id}`
          }
          tabIndex={0}
        >
          {searching ? (
            <>
              <div className="tvs-result-heading">
                <h3 id={resultHeadingId}>全册搜索结果</h3>
                <span
                  className="tvs-count"
                  role="status"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {results.length} 条
                </span>
              </div>

              <p className="tvs-summary">
                所有模块同时检索。多个关键词可用空格分隔，点击页签返回对应模块。
              </p>

              {results.length > 0 ? (
                <div className="tvs-card-list">
                  {results.map(({ module, card }) =>
                    renderGuideCard(card, module.tab),
                  )}
                </div>
              ) : (
                <div className="tvs-empty">
                  <Icon name="search" size={30} />
                  <strong>没有匹配的内容</strong>
                  <p>可换用较短的站名、电话号码、行李尺寸或服务名称。</p>
                  <div className="tvs-jump-list">
                    <button
                      type="button"
                      className="tvs-quick"
                      onClick={clearSearch}
                    >
                      重新搜索
                    </button>
                    <button
                      type="button"
                      className="tvs-quick"
                      onClick={() => openModule('emergency')}
                    >
                      紧急求助
                    </button>
                    <button
                      type="button"
                      className="tvs-quick"
                      onClick={() => openModule('tsunami')}
                    >
                      海啸避险
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="tvs-section-heading">
                <h3>{active.title}</h3>
                <span className="tvs-count">{active.cards.length} 项</span>
              </div>

              <p className="tvs-summary">{active.summary}</p>

              {active.id === 'transit' && (
                <div className="tvs-jump-list">
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('shinkansen-baggage')}
                  >
                    新干线行李规则
                  </button>
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('ic-hokkaido')}
                  >
                    北海道与东北
                  </button>
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('ic-mobile')}
                  >
                    手机开卡
                  </button>
                </div>
              )}

              {active.id === 'luggage' && (
                <div className="tvs-jump-list">
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('locker-full')}
                  >
                    满柜怎么办
                  </button>
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('yamato-hotel')}
                  >
                    寄到下一家酒店
                  </button>
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('yamato-cutoff')}
                  >
                    最晚交件
                  </button>
                </div>
              )}

              {active.id === 'essentials' && (
                <div className="tvs-jump-list">
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('tax-reform')}
                  >
                    免税新规
                  </button>
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('tax-deadline')}
                  >
                    计算退税期限
                  </button>
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('tax-airport')}
                  >
                    机场手续
                  </button>
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('electricity')}
                  >
                    电压插头
                  </button>
                </div>
              )}

              {active.id === 'convenience' && (
                <div className="tvs-jump-list">
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('ticket-lawson')}
                  >
                    Loppi 取票
                  </button>
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('ticket-family')}
                  >
                    全家与巴士票
                  </button>
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('netprint')}
                  >
                    照片彩印
                  </button>
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('store-delivery')}
                  >
                    寄件取件
                  </button>
                </div>
              )}

              {active.id === 'emergency' && (
                <nav className="tvs-jump-list" aria-label="紧急求助快速定位">
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('first-aid')}
                  >
                    急救 AED
                  </button>
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('lost-passport')}
                  >
                    护照遗失
                  </button>
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('consular-hotlines')}
                  >
                    全球领保
                  </button>
                  <button
                    type="button"
                    className="tvs-quick"
                    onClick={() => focusCard('no-voice')}
                  >
                    拨不通
                  </button>
                </nav>
              )}

              {active.id === 'tsunami' && (
                <nav className="tvs-jump-list" aria-label="沿海地点快速定位">
                  {[
                    ['coast-asari', '朝里'],
                    ['coast-todoroki', '驫木'],
                    ['coast-omigawa', '青海川'],
                    ['coast-shimonada', '下灘'],
                    ['coastal-trains', '列车上'],
                    ['island-ferry', '离岛渡轮'],
                  ].map(([id, label]) => (
                    <button
                      type="button"
                      className="tvs-quick"
                      key={id}
                      onClick={() => {
                        if (id) {
                          focusCard(id);
                        }
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </nav>
              )}

              <div className="tvs-card-list">
                {active.cards.map((card) => (
                  <React.Fragment key={card.id}>
                    {active.id === 'emergency' &&
                      card.id === 'mission-tokyo' && (
                        <nav
                          className="tvs-jump-list"
                          aria-label="驻日使领馆快速定位"
                        >
                          {JAPAN_MISSIONS.map((mission) => (
                            <button
                              key={mission.id}
                              type="button"
                              className="tvs-quick"
                              onClick={() =>
                                focusCard(`mission-${mission.id}`)
                              }
                            >
                              {mission.id === 'tokyo'
                                ? '东京'
                                : mission.name
                                    .replace('中国驻', '')
                                    .replace('总领事馆', '')}
                            </button>
                          ))}
                        </nav>
                      )}
                    {renderGuideCard(card)}
                  </React.Fragment>
                ))}
              </div>
            </>
          )}

          <footer className="tvs-end">
            <button
              type="button"
              onClick={() => {
                if (scrollRef.current) {
                  scrollRef.current.scrollTop = 0;
                  scrollRef.current.focus({ preventScroll: true });
                }
              }}
            >
              <Icon name="up" size={16} />
              返回顶部
            </button>
            <span>
              资料核对于 {SURVIVAL_VERIFIED_ON}。正文、检索和计算均可离线使用。
              <br />
              电话接通需要可用语音线路，外部资料与实时预警需要相应网络服务。
            </span>
          </footer>
        </div>
      </div>
    </dialog>
  );
}

/**
 * 仅依赖 React 与项目内联的 Season 契约。
 * 交付前进行了静态类型与边界审阅，本轮未执行本地编译或 Android 真机测试。
 */
export function TravelSurvivalModal({
  isOpen,
  onClose,
  season,
}: TravelSurvivalModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <OpenTravelSurvivalGuide
      onClose={onClose}
      season={season}
    />
  );
}

export default TravelSurvivalModal;
