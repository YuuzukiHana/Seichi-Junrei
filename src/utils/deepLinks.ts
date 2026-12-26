import type { DayPlan, Season, Spot } from '../types/travel';

export interface GeoCoordinate {
  lat: number;
  lng: number;
}

export interface RidePoint extends GeoCoordinate {
  name: string;
}

export interface NavigationPoint extends GeoCoordinate {
  name?: string;
}

export interface UberRideParams {
  pickup?: RidePoint;
  dropoff: RidePoint;
}

export interface GoTaxiDestination extends RidePoint {
  nameJa?: string;
}

export interface GoTaxiLinks {
  appGuideUrl: string;
  googleMapsTaxiUrl: string;
}

export type DirectionsMode = 'transit' | 'walking' | 'driving';

export interface TaxiFareEstimate {
  minJpy: number;
  maxJpy: number;
  estimatedMinutes: number;
  isLateNightSurcharge: boolean;
}

export const GO_TAXI_GUIDE_URL = 'https://go.goinc.jp/';

function makeUrl(base: string, values: Record<string, string>): string {
  const params = new URLSearchParams();

  Object.keys(values).forEach((key) => {
    params.set(key, values[key] ?? '');
  });

  return `${base}?${params.toString().replace(/\+/g, '%20')}`;
}

function singleLine(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

function shorten(value: string, limit: number): string {
  const units = Array.from(singleLine(value));

  if (units.length <= limit) {
    return units.join('');
  }

  return `${units.slice(0, Math.max(0, limit - 1)).join('')}…`;
}

function formatJpy(value: number): string {
  return Math.round(Math.max(0, value)).toLocaleString('ja-JP');
}

function validAmount(value: number | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function hasValidCoordinates(
  point: GeoCoordinate | null | undefined,
): boolean {
  return Boolean(
    point &&
      Number.isFinite(point.lat) &&
      Number.isFinite(point.lng) &&
      point.lat >= -90 &&
      point.lat <= 90 &&
      point.lng >= -180 &&
      point.lng <= 180,
  );
}

export function coordinateText(point: GeoCoordinate): string {
  return hasValidCoordinates(point) ? `${point.lat},${point.lng}` : '';
}

function preciseCoordinate(value: number): string {
  const fixed = value.toFixed(6);
  return Number(fixed) === value ? fixed : String(value);
}

export function buildUberRideUrl(params: UberRideParams): string {
  const { pickup, dropoff } = params;

  if (
    !hasValidCoordinates(dropoff) ||
    (pickup !== undefined && !hasValidCoordinates(pickup))
  ) {
    return '';
  }

  const query: Record<string, string> = {
    action: 'setPickup',
  };

  if (pickup) {
    query['pickup[latitude]'] = String(pickup.lat);
    query['pickup[longitude]'] = String(pickup.lng);
    query['pickup[nickname]'] =
      singleLine(pickup.name) || coordinateText(pickup);
  } else {
    query.pickup = 'my_location';
  }

  query['dropoff[latitude]'] = String(dropoff.lat);
  query['dropoff[longitude]'] = String(dropoff.lng);
  query['dropoff[nickname]'] =
    singleLine(dropoff.name) || coordinateText(dropoff);

  return makeUrl('https://m.uber.com/ul/', query);
}

export function buildGoogleMapsNamedDirectionsUrl(
  origin: string,
  destination: string,
  mode: DirectionsMode,
): string {
  const target = singleLine(destination);

  if (!target) {
    return '';
  }

  const query: Record<string, string> = {
    api: '1',
    destination: target,
    travelmode: mode,
  };

  const start = singleLine(origin);

  if (start && start !== 'current') {
    query.origin = start;
  }

  return makeUrl('https://www.google.com/maps/dir/', query);
}

export function buildGoogleMapsDirectionsUrl(
  origin: NavigationPoint | 'current',
  destination: NavigationPoint,
  mode: DirectionsMode,
): string {
  const target =
    coordinateText(destination) || singleLine(destination.name);

  if (!target) {
    return '';
  }

  if (origin === 'current') {
    return buildGoogleMapsNamedDirectionsUrl('', target, mode);
  }

  const start = coordinateText(origin) || singleLine(origin.name);

  if (!start) {
    return '';
  }

  return buildGoogleMapsNamedDirectionsUrl(start, target, mode);
}

export function buildGoogleMapsPlaceSearchUrl(query: string): string {
  const value = singleLine(query);

  return value
    ? makeUrl('https://www.google.com/maps/search/', {
        api: '1',
        query: value,
      })
    : '';
}

export function buildYahooTransitSearchUrl(
  fromNameJa: string,
  toNameJa: string,
): string {
  const destination = singleLine(toNameJa);

  if (!destination) {
    return '';
  }

  return makeUrl('https://transit.yahoo.co.jp/search/result', {
    from: singleLine(fromNameJa),
    to: destination,
  });
}

export function buildGoTaxiUrl(
  dropoff: GoTaxiDestination,
): GoTaxiLinks {
  const name = singleLine(dropoff.nameJa) || singleLine(dropoff.name);

  return {
    appGuideUrl: GO_TAXI_GUIDE_URL,
    googleMapsTaxiUrl: hasValidCoordinates(dropoff)
      ? buildGoogleMapsDirectionsUrl('current', dropoff, 'driving')
      : buildGoogleMapsNamedDirectionsUrl('', name, 'driving'),
  };
}

export function greatCircleDistanceKm(
  from: GeoCoordinate,
  to: GeoCoordinate,
): number {
  if (!hasValidCoordinates(from) || !hasValidCoordinates(to)) {
    return 0;
  }

  const radians = Math.PI / 180;
  const latitudeDelta = (to.lat - from.lat) * radians;
  const longitudeDelta = (to.lng - from.lng) * radians;
  const latitudeA = from.lat * radians;
  const latitudeB = to.lat * radians;

  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(latitudeA) *
      Math.cos(latitudeB) *
      Math.sin(longitudeDelta / 2) ** 2;

  return (
    6371.0088 *
    2 *
    Math.atan2(
      Math.sqrt(Math.max(0, Math.min(1, a))),
      Math.sqrt(Math.max(0, 1 - a)),
    )
  );
}

/**
 * 按日本城市普通出租车的常见计价区间计算参考金额。
 * 低档按首程 1.2 km、续程 280 m 计算。
 * 高档按首程 1 km、续程 220 m 计算。
 * 两档每次续程均按 100 円计，车速按 24 km/h 计算。
 */
export function estimateJapanTaxiFare(
  distanceKm: number,
  isNight = false,
): TaxiFareEstimate {
  const distance = Number.isFinite(distanceKm)
    ? Math.max(0, distanceKm)
    : 0;

  const lowerUnits = Math.max(
    0,
    Math.ceil((distance - 1.2) / 0.28 - 1e-9),
  );

  const upperUnits = Math.max(
    0,
    Math.ceil((distance - 1) / 0.22 - 1e-9),
  );

  const multiplier = isNight ? 1.2 : 1;
  const lower = 500 + lowerUnits * 100;
  const upper = 700 + upperUnits * 100;

  return {
    minJpy: Math.round(lower * multiplier),
    maxJpy: Math.round(Math.max(lower, upper) * multiplier),
    estimatedMinutes:
      distance === 0 ? 0 : Math.max(1, Math.ceil(distance * 2.5)),
    isLateNightSurcharge: Boolean(isNight),
  };
}

export type SocialPlatformId =
  | 'wechat'
  | 'qq'
  | 'xiaohongshu'
  | 'bilibili'
  | 'x'
  | 'instagram'
  | 'youtube'
  | 'weibo';

export const SOCIAL_PLATFORM_IDS: readonly SocialPlatformId[] = [
  'wechat',
  'qq',
  'xiaohongshu',
  'bilibili',
  'x',
  'instagram',
  'youtube',
  'weibo',
];

export const SOCIAL_PLATFORM_NAMES: Record<SocialPlatformId, string> = {
  wechat: '微信',
  qq: 'QQ',
  xiaohongshu: '小红书',
  bilibili: 'B站',
  x: 'X',
  instagram: 'Instagram',
  youtube: 'YouTube',
  weibo: '微博',
};

export interface SocialShareInput {
  season: Season;
  dayPlan?: DayPlan;
  spot?: Spot;
  shareUrl: string;
  stampCount: number;
  poiMap?: Readonly<Record<string, Spot>>;
  allDayPlans?: readonly DayPlan[];
}

export interface SocialTextVariant {
  label: string;
  text: string;
}

export interface SocialShareAction {
  text: string;
  nativeText: string;
  copyText: string;
  link: string;
  url: string;
  directUrl: string;
  xWeight: number;
}

export interface SocialShareItem extends SocialShareAction {
  id: SocialPlatformId;
  name: string;
  title: string;
  hashtags: string[];
  variants: SocialTextVariant[];
}

export type SocialShareBundle = Record<
  SocialPlatformId,
  SocialShareItem
> & {
  wechat: SocialShareItem & {
    momentsText: string;
    friendText: string;
  };
  xiaohongshu: SocialShareItem & {
    titleOptions: string[];
    searchUrl: string;
  };
  bilibili: SocialShareItem & {
    timeline: string[];
  };
  youtube: SocialShareItem & {
    chapters: string[];
    tags: string[];
  };
};

export interface SocialShareDraft {
  id: SocialPlatformId;
  title: string;
  text: string;
  hashtags: readonly string[];
}

interface ShareRouteRow {
  name: string;
  nameJa: string;
  time: string;
  duration: number;
  detail: string;
}

export function normalizeShareUrl(value: string): string {
  const candidate = value.trim();

  if (
    !/^https?:\/\//i.test(candidate) ||
    /[\u0000-\u001f\u007f]/.test(candidate)
  ) {
    return '';
  }

  try {
    const parsed = new URL(candidate);

    if (
      !['http:', 'https:'].includes(parsed.protocol) ||
      !parsed.hostname ||
      parsed.username ||
      parsed.password
    ) {
      return '';
    }

    return parsed.href;
  } catch {
    return '';
  }
}

export function getSeasonDayPlans(
  plans: readonly DayPlan[],
  season: Season,
): DayPlan[] {
  const unique = new Map<number, DayPlan>();

  plans.forEach((plan) => {
    if (
      plan.season === season &&
      Number.isFinite(plan.day) &&
      plan.day > 0
    ) {
      unique.set(plan.day, plan);
    }
  });

  return Array.from(unique.values()).sort((a, b) => a.day - b.day);
}

function hashtagText(tags: readonly string[]): string {
  return tags
    .map((tag) => tag.replace(/^#+/, '').trim())
    .filter(Boolean)
    .map((tag) => `#${tag}`)
    .join(' ');
}

function xCharacterWeight(character: string): number {
  const code = character.codePointAt(0) ?? 0;

  if (
    code <= 0x10ff ||
    (code >= 0x2000 && code <= 0x200d) ||
    (code >= 0x2010 && code <= 0x201f) ||
    (code >= 0x2032 && code <= 0x2037)
  ) {
    return 1;
  }

  return 2;
}

export function measureXText(text: string): number {
  let weight = 0;

  for (const character of Array.from(text)) {
    weight += xCharacterWeight(character);
  }

  return weight;
}

export function measureXPost(
  text: string,
  hashtags: readonly string[],
  shareUrl: string,
): number {
  const tags = hashtagText(hashtags);
  const link = normalizeShareUrl(shareUrl);
  const body = text.trim();

  return (
    measureXText(body) +
    (tags ? measureXText(tags) + (body ? 1 : 0) : 0) +
    (link && !body.includes(link) ? 23 + (body || tags ? 1 : 0) : 0)
  );
}

export function fitXPostText(
  text: string,
  hashtags: readonly string[],
  shareUrl: string,
): string {
  const tags = hashtagText(hashtags);
  const link = normalizeShareUrl(shareUrl);

  const reserved =
    (tags ? measureXText(tags) + 1 : 0) +
    (link ? 24 : 0);

  const limit = Math.max(0, 280 - reserved);
  let weight = 0;
  let result = '';

  for (const character of Array.from(text)) {
    const next = xCharacterWeight(character);

    if (weight + next > limit) {
      break;
    }

    result += character;
    weight += next;
  }

  return result;
}

export function resolveSocialShare(
  item: SocialShareDraft,
  shareUrl: string,
  editedText: string = item.text,
): SocialShareAction {
  const publicLink = normalizeShareUrl(shareUrl);
  const tags = hashtagText(item.hashtags);

  const text =
    item.id === 'x'
      ? fitXPostText(editedText, item.hashtags, publicLink)
      : editedText;

  const body = text.trim();

  const nativeText =
    item.id === 'x'
      ? [body, tags].filter(Boolean).join(' ')
      : body;

  const link =
    publicLink && !nativeText.includes(publicLink) ? publicLink : '';

  const copyText = [nativeText, link].filter(Boolean).join('\n');

  let url = '';

  switch (item.id) {
    case 'wechat':
      url = 'https://weixin.qq.com/';
      break;

    case 'qq':
      url = publicLink
        ? makeUrl(
            'https://sns.qzone.qq.com/cgi-bin/qzshare/cgi_qzshare_onekey',
            {
              url: publicLink,
              title: item.title,
              summary: body,
              desc: body,
              site: '日本巡礼旅行手账',
            },
          )
        : 'https://qzone.qq.com/';
      break;

    case 'xiaohongshu':
      url = 'https://creator.xiaohongshu.com/publish/publish';
      break;

    case 'bilibili':
      url = 'https://t.bilibili.com/';
      break;

    case 'x':
      url = makeUrl('https://twitter.com/intent/tweet', {
        text: body,
        url: link,
        hashtags: item.hashtags
          .map((tag) => tag.replace(/^#+/, '').trim())
          .filter(Boolean)
          .join(','),
      });
      break;

    case 'instagram':
      url = 'https://www.instagram.com/';
      break;

    case 'youtube':
      url = 'https://studio.youtube.com/';
      break;

    case 'weibo':
      url = makeUrl('https://service.weibo.com/share/share.php', {
        url: publicLink,
        title: body,
      });
      break;
  }

  return {
    text,
    nativeText,
    copyText,
    link,
    url,
    directUrl: url,
    xWeight:
      item.id === 'x'
        ? measureXPost(text, item.hashtags, publicLink)
        : 0,
  };
}

function makeSocialItem(
  id: SocialPlatformId,
  title: string,
  hashtags: string[],
  variants: SocialTextVariant[],
  shareUrl: string,
): SocialShareItem {
  const firstText = variants[0]?.text ?? '';
  const initial = resolveSocialShare(
    { id, title, hashtags, text: firstText },
    shareUrl,
  );

  return {
    id,
    name: SOCIAL_PLATFORM_NAMES[id],
    title,
    hashtags,
    variants: variants.map((variant, index) =>
      index === 0 ? { ...variant, text: initial.text } : variant,
    ),
    ...initial,
  };
}

function videoTimestamp(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(rest).padStart(2, '0');

  return hours > 0
    ? `${String(hours).padStart(2, '0')}:${mm}:${ss}`
    : `${mm}:${ss}`;
}

function makeVideoChapters(
  rows: readonly ShareRouteRow[],
  title: string,
  spotOnly: boolean,
): string[] {
  const chapters = [`00:00 ${shorten(title, 42)} · 序章`];
  let cursor = 15;

  if (spotOnly && rows.length > 0) {
    const first = rows[0];

    if (first) {
      chapters.push(`${videoTimestamp(cursor)} 前往${first.name}`);
      cursor += 35;
      chapters.push(`${videoTimestamp(cursor)} ${first.name} · 巡礼散步`);
      cursor += Math.max(
        35,
        Math.min(150, Math.round(first.duration * 0.9)),
      );
      chapters.push(`${videoTimestamp(cursor)} 取景位置与周边细节`);
      cursor += 35;
    }
  } else if (rows.length > 0) {
    rows.forEach((row) => {
      const label = row.detail
        ? `${row.name} · ${shorten(row.detail, 24)}`
        : row.name;

      chapters.push(`${videoTimestamp(cursor)} ${label}`);

      const clipLength = Math.max(
        20,
        Math.min(150, Math.round((row.duration || 45) * 0.8)),
      );

      cursor += Math.ceil(clipLength / 5) * 5;
    });
  } else {
    chapters.push('00:15 旅行路线与车窗风景');
    chapters.push('01:00 街道散步与取景记录');
    cursor = 110;
  }

  chapters.push(`${videoTimestamp(cursor)} 旅途回望与下一站`);

  return chapters;
}

function overviewRows(plans: readonly DayPlan[]): ShareRouteRow[] {
  const rows: ShareRouteRow[] = [];
  let previousCity = '';

  plans.forEach((plan) => {
    const city = singleLine(plan.baseCity) || singleLine(plan.title);

    if (!city || city === previousCity) {
      return;
    }

    previousCity = city;

    rows.push({
      name: city,
      nameJa: city,
      time: `DAY ${String(plan.day).padStart(2, '0')}`,
      duration: 75,
      detail: singleLine(plan.title),
    });
  });

  return rows;
}

function compactRoute(rows: readonly ShareRouteRow[], maxStops = 5): string {
  if (rows.length === 0) {
    return '日本铁道、城市散步与沿途风景';
  }

  if (rows.length <= maxStops) {
    return rows.map((row) => row.name).join(' → ');
  }

  const last = rows[rows.length - 1];
  const firstNames = rows.slice(0, maxStops - 1).map((row) => row.name);

  return [
    ...firstNames,
    `途经${rows.length - maxStops}站`,
    last?.name ?? '',
  ]
    .filter(Boolean)
    .join(' → ');
}

function dayRows(
  plan: DayPlan,
  poiMap: Readonly<Record<string, Spot>>,
): ShareRouteRow[] {
  return plan.spots.map((item, index) => {
    const spot = poiMap[item.poiId];

    const name =
      singleLine(spot?.nameZh) ||
      singleLine(spot?.nameJa) ||
      shorten(item.highlight, 22) ||
      `第${index + 1}站`;

    return {
      name,
      nameJa: singleLine(spot?.nameJa) || name,
      time: singleLine(item.timeSlot) || `第${index + 1}站`,
      duration: validAmount(item.stayMinutes)
        ? item.stayMinutes
        : 45,
      detail: singleLine(item.highlight),
    };
  });
}

function spotRows(spot: Spot): ShareRouteRow[] {
  const name =
    singleLine(spot.nameZh) || singleLine(spot.nameJa) || '巡礼目的地';

  return [
    {
      name,
      nameJa: singleLine(spot.nameJa) || name,
      time: singleLine(spot.bestTime) || '到访时间',
      duration: validAmount(spot.recommendedDurationMin)
        ? spot.recommendedDurationMin
        : 60,
      detail: singleLine(spot.animeScene),
    },
  ];
}

function shareBudget(
  spot: Spot | undefined,
  day: DayPlan | undefined,
  plans: readonly DayPlan[],
): string {
  if (spot) {
    if (validAmount(spot.estimatedCostJpy)) {
      return spot.estimatedCostJpy === 0
        ? '此站预计现场支出为 0 円，交通和餐饮另计。'
        : `此站预计支出约 ${formatJpy(spot.estimatedCostJpy)} 円，往返交通另计。`;
    }

    if (validAmount(spot.sweetsMeta?.avgBudgetJpy)) {
      return `甜品人均预算约 ${formatJpy(
        spot.sweetsMeta.avgBudgetJpy,
      )} 円，交通另计。`;
    }

    return '门票、交通和餐饮分开记账，价格以到访当天为准。';
  }

  if (day && validAmount(day.estimatedDailyCostJpy)) {
    return `当日计划预算约 ${formatJpy(
      day.estimatedDailyCostJpy,
    )} 円，实际支出随交通与住宿选择变化。`;
  }

  const priced = plans.filter((plan) =>
    validAmount(plan.estimatedDailyCostJpy),
  );

  if (priced.length > 0) {
    const total = priced.reduce(
      (sum, plan) => sum + plan.estimatedDailyCostJpy,
      0,
    );

    return `按已收录的 ${priced.length} 天相加，计划预算约 ${formatJpy(
      total,
    )} 円。实际支出以预订和现场结算为准。`;
  }

  return '按长途交通、住宿、餐饮和门票分项准备旅行预算。';
}

export function buildSocialShareBundle(
  input: SocialShareInput,
): SocialShareBundle {
  const {
    season,
    dayPlan: day,
    spot,
  } = input;

  const poiMap = input.poiMap ?? {};
  const plans = getSeasonDayPlans(input.allDayPlans ?? [], season);
  const link = normalizeShareUrl(input.shareUrl);
  const winter = season === 'winter';
  const seasonZh = winter ? '冬日' : '盛夏';
  const seasonJa = winter ? '冬' : '夏';

  const stampCount = Number.isFinite(input.stampCount)
    ? Math.max(0, Math.floor(input.stampCount))
    : 0;

  const stamps = `已集 ${stampCount} 枚旅途印章`;
  const overview = !day && !spot;

  const rows = day
    ? dayRows(day, poiMap)
    : spot
      ? spotRows(spot)
      : overviewRows(plans);

  const firstDaySpot = day?.spots
    .map((item) => poiMap[item.poiId])
    .find((item): item is Spot => Boolean(item));

  const focus = spot ?? firstDaySpot;
  const city =
    singleLine(spot?.city) ||
    singleLine(day?.baseCity) ||
    (overview ? '日本' : singleLine(focus?.city)) ||
    '日本';

  const dayCode = day
    ? `DAY ${String(day.day).padStart(2, '0')}`
    : '';

  const subject = spot
    ? singleLine(spot.nameZh) || singleLine(spot.nameJa)
    : day
      ? singleLine(day.title) || city
      : '日本 60 天巡礼';

  const jpSubject =
    singleLine(spot?.nameJa) ||
    (day ? singleLine(day.baseCity) : '') ||
    (overview ? '日本各地' : rows[0]?.nameJa) ||
    '日本';

  const title = spot
    ? `${subject}｜日本${seasonZh}巡礼`
    : day
      ? `${dayCode} · ${subject}`
      : `日本${seasonZh}巡礼｜全 60 天总览`;

  const route = compactRoute(rows);
  const shortRoute = compactRoute(rows, 4);
  const budget = shareBudget(spot, day, plans);

  const transitLines = day?.transports
    .map((leg) => singleLine(leg.lineName))
    .filter(Boolean) ?? [];

  const uniqueTransitLines = Array.from(new Set(transitLines));

  const transport = spot && singleLine(spot.access)
    ? singleLine(spot.access)
    : uniqueTransitLines.length > 0
      ? `计划搭乘${uniqueTransitLines.slice(0, 4).join('、')}，出发前核对换乘时间和末班车。`
      : singleLine(focus?.access) ||
        '先查好车站出口、换乘时间和末班车，偏远路段另备出租车方案。';

  const bestTime =
    singleLine(focus?.bestTime) ||
    (winter ? '冬日光线柔和的白天' : '清晨或接近日落的时段');

  const cameraTip = singleLine(focus?.tips);

  const seasonalLine = winter
    ? '把冬天留在窗玻璃上，也留在下一站的名字里。'
    : '列车开过一片明亮的绿，夏天就有了站名。';

  const seasonalJa = winter
    ? '冬の光を追いかけて、次の駅へ。'
    : '夏の光と風を連れて、次の駅へ。';

  const timeline = rows.map((row) => {
    const detail =
      row.detail && row.detail !== row.name
        ? `｜${shorten(row.detail, 40)}`
        : '';

    return `${row.time}  ${row.name}${detail}`;
  });

  const timelineText = timeline.length
    ? timeline.join('\n')
    : '路线总览｜铁路、城市散步与季节风景';

  const frame =
    spot && singleLine(spot.animeScene)
      ? singleLine(spot.animeScene)
      : day && singleLine(day.subtitle)
        ? singleLine(day.subtitle)
        : seasonalLine;

  const scopeNote = overview
    ? plans.length > 0
      ? `60 天旅行计划，当前整理了 ${plans.length} 天的路线。`
      : '一份从铁路、街道和季节风景出发的 60 天旅行计划。'
    : day
      ? [day.dateLabel, day.baseCity].filter(Boolean).join(' · ')
      : [spot?.prefecture, spot?.city].filter(Boolean).join(' · ');

  const wechatMoments = [
    seasonalLine,
    '',
    `📍 ${subject}`,
    shortRoute,
    `☷ ${stamps}`,
  ].join('\n');

  const wechatFriend = [
    `【${title}】`,
    scopeNote,
    '',
    `路线｜${shortRoute}`,
    `交通｜${shorten(transport, 100)}`,
    `预算｜${budget}`,
    '',
    '这份路线发给你，点开就能一起看。',
  ]
    .filter((line, index, all) =>
      line !== '' || all[index - 1] !== '',
    )
    .join('\n');

  const qqTags = ['日本旅行', '圣地巡礼'];

  const qqText = [
    `🚃 ${title}`,
    '━━━━━━━━━━━━',
    `📍 ${scopeNote || city}`,
    '',
    ...(
      timeline.length > 0 && timeline.length <= 10
        ? timeline
        : [route]
    ),
    '',
    `🚉 ${shorten(transport, 120)}`,
    `💴 ${budget}`,
    `🎫 ${stamps}`,
    '━━━━━━━━━━━━',
    '想一起去的地方可以直接发到群里。',
    hashtagText(qqTags),
  ].join('\n');

  const redTags =
    '#日本圣地巡礼 #日本自由行 #二次元圣地巡礼 #看海 #日本旅行 #旅行摄影 #日本电车'
      .split(' ')
      .map((tag) => tag.slice(1));

  redTags.push(winter ? '日本冬天' : '日本夏天');

  const redTitleOptions = [
    shorten(`${seasonZh}日本｜${subject}巡礼路线`, 20),
    shorten(`🚃 ${city}这样走，沿途都想拍`, 20),
    shorten(`📷 把${shorten(subject, 9)}拍成旅行胶片`, 20),
  ];

  const redBody = [
    `📍 ${scopeNote || subject}`,
    '',
    shorten(frame, 150),
    '',
    '🗺️ 路线手账',
    timeline.length > 0 && timeline.length <= 12
      ? timelineText
      : route,
    '',
    '📷 机位与光线',
    `建议选在${bestTime}。先拍一张能交代环境的广角，再沿公共步道寻找同一视角。`,
    cameraTip ? `现场提醒｜${shorten(cameraTip, 130)}` : '',
    '拍摄时避开车道、铁路用地和私人住宅入口。',
    '',
    '💴 预算怎么记',
    budget,
    '',
    '🚃 交通怎么走',
    shorten(transport, 160),
    '',
    `🎫 ${stamps}`,
    '',
    hashtagText(redTags),
  ]
    .filter((line, index, all) =>
      line !== '' || all[index - 1] !== '',
    )
    .join('\n');

  const biliTags = ['圣地巡礼', '日本旅行', '旅行VLOG', '日本铁路'];

  const biliDynamic = [
    `【${title}】`,
    frame,
    '',
    '这一次的路线',
    timelineText,
    '',
    `🎫 ${stamps}`,
    hashtagText(biliTags),
  ].join('\n');

  const biliColumn = [
    `${title}｜巡礼路线与实用记录`,
    '',
    frame,
    '',
    '一、行程与停留顺序',
    timelineText,
    '',
    '二、交通与换乘',
    transport,
    '',
    '三、拍摄与到访时间',
    bestTime,
    cameraTip,
    '',
    '四、旅行预算',
    budget,
    '',
    stamps,
    hashtagText(biliTags),
  ].join('\n');

  const biliVlog = [
    `【4K 旅行 Vlog】${title}`,
    '',
    frame,
    '',
    '当日行程时间轴 / ROUTE',
    timelineText,
    '',
    '交通记录',
    transport,
    '',
    `${budget}`,
    `${stamps}。欢迎分享你想去的下一站。`,
    '',
    hashtagText(biliTags),
  ].join('\n');

  const xTags = ['日本旅行', '聖地巡礼', 'JapanTravel'];

  const xBody = fitXPostText(
    [
      `${seasonZh}巡礼 · ${shorten(subject, 24)}，${stamps}。`,
      `${seasonJa}の${shorten(jpSubject, 18)}へ。${seasonalJa}`,
    ].join('\n'),
    xTags,
    link,
  );

  const instagramTags = [
    'JapanTravel',
    'ExploreJapan',
    'VisitJapan',
    'JapanPhotography',
    'JapanTrip',
    'TravelPhotography',
    'FilmPhotography',
    'AnalogPhotography',
    'SlowTravel',
    'StreetPhotography',
    'TrainTravel',
    'LandscapePhotography',
    'CinematicPhotography',
    'VisualDiary',
    'FilmLook',
    '日本旅行',
    '国内旅行',
    '聖地巡礼',
    '旅の記録',
    '写真好きな人と繋がりたい',
    'フィルム写真',
    'フィルムカメラ',
    '鉄道の旅',
    '車窓',
    '旅写真',
    '風景写真',
    '何気ない日常',
    '季節を感じる',
    winter ? 'WinterInJapan' : 'SummerInJapan',
    winter ? '冬の旅' : '夏の旅',
  ];

  const instagramCaption = [
    `📍 ${jpSubject} / Japan`,
    '',
    seasonalLine,
    `${subject}，${shortRoute}。`,
    '',
    seasonalJa,
    '駅を出て、知らない道をゆっくり歩く。',
    '旅の記憶を、一枚ずつ。',
    '',
    `${winter ? 'Winter' : 'Summer'} in Japan · ${stampCount} stamps`,
    '',
    hashtagText(instagramTags),
  ].join('\n');

  const instagramStory = [
    `${jpSubject} / JAPAN`,
    seasonalJa,
    seasonalLine,
    `${dayCode || seasonZh} · ${stampCount} STAMPS`,
    '#JapanTravel #旅の記録 #聖地巡礼',
  ].join('\n');

  const chapters = makeVideoChapters(
    rows,
    subject,
    Boolean(spot && !day),
  );

  const youtubeTags = Array.from(
    new Set(
      [
        'Japan Travel',
        'Japan 4K',
        '4K Vlog',
        'Travel Vlog',
        '日本旅行',
        '日本自由行',
        '圣地巡礼',
        '聖地巡礼',
        '日本铁路',
        '鉄道旅',
        'Anime Pilgrimage',
        winter ? 'Winter in Japan' : 'Summer in Japan',
        winter ? '北海道冬季旅行' : '日本夏季旅行',
        city,
        jpSubject,
        shorten(subject, 40),
        ...rows.slice(0, 6).map((row) => row.nameJa),
      ].filter((tag) => {
        if (tag === '北海道冬季旅行') {
          return (
            day?.region === 'hokkaido' ||
            spot?.region === 'hokkaido' ||
            plans.some((plan) => plan.region === 'hokkaido')
          );
        }

        return Boolean(tag);
      }),
    ),
  );

  const youtubeHashTags = ['JapanTravel', '4KVlog', '聖地巡礼'];

  const youtubeTitle = shorten(
    `${title} | Japan ${winter ? 'Winter' : 'Summer'} Travel Vlog 4K`,
    95,
  );

  const youtubeDescription = [
    `${title}｜4K 旅行 Vlog`,
    '',
    frame,
    '跟随这份行程，从车窗、街道和沿途的细节认识日本。',
    '',
    `📍 ${route}`,
    `🚃 ${shorten(transport, 240)}`,
    `💴 ${budget}`,
    `🎫 ${stamps}`,
    '',
    'CHAPTERS / 视频章节',
    ...chapters,
    '',
    'Japan travel diary in 4K.',
    seasonalJa,
    '',
    hashtagText(youtubeHashTags),
  ].join('\n');

  const weiboTags = [
    '日本旅行',
    '圣地巡礼',
    winter ? '冬日旅行' : '夏日旅行',
  ];

  const weiboText = [
    weiboTags.map((tag) => `#${tag}#`).join(' '),
    '',
    `📍${title}`,
    seasonalLine,
    `🚃 ${shortRoute}`,
    `🎫 ${stamps}`,
    '',
    '把路线收藏起来，留给下一次出发。',
  ].join('\n');

  const wechat = makeSocialItem(
    'wechat',
    title,
    [],
    [
      { label: '朋友圈', text: wechatMoments },
      { label: '发给好友', text: wechatFriend },
    ],
    link,
  );

  const xiaohongshu = makeSocialItem(
    'xiaohongshu',
    redTitleOptions[0] ?? title,
    redTags,
    redTitleOptions.map((heading, index) => ({
      label: `标题 ${index + 1}`,
      text: `${heading}\n\n${redBody}`,
    })),
    link,
  );

  const bilibili = makeSocialItem(
    'bilibili',
    title,
    biliTags,
    [
      { label: '动态', text: biliDynamic },
      { label: '专栏', text: biliColumn },
      { label: 'Vlog 简介', text: biliVlog },
    ],
    link,
  );

  const youtube = makeSocialItem(
    'youtube',
    youtubeTitle,
    youtubeHashTags,
    [
      { label: '视频简介', text: youtubeDescription },
      { label: '章节时间戳', text: chapters.join('\n') },
    ],
    link,
  );

  return {
    wechat: {
      ...wechat,
      momentsText: wechatMoments,
      friendText: wechatFriend,
    },

    qq: makeSocialItem(
      'qq',
      title,
      qqTags,
      [{ label: '群聊卡片', text: qqText }],
      link,
    ),

    xiaohongshu: {
      ...xiaohongshu,
      titleOptions: redTitleOptions,
      searchUrl: makeUrl('https://www.xiaohongshu.com/search_result', {
        keyword: `${subject} 日本圣地巡礼`,
      }),
    },

    bilibili: {
      ...bilibili,
      timeline,
    },

    x: makeSocialItem(
      'x',
      title,
      xTags,
      [{ label: '中日双语', text: xBody }],
      link,
    ),

    instagram: makeSocialItem(
      'instagram',
      title,
      instagramTags,
      [
        { label: '胶片 Caption', text: instagramCaption },
        { label: 'Story 短句', text: instagramStory },
      ],
      link,
    ),

    youtube: {
      ...youtube,
      chapters,
      tags: youtubeTags,
    },

    weibo: makeSocialItem(
      'weibo',
      title,
      weiboTags,
      [{ label: '微博正文', text: weiboText }],
      link,
    ),
  };
}
