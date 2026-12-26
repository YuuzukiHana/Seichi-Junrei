import type {
  DayPlan,
  HotelStay,
  Season,
  Spot,
} from '../types/travel';
import { isTripStartDate, SAMPLE_START_DATES, tripDateAt } from './tripDates';
import { isAndroidNativeApp, saveAndroidFile } from './nativeBridge';

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const MINUTES_PER_DAY = 1440;
const TIME_ZONE = 'Asia/Tokyo';

const PRIVATE_BATH_NAMES: Record<
  NonNullable<HotelStay['privateBathType']>,
  string
> = {
  'in-room-rotenburo': '客房露天风吕',
  'reservable-kashikiri': '预约制包租私汤',
  both: '客房露天风吕及预约制包租私汤',
};

interface CalendarEvent {
  uid: string;
  start: number;
  end: number;
  summary: string;
  location: string;
  details: string[];
  url: string;
  alarm: boolean;
}

function cleanText(str: string): string {
  return str.replace(
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uD800-\uDFFF]/gu,
    '\uFFFD',
  );
}

/**
 * RFC 5545 TEXT 值转义。
 * 折行在属性名称与属性值组合完成后执行。
 */
function escapeTextValue(str: string): string {
  return cleanText(str)
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/[,;]/g, '\\$&');
}

/**
 * RFC 5545 内容行最多为 75 个 UTF-8 字节。
 * 接续行以一个空格起始，该空格也计入字节限制。
 */
function foldContentLine(line: string): string {
  let result = '';
  let bytes = 0;

  for (const character of line) {
    const codePoint = character.codePointAt(0)!;

    const width =
      codePoint < 0x80
        ? 1
        : codePoint < 0x800
          ? 2
          : codePoint < 0x10000
            ? 3
            : 4;

    if (bytes + width > 75) {
      result += '\r\n ';
      bytes = 1;
    }

    result += character;
    bytes += width;
  }

  return result;
}

export function escapeIcsText(str: string): string {
  return foldContentLine(escapeTextValue(str));
}

/**
 * 用 UTC 日期运算承载东京当地的年月日和时分秒。
 * 输出时通过 TZID 声明时区，避免宿主系统时区影响日程。
 */
function formatDateTime(milliseconds: number): string {
  return new Date(milliseconds)
    .toISOString()
    .slice(0, 19)
    .replace(/[-:]/g, '');
}

function visitDuration(
  stayMinutes: number,
  recommendedDurationMin?: number,
): number {
  for (const duration of [stayMinutes, recommendedDurationMin]) {
    if (
      duration !== undefined &&
      Number.isFinite(duration) &&
      duration > 0
    ) {
      return Math.max(1, Math.round(duration));
    }
  }

  return 60;
}

/**
 * 支持中日文时段、全角数字、不同连接符、跨午夜和翌日标记。
 * 只有起始时间时采用景点停留时长。
 */
function parseTimeSlot(
  slot: string,
  fallbackStart: number,
  duration: number,
): [number, number] {
  const text = slot.normalize('NFKC');

  const clock =
    /(?:^|[^\d])(?:(次日|翌(?:日|朝)?|第二天)\s*)?(?:(凌晨|上午|午前|早上|中午|下午|午後|傍晚|晚上|晚间|夜间|夜間)\s*)?(\d{1,2})\s*(?::\s*(\d{1,2})|[时時点點]\s*(?:(\d{1,2})\s*分?|(半))?)(?!\d)/g;

  const times: number[] = [];
  let afternoon = false;
  let match: RegExpExecArray | null;

  while (times.length < 2 && (match = clock.exec(text)) !== null) {
    let hour = Number(match[3]);
    const minute = Number(match[4] ?? match[5] ?? (match[6] ? 30 : 0));

    if (hour > 29 || minute >= 60) {
      continue;
    }

    const period = match[2];

    if (period) {
      afternoon =
        /^(下午|午後|傍晚|晚上|晚间|夜间|夜間)$/.test(period) ||
        (period === '中午' && hour <= 6);

      if (afternoon && hour < 12) {
        hour += 12;
      }

      if ((period === '凌晨' || period === '午前') && hour === 12) {
        hour = 0;
      }
    } else if (
      afternoon &&
      !match[1] &&
      hour > 0 &&
      hour < 12 &&
      (hour + 12) * 60 + minute >= (times[0] ?? 0)
    ) {
      hour += 12;
    }

    if (match[1] && hour < 24) {
      hour += 24;
    }

    times.push(hour * 60 + minute);
  }

  let periodStart = 0;

  if (/傍晚|夕/.test(text)) {
    periodStart = 17 * 60;
  } else if (/夜|晚/.test(text)) {
    periodStart = 19 * 60;
  } else if (/下午|午後/.test(text)) {
    periodStart = 14 * 60;
  } else if (/中午|昼/.test(text)) {
    periodStart = 12 * 60;
  }

  const start = times[0] ?? Math.max(periodStart, fallbackStart);
  let end = times[1] ?? start + duration;

  while (end < start) {
    end += MINUTES_PER_DAY;
  }

  if (end === start) {
    end = start + duration;
  }

  return [start, end];
}

function findSpot(
  poiMap: Record<string, Spot>,
  poiId: string | undefined,
): Spot | undefined {
  if (
    !poiId ||
    !Object.prototype.hasOwnProperty.call(poiMap, poiId)
  ) {
    return undefined;
  }

  return poiMap[poiId];
}

function mapsLink(spot: Spot | undefined, location: string): string {
  const query =
    spot &&
    Number.isFinite(spot.lat) &&
    Number.isFinite(spot.lng) &&
    Math.abs(spot.lat) <= 90 &&
    Math.abs(spot.lng) <= 180
      ? `${spot.lat},${spot.lng}`
      : location;

  const fallback =
    'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(cleanText(query));

  if (!spot?.googleMapsUrl) {
    return fallback;
  }

  try {
    const url = new URL(spot.googleMapsUrl);

    if (
      (url.protocol === 'https:' || url.protocol === 'http:') &&
      !url.username &&
      !url.password
    ) {
      return url.href;
    }

    return fallback;
  } catch {
    return fallback;
  }
}

function appendEvent(
  lines: string[],
  stamp: string,
  event: CalendarEvent,
): void {
  const description = event.details.filter(Boolean).join('\n');

  lines.push(
    'BEGIN:VEVENT',
    `UID:${event.uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=${TIME_ZONE}:${formatDateTime(event.start)}`,
    `DTEND;TZID=${TIME_ZONE}:${formatDateTime(event.end)}`,
    `SUMMARY:${escapeTextValue(event.summary)}`,
    `LOCATION:${escapeTextValue(event.location)}`,
    `DESCRIPTION:${escapeTextValue(description)}`,
    `URL:${event.url}`,
  );

  if (event.alarm) {
    lines.push(
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-PT30M',
      `DESCRIPTION:${escapeTextValue(event.summary)}`,
      'END:VALARM',
    );
  }

  lines.push('END:VEVENT');
}

/**
 * 每个景点和每晚住宿分别生成独立事件。
 * UID 使用季节、当地日期、景点 ID 和当日访问次数构成。
 */
export function generateItineraryIcs(
  season: Season,
  days: DayPlan[],
  poiMap: Record<string, Spot>,
  startDate?: string,
): string {
  const dated = days.find((day) => day.dateISO);
  // Older callers pass the raw reference itinerary without a civil date.
  const departure = startDate ?? (dated?.dateISO
    ? tripDateAt(dated.dateISO, 2 - dated.day)
    : SAMPLE_START_DATES[season]);
  if (!isTripStartDate(departure)) throw new RangeError('请先确认行程出发日期。');
  const anchor = Date.parse(departure + 'T00:00:00Z');
  const referenceNote = departure !== SAMPLE_START_DATES[season]
    ? '路线说明中的星期、节庆、营业和班次取自样本行程，请核对出行当日安排。'
    : '';
  const seasonName = season === 'winter' ? '冬季' : '夏季';
  const stamp = `${formatDateTime(Date.now())}Z`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Seichi Junrei//Japan 30 Days 1.0//ZH',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeTextValue(`日本圣地巡礼 · ${seasonName} 30 天`)}`,
    `X-WR-TIMEZONE:${TIME_ZONE}`,
    'BEGIN:VTIMEZONE',
    `TZID:${TIME_ZONE}`,
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0900',
    'TZOFFSETTO:+0900',
    'TZNAME:JST',
    'END:STANDARD',
    'END:VTIMEZONE',
  ];

  const occurrences = new Map<string, number>();

  function createUid(key: string): string {
    const occurrence = (occurrences.get(key) ?? 0) + 1;

    occurrences.set(key, occurrence);

    return `${key}-${occurrence}@seichi-junrei.local`;
  }

  const sortedDays = days.slice().sort((a, b) => a.day - b.day);

  for (const day of sortedDays) {
    const midnight = anchor + (day.day - 1) * DAY_MS;
    const dateKey = formatDateTime(midnight).slice(0, 8);
    const dayKey = `${season}-${dateKey}`;

    let fallbackStart = 9 * 60;

    for (const item of day.spots) {
      const spot = findSpot(poiMap, item.poiId);

      if (!spot) {
        continue;
      }

      const duration = visitDuration(
        item.stayMinutes,
        spot.recommendedDurationMin,
      );

      const [startMinutes, endMinutes] = parseTimeSlot(
        item.timeSlot ?? '',
        fallbackStart,
        duration,
      );

      fallbackStart = endMinutes;

      const location = [
        spot.nameJa || spot.nameZh,
        spot.prefecture,
        spot.city,
      ]
        .filter(Boolean)
        .join(' ');

      const url = mapsLink(spot, location);

      const works = (spot.works ?? [])
        .map((work) =>
          work.titleJa
            ? `《${work.titleZh}》（${work.titleJa}）`
            : `《${work.titleZh}》`,
        )
        .join('、');

      const encodedId = encodeURIComponent(cleanText(item.poiId));

      appendEvent(lines, stamp, {
        uid: createUid(`${dayKey}-poi-${encodedId}`),
        start: midnight + startMinutes * MINUTE_MS,
        end: midnight + endMinutes * MINUTE_MS,
        summary: `第${day.day}天 · ${spot.nameZh}`,
        location,
        url,
        alarm: false,
        details: [
          day.title,
          referenceNote,
          `中文名：${spot.nameZh}`,
          `日文原名：${spot.nameJa}`,
          item.timeSlot ? `行程时段：${item.timeSlot}` : '',
          `预计停留：${endMinutes - startMinutes} 分钟`,
          works ? `原作：${works}` : '',
          spot.animeScene ? `原作名场面：${spot.animeScene}` : '',
          item.highlight ? `巡礼重点：${item.highlight}` : '',
          `接驳：${spot.access}`,
          `开放时间：${spot.openingHours}`,
          `定休日提醒：${spot.closedDays}`,
          `Plan B：${spot.planB}`,
          day.dayPlanB ? `全日 Plan B：${day.dayPlanB}` : '',
          item.mealOrDessertNote ? `餐饮：${item.mealOrDessertNote}` : '',
          item.customNote ? `个人笔记：${item.customNote}` : '',
          spot.tips ? `旅行提示：${spot.tips}` : '',
          day.weatherSeasonalNote
            ? `天气与季节：${day.weatherSeasonalNote}`
            : '',
          `Google Maps：${url}`,
        ],
      });
    }

    const hotel = day.hotel;

    if (!hotel) {
      continue;
    }

    const hotelSpot = findSpot(poiMap, hotel.poiId);

    const hotelLocation = [hotel.nameJa || hotel.nameZh, hotel.area]
      .filter(Boolean)
      .join(' ');

    const hotelUrl = mapsLink(hotelSpot, hotelLocation);

    // 私汤旅馆通常需要提前办理入住及确认晚餐时间。
    const arrivalMinutes = (hotel.isPrivateOnsen ? 17 : 20) * 60;
    const hotelType = hotel.isPrivateOnsen ? '私汤旅馆入住' : '酒店入住';

    const bathType = hotel.privateBathType
      ? PRIVATE_BATH_NAMES[hotel.privateBathType]
      : '';

    appendEvent(lines, stamp, {
      uid: createUid(`${dayKey}-hotel`),
      start: midnight + arrivalMinutes * MINUTE_MS,
      end: midnight + (arrivalMinutes + 30) * MINUTE_MS,
      summary: `第${day.day}天 · ${hotelType} · ${hotel.nameZh}`,
      location: hotelLocation,
      url: hotelUrl,
      alarm: true,
      details: [
        hotelType,
        referenceNote,
        `中文名：${hotel.nameZh}`,
        `日文原名：${hotel.nameJa}`,
        `住宿区域：${hotel.area}`,
        bathType ? `私汤形式：${bathType}` : '',
        hotel.priceRangeJpy ? `价格范围：${hotel.priceRangeJpy}` : '',
        Number.isFinite(hotel.estimatedNightJpy)
          ? `预计每晚费用：${hotel.estimatedNightJpy} 日元`
          : '',
        hotel.bookingTip ? `预约及入住提示：${hotel.bookingTip}` : '',
        hotelSpot?.access ? `接驳：${hotelSpot.access}` : '',
        hotelSpot?.closedDays
          ? `定休日提醒：${hotelSpot.closedDays}`
          : '',
        hotelSpot?.onsenMeta?.bookingNotes
          ? `私汤预约：${hotelSpot.onsenMeta.bookingNotes}`
          : '',
        hotelSpot?.onsenMeta?.springQuality
          ? `温泉泉质：${hotelSpot.onsenMeta.springQuality}`
          : '',
        hotelSpot?.planB ? `住宿 Plan B：${hotelSpot.planB}` : '',
        day.dayPlanB ? `全日 Plan B：${day.dayPlanB}` : '',
        '入住提醒时间请结合实际预订确认。',
        `Google Maps：${hotelUrl}`,
      ],
    });
  }

  lines.push('END:VCALENDAR');

  return `${lines.map(foldContentLine).join('\r\n')}\r\n`;
}

export function downloadIcsFile(
  season: Season,
  days: DayPlan[],
  poiMap: Record<string, Spot>,
  startDate?: string,
): void | Promise<string> {
  if (
    typeof document === 'undefined' ||
    typeof Blob === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    throw new Error('日历下载需要支持 Blob URL 的浏览器环境。');
  }

  const content = generateItineraryIcs(season, days, poiMap, startDate);

  const blob = new Blob([content], {
    type: 'text/calendar;charset=utf-8',
  });

  const filename = `seichi-junrei-${season}-${startDate ? startDate + '-' : ''}30days.ics`;
  if (isAndroidNativeApp()) return saveAndroidFile(filename, blob);
  const anchor = document.createElement('a');
  const objectUrl = URL.createObjectURL(blob);

  try {
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = 'none';

    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();

    globalThis.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 1000);
  }
}
