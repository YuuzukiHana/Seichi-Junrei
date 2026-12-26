import type { RegionId, Season } from '../types/travel';

export type BestLightWindow =
  | 'dawn-sunrise'
  | 'morning-frontlight'
  | 'sunset-silhouette'
  | 'blue-hour-night';

export interface GoldenHourSpotEntry {
  id: string;
  nameZh: string;
  nameJa: string;
  region: RegionId;
  lat: number;
  lng: number;
  bestLightWindow: BestLightWindow;
  cameraFacingDeg: number;
  composition: string;
  winterTip: string;
  summerTip: string;
  tideNote: string;
  windAndTripodRule: string;
  sourceUrl: string;
  calendarPath: string;
}

export interface SolarPosition {
  altitudeDeg: number;
  azimuthDeg: number;
}

export interface SolarEventMinutes {
  dawn: number | null;
  morningGoldenStart: number | null;
  sunrise: number | null;
  morningGoldenEnd: number | null;
  solarNoon: number | null;
  eveningGoldenStart: number | null;
  sunset: number | null;
  blueHourStart: number | null;
  blueHourEnd: number | null;
}

export type SolarEventKey = keyof SolarEventMinutes;

export type CompleteSolarMinutes = Record<SolarEventKey, number>;

export interface GoldenHourResult {
  date: string;
  latitude: number;
  longitude: number;
  timezone: 'Asia/Tokyo';
  dawn: string | null;
  morningGoldenStart: string | null;
  sunrise: string | null;
  morningGoldenEnd: string | null;
  solarNoon: string | null;
  eveningGoldenStart: string | null;
  sunset: string | null;
  blueHourStart: string | null;
  blueHourEnd: string | null;
  daylightDurationMin: number;
  sunriseAzimuthDeg: number | null;
  sunsetAzimuthDeg: number | null;
  solarNoonAltitudeDeg: number | null;
  solarNoonAzimuthDeg: number | null;
  daylightState: 'normal' | 'polar-day' | 'polar-night' | 'transition';
  minutes: SolarEventMinutes;
  positionAt: (minuteJst: number) => SolarPosition;
}

export interface SeasonalSunsetWindow {
  fromDate: string;
  toDate: string;
  earliest: string;
  latest: string;
  firstSunset: string;
  lastSunset: string;
  firstAzimuthDeg: number;
  lastAzimuthDeg: number;
}

export interface GoldenHourSeasonConfig {
  anchor: string;
  firstDate: string;
  lastDate: string;
  comparisonStart: string;
  comparisonEnd: string;
}

export const GOLDEN_HOUR_SEASONS: Record<Season, GoldenHourSeasonConfig> = {
  winter: {
    anchor: '2027-02-05',
    firstDate: '2027-01-06',
    lastDate: '2027-03-06',
    comparisonStart: '2027-01-25',
    comparisonEnd: '2027-02-15',
  },
  summer: {
    anchor: '2027-08-05',
    firstDate: '2027-07-06',
    lastDate: '2027-09-03',
    comparisonStart: '2027-07-15',
    comparisonEnd: '2027-08-15',
  },
};

export const GOLDEN_HOUR_DATE_COUNT = 60;
export const GOLDEN_HOUR_ANCHOR_INDEX = 30;

export const GOLDEN_HOUR_LIGHT_LABELS: Record<BestLightWindow, string> = {
  'dawn-sunrise': '破晓与日出',
  'morning-frontlight': '晨间顺光',
  'sunset-silhouette': '落日与剪影',
  'blue-hour-night': '蓝调与夜景',
};

export const SOLAR_ELEVATION_DEG = {
  civilTwilight: -6,
  goldenBoundary: -4,
  apparentHorizon: -0.833,
  daylightBoundary: 6,
} as const;

export const GOLDEN_HOUR_REFERENCES = {
  noaa: 'https://gml.noaa.gov/grad/solcalc/calcdetails.html',
  equations: 'https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF',
  naoj: 'https://eco.mtk.nao.ac.jp/koyomi/dni/index.html',
  lightPhases:
    'https://www.photopills.com/articles/mastering-golden-hour-blue-hour-magic-hours-and-twilights',
  miyajima:
    'https://www.miyajima.or.jp/new/blog/lowtide_hightide/',
  shrineHours: 'https://www.itsukushimajinja.jp/jp/admission.html',
  hiroshimaTides:
    'https://www.data.jma.go.jp/kaiyou/data/db/tide/suisan/txt/2027/Q8.txt',
  hiroshimaHourlyPdf:
    'https://www.data.jma.go.jp/kaiyou/data/db/tide/suisan/pdf_hourly/2027/Q8.pdf',
  holidays: 'https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html',
} as const;

const DEG = Math.PI / 180;
const DAY_MS = 86_400_000;
const DAY_MINUTES = 1440;
const JST_OFFSET_MINUTES = 540;
const UNIX_EPOCH_JULIAN_DAY = 2440587.5;
const J2000 = 2451545;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function normalizeAzimuth(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

export function signedAzimuthDifference(
  fromDeg: number,
  toDeg: number,
): number {
  return normalizeAzimuth(toDeg - fromDeg + 180) - 180;
}

export function azimuthDifference(
  firstDeg: number,
  secondDeg: number,
): number {
  return Math.abs(signedAzimuthDifference(firstDeg, secondDeg));
}

export function compassDirection(degrees: number): string {
  const names = [
    '北', '北东北', '东北', '东东北',
    '东', '东东南', '东南', '南东南',
    '南', '南西南', '西南', '西西南',
    '西', '西西北', '西北', '北西北',
  ];
  return names[Math.round(normalizeAzimuth(degrees) / 22.5) % 16] ?? '北';
}

export function classifyCameraLight(
  cameraFacingDeg: number,
  sunAzimuthDeg: number,
): string {
  const angle = azimuthDifference(cameraFacingDeg, sunAzimuthDeg);
  if (angle <= 25) return '大逆光';
  if (angle < 65) return '侧逆光';
  if (angle <= 115) return '侧光';
  if (angle < 155) return '侧顺光';
  return '顺光';
}

function parseIsoDate(date: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new RangeError('日期须使用 YYYY-MM-DD 格式');
  }
  const ms = Date.parse(`${date}T00:00:00.000Z`);
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== date) {
    throw new RangeError('日期超出有效公历范围');
  }
  return ms;
}

export function shiftGoldenHourDate(date: string, days: number): string {
  if (!Number.isInteger(days)) {
    throw new RangeError('日期偏移量须为整数');
  }
  const shifted = new Date(parseIsoDate(date) + days * DAY_MS);
  const iso = shifted.toISOString();
  if (iso.length !== 24) {
    throw new RangeError('日期偏移超出四位年份范围');
  }
  return iso.slice(0, 10);
}

export function getGoldenHourDateIndex(
  date: string,
  season: Season,
): number {
  return Math.round(
    (parseIsoDate(date) - parseIsoDate(GOLDEN_HOUR_SEASONS[season].firstDate))
      / DAY_MS,
  );
}

export function getGoldenHourDates(season: Season): string[] {
  const first = GOLDEN_HOUR_SEASONS[season].firstDate;
  return Array.from(
    { length: GOLDEN_HOUR_DATE_COUNT },
    (_, index) => shiftGoldenHourDate(first, index),
  );
}

export function formatJstTime(minutes: number): string {
  if (!Number.isFinite(minutes)) {
    throw new RangeError('时刻必须是有限数值');
  }
  const rounded = Math.round(minutes);
  const normalized = ((rounded % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  return `${pad2(Math.floor(normalized / 60))}:${pad2(normalized % 60)}`;
}

function eventClock(minutes: number | null): string | null {
  return minutes === null ? null : formatJstTime(minutes);
}

export function formatDaylightDuration(minutes: number): string {
  const whole = Math.max(0, Math.round(minutes));
  return `${Math.floor(whole / 60)} 小时 ${pad2(whole % 60)} 分`;
}

export function isCompleteSolarDay(
  minutes: SolarEventMinutes,
): minutes is CompleteSolarMinutes {
  return Object.values(minutes).every(
    (value) => typeof value === 'number' && Number.isFinite(value),
  );
}

interface SolarCoordinates {
  declinationRad: number;
  equationOfTimeMin: number;
}

/**
 * [NOAA 太阳位置计算依据](https://gml.noaa.gov/grad/solcalc/calcdetails.html)
 * 采用儒略世纪、太阳视黄经、修正黄赤交角及均时差。
 * 在每个待求时刻重新计算赤纬，避免用一天的固定赤纬近似全天轨迹。
 */
function solarCoordinates(julianDay: number): SolarCoordinates {
  const t = (julianDay - J2000) / 36525;
  const meanLongitude = normalizeAzimuth(
    280.46646 + t * (36000.76983 + 0.0003032 * t),
  ) * DEG;
  const meanAnomaly = (
    357.52911 + t * (35999.05029 - 0.0001537 * t)
  ) * DEG;
  const eccentricity =
    0.016708634 - t * (0.000042037 + 0.0000001267 * t);

  const center =
    Math.sin(meanAnomaly) * (1.914602 - t * (0.004817 + 0.000014 * t))
    + Math.sin(2 * meanAnomaly) * (0.019993 - 0.000101 * t)
    + Math.sin(3 * meanAnomaly) * 0.000289;

  const omega = (125.04 - 1934.136 * t) * DEG;
  const apparentLongitude =
    meanLongitude + (center - 0.00569 - 0.00478 * Math.sin(omega)) * DEG;

  const obliquitySeconds =
    21.448 - t * (46.815 + t * (0.00059 - 0.001813 * t));
  const obliquity = (
    23 + (26 + obliquitySeconds / 60) / 60 + 0.00256 * Math.cos(omega)
  ) * DEG;

  const declinationRad = Math.asin(
    clamp(Math.sin(obliquity) * Math.sin(apparentLongitude), -1, 1),
  );

  const y = Math.tan(obliquity / 2) ** 2;
  const equationOfTimeMin = (4 / DEG) * (
    y * Math.sin(2 * meanLongitude)
    - 2 * eccentricity * Math.sin(meanAnomaly)
    + 4 * eccentricity * y * Math.sin(meanAnomaly)
      * Math.cos(2 * meanLongitude)
    - 0.5 * y * y * Math.sin(4 * meanLongitude)
    - 1.25 * eccentricity * eccentricity * Math.sin(2 * meanAnomaly)
  );

  return { declinationRad, equationOfTimeMin };
}

interface AltitudeSample {
  minute: number;
  altitude: number;
}

interface ElevationCrossings {
  rising: number | null;
  falling: number | null;
  aboveMinutes: number;
}

function solveElevationCrossings(
  nodes: AltitudeSample[],
  level: number,
  positionAt: (minute: number) => SolarPosition,
): ElevationCrossings {
  let rising: number | null = null;
  let falling: number | null = null;
  let aboveMinutes = 0;

  for (let index = 1; index < nodes.length; index += 1) {
    const left = nodes[index - 1]!;
    const right = nodes[index]!;
    const leftAbove = left.altitude >= level;
    const rightAbove = right.altitude >= level;

    if (leftAbove === rightAbove) {
      if (leftAbove) aboveMinutes += right.minute - left.minute;
      continue;
    }

    let lo = left.minute;
    let hi = right.minute;

    for (let pass = 0; pass < 23; pass += 1) {
      const middle = (lo + hi) / 2;
      const middleAbove = positionAt(middle).altitudeDeg >= level;
      if (middleAbove === leftAbove) lo = middle;
      else hi = middle;
    }

    const crossing = (lo + hi) / 2;

    if (leftAbove) {
      aboveMinutes += crossing - left.minute;
      if (falling === null) falling = crossing;
    } else {
      aboveMinutes += right.minute - crossing;
      if (rising === null) rising = crossing;
    }
  }

  return {
    rising,
    falling,
    aboveMinutes: clamp(aboveMinutes, 0, DAY_MINUTES),
  };
}

/**
 * [NOAA 太阳时与地平线定义](https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF)
 * [摄影光照分界](https://www.photopills.com/articles/mastering-golden-hour-blue-hour-magic-hours-and-twilights)
 *
 * 日期始终按 JST 民用日解释，经度东正西负，真北为 0°，顺时针计角。
 * 日出日落取太阳中心高度 −0.833°，包含标准折射和日轮半径。
 * 输出的高度角是太阳中心的几何高度，方位角使用水平面投影。
 * 高纬度未发生的事件返回 null，日照时长按当天实际可见区间累计。
 */
export function calculateSunTimes(
  lat: number,
  lng: number,
  date: string,
): GoldenHourResult {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new RangeError('纬度须在 −90° 至 90° 之间');
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new RangeError('经度须在 −180° 至 180° 之间');
  }

  const startJulianDay =
    parseIsoDate(date) / DAY_MS + UNIX_EPOCH_JULIAN_DAY
    - JST_OFFSET_MINUTES / DAY_MINUTES;
  const latitudeRad = lat * DEG;
  const sinLat = Math.sin(latitudeRad);
  const cosLat = Math.cos(latitudeRad);
  const meridianBase = 720 + JST_OFFSET_MINUTES - 4 * lng;

  function coordinatesAt(minute: number): SolarCoordinates {
    return solarCoordinates(startJulianDay + minute / DAY_MINUTES);
  }

  function positionAt(minuteJst: number): SolarPosition {
    if (!Number.isFinite(minuteJst)) {
      throw new RangeError('太阳位置时刻须为有限数值');
    }

    const { declinationRad, equationOfTimeMin } = coordinatesAt(minuteJst);
    const hourAngle = (
      minuteJst + equationOfTimeMin - meridianBase
    ) * DEG / 4;

    const sinDec = Math.sin(declinationRad);
    const cosDec = Math.cos(declinationRad);
    const cosHour = Math.cos(hourAngle);

    const sinAltitude =
      sinLat * sinDec + cosLat * cosDec * cosHour;
    const east = -cosDec * Math.sin(hourAngle);
    const north = cosLat * sinDec - sinLat * cosDec * cosHour;

    return {
      altitudeDeg: Math.asin(clamp(sinAltitude, -1, 1)) / DEG,
      azimuthDeg: normalizeAzimuth(Math.atan2(east, north) / DEG),
    };
  }

  let solarNoon: number | null = null;
  const partitions: number[] = [0, DAY_MINUTES];

  for (let halfDay = -4; halfDay <= 3; halfDay += 1) {
    const base = meridianBase + halfDay * 720;
    let transit = base;

    for (let pass = 0; pass < 5; pass += 1) {
      transit = base - coordinatesAt(transit).equationOfTimeMin;
    }

    const upperTransit = halfDay % 2 === 0;
    if (
      upperTransit
      && transit >= 0
      && transit < DAY_MINUTES
      && solarNoon === null
    ) {
      solarNoon = transit;
    }

    if (transit > 0 && transit < DAY_MINUTES) {
      partitions.push(transit);
    }

    // 高纬度接近极昼、极夜交界时，日高度极值会偏离过中天时刻。
    if (Math.abs(lat) >= 60 && transit > -360 && transit < 1800) {
      let lo = Math.max(0, transit - 360);
      let hi = Math.min(DAY_MINUTES, transit + 360);

      for (let pass = 0; pass < 30; pass += 1) {
        const third = (hi - lo) / 3;
        const p = lo + third;
        const q = hi - third;
        const pHeight = positionAt(p).altitudeDeg;
        const qHeight = positionAt(q).altitudeDeg;

        if ((pHeight < qHeight) === upperTransit) lo = p;
        else hi = q;
      }

      const extremum = (lo + hi) / 2;
      if (extremum > 0 && extremum < DAY_MINUTES) {
        partitions.push(extremum);
      }
    }
  }

  const nodes = partitions
    .sort((a, b) => a - b)
    .filter((value, index, array) => (
      index === 0 || value - array[index - 1]! > 0.000001
    ))
    .map((minute) => ({
      minute,
      altitude: positionAt(minute).altitudeDeg,
    }));

  const civil = solveElevationCrossings(
    nodes, SOLAR_ELEVATION_DEG.civilTwilight, positionAt,
  );
  const golden = solveElevationCrossings(
    nodes, SOLAR_ELEVATION_DEG.goldenBoundary, positionAt,
  );
  const horizon = solveElevationCrossings(
    nodes, SOLAR_ELEVATION_DEG.apparentHorizon, positionAt,
  );
  const daylight = solveElevationCrossings(
    nodes, SOLAR_ELEVATION_DEG.daylightBoundary, positionAt,
  );

  const minutes: SolarEventMinutes = {
    dawn: civil.rising,
    morningGoldenStart: golden.rising,
    sunrise: horizon.rising,
    morningGoldenEnd: daylight.rising,
    solarNoon,
    eveningGoldenStart: daylight.falling,
    sunset: horizon.falling,
    blueHourStart: golden.falling,
    blueHourEnd: civil.falling,
  };

  const noonPosition = solarNoon === null ? null : positionAt(solarNoon);
  let daylightState: GoldenHourResult['daylightState'] = 'normal';

  if (horizon.rising === null && horizon.falling === null) {
    daylightState = horizon.aboveMinutes > 720 ? 'polar-day' : 'polar-night';
  } else if (horizon.rising === null || horizon.falling === null) {
    daylightState = 'transition';
  }

  return {
    date,
    latitude: lat,
    longitude: lng,
    timezone: 'Asia/Tokyo',
    dawn: eventClock(minutes.dawn),
    morningGoldenStart: eventClock(minutes.morningGoldenStart),
    sunrise: eventClock(minutes.sunrise),
    morningGoldenEnd: eventClock(minutes.morningGoldenEnd),
    solarNoon: eventClock(minutes.solarNoon),
    eveningGoldenStart: eventClock(minutes.eveningGoldenStart),
    sunset: eventClock(minutes.sunset),
    blueHourStart: eventClock(minutes.blueHourStart),
    blueHourEnd: eventClock(minutes.blueHourEnd),
    daylightDurationMin: Math.round(horizon.aboveMinutes),
    sunriseAzimuthDeg:
      horizon.rising === null ? null : positionAt(horizon.rising).azimuthDeg,
    sunsetAzimuthDeg:
      horizon.falling === null ? null : positionAt(horizon.falling).azimuthDeg,
    solarNoonAltitudeDeg: noonPosition?.altitudeDeg ?? null,
    solarNoonAzimuthDeg: noonPosition?.azimuthDeg ?? null,
    daylightState,
    minutes,
    positionAt,
  };
}

export const calculateGoldenHour = calculateSunTimes;
export const calculateGoldenHourTimes = calculateSunTimes;

export function calculateSolarPosition(
  lat: number,
  lng: number,
  date: string,
  minuteJst: number,
): SolarPosition {
  return calculateSunTimes(lat, lng, date).positionAt(minuteJst);
}

/**
 * [日本国立天文台各地历表](https://eco.mtk.nao.ac.jp/koyomi/dni/index.html)
 * 以实际机位经纬度逐日计算行程窗口，市町历表用于独立对照。
 */
export function getSeasonalSunsetWindow(
  lat: number,
  lng: number,
  season: Season,
  customWindow?: Pick<GoldenHourSeasonConfig, 'comparisonStart' | 'comparisonEnd'>,
): SeasonalSunsetWindow | null {
  const config = customWindow ?? GOLDEN_HOUR_SEASONS[season];
  const count = Math.round(
    (parseIsoDate(config.comparisonEnd) - parseIsoDate(config.comparisonStart))
      / DAY_MS,
  ) + 1;

  let earliest = Infinity;
  let latest = -Infinity;
  let first: GoldenHourResult | null = null;
  let last: GoldenHourResult | null = null;

  for (let index = 0; index < count; index += 1) {
    const day = calculateSunTimes(
      lat,
      lng,
      shiftGoldenHourDate(config.comparisonStart, index),
    );
    if (index === 0) first = day;
    if (index === count - 1) last = day;

    if (day.minutes.sunset !== null) {
      earliest = Math.min(earliest, day.minutes.sunset);
      latest = Math.max(latest, day.minutes.sunset);
    }
  }

  if (
    !first || !last
    || first.sunset === null || last.sunset === null
    || first.sunsetAzimuthDeg === null || last.sunsetAzimuthDeg === null
    || !Number.isFinite(earliest) || !Number.isFinite(latest)
  ) {
    return null;
  }

  return {
    fromDate: config.comparisonStart,
    toDate: config.comparisonEnd,
    earliest: formatJstTime(earliest),
    latest: formatJstTime(latest),
    firstSunset: first.sunset,
    lastSunset: last.sunset,
    firstAzimuthDeg: first.sunsetAzimuthDeg,
    lastAzimuthDeg: last.sunsetAzimuthDeg,
  };
}

/**
 * 坐标采用 WGS84。镜头角度为选定主体的推荐构图轴，允许现场调整。
 * 城市日落对照采用当地市町历表，山地和高层观景台另受地形与眼高影响。
 */
export const GOLDEN_HOUR_SPOTS: GoldenHourSpotEntry[] = [
  // [函馆山展望台坐标](https://mapfan.com/spots/SCYQI%2CJ%2C2T)
  {
    id: 'hakodate-mountain',
    nameZh: '函馆山夜景',
    nameJa: '函館山山頂展望台',
    region: 'hokkaido',
    lat: 41.75945,
    lng: 140.70445,
    bestLightWindow: 'blue-hour-night',
    cameraFacingDeg: 44,
    composition: '朝东北收进函馆市区的狭长地峡，画面左侧是函馆湾，右侧是津轻海峡。',
    winterTip: '雪地会反射街灯。日落前先测海面的曝光，等街道亮起再压低高光。冬季登山公路有封闭期。',
    summerTip: '夏季落日在西北方，经典地峡构图主要吃到天空余光。日落前提前排队上山，留意海雾。',
    tideNote: '山顶取景无需等待潮位。低云可能遮住港区，先看山顶实时画面。',
    windAndTripodRule: '山顶风大且展望空间有限，拥挤时用手持防抖拍摄，不占用栏杆及通道。强风时确认索道运行情况。',
    sourceUrl: 'https://334.co.jp/ropeway/konzatsu/',
    calendarPath: 'hokkaido/hakodate',
  },
  // [掬星台坐标](https://mapfan.com/spots/SCAQC%2CJ%2CRA6SK0)
  {
    id: 'maya-kikuseidai',
    nameZh: '摩耶山掬星台夜景',
    nameJa: '摩耶山 掬星台',
    region: 'kansai',
    lat: 34.73424,
    lng: 135.2072,
    bestLightWindow: 'blue-hour-night',
    cameraFacingDeg: 128,
    composition: '朝东南拍大阪湾、西宫和大阪市区，稍向右转可带入神户港。',
    winterTip: '空气通透时可拍出远近两层城市灯带。山上比港区寒冷，留出下山时间并核对检修公告。',
    summerTip: '落日位于镜头右后方。蓝调前先固定海岸线，等港区和远处楼群的灯光逐层出现。',
    tideNote: '山顶机位不受潮位控制。雨后低云会沿山腰上升，出发前确认能见度。',
    windAndTripodRule: '展望平台迎风，器材不要伸出护栏。人多时收起三脚架，使用短时连拍。',
    sourceUrl: 'https://koberope.jp/news/post-6339',
    calendarPath: 'hyogo/kobe',
  },
  // [稻佐山展望台坐标](https://jmapcode.com/ja/mapcode/mount-inasa-observatory)
  {
    id: 'mount-inasa',
    nameZh: '长崎稻佐山夜景',
    nameJa: '稲佐山山頂展望台',
    region: 'kyushu',
    lat: 32.75256,
    lng: 129.84957,
    bestLightWindow: 'blue-hour-night',
    cameraFacingDeg: 95,
    composition: '从圆形展望台朝东拍长崎市中心，向东南转可把港口和女神大桥方向纳入画面。',
    winterTip: '长崎位于日本西部，日落比东京晚。先拍山坡住宅的层次，在蓝调末段补拍港中船灯。',
    summerTip: '夏季日落接近晚上七点半，先在西侧观察霞光，再转向城市等待灯光点亮。',
    tideNote: '山顶拍港区无需等待干满潮。海雾、低云和降雨对远景反差的影响更明显。',
    windAndTripodRule: '屋顶平台注意阵风。玻璃内侧拍摄可用深色衣物遮挡反光，架设器材前确认现场规定。',
    sourceUrl: 'https://inasayama.info/observatory/',
    calendarPath: 'nagasaki/nagasaki',
  },
  // [晴空塔坐标](https://mapfan.com/spots/SCCC5%2CJ%2CYT)
  {
    id: 'tokyo-skytree',
    nameZh: '东京晴空塔',
    nameJa: '東京スカイツリー',
    region: 'kanto',
    lat: 35.71001,
    lng: 139.81081,
    bestLightWindow: 'sunset-silhouette',
    cameraFacingDeg: 249,
    composition: '朝西南偏西寻找富士山，山顶方向约 249°。以城市楼群作下层剪影。',
    winterTip: '冬季日落方位接近富士山方向。山顶高于地平线，太阳接触山脊会早于海平面日落。',
    summerTip: '夏季落日在西北偏西，明显偏离富士山轴线。向右转镜头拍落日，再回到西侧拍城市蓝调。',
    tideNote: '高层室内观景无需查潮。玻璃反射、远方霾层及太阳与富士山的高度差会改变成片。',
    windAndTripodRule: '官方禁止携带不可折叠三脚架。折叠架能否展开须服从现场管理，拥挤时手持拍摄。',
    sourceUrl: 'https://www.tokyo-skytree.jp/ticket/to_guest/',
    calendarPath: 'tokyo/sumida',
  },
  // [SHIBUYA SKY 坐标](https://mapfan.com/spots/SCCWH%2CJ%2CFI0)
  {
    id: 'shibuya-sky',
    nameZh: 'SHIBUYA SKY',
    nameJa: '渋谷スカイ',
    region: 'kanto',
    lat: 35.65865,
    lng: 139.70223,
    bestLightWindow: 'sunset-silhouette',
    cameraFacingDeg: 250,
    composition: '屋顶西南偏西可找富士山剪影。向西北转动镜头可拍新宿楼群和夏季夕阳。',
    winterTip: '优先预约日落前 45 至 60 分钟的入场时段，给电梯、寄物和屋顶排队留足时间。',
    summerTip: '西北方向更接近日落轴线。遇强风、降雨、雷云或高温导致屋顶关闭时，改在 46 层室内取景。',
    tideNote: '城市高空机位无需查潮。雨后玻璃上的水滴和室内灯光会形成反射。',
    windAndTripodRule: '屋顶禁止三脚架、独脚架及自拍杆。相机须配颈带或可装入口袋，其他物品按规定存入 46 层储物柜。',
    sourceUrl: 'https://www.shibuya-scramble-square.com/sky/ticket/',
    calendarPath: 'tokyo/shibuya',
  },
  // [忠灵塔展望平台坐标](https://mapcarta.com/ja/W1454561686)
  {
    id: 'arakurayama-chureito',
    nameZh: '新仓山浅间公园忠灵塔',
    nameJa: '新倉山浅間公園・忠霊塔',
    region: 'chubu',
    lat: 35.50144,
    lng: 138.80157,
    bestLightWindow: 'morning-frontlight',
    cameraFacingDeg: 203,
    composition: '从塔后展望平台向南西南看富士山，山顶约 203°，保留五重塔和山脚街区。',
    winterTip: '破晓时先拍雪峰初染的侧光。山体清晰度通常在上午较好，太阳升高后观察雪坡受光变化。',
    summerTip: '夏季日出位置偏东北，清晨更容易获得侧顺光。山顶积云出现前先完成山体构图。',
    tideNote: '山地机位无需查潮。冬季石阶会结冰，398 级台阶需预留步行和休息时间。',
    windAndTripodRule: '展望平台空间有限，遵守现场限流和器材规定。拥挤时不架三脚架，不占据台阶。',
    sourceUrl: 'https://www.yamanashi-kankou.jp/kankou/spot/p1_4919.html',
    calendarPath: 'yamanashi/fujiyoshida',
  },
  // [河口湖大石公园坐标](https://mapfan.com/spots/SC34A%2CJ%2CQME)
  {
    id: 'kawaguchiko-oishi',
    nameZh: '河口湖大石公园',
    nameJa: '河口湖・大石公園',
    region: 'chubu',
    lat: 35.52306,
    lng: 138.74615,
    bestLightWindow: 'morning-frontlight',
    cameraFacingDeg: 185,
    composition: '从河口湖北岸向南看富士山，山顶约 185°。画面下半部留给湖面倒影。',
    winterTip: '日出前后风弱时先找平静水面，雪峰受光后再拍。岸边结冰时留在铺装步道。',
    summerTip: '破晓至清晨优先拍倒影和花田。不要为了同时拍到花和山而越过花坛边界。',
    tideNote: '河口湖属于内陆湖泊，没有海洋干满潮。风浪、水位和船只尾流决定倒影效果。',
    windAndTripodRule: '湖岸阵风会晃动长镜头，脚架须放在允许停留的坚实路面，不阻挡步道。',
    sourceUrl: 'https://fujisan.ne.jp/sightseeing/1652/',
    calendarPath: 'yamanashi/fujikawaguchiko',
  },
  // [稻村崎公园坐标](https://inamuragasaki.com/)
  {
    id: 'inamuragasaki',
    nameZh: '镰仓稻村崎',
    nameJa: '稲村ヶ崎・鎌倉海浜公園',
    region: 'kanto',
    lat: 35.30184,
    lng: 139.5254,
    bestLightWindow: 'sunset-silhouette',
    cameraFacingDeg: 271,
    composition: '向西取景，江之岛灯塔约 267°，富士山约 275°。两者适合横向排列。',
    winterTip: '落日在江之岛左侧，利用海面金光引向岛屿和富士山。留出左侧画幅，避免切掉夕阳。',
    summerTip: '落日在富士山方向右侧。以七里滨海岸弧线串起岛屿、山体和西北方的晚霞。',
    tideNote: '涨潮和涌浪会覆盖岩礁及狭窄沙滩。优先使用公园高处，不从岬角下方涉水绕行。',
    windAndTripodRule: '迎海风时收低重心，远离湿滑岩面。器材不要占用公园通路或伸向车道。',
    sourceUrl: 'https://enokama.jp/spot/2166/',
    calendarPath: 'kanagawa/kamakura',
  },
  // [江之岛灯塔坐标](https://mapcarta.com/W1311985404)
  {
    id: 'enoshima-sea-candle',
    nameZh: '江之岛灯塔',
    nameJa: '江の島シーキャンドル',
    region: 'kanto',
    lat: 35.29976,
    lng: 139.47848,
    bestLightWindow: 'sunset-silhouette',
    cameraFacingDeg: 276,
    composition: '从灯塔展望层向西看相模湾和富士山。富士山约 276°，海岸线可作画面引导线。',
    winterTip: '西南方的夕阳和富士山之间有一定距离。拍完海面金光后可在蓝调时段拍湘南灯饰。',
    summerTip: '太阳向西北落下，适合拍湘南海岸的层次。雾气较重时将主体换成近处船影。',
    tideNote: '灯塔本身不受潮位控制。若另去稚儿渊，先确认开放状况、潮位与返程路线。',
    windAndTripodRule: '高空露台易受强风影响。不要用三脚架阻挡环形通道，特别活动按当日器材规定执行。',
    sourceUrl: 'https://www.enoshima-seacandle.com/about/',
    calendarPath: 'kanagawa/fujisawa',
  },
  // [朝里站坐标](https://mapcarta.com/ja/N5340303692)
  {
    id: 'asari-coast-station',
    nameZh: '朝里海岸无人站',
    nameJa: '朝里駅',
    region: 'hokkaido',
    lat: 43.17694,
    lng: 141.06444,
    bestLightWindow: 'dawn-sunrise',
    cameraFacingDeg: 44,
    composition: '朝东北收进石狩湾的开阔海面，以站舍和沿海铁路作为近景。',
    winterTip: '冬日日出偏东南，东北海面主要呈冷色。雪后注意清扫通道和站台边缘。',
    summerTip: '夏季太阳从东北偏东升起，海面有机会形成暖色反光。先查首班车，避免误判抵达时刻。',
    tideNote: '海岸遭遇高浪或暴雪时留在安全区域。不可穿过铁路围栏或进入封闭海岸。',
    windAndTripodRule: '在允许停留的位置手持拍摄。禁止在道口、轨道和车道停留，不进入住宅私地。',
    sourceUrl: 'https://www.jrhokkaido.co.jp/CM/Info/press/pdf/20250219_KO_inbound.pdf',
    calendarPath: 'hokkaido/otaru',
  },
  // [五能线驫木站](https://fukadoko.jp/spot-2-12/index.html)
  {
    id: 'gono-wooden-station',
    nameZh: '骉木站（驫木站）',
    nameJa: '驫木駅',
    region: 'tohoku',
    lat: 40.70714,
    lng: 139.98297,
    bestLightWindow: 'sunset-silhouette',
    cameraFacingDeg: 272,
    composition: '望向西侧日本海，保留木造站舍、站牌与海平线的比例。',
    winterTip: '冬季落日在西南偏西，朝海拍摄时位于左侧。日落后的暖色天空适合衬托站舍。',
    summerTip: '日落偏西北，向右转动镜头寻找海面光路。提前查五能线晚班车和运行公告。',
    tideNote: '日本海冬季风浪强烈。站内观景无需下到海边，浪花越过岸线时及时远离。',
    windAndTripodRule: '站台狭窄，以手持为主。禁止越过安全线、进入轨道或妨碍乘客上下车。',
    sourceUrl: 'https://aomori-tourism.com/spot/detail_9727.html',
    calendarPath: 'aomori/fukaura',
  },
  // [青海川站坐标](https://mapfan.com/spots/SCH%2CJ%2CWB)
  {
    id: 'omigawa-station',
    nameZh: '青海川站',
    nameJa: '青海川駅',
    region: 'chubu',
    lat: 37.34619,
    lng: 138.48623,
    bestLightWindow: 'sunset-silhouette',
    cameraFacingDeg: 305,
    composition: '朝西北偏西拍日本海与站台，保留海岸弧线和远处的岬角。',
    winterTip: '冬日落在左侧偏西南方向，地形可能遮住日轮。可把海面反光和积雪列为主要拍摄对象。',
    summerTip: '夏季落日更接近海面取景轴。先拍日轮与海面，待亮度降低后拍站牌剪影。',
    tideNote: '强浪与暴雨期间避开岸边和河口。海边道路、步道及列车运行可能临时受限。',
    windAndTripodRule: '列车进站前收好器材，禁止在站台边缘及轨道上取景。海风大时不伸出长杆。',
    sourceUrl: 'https://www.city.kashiwazaki.lg.jp/kanko_bunka_sports/kanko/miru/shiseki_jinja_bukkaku/3/9875.html',
    calendarPath: 'niigata/kashiwazaki',
  },
  // [下滩站坐标](https://mapfan.com/spots/SCH%2CJ%2CP2W)
  {
    id: 'shimonada-station',
    nameZh: '下滩站',
    nameJa: '下灘駅',
    region: 'chugoku-shikoku',
    lat: 33.65509,
    lng: 132.58914,
    bestLightWindow: 'sunset-silhouette',
    cameraFacingDeg: 305,
    composition: '面向西北方伊予滩，以候车棚和长椅构成画框，海面留出完整水平线。',
    winterTip: '日落比经典海景轴线更偏左，利用侧光拍长椅和屋顶。冬季不一定能直接看到太阳沉入海面。',
    summerTip: '夏季西北偏西的落日更接近站台海景方向。提前到达，按顺序让其他旅客取景。',
    tideNote: '车站位于海岸公路上方。不要为了接近水面进入铁路设施、私人船坞或封闭路段。',
    windAndTripodRule: 'JR 四国要求列车到发时非乘客退出站台。不要在站台边垂腿、进入轨道或用脚架堵住候车区。',
    sourceUrl: 'https://www.jr-shikoku.co.jp/01_trainbus/kakueki/shimonada/pdf/goriyou_manners_shimonada.pdf',
    calendarPath: 'ehime/iyo',
  },
  // [神威岬观景点坐标](https://mapcarta.com/N2750268820)
  {
    id: 'cape-kamui',
    nameZh: '神威岬',
    nameJa: '神威岬',
    region: 'hokkaido',
    lat: 43.3335,
    lng: 140.34676,
    bestLightWindow: 'morning-frontlight',
    cameraFacingDeg: 308,
    composition: '沿岬角向西北拍突出海面的岩体与积丹蓝，开园后利用侧顺光表现海水层次。',
    winterTip: '冬季步道积雪且有封闭安排。先查管理闸门，只在已开放的安全区域观景。',
    summerTip: '七月通常 17:00 停止入园、18:00 闭园，八月通常 16:30 停止入园、17:30 闭园。日落晚于闭园。',
    tideNote: '高处观景无需等待退潮。崖下礁石没有游客通行路线，禁止翻越围栏下海。',
    windAndTripodRule: '岬角步道狭窄，强风时可能随时关门。收起三脚架和长杆，不在狭窄处停留。',
    sourceUrl: 'https://www.kanko-shakotan.jp/spot/神威岬/',
    calendarPath: 'hokkaido/shakotan',
  },
  // [立待岬取景位置](https://tokyonightfall.com/japan/hokkaido/4026/)
  {
    id: 'cape-tachimachi',
    nameZh: '立待岬',
    nameJa: '立待岬',
    region: 'hokkaido',
    lat: 41.74578,
    lng: 140.72096,
    bestLightWindow: 'dawn-sunrise',
    cameraFacingDeg: 110,
    composition: '朝东南偏东拍津轻海峡，向左转可带入大森滨和汤之川海岸。',
    winterTip: '冬季日出方向接近东南偏东。通往岬角的道路有冬季车辆管制，先确认步行条件。',
    summerTip: '夏季日出偏东北，可把镜头向左转向海岸线。海雾升起时利用近处岩壁增加层次。',
    tideNote: '观景区在海崖高处。潮位较低也不能下到崖脚，海风和结冰会增加失足风险。',
    windAndTripodRule: '栏杆附近风速变化快。手持拍摄时系好相机带，避免将器材和身体探出护栏。',
    sourceUrl: 'https://www.hakobura.jp/spots/587',
    calendarPath: 'hokkaido/hakodate',
  },
  // [野寒布岬坐标](https://mapcarta.com/N1370946889)
  // [利尻山山顶坐标](https://www.data.jma.go.jp/vois/data/filing/souran/main/11_Rishirizan.pdf)
  {
    id: 'cape-noshappu',
    nameZh: '野寒布岬',
    nameJa: 'ノシャップ岬',
    region: 'hokkaido',
    lat: 45.44868,
    lng: 141.64321,
    bestLightWindow: 'sunset-silhouette',
    cameraFacingDeg: 226,
    composition: '朝西南寻找利尻富士，山顶方向约 226°。右侧可展开日本海和礼文岛方向的天空。',
    winterTip: '冬季落日位于利尻山右侧，晴朗时可用中焦拍雪峰与夕阳。先核对吹雪和能见度。',
    summerTip: '夏季落日偏西北，与利尻山约差 65° 至 77°。同框宜用广角，长焦可分开拍。',
    tideNote: '在公园护栏内观景，不进入消波块。大浪、海冰和结冰路面会影响通行。',
    windAndTripodRule: '宗谷海岸常有强侧风。使用低重心器材并全程握持，起风时撤到避风处。',
    sourceUrl: 'https://www.visit-hokkaido.jp/spot/detail_10277.html',
    calendarPath: 'hokkaido/wakkanai',
  },
  // [宗谷岬最北端纪念碑坐标](https://mapcarta.com/N1446971204)
  {
    id: 'cape-soya',
    nameZh: '宗谷岬',
    nameJa: '宗谷岬・日本最北端の地の碑',
    region: 'hokkaido',
    lat: 45.52285,
    lng: 141.9366,
    bestLightWindow: 'dawn-sunrise',
    cameraFacingDeg: 70,
    composition: '向东北偏东看海上晨光。拍纪念碑正面时转向北方，日出会移到画面右侧。',
    winterTip: '日出偏东南，丘陵与海岸地形可能挡住早期日轮。风雪天气优先确认国道和停车区域。',
    summerTip: '夏季日出很早，东北方向容易出现长时间晨光。提前安排交通，避免把首班公交当作日出接驳。',
    tideNote: '海边机位须关注强浪和濡湿路面。留在纪念碑广场及开放步道内。',
    windAndTripodRule: '岬角无遮挡，低温和风寒明显。不要让脚架独立留在风中，拍摄结束及时回到室内。',
    sourceUrl: 'https://www.visit-hokkaido.jp/spot/detail_10140.html',
    calendarPath: 'hokkaido/wakkanai',
  },
  // [雨晴海岸坐标](https://mapcarta.com/ja/W536351913)
  // [立山雄山位置](https://www.tatekuro.jp/enjoy/pointDetail.php?id=21)
  {
    id: 'amaharashi-coast',
    nameZh: '雨晴海岸',
    nameJa: '雨晴海岸・女岩',
    region: 'chubu',
    lat: 36.81504,
    lng: 137.04185,
    bestLightWindow: 'dawn-sunrise',
    cameraFacingDeg: 117,
    composition: '朝东南偏东拍富山湾、女岩与立山连峰，雄山约 117°。根据女岩位置调整取景轴。',
    winterTip: '清晨迎着立山方向的太阳，适合拍逆光毛岚、女岩剪影与雪峰轮廓。要拍清雪山纹理，优先选下午顺光。',
    summerTip: '日出偏东北，海面晨光与山脉方向分开。可先拍女岩日出，再等下午的顺光山景。',
    tideNote: '涨潮时岩岸可站立面积缩小。优先选择道之驿展望平台，勿踩湿礁或穿越铁轨。',
    windAndTripodRule: '冬季海风和喷雾会结霜。只在允许停留的区域架设器材，拍冰见线时远离道口与轨道。',
    sourceUrl: 'https://www.info-toyama.com/stories/amaharashi',
    calendarPath: 'toyama/takaoka',
  },
  // [飞龙观展望位置](https://mapcarta.com/N832671775)
  {
    id: 'amanohashidate',
    nameZh: '天桥立',
    nameJa: '天橋立ビューランド・飛龍観',
    region: 'kansai',
    lat: 35.55315,
    lng: 135.18192,
    bestLightWindow: 'morning-frontlight',
    cameraFacingDeg: 20,
    composition: '从文珠山飞龙观向北东北拍松林沙洲，以两侧水面展现沙洲的弯曲轮廓。',
    winterTip: '上午开园后拍雪松和海湾层次，日照升高后沙洲色彩更清晰。冬季通常早于日落闭园。',
    summerTip: '上午早点上山避开水汽与热浪。西北落日偏离沙洲轴线，晚霞可换到开放海岸拍摄。',
    tideNote: '山顶机位无需等潮。若下山步行沙洲，留意风浪和海岸步道管制。',
    windAndTripodRule: '强风可能影响缆车和吊椅运行。展望回廊不宜展开脚架，遵守园内通行要求。',
    sourceUrl: 'https://www.viewland.jp/',
    calendarPath: 'kyoto/miyazu',
  },
  // [舞子公园位置](https://mapcarta.com/W386667004)
  // [明石海峡大桥桥跨位置](https://mapcarta.com/28406220)
  {
    id: 'akashi-kaikyo-bridge',
    nameZh: '明石海峡大桥',
    nameJa: '舞子公園・明石海峡大橋',
    region: 'kansai',
    lat: 34.63013,
    lng: 135.03823,
    bestLightWindow: 'blue-hour-night',
    cameraFacingDeg: 227,
    composition: '从神户侧舞子公园东段向西南拍桥塔与淡路岛，以钢缆走势引向远方。',
    winterTip: '西南偏西的落日靠近桥梁轴线，适合先拍桥身剪影，再等日落后的亮灯。',
    summerTip: '西北方夕阳与桥跨方向相差较大。选横幅拍余晖和桥灯，按当日亮灯表安排停留。',
    tideNote: '公园岸线受海峡急流和船浪影响。不要进入消波块或围栏外，涨潮时远离低位岸边。',
    windAndTripodRule: '海峡横风强。公园步道优先手持，架设器材须避让行人。海上散步道另有营业时间。',
    sourceUrl: 'https://www.jb-honshi.co.jp/customer_index/kanko_event/lightup/lightup-akashi.html',
    calendarPath: 'hyogo/kobe',
  },
  // [白滨千叠敷坐标](https://mapfan.com/spots/SC54H%2CJ%2CR7)
  {
    id: 'shirahama-senjojiki',
    nameZh: '白滨千叠敷',
    nameJa: '南紀白浜・千畳敷',
    region: 'kansai',
    lat: 33.6707,
    lng: 135.33046,
    bestLightWindow: 'sunset-silhouette',
    cameraFacingDeg: 270,
    composition: '面向西侧太平洋，以层状砂岩的纹理引向海平线。保持岩层与天空的比例。',
    winterTip: '太阳从西南偏西沉下，低角度的斜光会强化岩层起伏。日落前在高处选好安全位置。',
    summerTip: '日落移向西北偏西，岩层上的反光位置随之变化。台风季先查浪高和开放公告。',
    tideNote: '涨潮或长周期涌浪可突然淹没低位岩台。即使退潮也须留出撤离路线，优先在上层观景。',
    windAndTripodRule: '湿岩易滑，禁止在岩面刻划。风浪增强时收起器材离开海边，不追逐浪花。',
    sourceUrl: 'https://www.nankishirahama.jp/spot/531/',
    calendarPath: 'wakayama/shirahama',
  },
  // [御笠滨拍摄位置](https://commons.wikimedia.org/wiki/File%3AToriiGate.jpg)
  // [大鸟居位置](https://mapcarta.com/W555763409)
  {
    id: 'miyajima-itsukushima',
    nameZh: '宫岛严岛神社大鸟居',
    nameJa: '嚴島神社・大鳥居',
    region: 'chugoku-shikoku',
    lat: 34.29736,
    lng: 132.31913,
    bestLightWindow: 'sunset-silhouette',
    cameraFacingDeg: 266,
    composition: '从御笠滨一侧向西拍海上大鸟居，主体约 266°。从神社回廊拍摄时需重新校准方向。',
    winterTip: '日落位于鸟居左侧。先核对干满潮和神社闭门时间，高潮拍浮殿，退潮时拍鸟居与滩涂纹理。',
    summerTip: '太阳落向西北，鸟居与日轮之间会拉开距离。神社通常早于日落闭门，晚霞可在开放岸边拍摄。',
    tideNote: '宫岛观光协会以广岛港潮位为参考。潮位 ≤100 cm 时通常可步行接近大鸟居，≥250 cm 时容易看到社殿浮于水面的景象。严岛港潮汐可能提前，能否通行须看现场水线和管制。',
    windAndTripodRule: '神社回廊和参拜动线优先手持。不得攀碰鸟居或将硬币塞入木缝，涨潮前撤回岸上。',
    sourceUrl: 'https://www.miyajima.or.jp/new/blog/lowtide_hightide/',
    calendarPath: 'hiroshima/hatsukaichi',
  },
  // [直岛黄南瓜坐标](https://mapcarta.com/N2055829134)
  {
    id: 'naoshima-yellow-pumpkin',
    nameZh: '直岛黄南瓜夕阳',
    nameJa: '直島・草間彌生《南瓜》',
    region: 'chugoku-shikoku',
    lat: 34.44639,
    lng: 133.99565,
    bestLightWindow: 'sunset-silhouette',
    cameraFacingDeg: 250,
    composition: '坐标标记作品所在的旧栈桥。沿开放海岸调整站位，朝西南偏西尝试将黄南瓜、海面与暖光同框。',
    winterTip: '冬季落日接近西南偏西，先观察岸线能否容纳主体和夕阳。留出步行到车站及返回码头的时间。',
    summerTip: '西北落日偏离栈桥主体方向，可用暖侧光拍黄色表面。海况恶化时作品可能临时撤展。',
    tideNote: '浪高和台风比潮位更直接影响作品展示。不要进入封闭栈桥、越过围栏或触摸作品。',
    windAndTripodRule: '倍乐生艺术场地的私人非营利拍摄须遵守现场规定，请勿使用闪光灯、三脚架、自拍杆、长焦镜头及无人机。',
    sourceUrl: 'https://www.benesse-artsite.jp/photography.html',
    calendarPath: 'kagawa/naoshima',
  },
  // [友之岛灯塔坐标](https://mapcarta.com/ja/32062600)
  {
    id: 'tomogashima-lighthouse',
    nameZh: '友之岛灯塔',
    nameJa: '友ヶ島灯台',
    region: 'kansai',
    lat: 34.28092,
    lng: 135.00042,
    bestLightWindow: 'morning-frontlight',
    cameraFacingDeg: 270,
    composition: '从冲之岛西端灯塔附近向西拍纪淡海峡与淡路岛，利用白色灯塔和海面形成明暗对比。',
    winterTip: '一至二月通常仅周末和日本节假日有船。抵岛后先确认回程，上午及中午的西向海景更适合日归。',
    summerTip: '夏季落日晚于常规末班船。日归行程利用上午的顺光拍灯塔及海峡，预留徒步返回码头的时间。',
    tideNote: '以加太港渡轮的当日运行公告为准。风浪可能导致取消或提前返航，不要沿礁岸绕行。',
    windAndTripodRule: '灯塔周边有断崖和旧炮台遗址。器材不要跨越围栏，强风时收起脚架，远离封闭设施。',
    sourceUrl: 'https://www.city.wakayama.wakayama.jp/kankou/kankouspot/1027585/1027593.html',
    calendarPath: 'wakayama/wakayama',
  },
];

export interface GoldenHourAccessNotice {
  severity: 'closed' | 'limited' | 'info';
  title: string;
  message: string;
  url: string;
}

const JAPAN_HOLIDAYS_IN_WINDOWS = new Set<string>([
  '2027-01-11',
  '2027-02-11',
  '2027-02-23',
  '2027-07-19',
  '2027-08-11',
]);

/**
 * [日本内阁府 2027 年节假日](https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html)
 * 运营公告核对日期为 2026-12-26。天气及临时检修仍以运营方当天公告为准。
 */
export function getGoldenHourAccessNotice(
  spotId: string,
  date: string,
): GoldenHourAccessNotice | null {
  const weekday = new Date(parseIsoDate(date)).getUTCDay();

  // [神户市摩耶山停运公告](https://www.city.kobe.lg.jp/a67688/159549789016.html)
  if (
    spotId === 'maya-kikuseidai'
    && date >= '2027-01-12'
    && date <= '2027-03-19'
  ) {
    return {
      severity: 'limited',
      title: '摩耶山缆车与索道停运',
      message: '2027 年 1 月 12 日至 3 月 19 日进行年度检修。另行确认可用的交通和下山方式。',
      url: 'https://www.city.kobe.lg.jp/a67688/159549789016.html',
    };
  }

  // [涩谷屋顶展望设施公告](https://www.shibuya-scramble-square.com/sky/index.html)
  if (spotId === 'shibuya-sky' && date === '2027-01-19') {
    return {
      severity: 'closed',
      title: 'SHIBUYA SKY 全天休馆',
      message: '运营方已公布 2027 年 1 月 19 日全天休馆。请改选日期或其他东京展望台。',
      url: 'https://www.shibuya-scramble-square.com/sky/index.html',
    };
  }

  // [直岛作品维护日程](https://benesse-artsite.jp/news/20260630-3558.html)
  if (
    spotId === 'naoshima-yellow-pumpkin'
    && date >= '2027-01-12'
    && date <= '2027-01-18'
  ) {
    return {
      severity: 'closed',
      title: '黄南瓜暂停展出',
      message: '2027 年 1 月 12 日至 18 日，倍乐生之家美术馆维护，包含《南瓜》的室外作品暂停观赏。',
      url: 'https://benesse-artsite.jp/news/20260630-3558.html',
    };
  }

  // [积丹观光协会步道施工公告](https://www.kanko-shakotan.jp/神威岬遊歩道「工事に伴う-一部通行止め」のお知/)
  if (
    spotId === 'cape-kamui'
    && date >= '2026-10-05'
    && date <= '2027-03-31'
  ) {
    return {
      severity: 'closed',
      title: '通往岬尖的步道封闭',
      message: '护栏施工预计持续到 2027 年 4 月上旬。管理闸门 B 至岬尖禁止通行，停车场及其他区域另查开放情况。',
      url: 'https://www.kanko-shakotan.jp/神威岬遊歩道「工事に伴う-一部通行止め」のお知/',
    };
  }

  if (spotId === 'cape-kamui') {
    const july = date.slice(5, 7) === '07';
    return {
      severity: 'limited',
      title: '日落晚于公园闭门时间',
      message: july
        ? '七月通常 17:00 停止入园，18:00 闭园。岬尖往返还需步行，须提前返回。'
        : '八月至十月通常 16:30 停止入园，17:30 闭园。出发前请确认风况及闸门状态。',
      url: 'https://www.kanko-shakotan.jp/spot/神威岬/',
    };
  }

  if (spotId === 'tomogashima-lighthouse') {
    const isHoliday = JAPAN_HOLIDAYS_IN_WINDOWS.has(date);
    const weekend = weekday === 0 || weekday === 6;
    const monthDay = date.slice(5);
    const winterSchedule = monthDay >= '01-04' && monthDay <= '02-28';
    const summerSchedule = monthDay >= '07-20' && monthDay <= '08-31';
    const noBoat = winterSchedule
      ? !weekend && !isHoliday
      : !summerSchedule && weekday === 3 && !isHoliday;

    return {
      severity: noBoat ? 'closed' : 'limited',
      title: noBoat ? '所选日期常规渡轮休航' : '日归须预留返航时间',
      message: noBoat
        ? '冬季通常仅周末和节假日开航，其他常规时段周三休航。请核对当日特别班次。'
        : '先确认友之岛出发的末班船，再倒推徒步时间。常规日归渡轮早于日落结束，强风可能停航。',
      url: 'https://www.city.wakayama.wakayama.jp/kankou/kankouspot/1027585/1027593.html',
    };
  }

  if (spotId === 'miyajima-itsukushima') {
    const close = date.slice(5) < '03-01' ? '17:30' : '18:00';
    return {
      severity: 'info',
      title: '神社回廊与海岸开放时间不同',
      message: `所选日期神社常规参拜时段为 06:30–${close}。先在开放时间内参拜，再到允许停留的岸边拍大鸟居。`,
      url: GOLDEN_HOUR_REFERENCES.shrineHours,
    };
  }

  if (spotId === 'amanohashidate') {
    return {
      severity: 'limited',
      title: '飞龙观有独立开放时间',
      message: '展望园及上下山设施按季节营业。清晨和日落时分可能尚未开园或已经闭园。',
      url: 'https://www.viewland.jp/',
    };
  }

  if (
    spotId === 'enoshima-sea-candle'
    && date >= '2026-12-01'
    && date <= '2027-02-28'
  ) {
    return {
      severity: 'info',
      title: '湘南之宝石灯饰季',
      message: '2026 年 12 月 1 日至 2027 年 2 月 28 日举办冬季灯饰活动，点灯及入场时刻按当日安排。',
      url: 'https://enoshima-seacandle.com/event/shonannohoseki/',
    };
  }

  return null;
}

export const MIYAJIMA_WALK_MAX_CM = 100;
export const MIYAJIMA_FLOAT_MIN_CM = 250;

export type MiyajimaTidePhase = 'walk' | 'middle' | 'floating';

export interface MiyajimaTideEvent {
  kind: 'high' | 'low';
  minute: number;
  time: string;
  heightCm: number;
}

export interface MiyajimaTideDay {
  date: string;
  station: 'Q8';
  stationName: '广岛港';
  hourlyCm: number[];
  events: MiyajimaTideEvent[];
  walkingHours: number[];
  floatingHours: number[];
  sourceUrl: string;
}

/**
 * [日本气象厅广岛港 2027 年逐时潮位与干满潮原始表](https://www.data.jma.go.jp/kaiyou/data/db/tide/suisan/txt/2027/Q8.txt)
 * [宫岛观光协会潮位查表规则](https://www.miyajima.or.jp/new/blog/lowtide_hightide/)
 *
 * 以原表的潮位表基准面为零点，单位 cm。保留负潮位。
 * 每行依次为月日、0–11 时、12–23 时、满潮记录和干潮记录。
 * 整点潮位每项三位，极值记录每项七位，格式为 HHMM 加三位潮位。
 * 数据为天文潮位预报，未加入风暴增水和气压变化。
 */
const HIROSHIMA_Q8_2027 = `
0106 112069040037067121182240287313309279 238195155132138168207241264269246199 09213152042270 02350341519131
0107 142090047024035079143207265308322303 263216170133121142183226260279274236 09553222120281 03140231552121
0108 178118066028016044103172236290323320 286239190144115119156205247278289269 10263262155289 03490151623112
0109 217153093044014019066135204265312328 307261211161120104128178227266291290 10563292230295 04230111654104
0110 253190126070027010037100172237292326 323284232182134101105146200246280297 11253302305297 04550101725097
0111 280228161102052018021069141209267313 329305255202153110091115167219259287 11543302341294 05270141758091
0112 293260199137085043023047110181241291 323319278224174127092092131185231265 1224327 06000231831087
0113 287279236176122077045043085151215266 305320297247194147106083099145196236 00182881255320 06330391907083
0114 266279261215163118082062076125186238 279305302268218169125091082107153198 00592791326308 07090621946081
0115 234260267246206164127099091112158208 249279291278241194149110084083110150 01462681401291 07490902032080
0116 191226250256241211178148127124143178 216247267271255221179137102081081103 02472571443272 08401222130078
0117 138177213240252247228202177158152161 183211235250253241213174133099076071 04122531543254 09551522247070
0118 086118159200235258265254232206184168 165176197220237245239216177134095066 05532651709245 1146164
0119 052061094141191237272289283259229198 171155160182209233248249227185135088 07132901834251 00090521317154
0120 050028033070128189247292316309279240 199160137141171208239262267243192132 08163171944268 01210261421135
0121 077030000007055125197262315340326285 237188140114127170216254282288257194 09073402043290 0221-021510113
0122 125062008-24-10053134212282338357329 278223167114094123179230272304306262 09523572135310 0314-261554093
0123 187114048-11-40-10068154232305357361 318259201138086081128192245289322314 10343662222325 0401-401636076
0124 255175103035-24-39010097181257327367 350294232171106064080141206257304330 11123682306331 0445-421715062
0125 308239162093026-24-18047134211283343 361325262201138077053089155215266310 11493622349326 0526-301754053
0126 325289220151088027-05022095173241304 346340290228168106058056103166220269 1223350 0604-051832050
0127 306307264203145089042032074143208265 313332307253194137083053069118172221 00323131256332 06420291910052
0128 264291282242193146101072081125182233 277306304269218166115074062085128173 01162921327309 07180701950061
0129 216252268257227192156125113129166207 243272283269235191146105079076097131 02052681358283 07561132035074
0130 168204233246241224201176157153166189 215238253253238211176139108090089102 03122461433255 08431532135088
0131 126157189216232238233219202189183185 193207220228228219200173143118100093 05002381530230 10151832308093
0201 098115143175206231246249240226210195 185182189200210216215203180152125102 06432501722217 1246182
0202 087085101131169207241264270259239215 190170162170187205219224215191157123 07502701855224 00370841358162
0203 093072068088127174221260285287268238 204170147143161188215234242229196152 08352891955242 01400671439142
0204 110074051053084136191243284303294262 222180143124134166204235257260236189 09103032038262 02270481510123
0205 137089050031047095157217270307313286 243196150115110139185227261280271229 09403152114281 03050311538107
0206 171114063025020057121187248299323308 265215164117093111159210253286296267 10073232148297 03380171606093
0207 209145087036009027086157223281323325 288235181128087084126185237278306298 10333302220308 04090081633079
0208 249181118061016009053127198259312334 311256199145093067092152212260298314 11003342254314 04390051702067
0209 285220152093040009029096173237292331 328281219162108065063112179235279311 11273362328315 05090091732057
0210 308260190128075031022069145215270316 333304241179125075049073137202252291 1154334 05400191804049
0211 312291232167114067038054117191248293 322316266201143093053049093160217261 00033121222325 06120371836045
0212 295301267210155111074064098162224268 300310283226165113071047061112173223 00413031249311 06460631910046
0213 262287283248200157121098102141195240 272290283247193140096063053076123174 01242901318291 07220951949052
0214 218252272266239204171145132141172210 240260266253219174130093068064084121 02172731351267 08071312040063
0215 162202234254256242220197177166170185 206225238241230206172136103080072081 03362571444241 09161662159072
0216 105140178214242257258247228208191181 180188202216224224212187154119090070 05342601629225 11381792349064
0217 065078110154200240270283277256229200 174159161179202222234233213176132091 07092831828236 1322158
0218 057039046084139197250292311302271233 191151128135166202234258264241192136 08103121946265 01150381417127
0219 083037009019070139207269319336314270 221168118097119167215256289295260197 08553362041298 02160071459097
0220 131069013-16007075154227295344349309 253195133081074118180235282319317265 09353532128324 0305-171538070
0221 190120052-08-27018100181255323361343 286223160093049066130199255308341321 10113622211342 0348-281615047
0222 254177107036-19-15051138214286346362 319252187120055032074150217275327347 10453642251347 0428-261651031
0223 308235162094026-10020099180249313355 342282212147080028033095170232290334 11173582331342 0504-101726022
0224 335284213149085030020072150219278329 344306239172109049021051119187244297 1148345 05400161800021
0225 327310256196140085051067126193249296 326314262197136079036034078141199251 00103281216327 06130501833028
0226 293306280233185138099089119173224265 296302273220163110064043059104156205 00493071241304 06450871905043
0227 249278279254219182147126132163202237 265278267232187140098069065086123163 01312821305278 07181251939063
0228 203238256254238216190168160170190213 233248248231202168133104088090107131 02232571331250 07561602021086
0301 161193219234239234223207194189192198 206216221218206189167142121110108114 03592391411221 09021892140108
0302 127149176202222236242239228216205195 187186191197200199193180161141125113 06082421613200 1241186
0303 107113132161193222246259258245225203 181165161171186200210212202180152126 07252611845212 00061071344161
0304 103089093118156197235266280273250219 185155137142164191216234238222188150 08102801945239 01200881418136
0305 113082066078115165214259290296275239 197155122115137174211243264261230183 08422972024266 02070661445114
0306 135090055047076130188242288311299261 214165119093106148197240276291271222 09103112058291 02430461511093
0706 369318262207150115131185241284321337 308240166101040-01009074158234305365 10563372352385 05121141721-05
0707 384354298243184128105135194247290327 337298229161099041010036106185255321 1144339 05561051805010
0708 370372331275219160110102142199248292 326327284221161104053037074143212275 00333781232332 06390981849036
0709 332363350304250194137099104147198245 288317311271219167117078077117177235 01123641321319 07230951932072
0710 288331345322276225172122097109148194 237278301294263223181140114121156203 01523461417302 08100962019113
0711 250291319320294252205156116099112145 185226263284283264235201170153159184 02333231527287 09020992115152
0712 218253282299295272234191148116102111 137174214250274282273252226201185184 03203001657282 10061022235183
0713 198221246267279276257224184146117101 105127163203242274290289272249225204 04212801824292 1120100
0714 193197213234253266267251221182145114 095095117155200245283305306290264235 05352681933308 00151931230092
0715 207189188203225247263267253221180140 106084084110155207257299322320298266 06452682025324 01331861330080
0716 230196175176197225252271275257219173 129092070075111165223276318336326295 07442762107337 02271721420068
0717 255214177159169200236265284285258210 158112074057074123185245298336344320 08322882143345 03091591503057
0718 279234190156148173215254283300291250 194139092057051084146212271321349340 09133002216350 03441471541049
0719 302255208164138147188236274302311287 233172117072045057108177242299341352 09493122246353 04151371615044
0720 325277227179139129159210257294317313 272209148096055044078143213274325354 10243202314355 04451281647043
0721 343300248197150121132178232276310324 303247183127079048059112183248304345 10583242342356 05151201718046
0722 354322269217167125114146201251291319 320282220161110069056089155223280328 1132324 05461121748055
0723 353339292237186139108118165220265301 320306256197146102072080130198257306 00103541208321 06171061820070
0724 341346312258206157116103131183233273 304312286235184141105091116173232281 00383491246313 06501021854091
0725 319338324280226177134104107144195239 276300299269224183147121121155206255 01073381329304 07261001930117
0726 292318321295249200155118101114153198 238272291287261227193164148155186227 01383231420293 08051012014147
0727 263290304297269227182142112103118151 192231263282282266241213190178183204 02133041531285 08541022114178
0728 231258277285277252216175138112102112 140178217253278288282263240218202198 03012851707288 10001022253198
0729 206223244261270266248216177140111095 097119158203246281303305290266239215 04162701838307 1124093
0730 198195207229250265270258227185141104 079074094138192246293324332315284248 05492701948332 00421941245073
0731 214185175189219250273284277243192138 093058046069124191255310348356331289 07102852043357 01551751353046
0801 245200163153177220259289307299256193 131077034021054123200270331372371333 08163082129377 02481521449020
0802 282230177136135175230275310332318261 188121061013005055137218290355389373 09113332211390 03321291539001
0803 321263206147110125183244292332353326 256179111046-01007075163242314376395 10003532250396 04141081623-06
0804 359298238176114091128197257306350363 321244170102037001030110195269338388 10463642327394 04540901705001
0805 385333268207141087084139209267318359 358305231163098039023072154229295356 1130366 05320771745021
0806 385360298235173109071091153218272323 355341284220161101058065123196259316 00023851214357 06110701823053
0807 360365324262202142088071105165222273 319339316267215165116093116171230280 00363701258339 06490701902093
0808 324347333286229174120083084121173222 269306316294257218177144138164208250 01093481347316 07290781941136
0809 287315320296252204156114092101134174 217257286293280257228199180180200227 01413211449293 08120922028177
0810 255279292287264230190151121108116138 170207241267279278265246226213210216 02152931624280 09061082147210
0811 229245259265261245220189158135122122 135160193226255276285281267250234221 03062651810286 1031120
0812 214216226237245248242224198170145127 118124147181219256285301300285263238 04502481925302 00162141209118
0813 214198196207224240251251238211178147 120105109136178224268302320314291260 06352532015320 01381951320104
0814 226194175178199225249266269252216175 136104086096135187240288324335318283 07412712052335 02221731411086
0815 243202167154171205241270289287258210 161117082070095148208264313343339307 08272922124346 02561541451070
0816 262216171140144179225265296312296250 193140093061065110174238294339353329 09033122152354 03251371525057
0817 283232182138123149201251292321325290 230169115069050078141210271325357348 09373282218359 03521221556050
0818 305250198146112120169228277317339323 269203144090052057110183248306351361 10093392244363 04191091625048
0819 327270214160112098134197255300336343 305240176121072052085155227285336364 10413462309365 04470971655051
0820 347292232177124089102160225277319346 333278211155104066072129204266316354 11143482335363 05160871724062
0821 358316251193140094081120188248294332 344311249190141097078110178245295335 1148345 05460791755078
0822 355333275211157109077089145211264305 334330286228179137105108155221274312 00023551224337 06160751827101
0823 338337296234176128089077108168226271 308326310266219179146129148196249288 00293421304326 06490761902129
0824 314324305258201151111085088126180229 269300310292258222191168163185223260 00563241352310 07240821942162
0825 285300298273230183141109093103136179 221257285294285263238215198195209231 01263021459294 08090932040194
0826 253270278272251219181146119105110131 164201238268286289280263243226216215 02092781645290 09151052238214
0827 222234247256257247226196163133113105 113138176218257288305306291268243220 03362581831308 1100105
0828 203198208227245258261249221182143110 088085108152206258302330334314281243 05442611939335 00481981239084
0829 206177168186218249274288280246195144 098064054083142208270324357356323276 07132882028361 01491681347053
0830 228179142140174223265301322311263198 137081037030074149224292350380363313 08143232109380 02341361439027
0831 257200142107122177238288331353330266 192126062016023088172249318375391352 09033532146392 03131061524011
0901 288226163102080120192257311358373333 257182113046010040121206278346392382 09483752221396 03510801605010
0902 324254190121067070133211274331377376 320242172103041026080166242307367391 10303842255391 04280601643023
0903 356285216150083048077153228289346381 362298227164099052063131210274331374 11113822327380 05040471720048
`.trim().split('\n');

const HIROSHIMA_TIDE_ROWS = new Map<string, string[]>(
  HIROSHIMA_Q8_2027.map((line): [string, string[]] => {
    const fields = line.trim().split(/\s+/);
    const key = fields[0]!;
    return [`2027-${key.slice(0, 2)}-${key.slice(2, 4)}`, fields.slice(1)];
  }),
);

export function classifyMiyajimaTide(heightCm: number): MiyajimaTidePhase {
  if (!Number.isFinite(heightCm)) {
    throw new RangeError('潮位必须是有限数值');
  }
  if (heightCm <= MIYAJIMA_WALK_MAX_CM) return 'walk';
  if (heightCm >= MIYAJIMA_FLOAT_MIN_CM) return 'floating';
  return 'middle';
}

export function getMiyajimaTideSourceUrl(date: string): string {
  parseIsoDate(date);
  const year = date.slice(0, 4);
  const month = date.slice(5, 7);
  const day = date.slice(8, 10);
  return 'https://www.data.jma.go.jp/kaiyou/db/tide/suisan/suisan.php'
    + `?LV=DL&S_HILO=on&S_HOUR=on&de=${day}&ds=${day}`
    + `&me=${month}&ms=${month}&stn=Q8&ye=${year}&ys=${year}`;
}

function parseTideEvents(
  code: string,
  kind: MiyajimaTideEvent['kind'],
): MiyajimaTideEvent[] {
  if (!/^(?:\d{4}(?:\d{3}|-\d{2})){1,4}$/.test(code)) {
    throw new Error('广岛港潮汐极值记录格式错误');
  }

  const events: MiyajimaTideEvent[] = [];
  for (let offset = 0; offset < code.length; offset += 7) {
    const hours = Number(code.slice(offset, offset + 2));
    const minutes = Number(code.slice(offset + 2, offset + 4));
    const heightCm = Number(code.slice(offset + 4, offset + 7));
    if (hours > 23 || minutes > 59) {
      throw new Error('广岛港潮汐极值时刻超出范围');
    }
    const minute = hours * 60 + minutes;
    events.push({
      kind,
      minute,
      time: formatJstTime(minute),
      heightCm,
    });
  }
  return events;
}

export function getMiyajimaTide(date: string): MiyajimaTideDay | null {
  parseIsoDate(date);
  const row = HIROSHIMA_TIDE_ROWS.get(date);
  if (!row) return null;

  const [firstHalf, secondHalf, highs, lows] = row;
  if (!firstHalf || !secondHalf || !highs || !lows) {
    throw new Error(`广岛港 ${date} 潮位记录不完整`);
  }

  const hourlyCode = firstHalf + secondHalf;
  if (!/^(?:\d{3}|-\d{2}){24}$/.test(hourlyCode)) {
    throw new Error(`广岛港 ${date} 逐时潮位记录格式错误`);
  }

  const hourlyCm = Array.from(
    { length: 24 },
    (_, hour) => Number(hourlyCode.slice(hour * 3, hour * 3 + 3)),
  );

  const walkingHours: number[] = [];
  const floatingHours: number[] = [];

  hourlyCm.forEach((height, hour) => {
    const phase = classifyMiyajimaTide(height);
    if (phase === 'walk') walkingHours.push(hour);
    if (phase === 'floating') floatingHours.push(hour);
  });

  const events = [
    ...parseTideEvents(highs, 'high'),
    ...parseTideEvents(lows, 'low'),
  ].sort((a, b) => a.minute - b.minute);

  return {
    date,
    station: 'Q8',
    stationName: '广岛港',
    hourlyCm,
    events,
    walkingHours,
    floatingHours,
    sourceUrl: getMiyajimaTideSourceUrl(date),
  };
}

export function formatTideSampleHours(hours: number[]): string {
  if (hours.length === 0) return '无符合条件的整点';
  const sorted = Array.from(new Set(hours)).sort((a, b) => a - b);
  const output: string[] = [];
  let start = sorted[0]!;
  let end = start;

  const append = () => {
    if (start === end) output.push(`${pad2(start)}:00`);
    else output.push(`${pad2(start)}:00–${pad2(end)}:00`);
  };

  for (let index = 1; index < sorted.length; index += 1) {
    const hour = sorted[index]!;
    if (hour === end + 1) {
      end = hour;
    } else {
      append();
      start = hour;
      end = hour;
    }
  }

  append();
  return output.join('、');
}
