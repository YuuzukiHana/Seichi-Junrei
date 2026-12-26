import * as React from 'react';
import { POI_MAP, countUniqueEntityStamps } from '@/data/pois/index';
import { WINTER_LOGISTICS } from '@/data/winter/index';
import { SUMMER_LOGISTICS } from '@/data/summer/index';
import { useTravelStore } from '@/store/useTravelStore';
import {
  SAMPLE_START_DATES, railSaleDate, tripDateAt, tripDateLabel,
  tripDayNumber, tripRangeLabel,
} from '@/utils/tripDates';
import { StampBookView } from '@/components/stamps';
import { STAMP_DESIGN_LIST } from '@/types/stamps';
import type {
  BookingDeadlineItem,
  BudgetBreakdownItem,
  PassComparisonOption,
  RecommendedTicketItem,
  SeasonLogistics,
  Spot,
  TakkyubinLeg,
} from '@/types/travel';
import { TravelJournal, useTravelDesk } from './WorksIndexWallView';

interface StampsLogisticsViewProps {
  onOpenStampModal?: (spot: Spot) => void;
}

type BudgetCategory = BudgetBreakdownItem['category'];

const CATEGORY_COLORS: Record<BudgetCategory, string> = {
  'rail-ferry': '#316c91',
  'daily-hotel': '#397b69',
  'private-onsen': '#a45954',
  'food-sweets': '#a57432',
  'tickets-misc': '#776194',
};

const CATEGORY_ORDER: readonly BudgetCategory[] = [
  'rail-ferry',
  'daily-hotel',
  'private-onsen',
  'food-sweets',
  'tickets-misc',
];

function money(value: number): string {
  return `¥${Math.round(value).toLocaleString('ja-JP')}`;
}

function signedMoney(value: number): string {
  if (value === 0) return '相同';
  return `${value > 0 ? '＋' : '−'}${money(Math.abs(value))}`;
}

function serial(index: number): string {
  return String(index + 1).padStart(2, '0');
}

function wrapSvgText(value: string, length: number): string[] {
  const chars = Array.from(value);
  const lines: string[] = [];
  for (let offset = 0; offset < chars.length; offset += length) {
    lines.push(chars.slice(offset, offset + length).join(''));
  }
  return lines;
}

function PassPriceChart({ options }: { options: PassComparisonOption[] }) {
  const maximum = Math.max(1, ...options.map((option) => option.totalCostJpy));
  let cursor = 10;
  const rows = options.map((option, index) => {
    const lines = wrapSvgText(option.name, 14);
    const y = cursor;
    const barY = y + Math.max(1, lines.length) * 19 + 7;
    cursor = barY + 38;
    return { option, index, lines, y, barY };
  });
  const height = cursor + 24;
  const width = 338;

  return (
    <figure className="sl-figure">
      <svg
        className="sl-chart"
        viewBox={`0 0 360 ${height}`}
        role="img"
        aria-label={options
          .map((option) =>
            `${option.name}，${money(option.totalCostJpy)}${option.recommended ? '，推荐方案' : ''}`,
          )
          .join('。')}
      >
        <title>铁路周游券与单买方案总价对比</title>
        <desc>横条长度按各方案总价等比例绘制，推荐方案使用朱红色。</desc>
        {rows.map(({ option, index, lines, y, barY }) => (
          <g key={`${option.name}-${index}`}>
            <circle
              cx="19"
              cy={y + 9}
              r="9"
              fill={option.recommended ? 'var(--j-warm)' : 'var(--j-accent)'}
            />
            <text
              x="19"
              y={y + 12.7}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="var(--j-paper)"
            >
              {option.recommended ? '荐' : index + 1}
            </text>
            {lines.map((line, lineIndex) => (
              <text
                key={lineIndex}
                x="34"
                y={y + 14 + lineIndex * 19}
                fontSize="13.5"
                fontWeight="600"
                fill="var(--j-ink)"
              >
                {line}
              </text>
            ))}
            <text
              x="349"
              y={y + 14}
              textAnchor="end"
              fontSize="14"
              fontWeight="700"
              fill={option.recommended ? 'var(--j-warm)' : 'var(--j-ink)'}
            >
              {money(option.totalCostJpy)}
            </text>
            <rect
              x="11"
              y={barY}
              width={width}
              height="15"
              rx="4"
              fill="var(--j-line)"
              opacity=".66"
            />
            <rect
              x="11"
              y={barY}
              width={(Math.max(0, option.totalCostJpy) / maximum) * width}
              height="15"
              rx="4"
              fill={option.recommended ? 'var(--j-warm)' : 'var(--j-accent)'}
            />
            {[0.25, 0.5, 0.75].map((fraction) => (
              <line
                key={fraction}
                x1={11 + fraction * width}
                x2={11 + fraction * width}
                y1={barY}
                y2={barY + 15}
                stroke="var(--j-surface)"
                strokeWidth=".8"
                opacity=".65"
              />
            ))}
          </g>
        ))}
        <path
          d={`M11 ${cursor - 4}H349`}
          stroke="var(--j-line)"
          strokeWidth="1"
        />
        {[0, 0.5, 1].map((fraction) => (
          <g key={fraction}>
            <path
              d={`M${11 + fraction * width} ${cursor - 4}v4`}
              stroke="var(--j-muted)"
            />
            <text
              x={11 + fraction * width}
              y={cursor + 15}
              textAnchor={fraction === 0 ? 'start' : fraction === 1 ? 'end' : 'middle'}
              fontSize="11.5"
              fill="var(--j-muted)"
            >
              {money(maximum * fraction)}
            </text>
          </g>
        ))}
      </svg>
      <figcaption>
        <span className="sl-legend-key">
          <i style={{ background: 'var(--j-warm)' }} />
          推荐方案
        </span>
        <span className="sl-legend-key">
          <i style={{ background: 'var(--j-accent)' }} />
          其他方案
        </span>
        <span>单位 · 日元</span>
      </figcaption>
    </figure>
  );
}

function ticketDates(usage: string, start: string): string {
  const range = /^(?:第|Day\s*)(\d+)(?:–(\d+))?/.exec(usage);
  if (!range) return usage;
  const from = Number(range[1]);
  const to = Number(range[2] ?? range[1]);
  return from === to
    ? `Day ${from} · ${tripDateLabel(start, from)}`
    : `Day ${from}–${to} · ${tripDateAt(start, from)} 至 ${tripDateAt(start, to)}`;
}

function TicketTable({ tickets, start }: { tickets: RecommendedTicketItem[]; start: string }) {
  const subtotal = tickets.reduce((sum, ticket) => sum + ticket.priceJpy, 0);

  return (
    <section className="sl-ticket-list" aria-labelledby="sl-ticket-title">
      <div className="j-between">
        <h4 id="sl-ticket-title">推荐方案购票清单</h4>
        <span className="sl-subtotal">所列票券小计 {money(subtotal)}</span>
      </div>
      <table className="sl-tickets">
        <caption>票价、有效期、使用日期与购买渠道</caption>
        <thead>
          <tr>
            <th scope="col">票种</th>
            <th scope="col">票价</th>
            <th scope="col">有效期</th>
            <th scope="col">使用日</th>
            <th scope="col">购买渠道</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket, index) => (
            <tr key={`${ticket.name}-${index}`}>
              <th scope="row">
                <span className="sl-ticket-no">{serial(index)}</span>
                {ticket.name}
              </th>
              <td data-label="票价" className="sl-ticket-price">
                {money(ticket.priceJpy)}
              </td>
              <td data-label="有效期">{ticket.validDays}</td>
              <td data-label="使用日">{ticketDates(ticket.usageDays, start)}</td>
              <td data-label="购买渠道">{ticket.purchaseMethod}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="j-small">
        小计只汇总表内列出的票券。比较整段交通支出时，以上方方案总价为准。
      </p>
    </section>
  );
}

function PassChapter({ logistics }: { logistics: SeasonLogistics }) {
  const start = useTravelStore((state) => state.tripStartDates[logistics.season]);
  const recommended = logistics.passComparisons.find(
    (option) => option.recommended,
  );
  const alternatives = logistics.passComparisons.filter(
    (option) => !option.recommended,
  );
  const lowestAlternative = alternatives.length
    ? Math.min(...alternatives.map((option) => option.totalCostJpy))
    : undefined;

  return (
    <article className="j-card sl-chapter" id="travel-logistics-passes">
      <header className="sl-chapter-head">
        <span className="sl-chapter-no">01</span>
        <div>
          <div className="j-eyebrow">Rail &amp; ferry / Pass comparison</div>
          <h3>一张全国券，还是分段买票？</h3>
        </div>
      </header>
      <p className="j-lead">
        对照 JR Pass 全国版、区域周游券组合与单买加渡轮的总价，再看各自覆盖的路段和限制。
      </p>
      <div className="sl-split">
        <div className="sl-chart-column">
          <PassPriceChart options={logistics.passComparisons} />
          {recommended && (
            <div className="sl-recommendation">
              <span className="j-eyebrow">本季推荐</span>
              <strong>{recommended.name}</strong>
              <span className="sl-big-price">{money(recommended.totalCostJpy)}</span>
              {lowestAlternative !== undefined && (
                <span className="j-small">
                  {recommended.totalCostJpy < lowestAlternative
                    ? `比其余方案中的最低价节省 ${money(lowestAlternative - recommended.totalCostJpy)}`
                    : recommended.totalCostJpy > lowestAlternative
                      ? `比其余方案中的最低价多 ${money(recommended.totalCostJpy - lowestAlternative)}`
                      : '与其余方案中的最低价相同'}
                </span>
              )}
            </div>
          )}
        </div>
        <div className="sl-options">
          {logistics.passComparisons.map((option, index) => (
            <section
              className={`sl-option${option.recommended ? ' sl-selected' : ''}`}
              key={`${option.name}-${index}`}
            >
              <div className="j-between">
                <h4>{option.name}</h4>
                {option.recommended && <span className="sl-recommend-tag">推荐</span>}
              </div>
              <p className="j-small">{option.coverage}</p>
              <div className="sl-procon">
                <div>
                  <strong>优势</strong>
                  <ul>
                    {option.pros.map((pro, proIndex) => (
                      <li key={proIndex}>{pro}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <strong>限制</strong>
                  <ul>
                    {option.cons.map((con, conIndex) => (
                      <li key={conIndex}>{con}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>
      <TicketTable tickets={logistics.recommendedTicketList} start={start} />
    </article>
  );
}

function BookingChart({ calendar }: { calendar: BookingDeadlineItem[] }) {
  let cursor = 12;
  const rows = calendar.map((item, index) => {
    const lines = wrapSvgText(item.item, 17);
    const y = cursor;
    const height = Math.max(68, 42 + lines.length * 19);
    cursor += height;
    return { item, index, lines, y, height };
  });
  const last = rows[rows.length - 1];
  const endY = last ? last.y + 19 : 30;

  return (
    <figure className="sl-figure">
      <svg
        className="sl-chart"
        viewBox={`0 0 360 ${cursor + 5}`}
        role="img"
        aria-label={calendar
          .map((item) =>
            `提前${item.daysBefore}天，Day ${item.dayNumber}，${item.item}`,
          )
          .join('。')}
      >
        <title>提前预约日历时间轴</title>
        <desc>按建议办理日期由早到晚排列。</desc>
        <path
          d={`M78 30V${endY}`}
          stroke="var(--j-accent)"
          strokeWidth="2"
          opacity=".6"
        />
        <path
          d={`M84 30V${endY}`}
          stroke="var(--j-accent)"
          strokeWidth="1"
          strokeDasharray="3 4"
          opacity=".45"
        />
        {rows.map(({ item, index, lines, y, height }) => {
          const urgent = item.daysBefore >= 30;
          const color = urgent ? 'var(--j-warm)' : 'var(--j-accent)';
          return (
            <g key={`${item.item}-${index}`}>
              <text
                x="33"
                y={y + 12}
                textAnchor="middle"
                fill="var(--j-muted)"
                fontSize="11"
              >
                {item.daysBefore > 0 ? '提前' : '使用日'}
              </text>
              <text
                x="33"
                y={y + 34}
                textAnchor="middle"
                fill={color}
                fontSize="18"
                fontWeight="700"
              >
                {item.daysBefore > 0 ? `${item.daysBefore} 天` : '当天'}
              </text>
              <circle
                cx="81"
                cy={y + 19}
                r="12"
                fill="var(--j-surface)"
                stroke={color}
                strokeWidth="1.5"
              />
              <text
                x="81"
                y={y + 23}
                textAnchor="middle"
                fontWeight="700"
                fontSize="11"
                fill={color}
              >
                {serial(index)}
              </text>
              <rect
                x="103"
                y={y + 3}
                width="70"
                height="20"
                rx="4"
                fill="var(--j-wash)"
              />
              <text
                x="138"
                y={y + 17}
                textAnchor="middle"
                fill="var(--j-accent)"
                fontSize="12"
                fontWeight="600"
              >
                Day {item.dayNumber}
              </text>
              {lines.map((line, lineIndex) => (
                <text
                  key={lineIndex}
                  x="104"
                  y={y + 41 + lineIndex * 19}
                  fontSize="13.5"
                  fontWeight="600"
                  fill="var(--j-ink)"
                >
                  {line}
                </text>
              ))}
              {index < rows.length - 1 && (
                <path
                  d={`M104 ${y + height - 8}H349`}
                  stroke="var(--j-line)"
                  strokeDasharray="3 3"
                />
              )}
            </g>
          );
        })}
      </svg>
      <figcaption>圆点编号与右侧预约清单对应，提前量以各项使用日为基准。</figcaption>
    </figure>
  );
}

function BookingChapter({ logistics }: { logistics: SeasonLogistics }) {
  const start = useTravelStore((state) => state.tripStartDates[logistics.season]);
  const shifted = start !== SAMPLE_START_DATES[logistics.season];
  const calendar = React.useMemo(
    () =>
      logistics.bookingCalendar
        .map((item) => {
          const useDate = tripDateAt(start, item.dayNumber);
          // Only sale dates use a calendar month. Keep advance checks and follow-ups
          // at their stated lead times, even if the note also mentions JR.
          const sale = item.criticalNote.includes('按JR通常规则，乘车日前一个月同日') ||
            (item.daysBefore === 31 && item.channel.startsWith('JR') && item.criticalNote.includes('日本时间10:00'));
          const deadline = sale ? railSaleDate(useDate).sale : tripDateAt(start, item.dayNumber - item.daysBefore);
          const note = item.criticalNote.replace(/^\d+年\d+月\d+日为办理节点，对应\d+月\d+日的行程。/, '');
          return { ...item, deadline, useDate, sale, note, daysBefore: tripDayNumber(deadline, useDate) - 1 };
        })
        .sort((left, right) => left.deadline.localeCompare(right.deadline) || left.dayNumber - right.dayNumber),
    [logistics, start],
  );

  return (
    <article className="j-card sl-chapter" id="travel-logistics-calendar">
      <header className="sl-chapter-head">
        <span className="sl-chapter-no">02</span>
        <div>
          <div className="j-eyebrow">Reservations / Booking calendar</div>
          <h3>把抢票日写进日历</h3>
          <p className="j-small">按 {tripRangeLabel(start)} 估算办理日。实际开售时间请向运营方确认。</p>
        </div>
      </header>
      <div className="sl-booking-guide">
        <div>
          <strong>提前 60–90 天</strong>
          <p>优先确认私汤房型、含餐方案和贷切风吕的开放预约日。</p>
        </div>
        <div>
          <strong>提前约 30 天</strong>
          <p>核对 JR 指定席、Sunrise 寝台与特色列车的实际开售日和日本当地开售时刻。</p>
        </div>
        <div>
          <strong>渡轮与季节班次</strong>
          <p>按船公司和线路公布的时刻表确认售票窗口、报到时间及停航条件。</p>
        </div>
      </div>
      <div className="sl-split">
        <div className="sl-chart-column">
          <BookingChart calendar={calendar} />
        </div>
        <ol className="sl-deadlines">
          {calendar.map((item, index) => (
            <li key={`${item.item}-${item.dayNumber}-${index}`}>
              <div className="sl-deadline-head">
                <span className="sl-item-no">{serial(index)}</span>
                <div>
                  <h4>{item.item}</h4>
                  <span className="j-small">
                    Day {item.dayNumber} ·{' '}
                    {item.daysBefore > 0 ? `提前 ${item.daysBefore} 天` : '使用当日'}
                  </span>
                </div>
              </div>
              <dl className="j-facts">
                <div>
                  <dt>建议办理</dt>
                  <dd><time dateTime={item.deadline}>{tripDateLabel(item.deadline)}</time>{item.sale ? ' 10:00 JST' : ''}</dd>
                </div>
                <div>
                  <dt>使用日期</dt>
                  <dd><time dateTime={item.useDate}>{tripDateLabel(item.useDate)}</time></dd>
                </div>
                <div>
                  <dt>预约渠道</dt>
                  <dd>{item.channel}</dd>
                </div>
                <div>
                  <dt>{shifted ? '样本说明' : '关键提醒'}</dt>
                  <dd className="j-warning">
                    {shifted && /\d+月\d+日|周[一二三四五六日]/.test(item.note)
                      ? <details><summary>原路线日期仅供参考</summary>{item.note}</details>
                      : item.note}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ol>
      </div>
    </article>
  );
}

function LuggageRoute({
  leg,
  index,
  start,
  shifted,
}: {
  leg: TakkyubinLeg;
  index: number;
  start: string;
  shifted: boolean;
}) {
  const fromLines = wrapSvgText(leg.fromCity, 7);
  const toLines = wrapSvgText(leg.toCity, 7);
  const lineCount = Math.max(1, fromLines.length, toLines.length);
  const labelY = 110;
  const height = labelY + lineCount * 18 + 12;

  return (
    <figure className="sl-luggage-card">
      <div className="j-between">
        <span className="j-eyebrow">Parcel / {serial(index)}</span>
        <span className="sl-parcel-money">{money(leg.estimatedJpy)}</span>
      </div>
      <svg
        className="sl-chart"
        viewBox={`0 0 330 ${height}`}
        role="img"
        aria-label={`第${leg.sendDay}天从${leg.fromCity}寄出，第${leg.receiveDay}天在${leg.toCity}签收，预计${money(leg.estimatedJpy)}`}
      >
        <title>{leg.fromCity}至{leg.toCity}行李寄送动线</title>
        <rect x="6" y="8" width="100" height="30" rx="6" fill="var(--j-wash)" />
        <rect x="224" y="8" width="100" height="30" rx="6" fill="var(--j-wash)" />
        <text x="56" y="28" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--j-accent)">
          Day {leg.sendDay} 寄出
        </text>
        <text x="274" y="28" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--j-accent)">
          Day {leg.receiveDay} 签收
        </text>
        <path
          d="M56 75C99 96 115 70 162 75S227 95 274 75"
          stroke="var(--j-accent)"
          strokeWidth="2"
          strokeDasharray="5 5"
          fill="none"
        />
        <path d="M262 73 274 75 267 85" fill="none" stroke="var(--j-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="56" cy="75" r="6" fill="var(--j-warm)" stroke="var(--j-surface)" strokeWidth="2" />
        <circle cx="274" cy="75" r="6" fill="var(--j-accent)" stroke="var(--j-surface)" strokeWidth="2" />
        <g transform="translate(132 20)">
          <path d="M2 12H43V44H2Z" fill="#d9b646" stroke="#263f3a" strokeWidth="1.6" />
          <path d="M43 22H57L66 32V44H43Z" fill="#36785c" stroke="#263f3a" strokeWidth="1.6" />
          <path d="M47 25H55L61 32H47Z" fill="#d5e8e5" />
          <path d="M0 44H68" stroke="#263f3a" strokeWidth="3" strokeLinecap="round" />
          <circle cx="15" cy="45" r="6" fill="#233830" />
          <circle cx="15" cy="45" r="2.5" fill="#f3e7bd" />
          <circle cx="54" cy="45" r="6" fill="#233830" />
          <circle cx="54" cy="45" r="2.5" fill="#f3e7bd" />
          <path
            d="M15 23 16 17 21 21Q25 19 29 21L34 17 35 24Q39 31 32 35Q25 39 18 35Q11 31 15 23Z"
            fill="#263f3a"
          />
          <circle cx="21" cy="27" r="1.3" fill="#f4d269" />
          <circle cx="29" cy="27" r="1.3" fill="#f4d269" />
        </g>
        {fromLines.map((line, lineIndex) => (
          <text
            key={lineIndex}
            x="56"
            y={labelY + lineIndex * 18}
            textAnchor="middle"
            fontSize="13.5"
            fontWeight="600"
            fill="var(--j-ink)"
          >
            {line}
          </text>
        ))}
        {toLines.map((line, lineIndex) => (
          <text
            key={lineIndex}
            x="274"
            y={labelY + lineIndex * 18}
            textAnchor="middle"
            fontSize="13.5"
            fontWeight="600"
            fill="var(--j-ink)"
          >
            {line}
          </text>
        ))}
        <text
          x="165"
          y={labelY}
          textAnchor="middle"
          fontSize="12"
          fill="var(--j-muted)"
        >
          {leg.receiveDay === leg.sendDay
            ? '当日签收'
            : `相隔 ${leg.receiveDay - leg.sendDay} 天`}
        </text>
      </svg>
      <figcaption>
        <strong>{tripDateLabel(start, leg.sendDay)}寄出</strong>
        <p>{tripDateLabel(start, leg.receiveDay)}收取</p>
        {shifted ? <details><summary>样本寄送说明</summary>{leg.reason}</details> : <p>{leg.reason}</p>}
      </figcaption>
    </figure>
  );
}

function LuggageChapter({ logistics }: { logistics: SeasonLogistics }) {
  const start = useTravelStore((state) => state.tripStartDates[logistics.season]);
  const legs = logistics.luggageStrategy
    .slice()
    .sort((left, right) => left.sendDay - right.sendDay);
  const total = legs.reduce((sum, leg) => sum + leg.estimatedJpy, 0);

  return (
    <article className="j-card sl-chapter" id="travel-logistics-luggage">
      <header className="sl-chapter-head">
        <span className="sl-chapter-no">03</span>
        <div>
          <div className="j-eyebrow">Yamato Takkyubin / <span lang="ja">ヤマト運輸</span></div>
          <h3>把大件行李寄到下一站</h3>
        </div>
      </header>
      <div className="j-between">
        <p className="j-lead">
          黑猫宅急便 · {legs.length} 段寄送动线
        </p>
        <span className="sl-subtotal">预计寄送费用 {money(total)}</span>
      </div>
      <div className="sl-routes">
        {legs.map((leg, index) => (
          <LuggageRoute
            key={`${leg.sendDay}-${leg.fromCity}-${leg.toCity}-${index}`}
            leg={leg}
            index={index}
            start={start}
            shifted={start !== SAMPLE_START_DATES[logistics.season]}
          />
        ))}
      </div>
      <div className="j-note">
        <strong>寄送前的三件事</strong>
        <p>
          先确认收件旅馆可代收行李，运单填写与预订一致的姓名和入住日。随身保留证件、药品及途中换洗衣物，跨海与降雪路段另留配送余量。
        </p>
      </div>
      <p className="j-small">
        上述费用用于核对寄送安排，未在白皮书总预算之外再次累计。
      </p>
    </article>
  );
}

function BudgetChapter({
  logistics,
  comparison,
}: {
  logistics: SeasonLogistics;
  comparison: SeasonLogistics;
}) {
  const [active, setActive] = React.useState<BudgetCategory | null>(null);
  const breakdown = logistics.budgetBreakdown.slice().sort(
    (left, right) =>
      CATEGORY_ORDER.indexOf(left.category) -
      CATEGORY_ORDER.indexOf(right.category),
  );
  const total = breakdown.reduce((sum, item) => sum + item.amountJpy, 0);
  const denominator = Math.max(1, total);
  const radius = 91;
  const circumference = 2 * Math.PI * radius;
  let consumed = 0;
  const arcs = breakdown.map((item, index) => {
    const fraction = item.amountJpy / denominator;
    const start = consumed;
    consumed += fraction;
    const middle = start + fraction / 2;
    const angle = middle * Math.PI * 2 - Math.PI / 2;
    return {
      item,
      index,
      fraction,
      length: fraction * circumference,
      offset: start * circumference,
      x: 135 + radius * Math.cos(angle),
      y: 135 + radius * Math.sin(angle),
    };
  });
  const selected = breakdown.find((item) => item.category === active);
  const compareSeason = comparison.season === 'winter' ? '冬季' : '夏季';

  return (
    <article className="j-card sl-chapter" id="travel-logistics-budget">
      <header className="sl-chapter-head">
        <span className="sl-chapter-no">04</span>
        <div>
          <div className="j-eyebrow">The budget / Five categories</div>
          <h3>一趟旅程的钱花在哪里</h3>
        </div>
      </header>
      <div className="sl-budget-layout">
        <div className="sl-budget-picture">
          <figure className="sl-figure">
            <svg
              className="sl-chart sl-donut"
              viewBox="0 0 270 270"
              role="img"
              aria-label={breakdown.map((item) =>
                `${item.labelZh}，${money(item.amountJpy)}，占${((item.amountJpy / denominator) * 100).toFixed(1)}%`,
              ).join('。')}
            >
              <title>五项预算占比甜甜圈图</title>
              <desc>按预算分项合计计算角度，圆环编号与分项清单一一对应。</desc>
              <circle
                cx="135"
                cy="135"
                r={radius}
                fill="none"
                stroke="var(--j-line)"
                strokeWidth="42"
              />
              {arcs.map(({ item, length, offset }) => (
                <circle
                  key={item.category}
                  cx="135"
                  cy="135"
                  r={radius}
                  transform="rotate(-90 135 135)"
                  fill="none"
                  stroke={CATEGORY_COLORS[item.category]}
                  strokeWidth={active === item.category ? 47 : 42}
                  strokeDasharray={`${length} ${Math.max(0, circumference - length)}`}
                  strokeDashoffset={-offset}
                  opacity={active && active !== item.category ? 0.33 : 1}
                />
              ))}
              {arcs.map(({ item, index, x, y, fraction }) =>
                fraction >= 0.045 ? (
                  <text
                    key={item.category}
                    x={x}
                    y={y + 4}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="11.5"
                    fontWeight="700"
                    opacity={active && active !== item.category ? 0.5 : 1}
                  >
                    {serial(index)}
                  </text>
                ) : null,
              )}
              <text
                x="135"
                y="111"
                fontSize="11.5"
                textAnchor="middle"
                fill="var(--j-muted)"
              >
                {selected ? '所选分项' : '五项合计'}
              </text>
              <text
                x="135"
                y="139"
                fontSize="19"
                fontWeight="700"
                textAnchor="middle"
                fill="var(--j-ink)"
              >
                {money(selected?.amountJpy ?? total)}
              </text>
              <text
                x="135"
                y="162"
                fontSize="12"
                fontWeight="600"
                textAnchor="middle"
                fill="var(--j-accent)"
              >
                {selected
                  ? `${((selected.amountJpy / denominator) * 100).toFixed(1)}%`
                  : logistics.season === 'winter' ? '冬季 · JPY' : '夏季 · JPY'}
              </text>
            </svg>
            <figcaption>
              点击分项聚焦圆环，再点一次恢复全部。
            </figcaption>
          </figure>
          <div className="sl-budget-total">
            <span className="j-eyebrow">Season total / 单人全程预算（含整间房）</span>
            <strong>{money(logistics.totalBudgetJpy)}</strong>
            <span className="j-small">
              较{compareSeason} {signedMoney(logistics.totalBudgetJpy - comparison.totalBudgetJpy)}
            </span>
          </div>
          {total !== logistics.totalBudgetJpy && (
            <p className="j-small">
              五项合计 {money(total)}，与资料列示的全程预算相差{' '}
              {money(Math.abs(total - logistics.totalBudgetJpy))}。图中占比以五项合计为分母。
            </p>
          )}
        </div>

        <div className="sl-budget-list">
          {arcs.map(({ item, index, fraction }) => {
            const other = comparison.budgetBreakdown.find(
              (entry) => entry.category === item.category,
            );
            return (
              <button
                type="button"
                key={item.category}
                className="sl-budget-item"
                aria-pressed={active === item.category}
                onClick={() => setActive((current) =>
                  current === item.category ? null : item.category,
                )}
              >
                <span className="sl-budget-item-head">
                  <span
                    className="sl-ink-number"
                    style={{ backgroundColor: CATEGORY_COLORS[item.category] }}
                  >
                    {serial(index)}
                  </span>
                  <strong>{item.labelZh}</strong>
                  <span className="sl-budget-percent">{(fraction * 100).toFixed(1)}%</span>
                </span>
                <span className="sl-budget-price">{money(item.amountJpy)}</span>
                <span className="sl-budget-note">{item.note}</span>
                {other && (
                  <span className="sl-budget-other">
                    {compareSeason} {money(other.amountJpy)} · 本季{' '}
                    {signedMoney(item.amountJpy - other.amountJpy)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}

const logisticsStyles = `
.sl .sl-masthead{display:grid;gap:9px;padding:7px 0 18px;border-bottom:3px double var(--j-line)}
.sl .sl-anchor-nav{display:flex;flex-wrap:wrap;gap:9px;margin:18px 0 24px}
.sl .sl-anchor-nav .j-btn{flex:1 1 205px;min-height:48px}
.sl .sl-section{scroll-margin-top:90px}
.sl .sl-section-head{margin:18px 0;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:15px}
.sl .sl-section-head h2{margin:5px 0}
.sl .sl-stamp-summary{display:flex;align-items:center;gap:10px;padding:9px 14px;border:1px solid var(--j-warm);border-radius:8px;color:var(--j-warm)}
.sl .sl-stamp-summary strong{font-size:23px;font-family:var(--j-serif);line-height:1.2}
.sl .sl-stamp-summary span{font-size:12px;line-height:1.5}
.sl .sl-book{width:100%;min-width:0;max-width:100%;position:relative}
.sl .sl-book>*{min-width:0;max-width:100%}
.sl .sl-book :where(img,canvas,svg){max-width:100%}
.sl .sl-book :where(button,select,input){min-width:0;max-width:100%;white-space:normal}
.sl .sl-book :where(div,article,section,header,footer,figure,nav){min-width:0;max-width:100%}
.sl .sl-section-divider{display:flex;align-items:center;gap:13px;margin:34px 0;color:var(--j-muted);font-family:var(--j-mono);font-size:11px;letter-spacing:.14em}
.sl .sl-section-divider::before,.sl .sl-section-divider::after{content:"";flex:1;height:1px;background:var(--j-line)}
.sl .sl-season-switch{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.sl .sl-season{
  display:grid;
  justify-items:start;
  align-content:start;
  gap:7px;
  padding:clamp(13px,2.2vw,23px);
  text-align:left;
  background:var(--j-surface);
  color:var(--j-ink);
  border:1px solid var(--j-line);
  border-radius:11px;
  line-height:1.65;
  white-space:normal;
}
.sl .sl-season[aria-pressed="true"]{border-color:var(--j-accent);box-shadow:inset 0 0 0 1px var(--j-accent);background:var(--j-wash)}
.sl .sl-season:hover{border-color:var(--j-accent)}
.sl .sl-season-name{font-family:var(--j-serif);font-size:20px;font-weight:700}
.sl .sl-season-window{font-size:13px;color:var(--j-muted)}
.sl .sl-season-price{font-family:var(--j-mono);font-weight:600;font-size:clamp(18px,2.7vw,28px);letter-spacing:-.04em}
.sl .sl-season-state{font-size:12px;color:var(--j-accent)}
.sl .sl-season-summary{display:grid;gap:10px;margin-top:15px}
.sl .sl-contents{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:19px 0}
.sl .sl-contents .j-btn{text-align:left;justify-content:flex-start}
.sl .sl-whitepaper{display:grid;grid-template-columns:minmax(0,1fr);gap:20px}
.sl .sl-chapter{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;scroll-margin-top:90px}
.sl .sl-chapter-head{display:flex;align-items:center;gap:14px;border-bottom:1px solid var(--j-line);padding-bottom:15px}
.sl .sl-chapter-no{flex:0 0 auto;font-family:var(--j-serif);font-size:37px;line-height:1;color:var(--j-accent);font-weight:500}
.sl .sl-chapter-head h3{font-size:clamp(20px,2.8vw,28px);margin-top:4px}
.sl .sl-chapter h4{font-size:17px}
.sl .sl-split{display:grid;grid-template-columns:minmax(0,1fr);align-items:start;gap:20px}
.sl .sl-chart-column{display:grid;gap:15px;align-content:start}
.sl .sl-figure{display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;gap:10px}
.sl .sl-chart{display:block;width:100%;height:auto;max-width:450px;overflow:visible}
.sl .sl-chart text{font-family:var(--j-sans);letter-spacing:normal;font-variant-numeric:tabular-nums}
.sl .sl-figure figcaption{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:7px 15px;color:var(--j-muted);font-size:12px;line-height:1.75;text-align:center}
.sl .sl-legend-key{display:inline-flex;align-items:center;gap:6px}
.sl .sl-legend-key i{display:inline-block;width:15px;height:8px;border-radius:3px}
.sl .sl-recommendation{display:grid;gap:4px;padding:16px;background:var(--j-wash);border-left:3px solid var(--j-warm);border-radius:0 9px 9px 0}
.sl .sl-recommendation strong{font-family:var(--j-serif);font-size:17px}
.sl .sl-big-price{font-family:var(--j-mono);font-size:24px;line-height:1.5;font-weight:700;color:var(--j-warm)}
.sl .sl-options{display:grid;gap:12px}
.sl .sl-option{display:grid;gap:9px;padding:14px;border:1px solid var(--j-line);border-radius:9px}
.sl .sl-option.sl-selected{border-color:var(--j-warm)}
.sl .sl-recommend-tag{font-size:12px;padding:3px 8px;border-radius:4px;color:var(--j-paper);background:var(--j-warm);font-weight:600}
.sl .sl-procon{display:grid;grid-template-columns:minmax(0,1fr);gap:11px;font-size:13px;line-height:1.8}
.sl .sl-procon>div>strong{display:block;color:var(--j-accent);margin-bottom:3px}
.sl .sl-procon>div:last-child>strong{color:var(--j-warm)}
.sl .sl-procon ul{padding-left:1.25em}
.sl .sl-procon li+li{margin-top:4px}
.sl .sl-ticket-list{display:grid;gap:11px;padding-top:18px;border-top:3px double var(--j-line)}
.sl .sl-subtotal{font-size:14px;font-weight:600;color:var(--j-accent)}
.sl .sl-tickets{width:100%;max-width:100%;border-collapse:collapse;table-layout:fixed;text-align:left;font-size:13px;line-height:1.8}
.sl .sl-tickets caption{padding-bottom:8px;text-align:left;font-size:12px;color:var(--j-muted)}
.sl .sl-tickets th,.sl .sl-tickets td{border:1px solid var(--j-line);padding:11px 12px;vertical-align:top;overflow-wrap:anywhere;white-space:normal}
.sl .sl-tickets thead th{background:var(--j-wash);font-weight:600;color:var(--j-accent)}
.sl .sl-tickets thead th:nth-child(1){width:25%}
.sl .sl-tickets thead th:nth-child(2){width:14%}
.sl .sl-tickets thead th:nth-child(3){width:15%}
.sl .sl-tickets thead th:nth-child(4){width:17%}
.sl .sl-tickets thead th:nth-child(5){width:29%}
.sl .sl-ticket-no{display:inline-block;margin-right:7px;font-family:var(--j-mono);color:var(--j-accent);font-size:11px}
.sl .sl-ticket-price{font-family:var(--j-mono);font-weight:600;color:var(--j-accent)}
.sl .sl-booking-guide{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr));gap:10px}
.sl .sl-booking-guide>div{display:grid;align-content:start;gap:5px;padding:13px 15px;border-radius:8px;background:var(--j-wash)}
.sl .sl-booking-guide strong{font-size:15px;color:var(--j-accent)}
.sl .sl-booking-guide p{font-size:13px;line-height:1.8}
.sl .sl-deadlines{list-style:none;padding:0;display:grid;gap:13px}
.sl .sl-deadlines li{display:grid;gap:12px;padding:15px;border:1px solid var(--j-line);border-radius:9px}
.sl .sl-deadline-head{display:flex;align-items:flex-start;gap:11px}
.sl .sl-item-no{display:grid;place-content:center;flex:0 0 31px;width:31px;height:31px;border:1px solid var(--j-accent);border-radius:50%;color:var(--j-accent);font-family:var(--j-mono);font-size:12px;font-weight:600}
.sl .sl-deadlines .j-facts{font-size:13px}
.sl .sl-routes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,295px),1fr));gap:14px}
.sl .sl-luggage-card{display:grid;grid-template-columns:minmax(0,1fr);align-content:start;gap:10px;padding:15px;border-radius:11px;border:1px solid var(--j-line);background:var(--j-paper)}
.sl .sl-luggage-card svg{justify-self:center;max-width:390px}
.sl .sl-luggage-card figcaption{display:grid;gap:5px;border-top:1px dashed var(--j-line);padding-top:11px;font-size:14px}
.sl .sl-luggage-card figcaption strong{font-size:13px;color:var(--j-accent)}
.sl .sl-parcel-money{font-family:var(--j-mono);color:var(--j-warm);font-weight:700}
.sl .sl-budget-layout{display:grid;grid-template-columns:minmax(0,1fr);gap:23px;align-items:start}
.sl .sl-budget-picture{display:grid;gap:14px}
.sl .sl-donut{max-width:330px}
.sl .sl-budget-total{display:grid;gap:5px;justify-items:center;text-align:center;padding:17px;background:var(--j-wash);border-radius:10px}
.sl .sl-budget-total strong{font-family:var(--j-mono);font-size:clamp(22px,3.5vw,30px);line-height:1.4;letter-spacing:-.04em}
.sl .sl-budget-list{display:grid;gap:10px}
.sl .sl-budget-item{
  display:grid;
  grid-template-columns:minmax(0,1fr);
  gap:5px;
  padding:14px 16px;
  border:1px solid var(--j-line);
  background:var(--j-surface);
  border-radius:9px;
  text-align:left;
  color:var(--j-ink);
  line-height:1.7;
  white-space:normal;
}
.sl .sl-budget-item:hover,.sl .sl-budget-item[aria-pressed="true"]{border-color:var(--j-accent);background:var(--j-wash)}
.sl .sl-budget-item-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.sl .sl-budget-item-head strong{flex:1 1 105px;font-family:var(--j-serif);font-size:16px}
.sl .sl-ink-number{display:inline-grid;place-content:center;flex:0 0 27px;height:27px;color:white;border-radius:5px;font-family:var(--j-mono);font-size:11px;font-weight:600}
.sl .sl-budget-percent{font-family:var(--j-mono);font-weight:600;font-size:14px;color:var(--j-accent)}
.sl .sl-budget-price{font-size:19px;font-family:var(--j-mono);font-weight:700}
.sl .sl-budget-note{font-size:13px;color:var(--j-muted)}
.sl .sl-budget-other{font-size:12px;color:var(--j-accent)}
.sl .sl-end{margin-top:22px;border-top:3px double var(--j-line);padding-top:15px}
@container travel-journal (min-width:720px){
  .sl .sl-split{grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr)}
  .sl .sl-budget-layout{grid-template-columns:minmax(0,.88fr) minmax(0,1.12fr)}
  .sl .sl-contents{grid-template-columns:repeat(4,minmax(0,1fr))}
}
@container travel-journal (min-width:990px){
  .sl .sl-procon{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@container travel-journal (max-width:700px){
  .sl .sl-tickets,.sl .sl-tickets caption,.sl .sl-tickets tbody,.sl .sl-tickets tr,.sl .sl-tickets th,.sl .sl-tickets td{display:block;width:100%;max-width:100%}
  .sl .sl-tickets thead{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);clip-path:inset(50%);white-space:nowrap}
  .sl .sl-tickets tbody{display:grid;grid-template-columns:minmax(0,1fr);gap:11px}
  .sl .sl-tickets tr{border:1px solid var(--j-line);border-radius:8px;overflow:hidden}
  .sl .sl-tickets tbody th{border:0;padding:11px 13px;background:var(--j-wash);font-size:15px}
  .sl .sl-tickets tbody td{display:grid;grid-template-columns:5.4em minmax(0,1fr);gap:8px;padding:9px 13px;border:0;border-top:1px solid var(--j-line);font-size:13px}
  .sl .sl-tickets tbody td::before{content:attr(data-label);font-family:var(--j-sans);font-weight:600;color:var(--j-muted);font-size:12px}
}
@container travel-journal (max-width:390px){
  .sl .sl-season-switch{gap:8px}
  .sl .sl-season{padding:12px 10px}
  .sl .sl-season-name{font-size:17px}
  .sl .sl-season-price{font-size:17px}
  .sl .sl-season-window{font-size:12px}
  .sl .sl-season-state{font-size:11px}
  .sl .sl-chapter-head{gap:10px}
  .sl .sl-chapter-no{font-size:30px}
  .sl .sl-chapter{gap:16px}
  .sl .sl-contents .j-btn{font-size:12px;padding:8px 9px}
  .sl .sl-luggage-card{padding:12px}
  .sl .sl-budget-item{padding:12px}
  .sl .sl-book :where(canvas,img){height:auto}
  .sl .sl-book :where(button,a){overflow-wrap:anywhere}
}
`;

export function StampsLogisticsView({
  onOpenStampModal,
}: StampsLogisticsViewProps) {
  const desk = useTravelDesk(onOpenStampModal);
  const setSeason = useTravelStore((state) => state.setSeason);
  const starts = useTravelStore((state) => state.tripStartDates);
  const { season, collectedStamps, reducedMotion } = desk;
  const logistics = season === 'winter' ? WINTER_LOGISTICS : SUMMER_LOGISTICS;
  const comparison = season === 'winter' ? SUMMER_LOGISTICS : WINTER_LOGISTICS;
  const stampCount = countUniqueEntityStamps(collectedStamps);
  const collectedDesigns = new Set(
    Object.values(collectedStamps).map((entry) => entry.stampDesignId),
  );
  const designCount = STAMP_DESIGN_LIST.filter((design) =>
    collectedDesigns.has(design.id),
  ).length;

  function openSpot(value: Spot | string | null | undefined) {
    const spot = typeof value === 'string' ? POI_MAP[value] : value;
    if (spot) {
      if (onOpenStampModal) onOpenStampModal(spot);
      else desk.locate(spot);
    }
  }

  return (
    <TravelJournal desk={desk} className="sl" label="车站朱印手账与冬夏交通预算白皮书">
      <style>{logisticsStyles}</style>
      <header className="sl-masthead">
        <div className="j-eyebrow">04 / The travel notebook</div>
        <h1 className="j-title">朱印、车票与行李签</h1>
        <p className="j-lead">
          把沿途收集的印章留在前半册。后半册记录怎么买票、何时预约，以及哪一天可以把行李箱交给宅急便。
        </p>
      </header>
      <nav className="sl-anchor-nav" aria-label="手账与白皮书快速切换">
        <a className="j-btn j-primary" href="#travel-stamp-book">
          A · 车站朱印手账
        </a>
        <a className="j-btn" href="#travel-logistics-paper">
          B · 冬夏交通预算白皮书
        </a>
      </nav>

      <section
        className="sl-section"
        id="travel-stamp-book"
        aria-labelledby="travel-stamp-heading"
      >
        <header className="sl-section-head">
          <div>
            <div className="j-eyebrow">Part A / Station stamps</div>
            <h2 className="j-subtitle" id="travel-stamp-heading">车站朱印手账</h2>
            <p className="j-small">
              {STAMP_DESIGN_LIST.length} 套原创地域朱印 · 翻页阅读与 PNG 长图导出
            </p>
          </div>
          <div className="sl-stamp-summary" aria-live="polite">
            <strong>{designCount} / {STAMP_DESIGN_LIST.length}</strong>
            <span>已收集印样<br />共 {stampCount} 处打卡</span>
          </div>
        </header>
        <div className="sl-book">
          <StampBookView
            collectedStamps={collectedStamps}
            poiMap={POI_MAP}
            season={season}
            reducedMotion={reducedMotion}
            onOpenSpot={openSpot}
          />
        </div>
      </section>

      <div className="sl-section-divider" aria-hidden="true">
        JOURNEY / 旅の支度
      </div>

      <section
        className="sl-section"
        id="travel-logistics-paper"
        aria-labelledby="travel-logistics-heading"
      >
        <header className="sl-section-head">
          <div>
            <div className="j-eyebrow">Part B / Transport &amp; budget</div>
            <h2 className="j-subtitle" id="travel-logistics-heading">
              冬夏交通与预算白皮书
            </h2>
            <p className="j-small">
              按原始季节方案静态精算 · 金额均为日元
            </p>
          </div>
        </header>

        <div className="sl-season-switch" role="group" aria-label="切换冬夏行程与预算">
          {[WINTER_LOGISTICS, SUMMER_LOGISTICS].map((data) => (
            <button
              type="button"
              key={data.season}
              className="sl-season"
              aria-pressed={season === data.season}
              onClick={() => {
                if (season !== data.season) setSeason(data.season);
              }}
            >
              <span className="sl-season-name">
                {data.season === 'winter' ? '冬季 · 雪旅' : '夏季 · 青旅'}
              </span>
              <span className="sl-season-window">{tripRangeLabel(starts[data.season])}</span>
              <span className="sl-season-price">{money(data.totalBudgetJpy)}</span>
              <span className="sl-season-state">
                {season === data.season ? '✓ 当前季节' : '切换至本季'}
              </span>
            </button>
          ))}
        </div>
        <div className="sl-season-summary" aria-live="polite">
          <div className="j-note">
            <strong>{season === 'winter' ? '冬季' : '夏季'}交通策略</strong>
            {starts[season] !== SAMPLE_START_DATES[season] && (
              <p>票券使用日和预约提醒已按出发日计算。原方案文字、票价和班次参考 {tripRangeLabel(SAMPLE_START_DATES[season])}。</p>
            )}
            <p>{logistics.strategySummary}</p>
          </div>
          <p className="j-small">
            当前全程预算较{comparison.season === 'winter' ? '冬季' : '夏季'}{' '}
            {signedMoney(logistics.totalBudgetJpy - comparison.totalBudgetJpy)}。
            季节切换会同步全站行程。白皮书使用原始预算，个人增删地点不会改写这些精算数据。
          </p>
        </div>
        <nav className="sl-contents" aria-label="白皮书章节">
          <a className="j-btn" href="#travel-logistics-passes">01 周游券比价</a>
          <a className="j-btn" href="#travel-logistics-calendar">02 提前预约</a>
          <a className="j-btn" href="#travel-logistics-luggage">03 行李寄送</a>
          <a className="j-btn" href="#travel-logistics-budget">04 预算占比</a>
        </nav>
        <div className="sl-whitepaper">
          <PassChapter logistics={logistics} />
          <BookingChapter logistics={logistics} />
          <LuggageChapter logistics={logistics} />
          <BudgetChapter
            key={season}
            logistics={logistics}
            comparison={comparison}
          />
        </div>
        <footer className="sl-end j-between">
          <p className="j-small">
            票价与住宿费用按本季计划估算，实际预约以运营方公布的销售条件为准。
          </p>
          <a className="j-btn" href="#travel-stamp-book">↑ 回到朱印手账</a>
        </footer>
      </section>
    </TravelJournal>
  );
}
