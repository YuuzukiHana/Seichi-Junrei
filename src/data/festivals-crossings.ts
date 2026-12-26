import type { RegionId, Season } from '@/types/travel';

export interface CityCrossingCluster {
  id: string;
  nameZh: string;
  shortName: string;
  region: RegionId;
  workIds: string[];
  poiIds: string[];
  corePoiIds: string[];
  comboTip: string;
  svgCoord: { x: number; y: number };
}

export type FestivalWindowKind =
  | 'annual'
  | 'edition'
  | 'nature'
  | 'transport'
  | 'cuisine';

export interface SeasonalEventWindow {
  id: string;
  nameZh: string;
  shortName: string;
  season: Season;
  dateWindow: string;
  recommendedDayRange: [number, number];
  anchorDay: number;
  occurrenceDays?: number[];
  lockWarning: string;
  region: RegionId;
  linkedPoiIds: string[];
  tags: string[];
  kind: FestivalWindowKind;
  critical: boolean;
  visitTip: string;
  locationNote?: string;
  officialUrl?: string;
}

export const SEASON_DAY_COUNT = 30;

/**
 * 日本当地公历日期，与 src/utils/ics.ts 的 SEASON_ANCHORS 一致。
 * 冬季 D01 为 2027-01-22，D30 为 2027-02-20。
 * 夏季 D01 为 2027-07-18，D30 为 2027-08-16。
 *
 * [日本国立天文台 2027 年历、星期与法定节假日](https://eco.mtk.nao.ac.jp/koyomi/yoko/2027/rekiyou271.html)
 * [香港天文台 2027 年 2 月公历与农历对照](https://www.hko.gov.hk/en/gts/astron2027/files/2027cal02.pdf)
 */
export const SEASON_START_DATES = {
  winter: { year: 2027, month: 1, day: 22 },
  summer: { year: 2027, month: 7, day: 18 },
} as const;

const DAY_MS = 86_400_000;
const WEEKDAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'] as const;

/**
 * 用 UTC 承载日本当地的公历年月日。
 * 全部运算使用 UTC 字段，避免浏览器所在时区改变日期或星期。
 */
function seasonDate(season: Season, day: number): Date {
  const start = SEASON_START_DATES[season];

  return new Date(
    Date.UTC(start.year, start.month - 1, start.day) +
      (day - 1) * DAY_MS,
  );
}

function createSeasonCalendar(season: Season, nameZh: string) {
  const start = SEASON_START_DATES[season];
  const end = seasonDate(season, SEASON_DAY_COUNT);

  return {
    nameZh,
    startMonth: start.month,
    startDate: start.day,
    dateLabel:
      `${start.month} 月 ${start.day} 日 — ` +
      `${end.getUTCMonth() + 1} 月 ${end.getUTCDate()} 日`,
  };
}

export const SEASON_CALENDAR: Record<
  Season,
  { nameZh: string; startMonth: number; startDate: number; dateLabel: string }
> = {
  winter: createSeasonCalendar('winter', '冬季'),
  summer: createSeasonCalendar('summer', '夏季'),
};

export function isSeasonDay(day: number): boolean {
  return Number.isInteger(day) && day >= 1 && day <= SEASON_DAY_COUNT;
}

export function formatSeasonDay(day: number): string {
  return isSeasonDay(day) ? `Day ${String(day).padStart(2, '0')}` : '未选择日期';
}

export function formatSeasonDate(season: Season, day: number): string {
  if (!isSeasonDay(day)) return '';

  const date = seasonDate(season, day);
  return `${date.getUTCMonth() + 1}/${date.getUTCDate()}`;
}

function selectSeasonDays(
  first: number,
  last: number,
  occurrenceDays?: number[],
): number[] {
  const specified = occurrenceDays
    ? new Set(occurrenceDays)
    : undefined;

  const days: number[] = [];

  for (let day = 1; day <= SEASON_DAY_COUNT; day += 1) {
    if (
      day >= first &&
      day <= last &&
      (specified === undefined || specified.has(day))
    ) {
      days.push(day);
    }
  }

  return days;
}

export function getFestivalDays(event: SeasonalEventWindow): number[] {
  const [first, last] = event.recommendedDayRange;

  return selectSeasonDays(first, last, event.occurrenceDays);
}

function formatDayReference(season: Season, day: number): string {
  if (!isSeasonDay(day)) {
    throw new RangeError(`行程日期超出范围：${season} D${day}`);
  }

  const weekday = WEEKDAY_NAMES[seasonDate(season, day).getUTCDay()];

  return `D${String(day).padStart(2, '0')}（${formatSeasonDate(season, day)} 周${weekday}）`;
}

function winterDay(day: number): string {
  return formatDayReference('winter', day);
}

function summerDay(day: number): string {
  return formatDayReference('summer', day);
}

type MonthDay = readonly [month: number, day: number];

type FestivalDates =
  | 'season'
  | { from: MonthDay; to: MonthDay }
  | { on: MonthDay[] };

type FestivalDefinition = Omit<
  SeasonalEventWindow,
  'dateWindow' | 'recommendedDayRange' | 'occurrenceDays'
> & {
  dates: FestivalDates;
  dateLabel: string;
  closedWeekday?: 1 | 2 | 3 | 4 | 5 | 6 | 0;
};

/**
 * 把真实公历日期换算成相对行程日。
 * 允许返回行程外的日期序号，供完整会期和行程区间求交集。
 */
function calendarDayNumber(
  season: Season,
  [month, day]: MonthDay,
): number {
  const { year } = SEASON_START_DATES[season];
  const milliseconds = Date.UTC(year, month - 1, day);
  const date = new Date(milliseconds);

  if (
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day
  ) {
    throw new RangeError(`无效公历日期：${year}-${month}-${day}`);
  }

  return (
    (milliseconds - seasonDate(season, 1).getTime()) / DAY_MS + 1
  );
}

function formatMonthDay([month, day]: MonthDay): string {
  return `${month}/${day}`;
}

function formatDateRange(
  season: Season,
  first: number,
  last: number,
): string {
  if (first === last) return formatSeasonDate(season, first);

  return `${formatSeasonDate(season, first)}–${formatSeasonDate(season, last)}`;
}

/**
 * 日期定义采用公历月日。日历格、推荐区间和显示文案从同一份定义生成。
 *
 * season 表示整段行程均处于该季节窗口。
 * from、to 表示首尾均含的连续日期。
 * on 表示只在指定日期举行的场次。
 * closedWeekday 使用 getUTCDay() 的星期编号。
 *
 * 超出行程的会期保留完整日期说明，日历只显示 D01 至 D30。
 * anchorDay 是适合访问该活动的行程日。原路线与会期错开时，
 * 由 lockWarning 和 visitTip 明确说明实际所在城市及改期条件。
 */
function createFestival({
  dates,
  dateLabel,
  closedWeekday,
  ...event
}: FestivalDefinition): SeasonalEventWindow {
  const { id, season, anchorDay } = event;
  const { year } = SEASON_START_DATES[season];

  let first = 1;
  let last: number = SEASON_DAY_COUNT;
  let specified: number[] | undefined;
  let fullPeriod = '';

  if (dates !== 'season') {
    if ('on' in dates) {
      specified = dates.on.map((date) =>
        calendarDayNumber(season, date),
      );
    } else {
      first = calendarDayNumber(season, dates.from);
      last = calendarDayNumber(season, dates.to);

      if (first > last) {
        throw new RangeError(`活动起止日期倒置：${id}`);
      }

      if (first < 1 || last > SEASON_DAY_COUNT) {
        fullPeriod =
          `${formatMonthDay(dates.from)}–${formatMonthDay(dates.to)}` +
          ' · 行程内 ';
      }
    }
  }

  const days = selectSeasonDays(first, last, specified).filter(
    (day) =>
      closedWeekday === undefined ||
      seasonDate(season, day).getUTCDay() !== closedWeekday,
  );

  const firstAvailable = days[0];
  const lastAvailable = days[days.length - 1];

  if (
    firstAvailable === undefined ||
    lastAvailable === undefined ||
    !isSeasonDay(anchorDay) ||
    !days.includes(anchorDay)
  ) {
    throw new RangeError(`活动锚点不在有效会期内：${id} D${anchorDay}`);
  }

  const visibleDates =
    specified !== undefined
      ? days.map((day) => formatSeasonDate(season, day)).join('、')
      : formatDateRange(season, firstAvailable, lastAvailable);

  const closedLabel =
    closedWeekday === undefined
      ? ''
      : `（常规周${WEEKDAY_NAMES[closedWeekday]}除外）`;

  const result: SeasonalEventWindow = {
    ...event,
    dateWindow: `${year} ${dateLabel} · ${fullPeriod}${visibleDates}${closedLabel}`,
    recommendedDayRange: [firstAvailable, lastAvailable],
  };

  if (specified !== undefined || closedWeekday !== undefined) {
    result.occurrenceDays = days;
  }

  return result;
}

/**
 * 星图坐标使用 440 × 440 的独立画布。
 * poiIds 收录集群内的巡礼点、交通节点及沿途补给。
 * corePoiIds 按适合当日游览的顺序排列，跨日支线留给单点选择。
 */
export const CITY_CROSSINGS: CityCrossingCluster[] = [
  {
    id: 'tokyo',
    nameZh: '东京 · 下北泽、涩谷、新宿、池袋与立川',
    shortName: '东京',
    region: 'kanto',
    workIds: [
      'mygo',
      'bocchi-the-rock',
      'yagakimi',
      'kimi-no-na-wa',
      'cho-kaguyahime',
      'hibimeshi',
      'sasakoi',
      'kase-san',
      'tenki-no-ko',
      'horimiya',
      'lycoris-recoil',
      'byousoku-5cm',
      'shigatsu',
      'saekano',
      'kotonoha-no-niwa',
      'citrus',
      'machikado-mazoku',
      'mimi-wo-sumaseba',
      'shirobako',
      'ave-mujica',
      'toradora',
      'yorukura',
      'revue-starlight',
      'white-album-2',
      'umineko',
      'project-sekai',
    ],
    poiIds: [
      'poi-kanto-shimokitazawa-station',
      'poi-kanto-shimokitazawa-shelter',
      'poi-kanto-shirohige-cream-puff',
      'poi-kanto-shimokita-trois-chambres',
      'poi-kanto-shibuya-scramble',
      'poi-kanto-shibuya-109',
      'poi-kanto-shibuya-center-gai',
      'poi-kanto-shibuya-nishimura',
      'poi-kanto-miyashita-park',
      'poi-kanto-harajuku-takeshita',
      'poi-kanto-omotesando-hills',
      'poi-kanto-sangubashi-crossing',
      'poi-kanto-shinjuku-gyoen-azumaya',
      'poi-kanto-yotsuya-station',
      'poi-kanto-suga-stairs',
      'poi-kanto-national-art-center',
      'poi-kanto-mygo-takadanobaba',
      'poi-kanto-mygo-ring',
      'poi-kanto-ikebukuro-sunshine',
      'poi-kanto-nozokizaka',
      'poi-kanto-mygo-myogadani',
      'poi-kanto-asukayama-park',
      'poi-kanto-tabata-south',
      'poi-kanto-kyu-furukawa-gardens',
      'poi-kanto-toradora-kitaakabane',
      'poi-kanto-oizumigakuen',
      'poi-kanto-hikarigaoka-park',
      'poi-kanto-horimiya-nishiogikubo',
      'poi-kanto-kichijoji-nakamichi',
      'poi-kanto-musashisakai-skip',
      'poi-kanto-jindai-botanical',
      'poi-kanto-tachikawa-north',
      'poi-kanto-seiseki-sakuragaoka',
      'poi-kanto-irohazaka',
      'poi-kanto-takao-kiyotaki',
      'poi-kanto-yagakimi-toyosu',
      'poi-kanto-yagakimi-aqua-park',
      'poi-kanto-odaiba-seaside',
      'poi-kanto-shiba-park',
      'poi-kanto-tokyo-tower',
      'poi-kanto-asakusa-kaminarimon',
      'poi-kanto-sumida-aquarium',
      'poi-kanto-kinshi-park',
      'poi-kanto-kasai-ferris-wheel',
    ],
    corePoiIds: [
      'poi-kanto-shimokitazawa-station',
      'poi-kanto-shimokitazawa-shelter',
      'poi-kanto-shibuya-scramble',
      'poi-kanto-shibuya-nishimura',
    ],
    comboTip:
      '从下北泽东口步行到 SHELTER，在公共道路上看外观，再乘井之头线直达涩谷。十字路口、西村水果店和宫下公园可以顺着走。池袋与新宿另排一天，立川和多摩单独走西线。',
    svgCoord: { x: 360, y: 232 },
  },
  {
    id: 'chichibu',
    nameZh: '秩父 · 横濑、旧桥与奥秩父',
    shortName: '秩父',
    region: 'kanto',
    workIds: ['kamiina-botan', 'kokosake', 'anohana', 'sora-no-aosa'],
    poiIds: [
      'poi-kanto-yokoze-station',
      'poi-kanto-yokoze-daijiji',
      'poi-kanto-hitsujiyama-park',
      'poi-kanto-chichibu-station-buko',
      'poi-kanto-chichibu-shrine',
      'poi-kanto-chichibu-asahiya',
      'poi-kanto-chichibu-mahollo',
      'poi-kanto-jorinji',
      'poi-kanto-old-chichibu-bridge',
      'poi-kanto-chichibu-harp-bridge',
      'poi-kanto-mitsumine-shrine',
    ],
    corePoiIds: [
      'poi-kanto-hitsujiyama-park',
      'poi-kanto-chichibu-shrine',
      'poi-kanto-jorinji',
      'poi-kanto-old-chichibu-bridge',
    ],
    comboTip:
      '西武秩父站出发，先到羊山公园，再沿番场通北上，经秩父神社、定林寺到旧秩父桥。旧桥回程可利用大野原站。三峯神社和冰柱需要山线巴士，留一个完整白天。',
    svgCoord: { x: 232, y: 178 },
  },
  {
    id: 'shonan',
    nameZh: '镰仓 · 七里滨与江之岛',
    shortName: '镰仓',
    region: 'kanto',
    workIds: [
      'bocchi-the-rock',
      'kase-san',
      'sankarea',
      'akebi-sailor',
      'aobuta',
    ],
    poiIds: [
      'poi-kanto-kamakura-hasedera',
      'poi-kanto-shichirigahama',
      'poi-kanto-kamakurakokomae',
      'poi-kanto-enoshima-benten-bridge',
      'poi-kanto-enoshima-sea-candle',
    ],
    corePoiIds: [
      'poi-kanto-kamakura-hasedera',
      'poi-kanto-shichirigahama',
      'poi-kanto-enoshima-benten-bridge',
      'poi-kanto-enoshima-sea-candle',
    ],
    comboTip:
      '上午先看长谷寺，乘江之电向西到七里滨，下午在江之岛站下车，步行过弁天桥，日落前抵达展望灯台。海岸大浪警报期间改乘电车，平交道拍摄始终留在人行区域。',
    svgCoord: { x: 331, y: 339 },
  },
  {
    id: 'yokohama',
    nameZh: '横滨 · 川崎音乐街区与港未来',
    shortName: '横滨',
    region: 'kanto',
    workIds: ['girls-band-cry', 'sasakoi', 'ave-mujica'],
    poiIds: [
      'poi-kanto-kawasaki-east',
      'poi-kanto-kawasaki-cittadella',
      'poi-kanto-yokohama-k-arena',
      'poi-kanto-yokohama-cosmo-clock',
      'poi-kanto-yamate-berrick-hall',
    ],
    corePoiIds: [
      'poi-kanto-kawasaki-east',
      'poi-kanto-kawasaki-cittadella',
      'poi-kanto-yokohama-k-arena',
      'poi-kanto-yokohama-cosmo-clock',
    ],
    comboTip:
      '从川崎站东口走到 La Cittadella，再乘 JR 南下横滨。傍晚沿港未来步道看 K Arena 外观和 Cosmo Clock 21。山手洋馆需赶白天开放时间，想进馆就调到上午。',
    svgCoord: { x: 244, y: 275 },
  },
  {
    id: 'kyoto',
    nameZh: '京都 · 宇治川、出町柳与鸭川',
    shortName: '京都',
    region: 'kansai',
    workIds: [
      'liz-bluebird',
      'tamako-market',
      'tatami-galaxy',
      'k-on',
      'hibike-euphonium',
      'kimisui',
      'mikkakan-no-koufuku',
      'kimi-no-hanashi',
    ],
    poiIds: [
      'poi-kansai-uji-keihan',
      'poi-kansai-uji-bridge',
      'poi-kansai-uji-asagiri',
      'poi-kansai-uji-jinja',
      'poi-kansai-uji-ujigami',
      'poi-kansai-uji-daikichiyama',
      'poi-kansai-uji-kumiko-bench',
      'poi-kansai-uji-byodoin',
      'poi-kansai-uji-omotesando',
      'poi-kansai-uji-liz-sakura',
      'poi-kansai-uji-nakamura',
      'poi-kansai-uji-itohkyuemon',
      'poi-kansai-kyoto-fushimi-deai',
      'poi-kansai-kyoto-demachi',
      'poi-kansai-kyoto-kamogawa-delta',
      'poi-kansai-kyoto-shimogamo',
      'poi-kansai-kyoto-tadasu',
      'poi-kansai-kyoto-shugakuin',
      'poi-kansai-kyoto-shirakawa',
      'poi-kansai-kyoto-sanjo',
      'poi-kansai-kyoto-philosopher',
      'poi-kansai-kyoto-kamogawa-yuka',
      'poi-kansai-kyoto-kibune-kawadoko',
      'poi-kansai-kyoto-sanzenin',
      'poi-kansai-kyoto-togetsukyo',
      'poi-kansai-kyoto-bamboo',
      'poi-kansai-kyoto-hanaikada',
      'poi-kansai-kyoto-ohara-sanso',
    ],
    corePoiIds: [
      'poi-kansai-uji-keihan',
      'poi-kansai-uji-asagiri',
      'poi-kansai-uji-kumiko-bench',
      'poi-kansai-uji-byodoin',
      'poi-kansai-uji-omotesando',
    ],
    comboTip:
      '京阪宇治站下车，沿东岸走到朝雾桥，过桥看久美子长椅，再进平等院和茶铺街。返回京都可在中书岛换车。出町柳、修学院适合另一天，大原、贵船与岚山分别预留往返时间。',
    svgCoord: { x: 65, y: 247 },
  },
  {
    id: 'gifu',
    nameZh: '岐阜 · 大垣、樽见与飞驒高山',
    shortName: '岐阜',
    region: 'chubu',
    workIds: [
      'adachi-shimamura',
      'kimi-no-na-wa',
      'koe-no-katachi',
      'shoshimin',
      'hyouka',
      'higurashi',
    ],
    poiIds: [
      'poi-chubu-gifu-station',
      'poi-chubu-gifu-nagaragawa',
      'poi-chubu-gifu-chusetsubashi',
      'poi-chubu-gifu-kawaramachi',
      'poi-chubu-gifu-park',
      'poi-chubu-gifu-andlady',
      'poi-chubu-gifu-attacher',
      'poi-chubu-gifu-tamaiya',
      'poi-chubu-ogaki-station',
      'poi-chubu-ogaki-park',
      'poi-chubu-ogaki-midoribashi',
      'poi-chubu-ogaki-shiki',
      'poi-chubu-tarumi-station',
      'poi-chubu-motosu-usuzumi',
      'poi-chubu-gero-yunoshimakan',
      'poi-chubu-takayama-kajibashi',
      'poi-chubu-takayama-hie',
      'poi-chubu-takayama-miyagawa',
      'poi-chubu-takayama-bagpipe',
      'poi-chubu-hida-furukawa',
      'poi-chubu-hida-library',
      'poi-chubu-hida-ketawakamiya',
      'poi-chubu-shirakawago-ogimachi',
      'poi-chubu-shirakawago-shiroyama',
    ],
    corePoiIds: [
      'poi-chubu-gifu-station',
      'poi-chubu-gifu-kawaramachi',
      'poi-chubu-gifu-tamaiya',
      'poi-chubu-gifu-nagaragawa',
    ],
    comboTip:
      '岐阜站北口乘巴士到川原町，先买玉井屋和菓子，再走长良桥看河堤。大垣的水门川可以另接半天。樽见铁道从大垣发车，高山、飞驒古川与白川乡宜安排过夜支线。',
    svgCoord: { x: 139, y: 166 },
  },
  {
    id: 'kanazawa',
    nameZh: '金泽 · 鼓门、兼六园与汤涌温泉',
    shortName: '金泽',
    region: 'chubu',
    workIds: ['hasunosora', 'hanasaku-iroha'],
    poiIds: [
      'poi-chubu-kanazawa-tsuzumimon',
      'poi-chubu-kanazawa-kenrokuen',
      'poi-chubu-kanazawa-higashi',
      'poi-chubu-kanazawa-yuwaku',
    ],
    corePoiIds: [
      'poi-chubu-kanazawa-tsuzumimon',
      'poi-chubu-kanazawa-kenrokuen',
      'poi-chubu-kanazawa-higashi',
    ],
    comboTip:
      '金泽站鼓门集合，乘巴士前往兼六园，下午散步到东茶屋街。汤涌温泉要先看返程巴士和白鹭之汤休馆日，想慢慢泡汤可单独留半天。',
    svgCoord: { x: 84, y: 84 },
  },
  {
    id: 'matsuyama',
    nameZh: '爱媛松山 · 梅津寺与道后温泉',
    shortName: '松山',
    region: 'chugoku-shikoku',
    workIds: ['wata-tabe', 'spirited-away'],
    poiIds: [
      'poi-cs-matsuyama-baishinji',
      'poi-cs-matsuyama-baishinji-coast',
      'poi-cs-matsuyama-dogo-station',
      'poi-cs-matsuyama-dogo-honkan',
      'poi-cs-matsuyama-dogo-miyu',
      'poi-cs-matsuyama-castle',
      'poi-cs-iyo-goshikihime',
      'poi-cs-iyo-futami',
      'poi-cs-iyo-shimonada',
    ],
    corePoiIds: [
      'poi-cs-matsuyama-baishinji',
      'poi-cs-matsuyama-baishinji-coast',
      'poi-cs-matsuyama-dogo-station',
      'poi-cs-matsuyama-dogo-honkan',
    ],
    comboTip:
      '先乘伊予铁道高滨线看梅津寺站与海堤，回松山市站换路面电车去道后。道后本馆可以顺看汤屋建筑意象。伊予市、双海和下滩属于另一方向，适合另排夕照铁路日。',
    svgCoord: { x: 202, y: 377 },
  },
  {
    id: 'takamatsu',
    nameZh: '冈山至高松 · 濑户内海离岛入口',
    shortName: '高松',
    region: 'chugoku-shikoku',
    workIds: ['sasakoi', 'kase-san', 'summer-pockets'],
    poiIds: [
      'poi-cs-okayama-station',
      'poi-cs-takamatsu-station',
      'poi-cs-megijima-beach',
      'poi-cs-ogijima-toyotamahime',
      'poi-cs-ogijima-lighthouse',
      'poi-cs-naoshima-miyanoura',
      'poi-cs-naoshima-yellow-pumpkin',
      'poi-cs-shodoshima-angel-road',
      'poi-cs-shodoshima-olive-park',
    ],
    corePoiIds: [
      'poi-cs-okayama-station',
      'poi-cs-takamatsu-station',
      'poi-cs-megijima-beach',
    ],
    comboTip:
      '冈山站交汇《恋语轻唱》和《牵牛花与加濑同学》，乘 Marine Liner 跨海到高松。夏季早到可接女木岛，冬季核心路线止于高松。男木岛、直岛与小豆岛分别核对各自航线，一天选一个主要岛屿。',
    svgCoord: { x: 143, y: 307 },
  },
  {
    id: 'nagasaki',
    nameZh: '长崎 · 东山手、南山手与稻佐山',
    shortName: '长崎',
    region: 'kyushu',
    workIds: ['kimi-no-iro', 'iroduku'],
    poiIds: [
      'poi-kyushu-nagasaki-higashiyamate',
      'poi-kyushu-nagasaki-oura',
      'poi-kyushu-nagasaki-kinenzaka',
      'poi-kyushu-nagasaki-glover',
      'poi-kyushu-nagasaki-dondon-zaka',
      'poi-kyushu-nagasaki-izumo-park',
      'poi-kyushu-nagasaki-megane-bridge',
      'poi-kyushu-nagasaki-akasako-tram',
      'poi-kyushu-nagasaki-inasa',
      'poi-kyushu-nagasaki-fukusaya',
      'poi-kyushu-nagasaki-tsuruchan',
    ],
    corePoiIds: [
      'poi-kyushu-nagasaki-higashiyamate',
      'poi-kyushu-nagasaki-oura',
      'poi-kyushu-nagasaki-kinenzaka',
      'poi-kyushu-nagasaki-glover',
    ],
    comboTip:
      '东山手洋馆出发，沿荷兰坂方向前往大浦天主堂，再上祈念坂与哥拉巴园。把稻佐山留给能见度好的傍晚。赤迫电车站在市区北端，适合另接一趟路面电车巡礼。',
    svgCoord: { x: 70, y: 359 },
  },
  {
    id: 'aomori',
    nameZh: '青森 · 弘前、五所川原与津轻海峡',
    shortName: '青森',
    region: 'tohoku',
    workIds: [
      'suzuran',
      'flying-witch',
      'kumo-no-mukou',
      'dazai-shayokan',
    ],
    poiIds: [
      'poi-tohoku-aomori-a-factory',
      'poi-tohoku-aomori-hakkodamaru',
      'poi-tohoku-aomori-ferry',
      'poi-tohoku-hirosaki-park',
      'poi-tohoku-hirosaki-taisho-roman',
      'poi-tohoku-tsugaru-stove-train',
      'poi-tohoku-kanagi-shayokan',
      'poi-tohoku-kanita-station',
      'poi-tohoku-tappizaki',
      'poi-tohoku-senjojiki-coast',
      'poi-tohoku-juniko-aoike',
    ],
    corePoiIds: [
      'poi-tohoku-aomori-a-factory',
      'poi-tohoku-aomori-hakkodamaru',
      'poi-tohoku-aomori-ferry',
    ],
    comboTip:
      '青森站前先吃苹果甜点，再看八甲田丸。搭乘青函渡轮要另行前往实际客运码头，预留报到时间。弘前与五所川原分别留出半天以上，冬季暖炉列车优先锁定指定班次。',
    svgCoord: { x: 328, y: 134 },
  },
  {
    id: 'hakodate',
    nameZh: '函馆 · 朝市、元町与函馆山',
    shortName: '函馆',
    region: 'hokkaido',
    workIds: ['suzuran', 'white-album-2'],
    poiIds: [
      'poi-hokkaido-hakodate-morning-market',
      'poi-hokkaido-hakodate-kanemori',
      'poi-hokkaido-hakodate-motomachi',
      'poi-hokkaido-hakodate-mt',
    ],
    corePoiIds: [
      'poi-hokkaido-hakodate-morning-market',
      'poi-hokkaido-hakodate-kanemori',
      'poi-hokkaido-hakodate-motomachi',
      'poi-hokkaido-hakodate-mt',
    ],
    comboTip:
      '函馆朝市吃早餐，沿港口走向金森红砖仓库，再登元町坡道。日落前抵达函馆山缆车站，保留排队时间。冬季山路封闭期间，出发前先确认缆车运行情况。',
    svgCoord: { x: 232, y: 73 },
  },
];

/**
 * 道央、道北在地点索引中只关联《铃兰》，单独显示为北行支线。
 * 《白色相簿2》的北海道交汇点位于函馆。
 */
export const SUZURAN_NORTH_BRANCH: CityCrossingCluster = {
  id: 'sapporo',
  nameZh: '札幌 · 小樽、支笏湖与宗谷岬',
  shortName: '札幌',
  region: 'hokkaido',
  workIds: ['suzuran'],
  poiIds: [
    'poi-hokkaido-sapporo-odori',
    'poi-hokkaido-sapporo-noria',
    'poi-hokkaido-sapporo-parfaiteria-pal',
    'poi-hokkaido-sapporo-garaku',
    'poi-hokkaido-sapporo-moiwa',
    'poi-hokkaido-jozankei-mori-no-uta',
    'poi-hokkaido-otaru-canal',
    'poi-hokkaido-otaru-kitaichi',
    'poi-hokkaido-otaru-letao',
    'poi-hokkaido-otaru-rokkatei',
    'poi-hokkaido-shikotsu',
    'poi-hokkaido-shikotsu-mizu-no-uta',
    'poi-hokkaido-tarumae',
    'poi-hokkaido-noboribetsu-jigokudani',
    'poi-hokkaido-wakkanai-ferry',
    'poi-hokkaido-soya-cape',
  ],
  corePoiIds: [
    'poi-hokkaido-sapporo-odori',
    'poi-hokkaido-sapporo-noria',
    'poi-hokkaido-sapporo-parfaiteria-pal',
  ],
  comboTip:
    '大通公园一路向南走到薄野，乘 nORIA 后以深夜芭菲收尾。小樽与支笏湖分别安排一天。宗谷岬需要先抵达稚内并确认巴士，给北行终章留出独立住宿和天气缓冲。',
  svgCoord: { x: 352, y: 53 },
};

/**
 * 2027 年双季活动日历。
 *
 * edition 使用主办方已经公布的当届日期。
 * annual 使用主办方公布的常年行事日期，具体节目依当届公告。
 * nature、transport、cuisine 分别表示自然观赏、交通和餐饮候选窗口。
 *
 * 推荐锚点仅决定活动卡片默认定位，不改变原有 DayPlan。
 * 同日跨地区的活动属于不同改线选择，不能据此推断原路线已抵达会场。
 */
export const SEASONAL_FESTIVALS: SeasonalEventWindow[] = [
  // [白川乡观光协会第41届特别点灯公告](https://shirakawa-go.gr.jp/events/441/)
  createFestival({
    id: 'winter-shirakawago-lightup',
    nameZh: '白川乡 · 合掌村冬季特别点灯',
    shortName: '白川乡指定点灯',
    season: 'winter',
    dates: {
      on: [
        [1, 11],
        [1, 17],
        [1, 24],
        [1, 31],
      ],
    },
    dateLabel: '第41届 · 行程内仅两晚',
    anchorDay: 3,
    region: 'chubu',
    linkedPoiIds: [
      'poi-chubu-shirakawago-ogimachi',
      'poi-chubu-shirakawago-shiroyama',
    ],
    tags: ['雪景', '指定夜', '完全预约制', '世界遗产', '行程错位'],
    kind: 'edition',
    critical: true,
    lockWarning:
      `错位红灯｜2027 年只举办 1/11、1/17、1/24、1/31 四场。` +
      `行程内只有 ${winterDay(3)} 和 ${winterDay(10)}，原路线分别在秩父和直岛。` +
      `原定 ${winterDay(18)} 抵达白川乡时，特别点灯已经结束 8 天。`,
    visitTip:
      `两场点灯时间均为 17:30–19:30。想看点灯，需把飞驒段提前至 ${winterDay(3)} 或 ${winterDay(10)}，` +
      '先取得指定住宿、预约车辆或旅行巴士的参加资格，再调整前后住宿。保留原路线则安排白天雪村摄影。',
    locationNote:
      '荻町集落是主要会场。展望台另需指定套票，不能单独购买展望台入场券。日间游客不能凭普通入村资格留下观看。',
    officialUrl: 'https://shirakawa-go.gr.jp/events/441/',
  }),

  // [秩父市三十槌冰柱 2027 年开放及亮灯安排](https://navi.city.chichibu.lg.jp/p_flower/1403/)
  createFestival({
    id: 'winter-chichibu-misotsuchi',
    nameZh: '奥秩父 · 三十槌冰柱与荒川冰壁',
    shortName: '奥秩父冰柱',
    season: 'winter',
    dates: { from: [1, 8], to: [2, 23] },
    dateLabel: '公布开放期',
    anchorDay: 3,
    region: 'kanto',
    linkedPoiIds: [
      'poi-kanto-chichibu-station-buko',
      'poi-kanto-mitsumine-shrine',
    ],
    tags: ['天然冰柱', '寒潮', '山线巴士', '指定亮灯'],
    kind: 'nature',
    critical: true,
    lockWarning:
      `${winterDay(3)} 正在秩父，处于冰柱开放和夜间照明期。天然冰壁受升温、降雨和结冰程度影响，` +
      '会场可能提前结束开放。冰柱会场与三峯神社需要分别核对巴士停靠站。',
    visitTip:
      '白天开放时间为 8:30–17:00。2027 年亮灯计划为 1/9–2/23，工作日 17:00–19:00，周末及节假日 17:00–20:00。' +
      `原定 ${winterDay(3)} 是周日，若看亮灯应先落实晚间返程，避免与旧桥夕照及山线末班车冲突。`,
    locationNote:
      '会场位于秩父市大滝三十槌的荒川河床。所列地点用于定位市区出发点与奥秩父沿线，冰柱入口位于当地露营场一带。',
    officialUrl: 'https://navi.city.chichibu.lg.jp/p_flower/1403/',
  }),

  // [三千院冬季参拜时间](https://www.sanzenin.or.jp/guide/info)
  createFestival({
    id: 'winter-ohara-sanzenin',
    nameZh: '京都大原 · 三千院雪庭与山里私汤',
    shortName: '大原三千院雪庭',
    season: 'winter',
    dates: 'season',
    dateLabel: '冬季雪庭候选期',
    anchorDay: 14,
    region: 'kansai',
    linkedPoiIds: [
      'poi-kansai-kyoto-sanzenin',
      'poi-kansai-kyoto-ohara-sanso',
    ],
    tags: ['雪庭', '苔庭', '京都', '私汤'],
    kind: 'nature',
    critical: false,
    lockWarning:
      `${winterDay(14)} 的大原行程处于冬季参拜期。京都市区与大原的积雪情况可能不同，` +
      '降雪后若阳光较强，苔庭上的薄雪可能在午后融化。山路结冰也会影响巴士。',
    visitTip:
      '三千院 12 月至 2 月通常开放 9:00–16:30。前一晚核对大原降雪与巴士运行情况，尽量在开门后参拜。' +
      '当晚已有岚山私汤安排，另订大原温泉前应核对跨城交通和入住时间。',
    officialUrl: 'https://www.sanzenin.or.jp/guide/info',
  }),

  // [千岁市第49届支笏湖冰涛祭公告](https://www.welcome-to-chitose.jp/archives/16708.html)
  createFestival({
    id: 'winter-shikotsu-ice',
    nameZh: '千岁 · 支笏湖冰涛祭',
    shortName: '支笏湖冰涛祭',
    season: 'winter',
    dates: { from: [1, 30], to: [2, 23] },
    dateLabel: '第49届正式会期',
    anchorDay: 24,
    region: 'hokkaido',
    linkedPoiIds: [
      'poi-hokkaido-shikotsu',
      'poi-hokkaido-shikotsu-mizu-no-uta',
    ],
    tags: ['冰雕', '蓝冰', '冬季灯光', '湖畔温泉'],
    kind: 'edition',
    critical: true,
    lockWarning:
      `正式会期从 ${winterDay(9)} 开始，延续至行程结束后的 2/23。` +
      `原定 ${winterDay(24)} 正逢周日，可以观看冰涛祭。周末及节假日采用较高票价，接驳和湖畔住宿需提前安排。`,
    visitTip:
      `会场开放 10:00–20:00，亮灯 16:30–20:00。${winterDay(24)} 从登别出发应为转车和积雪路况留足时间。` +
      '先看日光下的蓝冰，再看夜间照明。中学生及以上平日门票 1,000 日元，周末及节假日 3,000 日元。预约接驳车须另核班次。',
    locationNote:
      '会场位于千岁市支笏湖温泉。原路线在札幌雪祭闭幕后抵达道央，冰涛祭仍处于正式会期。',
    officialUrl: 'https://www.welcome-to-chitose.jp/archives/16708.html',
  }),

  // [第77届札幌雪祭正式公告](https://www.snowfes.com/news/948.html)
  // [大通会场及西二丁目延展安排](https://www.snowfes.com/sites/odori/)
  createFestival({
    id: 'winter-sapporo-snow',
    nameZh: '札幌雪祭 · 大通雪雕与薄野冰像',
    shortName: '札幌雪祭',
    season: 'winter',
    dates: { from: [2, 4], to: [2, 11] },
    dateLabel: '第77届正式会期',
    anchorDay: 20,
    region: 'hokkaido',
    linkedPoiIds: [
      'poi-hokkaido-sapporo-odori',
      'poi-hokkaido-sapporo-noria',
    ],
    tags: ['雪祭', '巨型雪雕', '薄野', '夜景', '行程错位'],
    kind: 'edition',
    critical: true,
    lockWarning:
      `错位红灯｜札幌雪祭正式会期为 ${winterDay(14)} 至 ${winterDay(21)}。` +
      `原路线 ${winterDay(25)} 才抵达札幌，已经闭幕 4 天。大通雪雕和薄野冰像会进入拆除阶段，` +
      '现场可能只剩残雪、围挡和施工区域，不能把 2/15 计入雪祭正期。',
    visitTip:
      `想看雪祭，必须将北海道段至少提前 4 天，最迟在 ${winterDay(21)} 抵达札幌。` +
      `可改为 ${winterDay(20)} 看札幌雪祭、${winterDay(21)} 看小樽烛光，同时重排花卷、弘前和青函渡轮。` +
      `保留原路线时，${winterDay(25)} 已错过雪祭，可参观大通西二丁目延展的札幌国际艺术祭，` +
      `并保留 ${winterDay(24)} 的支笏湖冰涛祭。只在开放区域看残雪。`,
    locationNote:
      '雪祭设大通、薄野和 TSUDOME 三个会场。大通西二丁目的艺术展延续至 2/21，其展期独立于雪祭。nORIA 是薄野附近的夜景延伸点。',
    officialUrl: 'https://www.snowfes.com/news/948.html',
  }),

  // [札幌国际艺术祭 2027 大通西二丁目展览时间](https://siaf.jp/2027/venue/sapporo-snow-festival/)
  createFestival({
    id: 'winter-siaf-odori',
    nameZh: '札幌国际艺术祭 · 大通西二丁目雪地艺术展',
    shortName: '大通雪地艺术展',
    season: 'winter',
    dates: { from: [2, 4], to: [2, 21] },
    dateLabel: 'SIAF 2027 大通展期',
    anchorDay: 25,
    region: 'hokkaido',
    linkedPoiIds: [
      'poi-hokkaido-sapporo-odori',
      'poi-hokkaido-sapporo-noria',
    ],
    tags: ['札幌国际艺术祭', '公共艺术', '雪地装置', '大通公园'],
    kind: 'edition',
    critical: false,
    lockWarning:
      `${winterDay(25)} 仍处于大通西二丁目艺术展展期。札幌雪祭已于 ${winterDay(21)} 闭幕，` +
      '艺术展延长开放仅适用于该街区，不能据此推定其他雪祭场地仍保留雪雕。',
    visitTip:
      '大通西二丁目展区会期内每天开放 10:00–22:00，可观看《IWAGUMI Air Scape》装置。' +
      `原定 ${winterDay(25)} 是周一，该展区会期内无休，参观后可继续前往薄野和藻岩山。`,
    locationNote:
      '展览位于大通公园西二丁目。札幌国际艺术祭全市展期与各个展区的开放日期分别管理。',
    officialUrl: 'https://siaf.jp/2027/venue/sapporo-snow-festival/',
  }),

  // [极光号船公司冬季航期与时刻表](https://www.ms-aurora.com/abashiri/prices/)
  // [船公司流冰观赏概率及停航说明](https://www.ms-aurora.com/abashiri/faq/)
  createFestival({
    id: 'winter-abashiri-drift-ice',
    nameZh: '网走 · 流冰观光破冰船极光号',
    shortName: '网走流冰破冰船',
    season: 'winter',
    dates: { from: [2, 11], to: [2, 20] },
    dateLabel: '2 月中旬观冰优先期',
    anchorDay: 27,
    region: 'hokkaido',
    linkedPoiIds: ['poi-hokkaido-abashiri-aurora'],
    tags: ['鄂霍次克海', '流冰', '船票', '天气缓冲'],
    kind: 'nature',
    critical: true,
    lockWarning:
      `${winterDay(27)} 在网走，处于船公司所列往年观冰概率较高的时段。` +
      '极光号常规冬季航期为 1/20–3/31，流冰通常在 2 月中旬至 3 月上旬较容易遇见。' +
      '正常出航也可能没有流冰，风浪过大还会停航。',
    visitTip:
      '2 月大型极光号常规班次为 9:30、11:00、12:30、14:00 和 15:30，另有不定期班次。' +
      `优先预约 ${winterDay(27)} 能赶到的较早班次，至少提前 20 分钟办完手续。` +
      `若要增加一次机会，需重新安排 ${winterDay(28)} 前往稚内的交通。`,
    locationNote:
      '乘船地点在网走港道之驿流冰街道网走一带。出航线路会随当天冰带位置和海况改变。',
    officialUrl: 'https://www.ms-aurora.com/abashiri/prices/',
  }),

  // [弘前市观光协会第51届弘前城雪灯笼祭公告](https://www.hirosaki-kanko.or.jp/edit.html?id=cat02_winter_yuki)
  createFestival({
    id: 'winter-hirosaki-snow-lantern',
    nameZh: '弘前城 · 雪灯笼祭',
    shortName: '弘前城雪灯笼',
    season: 'winter',
    dates: { from: [2, 10], to: [2, 14] },
    dateLabel: '第51届正式会期',
    anchorDay: 21,
    region: 'tohoku',
    linkedPoiIds: [
      'poi-tohoku-hirosaki-park',
      'poi-tohoku-hirosaki-taisho-roman',
    ],
    tags: ['雪灯笼', '城郭', '苹果派', '夜间散步'],
    kind: 'edition',
    critical: true,
    lockWarning:
      `会期为 ${winterDay(20)} 至 ${winterDay(24)}。原定 ${winterDay(21)} 在弘前，` +
      '当天是日本建国纪念日。白天若去五所川原和金木乘暖炉列车，必须给返回弘前及入夜观灯留出时间。',
    visitTip:
      '会场通常 10:00–21:00 开放，2/14 最终日提前至 20:00 结束。' +
      `建议 ${winterDay(21)} 上午乘较早的暖炉列车，傍晚返回弘前公园，从追手门方向进入，` +
      '沿雪灯笼和莲池附近的小雪屋散步。天守内部开放另按公园规定执行。',
    locationNote:
      '主要会场位于弘前公园，四之丸为大型雪像区域。藤田纪念庭园附近的喫茶室适合白天停留。',
    officialUrl: 'https://www.hirosaki-kanko.or.jp/edit.html?id=cat02_winter_yuki',
  }),

  // [长崎市 2027 年灯会正式日程及巡游安排](https://www.at-nagasaki.jp/lantern-festival)
  // [2027 年长崎灯会官方宣传册](https://www.at-nagasaki.jp/downloads/media/23007)
  createFestival({
    id: 'winter-nagasaki-lantern',
    nameZh: '长崎灯会 · 中岛川与新地中华街',
    shortName: '长崎灯会',
    season: 'winter',
    dates: { from: [2, 5], to: [2, 21] },
    dateLabel: '长崎灯会正式会期',
    anchorDay: 16,
    region: 'kyushu',
    linkedPoiIds: [
      'poi-kyushu-nagasaki-megane-bridge',
      'poi-kyushu-nagasaki-fukusaya',
    ],
    tags: ['春节', '灯笼', '中岛川', '长崎蛋糕', '行程错位'],
    kind: 'edition',
    critical: true,
    lockWarning:
      `错位红灯｜原路线 ${winterDay(5)} 至 ${winterDay(6)} 已游览长崎，当时灯会尚未开幕。` +
      `2027 年春节为 ${winterDay(16)}，灯会从 ${winterDay(15)} 开始，持续至 2/21。` +
      '现有九州段必须推迟才能看见正式灯会。',
    visitTip:
      `可改在 ${winterDay(15)} 观看 17:30–18:00 的点灯仪式，或在 ${winterDay(16)} 春节当天游览。` +
      `皇帝游行安排在 ${winterDay(23)} 和 ${winterDay(30)}，两天均与原定北方行程冲突。` +
      '日落前到眼镜桥看中岛川倒影，再前往新地中华街。',
    locationNote:
      '眼镜桥属于中岛川灯区，福砂屋是周边甜点停靠点。点灯仪式、皇帝游行及妈祖行列分别设有指定场地和时间。',
    officialUrl: 'https://www.at-nagasaki.jp/lantern-festival',
  }),

  // [第29届小樽雪灯之路正式公告](https://yukiakarinomichi.org/?p=3337)
  // [小樽观光协会蓝色运河灯饰开放期](https://otaru.gr.jp/citizen/winter-bluecanal-2026)
  createFestival({
    id: 'winter-otaru-snow-light',
    nameZh: '小樽雪灯之路 · 运河与烛光',
    shortName: '小樽雪灯之路',
    season: 'winter',
    dates: { from: [2, 6], to: [2, 13] },
    dateLabel: '第29届正式会期',
    anchorDay: 21,
    region: 'hokkaido',
    linkedPoiIds: [
      'poi-hokkaido-otaru-canal',
      'poi-hokkaido-otaru-kitaichi',
      'poi-hokkaido-otaru-letao',
    ],
    tags: ['雪灯', '运河', '玻璃工坊', '限定夜景', '行程错位'],
    kind: 'edition',
    critical: true,
    lockWarning:
      `错位红灯｜小樽雪灯之路从 ${winterDay(16)} 举办至 ${winterDay(23)}。` +
      `原定 ${winterDay(26)} 到小樽，已经闭幕 3 天。运河仍可游览，雪中烛光和水面灯影已经结束。` +
      '另一项蓝色运河灯饰也已于 1/31 结束。',
    visitTip:
      `点灯时间为 17:00–21:00。若要兼顾札幌雪祭，可提前北海道段，在 ${winterDay(20)} 看札幌、` +
      `${winterDay(21)} 看小樽。原路线 ${winterDay(26)} 已错过活动，宜改逛堺町通、北一硝子、LeTAO 和普通运河夜景。`,
    locationNote:
      '主要观赏区域包括小樽运河、旧国铁手宫线及小樽艺术村。会期最后一天原路线尚在函馆。',
    officialUrl: 'https://yukiakarinomichi.org/?p=3337',
  }),

  // [津轻铁道本季暖炉列车运行日与车次](https://tsutetsu.com/lp)
  // [五所川原市太宰治纪念馆斜阳馆开放时间](https://www.city.goshogawara.lg.jp/tourism/view/shayoukan.html)
  createFestival({
    id: 'winter-tsugaru-stove',
    nameZh: '津轻铁道 · 暖炉列车与太宰治斜阳馆',
    shortName: '津轻暖炉列车',
    season: 'winter',
    dates: 'season',
    dateLabel: '暖炉列车运行期内',
    anchorDay: 21,
    region: 'tohoku',
    linkedPoiIds: [
      'poi-tohoku-tsugaru-stove-train',
      'poi-tohoku-kanagi-shayokan',
    ],
    tags: ['限定列车', '津轻铁道', '文学', '煤炉'],
    kind: 'transport',
    critical: true,
    lockWarning:
      `津轻铁道公布本季从 2026/12/1 至 2027/3/31 每日运行。${winterDay(21)} 与弘前雪灯笼祭重合，` +
      '当天是日本节假日。暖炉客车采用先到先乘，普通车厢没有煤炉，风雪或车辆整备也可能改变运行。',
    visitTip:
      '津轻五所川原站往金木方向公布的暖炉列车发车时间为 9:35、12:00、14:40。' +
      `建议 ${winterDay(21)} 优先乘上午班次，另购暖炉列车券。斜阳馆通常 9:00–17:00 开放，` +
      '最晚 16:30 入馆。回程需给弘前夜间观灯留足时间。',
    locationNote:
      '津轻铁道从津轻五所川原站发车，金木站可前往斜阳馆。弘前到五所川原仍需另行换乘。',
    officialUrl: 'https://tsutetsu.com/lp',
  }),

  // [白川乡观光协会冬季积雪说明](https://www.shirakawa-go.gr.jp/faq/4/)
  // [浓飞巴士高山、白川乡、金泽线路](https://www.nouhibus.co.jp/highwaybus/kanazawa/)
  createFestival({
    id: 'winter-shirakawago-snow',
    nameZh: '白川乡 · 荻町合掌造深雪晨景',
    shortName: '合掌村深雪',
    season: 'winter',
    dates: 'season',
    dateLabel: '冬季积雪观赏候选期',
    anchorDay: 18,
    region: 'chubu',
    linkedPoiIds: [
      'poi-chubu-shirakawago-ogimachi',
      'poi-chubu-shirakawago-shiroyama',
    ],
    tags: ['合掌造', '雪景', '清晨摄影'],
    kind: 'nature',
    critical: false,
    lockWarning:
      `${winterDay(18)} 适合安排白天雪村巡礼。特别点灯已于 ${winterDay(10)} 结束。` +
      '积雪深度、屋顶覆雪和展望区域开放状况随天气变化，大雪还可能造成高速巴士严重延误。',
    visitTip:
      '白川乡往年从 12 月下旬至 2 月下旬常有积雪。提前核对高山至白川乡、白川乡至金泽的预约班次，' +
      '到村后先看展望区域通行公告。只在开放道路拍摄，避开民居庭院和农田。',
    officialUrl: 'https://www.shirakawa-go.gr.jp/faq/4/',
  }),

  // [越后汤泽雪国馆开放日及入馆时间](https://www.e-yuzawa.gr.jp/yukigunikan/access/)
  createFestival({
    id: 'winter-yuzawa-yukiguni',
    nameZh: '越后汤泽 · 《雪国》雪街与私汤',
    shortName: '越后汤泽雪国',
    season: 'winter',
    dates: 'season',
    dateLabel: '雪街与雪国馆参观候选期',
    closedWeekday: 3,
    anchorDay: 19,
    region: 'chubu',
    linkedPoiIds: [
      'poi-chubu-yuzawa-yukigunikan',
      'poi-chubu-yuzawa-kagetsu',
    ],
    tags: ['川端康成', '文学', '温泉街', '雪见风吕'],
    kind: 'nature',
    critical: false,
    lockWarning:
      `原定 ${winterDay(19)} 从金泽前往越后汤泽，雪国馆通常开放。次日 ${winterDay(20)} 是周三休馆日。` +
      '若在金泽停留到晚间，就会错过本次雪国馆参观机会。温泉街与旅馆按各自营业安排开放。',
    visitTip:
      '雪国馆通常 9:00–17:00 开放，16:30 停止受理入馆。周三遇节假日改休次日。' +
      `建议 ${winterDay(19)} 上午参观兼六园，午后尽早乘车前往越后汤泽，参观雪国馆后再办理私汤旅馆入住。`,
    locationNote:
      '日历排除的是雪国馆常规休馆日。周三仍可根据雪况安排温泉街散步和住宿。',
    officialUrl: 'https://www.e-yuzawa.gr.jp/yukigunikan/access/',
  }),

  // [金泽市观光协会冬季雪吊设置期](https://www.kanazawa-kankoukyoukai.or.jp/article/detail_80.html)
  createFestival({
    id: 'winter-kanazawa-yukitsuri',
    nameZh: '金泽兼六园 · 唐崎松雪吊',
    shortName: '兼六园雪吊',
    season: 'winter',
    dates: 'season',
    dateLabel: '冬季雪吊设置期内',
    anchorDay: 19,
    region: 'chubu',
    linkedPoiIds: [
      'poi-chubu-kanazawa-kenrokuen',
      'poi-chubu-kanazawa-tsuzumimon',
    ],
    tags: ['雪吊', '日本庭园', '北陆'],
    kind: 'nature',
    critical: false,
    lockWarning:
      `兼六园通常从 11 月开始架设雪吊，到翌年 3 月中旬拆除。${winterDay(19)} 可观看雪吊装置，` +
      '枝头积雪则取决于当天气温和降雪。当晚另有冬季点灯，与前往越后汤泽的安排存在冲突。',
    visitTip:
      `原路线建议 ${winterDay(19)} 早晨先看唐崎松和霞池，随后返回金泽站。` +
      '若保留雪国馆及越后汤泽当晚住宿，应优先选择日间参观。降雪后园路湿滑，留足步行时间。',
    officialUrl: 'https://www.kanazawa-kankoukyoukai.or.jp/article/detail_80.html',
  }),

  // [金泽城、兼六园四季物语 2027 冬之段指定亮灯日](https://www.kanazawa-kankoukyoukai.or.jp/event/detail_30282.html)
  createFestival({
    id: 'winter-kanazawa-lightup',
    nameZh: '金泽城与兼六园 · 冬之段限定夜间点灯',
    shortName: '兼六园冬季点灯',
    season: 'winter',
    dates: {
      on: [
        [2, 6],
        [2, 7],
        [2, 8],
        [2, 9],
        [2, 10],
        [2, 13],
        [2, 20],
        [2, 27],
      ],
    },
    dateLabel: '冬之段 · 行程内指定夜',
    anchorDay: 19,
    region: 'chubu',
    linkedPoiIds: [
      'poi-chubu-kanazawa-kenrokuen',
      'poi-chubu-kanazawa-tsuzumimon',
    ],
    tags: ['指定夜', '冬季点灯', '雪吊', '住宿取舍'],
    kind: 'edition',
    critical: true,
    lockWarning:
      `${winterDay(19)} 确有特别点灯，但原路线当天还要进入越后汤泽的雪国馆并入住温泉旅馆。` +
      `若留到 18:00 看灯，将错过雪国馆当日入馆时间，次日 ${winterDay(20)} 又逢周三休馆。`,
    visitTip:
      '点灯时间为 18:00–20:45，21:00 闭园，17:00–18:00 暂时闭园布置。' +
      `若当晚住金泽，可选择 ${winterDay(19)} 夜场。若 ${winterDay(18)} 已从白川乡抵达金泽，` +
      '也可根据巴士实际到站时间考虑前一晚的点灯，保留次日越后汤泽行程。',
    locationNote:
      '公布日期为 2/6–2/10、2/13、2/20、2/27。最后一场已在本次冬季行程结束之后。',
    officialUrl: 'https://www.kanazawa-kankoukyoukai.or.jp/event/detail_30282.html',
  }),

  // [白髭泡芙工房草莓口味供应月份](https://shiro-hige.net/products/)
  // [世田谷代田店营业及预约规定](https://shiro-hige.net/reservation/)
  createFestival({
    id: 'winter-shimokita-strawberry',
    nameZh: '下北泽 · 白髭泡芙工房冬春草莓口味',
    shortName: '下北泽草莓泡芙',
    season: 'winter',
    dates: 'season',
    dateLabel: '草莓口味供应期内',
    closedWeekday: 2,
    anchorDay: 1,
    region: 'kanto',
    linkedPoiIds: [
      'poi-kanto-shirohige-cream-puff',
      'poi-kanto-shimokitazawa-station',
    ],
    tags: ['草莓', '季节口味', '下北泽', '甜品'],
    kind: 'cuisine',
    critical: false,
    lockWarning:
      `草莓奶油口味通常供应 1–6 月。原定 ${winterDay(1)} 正好游览下北泽。` +
      '世田谷代田店通常周二休息，周二遇节假日改休周三。冬季行程内的 1/26、2/2、2/9 和 2/16 均为常规周二休息日。',
    visitTip:
      `建议 ${winterDay(1)} 在前往下北泽街区前先到世田谷代田店。店铺常规营业时间为 10:30–18:00，` +
      '热门口味可能提前售完，可提前向取货门店电话预约。楼上咖啡店另有营业安排。',
    officialUrl: 'https://shiro-hige.net/products/',
  }),

  // [八坂神社祇园祭山鉾巡行与花伞巡行日程](https://www.yasaka-jinja.or.jp/event/gion02/)
  // [祇园祭山鉾联合会行事日程](https://www.gionmatsuri.or.jp/schedule/)
  createFestival({
    id: 'summer-gion-yamaboko',
    nameZh: '京都祇园祭 · 后祭山鉾巡行与花笠巡行',
    shortName: '祇园祭后祭巡行',
    season: 'summer',
    dates: { on: [[7, 24]] },
    dateLabel: '常年后祭及花笠巡行指定日',
    anchorDay: 7,
    region: 'kansai',
    linkedPoiIds: [
      'poi-kansai-kyoto-sanjo',
      'poi-kansai-kyoto-kamogawa-yuka',
    ],
    tags: ['祇园祭', '指定日', '山鉾巡行', '花笠巡行', '行程错位'],
    kind: 'annual',
    critical: true,
    lockWarning:
      `错位红灯｜7/17 前祭山鉾巡行发生在 ${summerDay(1)} 出发前一天。` +
      `行程内只有 ${summerDay(7)} 的后祭山鉾巡行与花笠巡行（花傘巡行）。` +
      `原路线当天在唐津，${summerDay(13)} 才到宇治，已经错过两次山鉾巡行。`,
    visitTip:
      `想看后祭，须在 ${summerDay(6)} 晚前抵达京都。后祭山鉾巡行和花笠巡行常年均于 7/24 上午举行，` +
      '按当届公布路线选择观览位置，勿假定能看完两支队伍的全程。' +
      `若保留原路线，${summerDay(14)} 可改赴八坂神社参加常年 7/31 上午的疫神社夏越祭。`,
    locationNote:
      '三条大桥和先斗町用于安排市中心接续。山鉾巡行、花傘巡行与神舆还幸祭各有路线，具体观览区以当届公告为准。',
    officialUrl: 'https://www.yasaka-jinja.or.jp/event/gion02/',
  }),

  // [大阪天满宫天神祭宵宫、本宫及船渡御日程](https://osakatemmangu.or.jp/saijireki/tjm)
  // [京阪电车大阪天满宫交通 안내](https://www.keihan.co.jp/visiting/spot/detail/091.html)
  createFestival({
    id: 'summer-osaka-tenjin',
    nameZh: '大阪天神祭 · 宵宫、本宫与大川船渡御',
    shortName: '大阪天神祭',
    season: 'summer',
    dates: {
      on: [
        [7, 24],
        [7, 25],
      ],
    },
    dateLabel: '常年宵宫与本宫',
    anchorDay: 8,
    region: 'kansai',
    linkedPoiIds: ['poi-kansai-kyoto-sanjo'],
    tags: ['天神祭', '大阪', '船渡御', '奉纳花火', '行程错位'],
    kind: 'annual',
    critical: true,
    lockWarning:
      `错位红灯｜${summerDay(7)} 是宵宫，${summerDay(8)} 是本宫。原路线分别在唐津和宫岛至松山途中。` +
      `${summerDay(11)} 抵达大阪时，本宫已结束 3 天。船渡御和奉纳花火通常集中在 7/25 晚间。`,
    visitTip:
      `若同时安排京都祇园祭，可在 ${summerDay(7)} 上午看京都后祭，随后前往大阪住宿，` +
      `${summerDay(8)} 看大阪天神祭本宫。应重排九州、宫岛及松山段，并提前核对河岸管制、观览席与末班列车。`,
    locationNote:
      '会场位于大阪天满宫及大川沿岸。关联的京都三条是从祇园祭转乘京阪电车的出发点，赴大阪可在天满桥等站下车。',
    officialUrl: 'https://osakatemmangu.or.jp/saijireki/tjm',
  }),

  // [秩父市川濑祭常年举办日期及神舆洗仪式](https://navi.city.chichibu.lg.jp/p_festival/1273/)
  createFestival({
    id: 'summer-chichibu-kawase',
    nameZh: '秩父川濑祭 · 笠鉾山车与荒川神舆洗',
    shortName: '秩父川濑祭',
    season: 'summer',
    dates: {
      on: [
        [7, 19],
        [7, 20],
      ],
    },
    dateLabel: '常年宵宫与大祭',
    anchorDay: 3,
    region: 'kanto',
    linkedPoiIds: [
      'poi-kanto-chichibu-station-buko',
      'poi-kanto-chichibu-shrine',
      'poi-kanto-old-chichibu-bridge',
    ],
    tags: ['秩父', '夏祭', '笠鉾', '神舆洗'],
    kind: 'annual',
    critical: true,
    lockWarning:
      `${summerDay(2)} 为宵宫，原路线当天在镰仓和横滨。${summerDay(3)} 正逢大祭，` +
      '与秩父行程吻合。山车巡行和神舆洗有独立时间及管制区域，前往奥秩父山区可能错过市区活动。',
    visitTip:
      `建议 ${summerDay(3)} 上午先到秩父神社，按当届公布时刻前往荒川神舆洗观览区。` +
      '如需兼顾旧桥和定林寺，优先把远距离山线安排到其他日期。',
    locationNote:
      '秩父神社为主要活动地点，荒川神舆洗的观览位置以当年指定斋场和交通管制图为准。',
    officialUrl: 'https://navi.city.chichibu.lg.jp/p_festival/1273/',
  }),

  // [富田农场薰衣草盛花及收割说明](https://www.farm-tomita.co.jp/news/detail.asp?id=52)
  // [富田农场晚花拉凡丁花田](https://www.farm-tomita.co.jp/farm/flower_guide.asp?id=15)
  createFestival({
    id: 'summer-furano-lavender',
    nameZh: '中富良野 · 富田农场薰衣草盛期',
    shortName: '富良野薰衣草',
    season: 'summer',
    dates: { from: [7, 18], to: [7, 25] },
    dateLabel: '盛花末段与收割前优先期',
    anchorDay: 1,
    region: 'hokkaido',
    linkedPoiIds: ['poi-hokkaido-nakafurano-farm-tomita'],
    tags: ['薰衣草', '花期', '富良野', '收割前', '行程错位'],
    kind: 'nature',
    critical: true,
    lockWarning:
      `花期错位｜富田农场往年通常在 7 月上旬至中旬达到主要盛花高峰，此后逐块收割。` +
      `本次行程最早为 ${summerDay(1)}，原定 ${summerDay(27)} 才到富良野，` +
      '届时大部分主花田可能已经收割，不能保证还能看见整片紫色坡地。',
    visitTip:
      `若以薰衣草主花田为首要目标，应将北海道花田段提前至 ${summerDay(1)} 至 ${summerDay(8)}，越早越好。` +
      `保留 ${summerDay(27)} 时可查晚花拉凡丁花田、彩色花田及当日农场日志。` +
      '晚花品种常年可延续到 8 月中旬，实际观赏效果仍受天气和收割安排影响。',
    locationNote:
      '推荐区间表示本次出行中较早的赏花机会。农场全年各花田的开放、花况与收割日期分别公布。',
    officialUrl: 'https://www.farm-tomita.co.jp/news/detail.asp?id=52',
  }),

  // [礼文町礼文薄雪草花期](https://www.town.rebun.hokkaido.jp/zukan/detail.php?id=190)
  // [礼文町礼文草花期](https://www.town.rebun.hokkaido.jp/zukan/detail.php?id=195)
  // [礼文町礼文敦盛草花期](https://www.town.rebun.hokkaido.jp/zukan/detail.php?id=188)
  // [礼文岛桃岩步道及所需时间](https://www.rebun-island.jp/welcome/trekking.html)
  // [Heart Land Ferry 稚内至香深 2027 年时刻表](https://heartlandferry.jp/timetable/time1/)
  createFestival({
    id: 'summer-rebun-alpine',
    nameZh: '礼文岛 · 桃岩步道与盛夏高山花卉',
    shortName: '礼文岛高山花卉',
    season: 'summer',
    dates: 'season',
    dateLabel: '盛夏高山花卉候选期',
    anchorDay: 29,
    region: 'hokkaido',
    linkedPoiIds: [
      'poi-hokkaido-wakkanai-ferry',
      'poi-hokkaido-rebun-momoiwa',
    ],
    tags: ['花之浮岛', '高山植物', '渡轮', '徒步'],
    kind: 'nature',
    critical: true,
    lockWarning:
      `${summerDay(29)} 已到 8 月中旬，花种会与 7 月中下旬明显不同。礼文敦盛草通常在 5 月下旬至 6 月中旬开放，` +
      '不要列入本次确定观赏项目。桃岩完整步道约需 3 小时以上，再接利尻岛必须压缩徒步或增加住宿。',
    visitTip:
      `2027 年夏季稚内 06:30 出发、08:25 抵达香深。${summerDay(29)} 可优先看礼文草及仍在花期内的礼文薄雪草。` +
      '完整徒步宜安排礼文单岛日，香深返回稚内有 14:20 和 17:10 等班次。' +
      '若兼顾利尻岛，需先确定岛间船和接驳车辆，再决定步行距离。',
    locationNote:
      '礼文岛主要客运港为香深。桃岩展望台步道的开放范围随天气、维护及植被保护要求调整。离岛当天应预留停航缓冲。',
    officialUrl: 'https://heartlandferry.jp/timetable/time1/',
  }),

  // [笛吹川水果公园内富士屋酒店季节水果菜单](https://www.fruitpark.jp/special/fruit_parfait.html)
  createFestival({
    id: 'summer-yamanashi-peach',
    nameZh: '山梨 · 甲府盆地鲜桃与盛夏水果甜品',
    shortName: '山梨鲜桃季',
    season: 'summer',
    dates: { from: [7, 18], to: [8, 10] },
    dateLabel: '鲜桃及桃子芭菲优先期',
    anchorDay: 4,
    region: 'kanto',
    linkedPoiIds: ['poi-kanto-fuefukigawa-fruit-park'],
    tags: ['水蜜桃', '水果甜品', '甲府盆地'],
    kind: 'cuisine',
    critical: false,
    lockWarning:
      `${summerDay(4)} 的山梨行程处于鲜桃主产季。白凤、浅间白桃等品种陆续上市，` +
      '成熟时间随气温和果园管理变化。热门桃子甜品有每日数量限制，午后到店可能已经售罄。',
    visitTip:
      '水果公园内的富士屋酒店常年在 7 月至 8 月中旬供应山梨桃子芭菲。' +
      `建议 ${summerDay(4)} 出发前确认供应和取号方式，兼顾本栖湖与升仙峡时优先预留水果公园用餐时间。` +
      '采桃体验须另向经营果园预约。',
    officialUrl: 'https://www.fruitpark.jp/special/fruit_parfait.html',
  }),

  // [摩耶山缆车与架空索道营业时间及定休日](https://koberope.jp/maya/price)
  // [2027 年 1 月 12 日至 3 月 19 日年度检修公告](https://koberope.jp/news/maya/post-6339)
  createFestival({
    id: 'summer-kobe-maya-night',
    nameZh: '神户摩耶山 · 掬星台夏季夜间延长',
    shortName: '摩耶山夜间延长',
    season: 'summer',
    dates: 'season',
    dateLabel: '夜间运行候选日',
    closedWeekday: 2,
    anchorDay: 12,
    region: 'kansai',
    linkedPoiIds: ['poi-kansai-kobe-maya'],
    tags: ['日本三大夜景', '缆车', '末班车', '暑期', '检修停运'],
    kind: 'transport',
    critical: true,
    lockWarning:
      `冬季停运红灯｜摩耶登山缆车与架空索道于 2027/1/12–3/19 年度检修停运，` +
      `冬季 ${winterDay(11)} 到神户时不能乘坐这两段交通。` +
      `夏季 ${summerDay(12)} 是周四，处于夏季夜间运行时段。常规周二休息，行程内为 7/20、7/27、8/3、8/10。`,
    visitTip:
      '7/18 是周日，7/19 是日本海之日，两天按春秋周末及节假日夜间时刻规划。7/20–8/31 采用夏季时刻表。' +
      `原定 ${summerDay(12)} 可在日落前抵达掬星台，星之站下行末班通常为 20:50。` +
      '须提前排队并核对两段交通的实时运行情况。冬季神户段建议保留港区夜景。',
    locationNote:
      '摩耶缆车站至虹之站为登山缆车，虹之站至星之站为架空索道。强风、雷雨和临时检修均可能导致停运。',
    officialUrl: 'https://koberope.jp/maya/price',
  }),

  // [函馆市令和9年年度行事计划](https://www.city.hakodate.hokkaido.jp/docs/2015122800023/)
  // [函馆官方观光网站港祭巡游介绍](https://www.hakobura.jp/features/258)
  createFestival({
    id: 'summer-hakodate-port',
    nameZh: '函馆港祭 · 港湾烟花与街头舞蹈',
    shortName: '函馆港祭',
    season: 'summer',
    dates: { from: [8, 1], to: [8, 5] },
    dateLabel: '开港168周年港祭计划会期',
    anchorDay: 15,
    region: 'hokkaido',
    linkedPoiIds: [
      'poi-hokkaido-hakodate-kanemori',
      'poi-hokkaido-hakodate-morning-market',
    ],
    tags: ['港祭', '烟花', '函馆湾', '游行', '行程错位'],
    kind: 'edition',
    critical: true,
    lockWarning:
      `错位红灯｜函馆市年度计划列明港祭从 ${summerDay(15)} 至 ${summerDay(19)}。` +
      `原路线 ${summerDay(23)} 才到函馆，已错过闭幕 4 天。港湾烟花及街头集体舞不能安排在 8/9。`,
    visitTip:
      `常年开幕烟花在 8/1，集体巡游主要集中在 8/2 和 8/3。若想看烟花，应将函馆提前至 ${summerDay(15)}，` +
      '并按当届节目表确认天气延期安排。保留原路线时，可游览金森仓库、元町和函馆山普通夜景。',
    locationNote:
      '金森仓库和朝市用于定位函馆湾及车站周边。烟花观览区、舞蹈巡游路线和道路管制由当届执行委员会另行公布。',
    officialUrl: 'https://www.city.hakodate.hokkaido.jp/docs/2015122800023/',
  }),

  // [弘前市常年祭典日期](https://www.city.hirosaki.aomori.jp/qa/kankou/2014-1222-1622-48.html)
  // [弘前观光协会睡魔祭巡行安排](https://www.hirosaki-kanko.or.jp/edit.html?id=cat02_summer_neputa)
  // [津轻藩睡魔村营业时间](https://neputamura.com/holiday/)
  createFestival({
    id: 'summer-hirosaki-neputa',
    nameZh: '弘前睡魔祭 · 扇形 Neputa 巡游',
    shortName: '弘前睡魔祭',
    season: 'summer',
    dates: { from: [8, 1], to: [8, 7] },
    dateLabel: '常年会期',
    anchorDay: 20,
    region: 'tohoku',
    linkedPoiIds: [
      'poi-tohoku-hirosaki-park',
      'poi-tohoku-hirosaki-taisho-roman',
    ],
    tags: ['弘前', '扇形灯笼', '睡魔祭', '巡游', '行程错位'],
    kind: 'annual',
    critical: true,
    lockWarning:
      `错位红灯｜弘前睡魔祭常年夜间巡游为 ${summerDay(15)} 至 ${summerDay(20)}。` +
      `原路线 ${summerDay(21)} 才进入津轻，8/7 通常只有上午的收尾巡行，` +
      '若从花卷方向较晚抵达，连上午场也很可能错过。当天晚间不能按普通亮灯巡游安排。',
    visitTip:
      `若要看扇形灯笼亮灯，可将弘前提前到 ${summerDay(19)} 或 ${summerDay(20)}，` +
      `再把 ${summerDay(21)} 留给青森海上巡游。保留原路线时，若到站较晚，可改参观津轻藩睡魔村的常设展示。`,
    locationNote:
      '弘前公园和藤田纪念庭园属于白天巡礼点。土手町及站前巡游线路随日期变化，最终日通常另设上午路线。',
    officialUrl: 'https://www.hirosaki-kanko.or.jp/edit.html?id=cat02_summer_neputa',
  }),

  // [青森睡魔祭官方年度会期与节目分类](https://www.nebuta.jp/)
  // [青森睡魔祭末日观览席及海上活动说明](https://www.nebuta.jp/info/reserved-seats/individual/day7.html)
  createFestival({
    id: 'summer-aomori-nebuta',
    nameZh: '青森睡魔祭 · 巨型 Nebuta 与海上巡游',
    shortName: '青森睡魔祭',
    season: 'summer',
    dates: { from: [8, 2], to: [8, 7] },
    dateLabel: '常年会期',
    anchorDay: 21,
    region: 'tohoku',
    linkedPoiIds: [
      'poi-tohoku-aomori-a-factory',
      'poi-tohoku-aomori-hakkodamaru',
    ],
    tags: ['东北三大祭', '大型灯笼', '跳人', '海上巡游', '末日限定'],
    kind: 'annual',
    critical: true,
    lockWarning:
      `夜间陆上巡游错位｜${summerDay(16)} 至 ${summerDay(20)} 为常年夜间巡游期。` +
      `原路线 ${summerDay(21)} 才进入津轻，恰逢最终日。8/7 的大型睡魔陆上巡游通常在白天，` +
      '晚间为青森港海上巡游和烟花，两个节目不能互相替代。',
    visitTip:
      `原路线若能在 ${summerDay(21)} 下午及早抵达青森市，可优先争取晚间海上巡游。` +
      `若目标是夜间道路巡游，应将青森提前至 ${summerDay(20)} 或更早，重排金泽、越后汤泽及花卷段。` +
      `次日 ${summerDay(22)} 已过会期，可视交通安排参观睡魔之家常设展。`,
    locationNote:
      'A-FACTORY 和八甲田丸位于车站海湾一带。陆上巡游道路、海上节目观览席及烟花管制区以当届会场图为准。',
    officialUrl: 'https://www.nebuta.jp/',
  }),

  // [诹访湖祭湖上花火大会官方年度举办日](https://suwako-hanabi.com/faq/)
  createFestival({
    id: 'summer-suwa-fireworks',
    nameZh: '诹访湖祭湖上花火大会',
    shortName: '诹访湖湖上花火',
    season: 'summer',
    dates: { on: [[8, 15]] },
    dateLabel: '常年单日大会',
    anchorDay: 29,
    region: 'chubu',
    linkedPoiIds: ['poi-chubu-suwa-lake'],
    tags: ['花火大会', '指定日', '湖畔', '盂兰盆节', '行程错位'],
    kind: 'annual',
    critical: true,
    lockWarning:
      `错位红灯｜大型湖上花火大会常年在 ${summerDay(29)} 举行。原路线当天安排礼文岛和利尻岛，` +
      `次日 ${summerDay(30)} 才返回东京。8/16 已错过大会，其他夏季烟花也不能视为同一场活动。`,
    visitTip:
      `若以诹访湖花火为目标，需取消或提前道北离岛段，至少在 ${summerDay(29)} 白天抵达上诹访。` +
      '提前核对当届有料席、湖畔管制、临时列车和住宿，散场后不宜再安排紧迫的长途换乘。',
    officialUrl: 'https://suwako-hanabi.com/faq/',
  }),

  // [长崎市精灵流传统行事说明](https://www.at-nagasaki.jp/event/51798)
  createFestival({
    id: 'summer-nagasaki-shoronagashi',
    nameZh: '长崎 · 精灵流祭祀行列',
    shortName: '长崎精灵流',
    season: 'summer',
    dates: { on: [[8, 15]] },
    dateLabel: '常年傍晚至夜间',
    anchorDay: 29,
    region: 'kyushu',
    linkedPoiIds: [
      'poi-kyushu-nagasaki-megane-bridge',
      'poi-kyushu-nagasaki-fukusaya',
    ],
    tags: ['盂兰盆节', '传统行事', '指定日', '长崎', '行程错位'],
    kind: 'annual',
    critical: true,
    lockWarning:
      `错位红灯｜长崎精灵流集中在 ${summerDay(29)} 傍晚至夜间。` +
      `原路线 ${summerDay(5)} 至 ${summerDay(6)} 已游览长崎，祭祀当天则在北海道离岛。` +
      '该行事与诹访湖花火同日，两个目的地需择一改线。',
    visitTip:
      `若要观看精灵流，需将长崎住宿调整到 ${summerDay(29)}，并重新安排次日返程。` +
      '当地家庭在这一天送别逝者。远离爆竹燃放区域，携带耳塞，遵守沿线管制，避免近距离拍摄送行者。',
    locationNote:
      '关联点用于规划长崎市中心步行路线。精灵船实际通过的街道及交通管制范围以当日公告为准。',
    officialUrl: 'https://www.at-nagasaki.jp/event/51798',
  }),

  // [京都鸭川纳凉床协会营业季与预约说明](https://www.kyoto-yuka.com/faq/)
  // [先斗町烹祥庵官方营业日及川床季](https://houshoan.kyoshikian-kyoto.com/)
  createFestival({
    id: 'summer-kyoto-kamogawa-yuka',
    nameZh: '京都鸭川纳凉床 · 先斗町夏夜料理',
    shortName: '鸭川纳凉床',
    season: 'summer',
    dates: 'season',
    dateLabel: '鸭川沿岸夏季床席候选期',
    anchorDay: 14,
    region: 'kansai',
    linkedPoiIds: [
      'poi-kansai-kyoto-kamogawa-yuka',
      'poi-kansai-kyoto-sanjo',
    ],
    tags: ['京都', '夏季料理', '床席预约', '鸭川'],
    kind: 'cuisine',
    critical: false,
    lockWarning:
      `原定 ${summerDay(14)} 为周六，适合预约先斗町晚餐。鸭川纳凉床各店营业日不同，` +
      '烹祥庵通常周一休息，7/19、7/26、8/2、8/9、8/16 改期到该店时须特别确认。' +
      '下雨、强风或涨水可能取消室外床席。',
    visitTip:
      '鸭川纳凉床协会公布的常规设置期为 5/1–10/15，烹祥庵自己的川床通常为 5/1–9/30。' +
      `建议 ${summerDay(14)} 从三条大桥沿鸭川散步到先斗町，订位时明确选择室外床席并确认雨天室内候补。`,
    locationNote:
      '日历覆盖先斗町及鸭川沿岸多家餐厅的共同夏季供应期。指定餐厅的休息日、套餐和席位库存分别管理。',
    officialUrl: 'https://www.kyoto-yuka.com/faq/',
  }),

  // [贵船料理旅馆广文川床营业季与天气停业条件](https://hirobun.co.jp/kawadoko/)
  createFestival({
    id: 'summer-kibune-kawadoko',
    nameZh: '贵船川床 · 溪流上方的盛夏料理',
    shortName: '贵船川床',
    season: 'summer',
    dates: 'season',
    dateLabel: '盛夏川床营业候选期',
    anchorDay: 15,
    region: 'kansai',
    linkedPoiIds: ['poi-kansai-kyoto-kibune-kawadoko'],
    tags: ['贵船', '溪谷', '川床料理', '避暑'],
    kind: 'cuisine',
    critical: false,
    lockWarning:
      `${summerDay(15)} 是周日，正值贵船川床午餐高峰。广文通常从 5 月至 9 月底提供川床料理。` +
      '山中降雨、贵船川涨水及气象警报均可能导致户外川床关闭，餐厅可能改在室内供餐。',
    visitTip:
      `建议 ${summerDay(15)} 从出町柳乘叡山电车到贵船口，再按餐厅接驳条件上山。` +
      '广文会在当天上午根据降雨及河况判断川床营业情况。会席料理和流水素面分别确认预约、排队方式，午后给前往岚山的交通留足时间。',
    officialUrl: 'https://hirobun.co.jp/kawadoko/',
  }),

  // [岐阜市长良川鹈饲举办日期及停演条件](https://www.city.gifu.lg.jp/kankoubunka/kankou/1005099/1005111.html)
  // [长良川鹈饲观览船官方说明](https://www.ukai-gifucity.jp/faq.html)
  createFestival({
    id: 'summer-gifu-ukai',
    nameZh: '岐阜长良川鹈饲 · 夜色中的篝火与观览船',
    shortName: '长良川鹈饲',
    season: 'summer',
    dates: 'season',
    dateLabel: '常年鹈饲季内',
    anchorDay: 17,
    region: 'chubu',
    linkedPoiIds: [
      'poi-chubu-gifu-nagaragawa',
      'poi-chubu-gifu-kawaramachi',
    ],
    tags: ['鹈饲', '长良川', '观览船', '传统文化'],
    kind: 'transport',
    critical: true,
    lockWarning:
      `长良川鹈饲常年从 5/11 至 10/15 举行。${summerDay(17)} 正在岐阜，` +
      '但原定当晚还要前往名古屋。观览活动通常持续至 20:30–21:00 左右，水位上涨或恶劣天气也可能停演。',
    visitTip:
      `若选择 ${summerDay(17)} 的观览船，应把原定名古屋夜景提前或取消。` +
      '下午先在川原町吃甜点，再按票面时间到乘船处。岸边观赏也须确认鹈饲是否实施及河岸开放范围。',
    locationNote:
      '观览船集合处与一般河岸摄影点分开。常年另有一次鹈饲休演日，通常在 9 月或 10 月，具体日期由当季公告确定。',
    officialUrl: 'https://www.ukai-gifucity.jp/faq.html',
  }),

  // [中村藤吉本店茶房取号说明](https://tokichi.jp/pages/stores)
  // [伊藤久右卫门宇治本店茶房菜单](https://www.itohkyuemon.co.jp/corporate/shop/uji/sabo/)
  // [宇治商工会议所关于停止宇治川花火大会的决定](https://www.ujicci.or.jp/wp/ujihanabi2018/)
  createFestival({
    id: 'summer-uji-matcha',
    nameZh: '宇治盛夏茶季 · 冷泡茶、抹茶冰与芭菲',
    shortName: '宇治盛夏抹茶',
    season: 'summer',
    dates: 'season',
    dateLabel: '盛夏茶房与冷茶候选期',
    anchorDay: 13,
    region: 'kansai',
    linkedPoiIds: [
      'poi-kansai-uji-omotesando',
      'poi-kansai-uji-nakamura',
      'poi-kansai-uji-itohkyuemon',
    ],
    tags: ['宇治茶', '抹茶芭菲', '冷泡茶', '春摘新茶'],
    kind: 'cuisine',
    critical: false,
    lockWarning:
      `原定 ${summerDay(13)} 可安排宇治茶房和沿河巡礼。宇治川花火大会原主办三方已决定停止举办，` +
      '没有可列入本次日历的 2027 年传统宇治川花火大会场次。宇治新茶主要在春季采摘，盛夏不能保证采茶体验。',
    visitTip:
      `建议 ${summerDay(13)} 先到中村藤吉或伊藤久右卫门确认取号情况，再沿宇治川参观。` +
      '繁忙时茶房可能提前停止受理。冷泡茶、抹茶芭菲和限定冰品依当季菜单供应，购买春摘茶可向茶铺确认采摘年份。',
    locationNote:
      '宇治桥、朝雾桥及沿河步道可以正常安排白天巡礼。夏季茶房供应和当地其他独立活动均不能作为传统花火大会的举办依据。',
    officialUrl: 'https://www.itohkyuemon.co.jp/corporate/shop/uji/sabo/',
  }),

  // [雌雄岛海运高松、女木岛、男木岛常规及盛夏时刻表](https://meon.co.jp/access)
  // [直岛艺术设施开放日历](https://benesse-artsite.jp/calendar/monthly.html)
  // [直岛地中美术馆 2027 年冬季长期检修公告](https://www.benesse-artsite.jp/news/20260525-3518.html)
  createFestival({
    id: 'summer-setouchi-islands',
    nameZh: '濑户内海 · 男木岛、女木岛与直岛蓝海季',
    shortName: '濑户内海蓝海季',
    season: 'summer',
    dates: 'season',
    dateLabel: '盛夏离岛候选期',
    anchorDay: 9,
    region: 'chugoku-shikoku',
    linkedPoiIds: [
      'poi-cs-takamatsu-station',
      'poi-cs-ogijima-toyotamahime',
      'poi-cs-ogijima-lighthouse',
      'poi-cs-megijima-beach',
      'poi-cs-naoshima-miyanoura',
    ],
    tags: ['Summer Pockets', '离岛', '蓝海', '渡轮'],
    kind: 'nature',
    critical: false,
    lockWarning:
      `${summerDay(9)} 是周一，高松往男木岛、女木岛应按常规船表规划，8/1–8/20 的盛夏增班尚未开始。` +
      '若改去直岛，须核对周一休馆的艺术设施。冬季直岛段如考虑地中美术馆，还需避开 2027/1/12–3/19 长期检修。',
    visitTip:
      `建议 ${summerDay(9)} 从高松港搭乘 08:00 的常规渡轮，约 08:20 抵达女木岛、08:40 抵达男木岛。` +
      '男木岛常规末班返程为 17:00，经女木岛返回高松。出发前确认船公司当天公告，再决定是否步行到灯塔。' +
      '海水浴服务须另核年度开放日期。',
    locationNote:
      '高松至男木岛和女木岛使用雌雄岛海运，直岛使用其他航线。台风、浓雾和强风可能分别影响各条航线。',
    officialUrl: 'https://meon.co.jp/access',
  }),

  // [小豆岛渡轮公司 2027 年天使之路逐日潮汐预测](https://www.shikokuferry.com/angel)
  // [高松至土庄高速艇时刻表](https://www.shikokuferry.com/route4)
  // [土庄町天使之路通行说明](https://www.town.tonosho.kagawa.jp/gyosei/soshiki/shoko/4/3/172.html)
  createFestival({
    id: 'summer-shodoshima-tide',
    nameZh: '小豆岛 · 天使之路干潮沙洲',
    shortName: '小豆岛天使之路',
    season: 'summer',
    dates: 'season',
    dateLabel: '逐日干潮观赏候选期',
    anchorDay: 10,
    region: 'chugoku-shikoku',
    linkedPoiIds: [
      'poi-cs-shodoshima-angel-road',
      'poi-cs-shodoshima-olive-park',
    ],
    tags: ['潮汐', '沙洲', '小豆岛', '渡轮'],
    kind: 'nature',
    critical: true,
    lockWarning:
      `${summerDay(10)} 的日间沙洲预计出现时间为 07:49–13:49。` +
      `前一天 ${summerDay(9)} 为 07:00–13:00，后一天 ${summerDay(11)} 为 08:49–14:49。` +
      '实际通行范围会因天气及潮位变化，不能沿用其他日期的时间。',
    visitTip:
      `原定 ${summerDay(10)} 建议上午先到天使之路，10:49 左右接近预测窗口中点。` +
      '可核对高松 08:20 出发、08:55 抵达土庄的高速艇，再换乘当地交通。' +
      '涨潮前提前返回岸边，午后前往橄榄公园。夜间另一次预测窗口跨午夜，不宜用于当天离岛计划。',
    locationNote:
      '潮汐时刻采用土庄天使之路的沙洲出现预测。只在现场开放范围内通行，不进入标有私人土地或禁止通行的区域。',
    officialUrl: 'https://www.shikokuferry.com/angel',
  }),

  // [利尻岛姬沼开放月份与步道](https://www.rishiri-plus.jp/shima-place/himenuma/)
  // [Heart Land Ferry 稚内至鸳泊 2027 年时刻表](https://heartlandferry.jp/timetable/)
  // [Heart Land Ferry 利尻岛与礼文岛 2027 年岛间时刻表](https://heartlandferry.jp/timetable/time2/)
  // [2027 年利尻岛、礼文岛完整船期表](https://heartlandferry.jp/wp/wp-content/uploads/2026/11/2027HLF_time-schedule.pdf)
  createFestival({
    id: 'summer-rishiri-himenuma',
    nameZh: '利尻岛 · 姬沼倒映利尻富士与岛间航线',
    shortName: '利尻岛姬沼',
    season: 'summer',
    dates: 'season',
    dateLabel: '姬沼开放及夏季航期内',
    anchorDay: 29,
    region: 'hokkaido',
    linkedPoiIds: [
      'poi-hokkaido-wakkanai-ferry',
      'poi-hokkaido-rishiri-himenuma',
      'poi-hokkaido-rishiri-shiroi-koibito',
    ],
    tags: ['利尻富士', '倒影', '离岛', '季节航线', '船期冲突'],
    kind: 'nature',
    critical: true,
    lockWarning:
      `船期红灯｜${summerDay(29)} 若从礼文香深乘 15:30 的岛间船，16:15 才到利尻鸳泊，` +
      '距离鸳泊 16:40 返回稚内的末班船只有 25 分钟，无法完成姬沼往返。' +
      `次日 ${summerDay(30)} 已安排返东京，海况不佳时还可能影响整个返程。`,
    visitTip:
      '姬沼通常 5–10 月开放。2027 年夏季可从稚内 07:15 出发，08:55 抵达鸳泊，优先安排利尻单岛游。' +
      '若必须先去礼文，可乘香深 10:40 出发、11:25 抵达鸳泊的岛间船，缩短桃岩步行并提前落实岛内交通。' +
      '想拍清晨倒影，宜增加一晚利尻住宿或提前安排道北段。',
    locationNote:
      '6/1–9/30 采用夏季航期。香深 12:50 出发的船于 13:30 抵达利尻沓形港，' +
      '与鸳泊港分处不同地点。返回稚内须核对实际出发港、陆路接驳及乘船手续截止时间。',
    officialUrl: 'https://heartlandferry.jp/timetable/time2/',
  }),
];
