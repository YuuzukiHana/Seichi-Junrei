// @vitest-environment node

import { Buffer } from 'node:buffer';
import { describe, expect, it } from 'vitest';

import {
  ALL_POIS,
  POI_MAP,
  RESOLVED_WORKS_CATALOG,
} from '../../src/data/pois';
import { WINTER_DAYS } from '../../src/data/winter';
import { SUMMER_DAYS } from '../../src/data/summer';
import type { SharePayload } from '../../src/types/store';
import type {
  DayPlan,
  Season,
  Spot,
} from '../../src/types/travel';
import {
  haversineKm,
  calculateRouteDistanceKm,
  estimateTravelMinutes,
  optimizeRouteTsp,
  optimizeMultiDayRoute,
} from '../../src/utils/tsp';
import {
  escapeXml,
  generateItineraryKml,
} from '../../src/utils/kml';
import {
  escapeIcsText,
  generateItineraryIcs,
} from '../../src/utils/ics';
import {
  encodeSharePayload,
  decodeSharePayload,
  buildShareUrl,
  generateShareQrDataUrl,
} from '../../src/utils/share';

function station(
  id: string,
  nameZh: string,
  nameJa: string,
  region: Spot['region'],
  prefecture: string,
  city: string,
  lat: number,
  lng: number,
  stampDesignId: Spot['stampDesignId'],
): Spot {
  return {
    id,
    nameZh,
    nameJa,
    region,
    prefecture,
    city,
    lat,
    lng,
    category: 'transit',
    works: [],
    animeScene: `${nameJa}的站台列车与站前街景`,
    bestTime: '上午通勤高峰结束后',
    access: `JR ${nameJa}`,
    openingHours: '首班列车至末班列车',
    closedDays: '无固定休站日',
    tips: '乘车前核对列车方向、发车时间和站台编号',
    planB: '遇到列车停运时，在车站服务中心确认替代交通',
    stampDesignId,
    googleMapsUrl:
      `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
  };
}

const tokyo = station(
  'tokyo',
  '东京站',
  '東京駅',
  'kanto',
  '東京都',
  '千代田区',
  35.681236,
  139.767125,
  'tokyo-shimokita',
);

const hakodate = station(
  'hakodate',
  '函馆站',
  '函館駅',
  'hokkaido',
  '北海道',
  '函館市',
  41.773709,
  140.726413,
  'sapporo-noria',
);

const kyoto = station(
  'kyoto',
  '京都站',
  '京都駅',
  'kansai',
  '京都府',
  '京都市',
  34.985849,
  135.758767,
  'uji-byodoin',
);

const sapporo = station(
  'sapporo',
  '札幌站',
  '札幌駅',
  'hokkaido',
  '北海道',
  '札幌市',
  43.068661,
  141.350755,
  'sapporo-noria',
);

const osaka = station(
  'osaka',
  '大阪站',
  '大阪駅',
  'kansai',
  '大阪府',
  '大阪市',
  34.702485,
  135.495951,
  'uji-byodoin',
);

const sendai = station(
  'sendai',
  '仙台站',
  '仙台駅',
  'tohoku',
  '宮城県',
  '仙台市',
  38.260153,
  140.882437,
  'aomori-ferry',
);

const backtrackingStations: readonly Spot[] = [
  tokyo,
  hakodate,
  kyoto,
  sapporo,
  osaka,
  sendai,
];

const stationMap: Record<string, Spot> = Object.fromEntries(
  backtrackingStations.map((point) => [point.id, point] as const),
);

const backtrackingIds = backtrackingStations.map(
  (point) => point.id,
);

function round2(value: number): number {
  return Number(value.toFixed(2));
}

/**
 * 使用球面余弦定理独立复算距离，避免以被测 Haversine 实现验证自身。
 */
function referenceLegKm(from: Spot, to: Spot): number {
  if (from.lat === to.lat && from.lng === to.lng) {
    return 0;
  }

  const radians = Math.PI / 180;
  const latitudeA = from.lat * radians;
  const latitudeB = to.lat * radians;
  const longitudeDelta = (to.lng - from.lng) * radians;

  const cosine =
    Math.sin(latitudeA) * Math.sin(latitudeB) +
    Math.cos(latitudeA) *
      Math.cos(latitudeB) *
      Math.cos(longitudeDelta);

  return 6371 * Math.acos(Math.max(-1, Math.min(1, cosine)));
}

function referenceRouteKm(points: readonly Spot[]): number {
  let distance = 0;

  for (let index = 1; index < points.length; index += 1) {
    distance += referenceLegKm(
      points[index - 1]!,
      points[index]!,
    );
  }

  return distance;
}

function expectSamePoints(
  actual: readonly string[],
  expected: readonly string[],
): void {
  expect(actual).toHaveLength(expected.length);
  expect(new Set(actual).size).toBe(expected.length);
  expect([...actual].sort()).toEqual([...expected].sort());
}

function expectUnchangedRoute(
  ids: string[],
  expectedDistance: number,
): void {
  const input = [...ids];

  expect(
    calculateRouteDistanceKm(input, stationMap),
  ).toBeCloseTo(expectedDistance, 7);

  expect(optimizeRouteTsp(input, stationMap)).toEqual({
    originalOrder: ids,
    optimizedOrder: ids,
    originalDistanceKm: round2(expectedDistance),
    optimizedDistanceKm: round2(expectedDistance),
    savedDistanceKm: 0,
    estimatedSavedMinutes: 0,
  });

  expect(input).toEqual(ids);
}

function captures(value: string, expression: RegExp): string[] {
  return Array.from(
    value.matchAll(expression),
    (match) => match[1]!,
  );
}

function unfoldIcs(value: string): string {
  return value.replace(/\r\n[ \t]/gu, '');
}

function calendarEvents(value: string): string[][] {
  return captures(
    unfoldIcs(value),
    /^BEGIN:VEVENT\r\n([\s\S]*?)\r\nEND:VEVENT(?=\r\n)/gm,
  ).map((event) => event.split('\r\n'));
}

function eventProperty(
  event: readonly string[],
  prefix: string,
): string {
  const matching = event.filter((line) => line.startsWith(prefix));

  expect(
    matching,
    `VEVENT 必须且只能包含一个 ${prefix} 属性`,
  ).toHaveLength(1);

  return matching[0]!.slice(prefix.length);
}

function expectValidCalendar(
  season: Season,
  days: DayPlan[],
  dates: readonly [string, string],
  calendar: string,
): void {
  expect(days).toHaveLength(2);
  expect(days.map((day) => day.day)).toEqual([1, 2]);

  expect(calendar.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
  expect(calendar.endsWith('\r\nEND:VCALENDAR\r\n')).toBe(true);

  expect(calendar.replace(/\r\n/gu, '')).not.toMatch(/[\r\n]/u);

  const physicalLines = calendar.slice(0, -2).split('\r\n');

  for (const [index, line] of physicalLines.entries()) {
    expect(
      line.length,
      `ICS 第 ${index + 1} 个物理行不能为空`,
    ).toBeGreaterThan(0);

    expect(
      Buffer.byteLength(line, 'utf8'),
      `ICS 第 ${index + 1} 个物理行超过 75 个 UTF-8 字节`,
    ).toBeLessThanOrEqual(75);
  }

  expect(calendar).toContain('\r\n ');

  const unfolded = unfoldIcs(calendar);
  const logicalLines = unfolded.split('\r\n');

  expect(logicalLines).toContain('VERSION:2.0');
  expect(logicalLines).toContain('CALSCALE:GREGORIAN');
  expect(logicalLines).toContain('X-WR-TIMEZONE:Asia/Tokyo');
  expect(logicalLines).toContain('BEGIN:VTIMEZONE');
  expect(logicalLines).toContain('TZID:Asia/Tokyo');
  expect(logicalLines).toContain('TZOFFSETFROM:+0900');
  expect(logicalLines).toContain('TZOFFSETTO:+0900');
  expect(logicalLines).toContain('TZNAME:JST');
  expect(logicalLines).toContain('END:VTIMEZONE');

  expect(
    logicalLines.filter((line) => line.startsWith('PRODID:')),
  ).toHaveLength(1);

  expect(
    logicalLines.filter((line) => line === 'BEGIN:VCALENDAR'),
  ).toHaveLength(1);

  expect(
    logicalLines.filter((line) => line === 'END:VCALENDAR'),
  ).toHaveLength(1);

  const expectedCount = days.reduce(
    (count, day) => count + day.spots.length + 1,
    0,
  );

  expect(expectedCount).toBeGreaterThanOrEqual(4);

  expect(
    logicalLines.filter((line) => line === 'BEGIN:VEVENT'),
  ).toHaveLength(expectedCount);

  expect(
    logicalLines.filter((line) => line === 'END:VEVENT'),
  ).toHaveLength(expectedCount);

  const events = calendarEvents(calendar);

  expect(events).toHaveLength(expectedCount);

  const uids = new Set<string>();

  const localTimePattern =
    /^\d{8}T(?:[01]\d|2[0-3])[0-5]\d[0-5]\d$/u;

  for (const event of events) {
    const uid = eventProperty(event, 'UID:');
    const stamp = eventProperty(event, 'DTSTAMP:');
    const start = eventProperty(event, 'DTSTART;TZID=Asia/Tokyo:');
    const end = eventProperty(event, 'DTEND;TZID=Asia/Tokyo:');

    expect(uid.length).toBeGreaterThan(0);
    expect(uids.has(uid)).toBe(false);
    uids.add(uid);

    expect(stamp).toMatch(/^\d{8}T\d{6}Z$/u);
    expect(start).toMatch(localTimePattern);
    expect(end).toMatch(localTimePattern);
    expect(end > start).toBe(true);

    expect(eventProperty(event, 'SUMMARY:').length).toBeGreaterThan(0);
    expect(eventProperty(event, 'LOCATION:').length).toBeGreaterThan(0);
    expect(eventProperty(event, 'URL:')).toMatch(/^https:\/\//u);

    expect(
      event.some((line) => line.startsWith('DESCRIPTION:')),
    ).toBe(true);
  }

  expect(uids.size).toBe(expectedCount);

  let cursor = 0;

  for (const [index, day] of days.entries()) {
    const date = dates[index]!;

    for (const item of day.spots) {
      const event = events[cursor]!;
      const poi = POI_MAP[item.poiId]!;

      cursor += 1;

      expect(poi).toBeDefined();

      const expectedUidPrefix =
        `${season}-${date}-poi-${encodeURIComponent(item.poiId)}-`;

      expect(
        eventProperty(event, 'UID:').startsWith(expectedUidPrefix),
      ).toBe(true);

      expect(eventProperty(event, 'SUMMARY:')).toBe(
        unfoldIcs(escapeIcsText(`第${day.day}天 · ${poi.nameZh}`)),
      );

      expect(event).not.toContain('BEGIN:VALARM');
    }

    const hotelEvent = events[cursor]!;
    cursor += 1;

    const hotelType = day.hotel.isPrivateOnsen
      ? '私汤旅馆入住'
      : '酒店入住';

    const hour = day.hotel.isPrivateOnsen ? '17' : '20';

    expect(eventProperty(hotelEvent, 'UID:')).toBe(
      `${season}-${date}-hotel-1@seichi-junrei.local`,
    );

    expect(eventProperty(hotelEvent, 'SUMMARY:')).toBe(
      unfoldIcs(
        escapeIcsText(
          `第${day.day}天 · ${hotelType} · ${day.hotel.nameZh}`,
        ),
      ),
    );

    expect(hotelEvent).toContain(
      `DTSTART;TZID=Asia/Tokyo:${date}T${hour}0000`,
    );

    expect(hotelEvent).toContain(
      `DTEND;TZID=Asia/Tokyo:${date}T${hour}3000`,
    );

    expect(hotelEvent.join('\r\n')).toContain(
      'BEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:-PT30M\r\n',
    );

    expect(hotelEvent).toContain('END:VALARM');

    expect(eventProperty(hotelEvent, 'LOCATION:')).toBe(
      unfoldIcs(
        escapeIcsText(
          [day.hotel.nameJa || day.hotel.nameZh, day.hotel.area]
            .filter(Boolean)
            .join(' '),
        ),
      ),
    );
  }

  expect(cursor).toBe(events.length);

  expect(
    logicalLines.filter((line) => line === 'BEGIN:VALARM'),
  ).toHaveLength(days.length);

  expect(
    logicalLines.filter((line) => line === 'END:VALARM'),
  ).toHaveLength(days.length);
}

function createSharePayload(): SharePayload {
  const first = ALL_POIS[0]!;
  const second = ALL_POIS[1]!;
  const third = ALL_POIS[2]!;
  const fourth = ALL_POIS[3]!;

  return {
    v: 1,
    season: 'winter',
    itineraries: {
      winter: [
        {
          day: 1,
          poiIds: [third.id, first.id, second.id],
          hotelNameZh: '雪灯之宿 · 露天风吕套房',
          notes: {
            [third.id]: '先去车站寄存行李，再步行到观景台。',
            [first.id]: '日落前 30 分钟抵达。\n带上 35mm 镜头 📷',
            [second.id]: '保留预约编号 A+B / 50% #夜景 & 温泉',
          },
        },
        {
          day: 2,
          poiIds: [fourth.id, second.id],
          hotelNameZh: '北国旅馆「白桦」',
          notes: {
            [fourth.id]: '午后乘车，车窗右侧靠海。',
          },
        },
      ],
      summer: [
        {
          day: 1,
          poiIds: [second.id, fourth.id, first.id],
          hotelNameZh: '夏川町屋旅宿',
          notes: {
            [second.id]: '傍晚去河岸，预留拍摄烟花的时间。',
            [fourth.id]: '注文は抹茶パフェと冷たいほうじ茶。',
          },
        },
      ],
    },
    stamps: [
      {
        poiId: third.id,
        stampDesignId: third.stampDesignId,
        collectedAt: '2027-01-22T09:15:00+09:00',
        season: 'winter',
        diaryNote: '清晨的新雪还没有脚印。',
        weatherTag: '小雪',
      },
      {
        poiId: first.id,
        stampDesignId: first.stampDesignId,
        collectedAt: '2027-01-22T16:40:00+09:00',
        season: 'winter',
        diaryNote: '列车穿过桥面时，正好亮起第一盏路灯。🌉',
      },
      {
        poiId: fourth.id,
        stampDesignId: fourth.stampDesignId,
        collectedAt: '2027-07-18T13:20:00+09:00',
        season: 'summer',
        diaryNote: '雨后喝了一杯冰茶。\n風鈴の音が聞こえた。',
        weatherTag: '阵雨转晴',
      },
    ],
  };
}

describe('TSP 大圆距离与交通时间', () => {
  it('东京站至札幌站的大圆距离在 820 至 850 公里之间', () => {
    const distance = haversineKm(
      tokyo.lat,
      tokyo.lng,
      sapporo.lat,
      sapporo.lng,
    );

    expect(distance).toBeGreaterThanOrEqual(820);
    expect(distance).toBeLessThanOrEqual(850);
    expect(distance).toBeCloseTo(referenceLegKm(tokyo, sapporo), 7);

    const reverse = haversineKm(
      sapporo.lat,
      sapporo.lng,
      tokyo.lat,
      tokyo.lng,
    );

    expect(reverse).toBeCloseTo(distance, 10);
  });

  it('同一坐标的距离为零，对跖点距离等于半个地球大圆周长', () => {
    expect(
      haversineKm(tokyo.lat, tokyo.lng, tokyo.lat, tokyo.lng),
    ).toBe(0);

    expect(haversineKm(0, 0, 0, 180)).toBeCloseTo(
      Math.PI * 6371,
      7,
    );
  });

  it('跨越国际日期变更线时采用较短的经度圆弧', () => {
    const crossing = haversineKm(0, 179.5, 0, -179.5);
    const oneDegree = (Math.PI * 6371) / 180;

    expect(crossing).toBeCloseTo(oneDegree, 8);
    expect(crossing).toBeGreaterThan(111);
    expect(crossing).toBeLessThan(112);
  });

  it('开放路线只累计相邻点间里程，不额外连接末点与起点', () => {
    const ids = ['tokyo', 'sendai', 'hakodate', 'sapporo'];

    const expected = referenceRouteKm([
      tokyo,
      sendai,
      hakodate,
      sapporo,
    ]);

    const actual = calculateRouteDistanceKm(ids, stationMap);

    expect(actual).toBeCloseTo(expected, 7);

    const closedDistance =
      expected + referenceLegKm(sapporo, tokyo);

    expect(actual).toBeLessThan(closedDistance);
    expect(closedDistance - actual).toBeCloseTo(
      referenceLegKm(sapporo, tokyo),
      7,
    );
  });

  it('交通时间按步行、市内交通、区域铁路和城际铁路分段累计', () => {
    const distances = [0, 0.5, 1, 15, 47.5, 80, 235];

    expect(distances.map(estimateTravelMinutes)).toEqual([
      0,
      6,
      12,
      45.6,
      75.6,
      105.6,
      165.6,
    ]);

    for (const boundary of [1, 15, 80]) {
      const before = estimateTravelMinutes(boundary - 0.1);
      const at = estimateTravelMinutes(boundary);
      const after = estimateTravelMinutes(boundary + 0.1);

      expect(before).toBeLessThan(at);
      expect(after).toBeGreaterThan(at);
    }
  });

  it('负数与非有限距离不会产生负交通时间或非有限结果', () => {
    expect(
      [-1, -300, Number.NaN, Infinity, -Infinity].map(
        estimateTravelMinutes,
      ),
    ).toEqual([0, 0, 0, 0, 0]);
  });
});

describe('TSP 单日路线优化', () => {
  it('严格缩短东京、函馆、京都、札幌、大阪、仙台的折返路线', () => {
    const input = [...backtrackingIds];
    const originalSnapshot = [...input];

    const result = optimizeRouteTsp(input, stationMap);

    expect(input).toEqual(originalSnapshot);
    expect(result.originalOrder).toEqual(originalSnapshot);

    expectSamePoints(result.optimizedOrder, originalSnapshot);

    expect(result.optimizedOrder).not.toEqual(originalSnapshot);

    const expectedOriginal = referenceRouteKm(
      backtrackingStations,
    );

    const expectedOptimized = referenceRouteKm(
      result.optimizedOrder.map((id) => stationMap[id]!),
    );

    expect(result.originalDistanceKm).toBe(
      round2(expectedOriginal),
    );

    expect(result.optimizedDistanceKm).toBe(
      round2(expectedOptimized),
    );

    expect(result.optimizedDistanceKm).toBeLessThan(
      result.originalDistanceKm,
    );

    expect(result.savedDistanceKm).toBeGreaterThan(0);
    expect(result.estimatedSavedMinutes).toBeGreaterThan(0);

    expect(result.savedDistanceKm).toBe(
      round2(
        result.originalDistanceKm - result.optimizedDistanceKm,
      ),
    );

    expect(result.estimatedSavedMinutes).toBe(
      round2(
        estimateTravelMinutes(result.originalDistanceKm) -
          estimateTravelMinutes(result.optimizedDistanceKm),
      ),
    );

    const northboundDistance = referenceRouteKm([
      osaka,
      kyoto,
      tokyo,
      sendai,
      hakodate,
      sapporo,
    ]);

    expect(result.optimizedDistanceKm).toBeLessThanOrEqual(
      round2(northboundDistance),
    );
  });

  it('keepStart 为 true 时固定东京站并优化后续访问顺序', () => {
    const result = optimizeRouteTsp(
      [...backtrackingIds],
      stationMap,
      { keepStart: true },
    );

    expect(result.originalOrder[0]).toBe('tokyo');
    expect(result.optimizedOrder[0]).toBe('tokyo');
    expectSamePoints(result.optimizedOrder, backtrackingIds);

    expect(result.optimizedDistanceKm).toBeLessThan(
      result.originalDistanceKm,
    );

    expect(result.savedDistanceKm).toBeGreaterThan(0);
  });

  it('同时锁定首尾时保留东京站和仙台站，并缩短内部折返', () => {
    const result = optimizeRouteTsp(
      [...backtrackingIds],
      stationMap,
      {
        keepStart: true,
        keepEnd: true,
      },
    );

    expect(result.optimizedOrder[0]).toBe('tokyo');

    expect(
      result.optimizedOrder[result.optimizedOrder.length - 1],
    ).toBe('sendai');

    expectSamePoints(result.optimizedOrder, backtrackingIds);

    expect(result.optimizedDistanceKm).toBeLessThan(
      result.originalDistanceKm,
    );
  });

  it('空路线返回空顺序与全部为零的距离、节省时间', () => {
    expectUnchangedRoute([], 0);
  });

  it('单点路线完整保留唯一景点且里程为零', () => {
    expectUnchangedRoute(['tokyo'], 0);
  });

  it('两点路线等长时保留原顺序并返回准确里程', () => {
    expectUnchangedRoute(
      ['sapporo', 'tokyo'],
      referenceLegKm(sapporo, tokyo),
    );
  });

  it('按首次出现顺序去重，并排除缺失、继承属性及非法坐标', () => {
    const invalidMap: Record<string, Spot> = {
      ...stationMap,
      'invalid-lat': {
        ...tokyo,
        id: 'invalid-lat',
        lat: Number.NaN,
      },
      'invalid-lng': {
        ...sendai,
        id: 'invalid-lng',
        lng: 181,
      },
    };

    const input = [
      'tokyo',
      '',
      'missing-station',
      'tokyo',
      'constructor',
      '   ',
      'invalid-lat',
      'sapporo',
      'invalid-lng',
      'sapporo',
    ];

    const result = optimizeRouteTsp(input, invalidMap);
    const expectedKm = referenceLegKm(tokyo, sapporo);

    expect(result.originalOrder).toEqual(['tokyo', 'sapporo']);
    expect(result.optimizedOrder).toEqual(['tokyo', 'sapporo']);
    expect(result.originalDistanceKm).toBe(round2(expectedKm));
    expect(result.optimizedDistanceKm).toBe(round2(expectedKm));
    expect(result.savedDistanceKm).toBe(0);

    expect(
      calculateRouteDistanceKm(input, invalidMap),
    ).toBeCloseTo(expectedKm, 7);
  });
});

describe('TSP 跨日路线优化', () => {
  it('跨日动态规划计入相邻日期接驳，并保持每天原有景点集合', () => {
    const days = [
      { day: 3, poiIds: ['sapporo', 'hakodate'] },
      { day: 1, poiIds: ['kyoto', 'osaka'] },
      { day: 2, poiIds: ['sendai', 'tokyo'] },
    ];

    const snapshot = days.map((day) => ({
      day: day.day,
      poiIds: [...day.poiIds],
    }));

    const result = optimizeMultiDayRoute(days, stationMap);

    expect(days).toEqual(snapshot);
    expect(result.updates).toHaveLength(days.length);

    expect(result.updates.map((update) => update.day)).toEqual([
      1,
      2,
      3,
    ]);

    for (const update of result.updates) {
      const original = snapshot.find(
        (day) => day.day === update.day,
      )!;

      expect(original).toBeDefined();
      expectSamePoints(update.orderedPoiIds, original.poiIds);
    }

    expect(result.updates).toEqual([
      {
        day: 1,
        orderedPoiIds: ['osaka', 'kyoto'],
      },
      {
        day: 2,
        orderedPoiIds: ['tokyo', 'sendai'],
      },
      {
        day: 3,
        orderedPoiIds: ['hakodate', 'sapporo'],
      },
    ]);

    const originalKm = referenceRouteKm([
      kyoto,
      osaka,
      sendai,
      tokyo,
      sapporo,
      hakodate,
    ]);

    const optimizedKm = referenceRouteKm([
      osaka,
      kyoto,
      tokyo,
      sendai,
      hakodate,
      sapporo,
    ]);

    expect(result.totalOriginalKm).toBe(round2(originalKm));
    expect(result.totalOptimizedKm).toBe(round2(optimizedKm));

    expect(result.totalOptimizedKm).toBeLessThanOrEqual(
      result.totalOriginalKm,
    );

    expect(result.totalOptimizedKm).toBeLessThan(
      result.totalOriginalKm,
    );

    expect(result.savedKm).toBe(
      round2(result.totalOriginalKm - result.totalOptimizedKm),
    );

    expect(result.savedKm).toBeGreaterThan(0);
    expect(result.estimatedSavedMinutes).toBeGreaterThan(0);

    expect(result.estimatedSavedMinutes).toBe(
      round2(
        estimateTravelMinutes(result.totalOriginalKm) -
          estimateTravelMinutes(result.totalOptimizedKm),
      ),
    );
  });

  it('跨越日期缺口时不虚构接驳，并允许同一景点在不同日期出现', () => {
    const result = optimizeMultiDayRoute(
      [
        { day: 1, poiIds: ['tokyo'] },
        { day: 3, poiIds: ['sapporo'] },
        { day: 4, poiIds: ['sapporo'] },
        { day: 5, poiIds: [] },
      ],
      stationMap,
    );

    expect(result).toEqual({
      updates: [
        { day: 1, orderedPoiIds: ['tokyo'] },
        { day: 3, orderedPoiIds: ['sapporo'] },
        { day: 4, orderedPoiIds: ['sapporo'] },
        { day: 5, orderedPoiIds: [] },
      ],
      totalOriginalKm: 0,
      totalOptimizedKm: 0,
      savedKm: 0,
      estimatedSavedMinutes: 0,
    });
  });

  it('相邻两天各有一个景点时总里程等于两点之间的接驳距离', () => {
    const result = optimizeMultiDayRoute(
      [
        { day: 7, poiIds: ['tokyo'] },
        { day: 8, poiIds: ['sapporo'] },
      ],
      stationMap,
    );

    const expected = round2(referenceLegKm(tokyo, sapporo));

    expect(result.totalOriginalKm).toBe(expected);
    expect(result.totalOptimizedKm).toBe(expected);
    expect(result.savedKm).toBe(0);
    expect(result.estimatedSavedMinutes).toBe(0);

    expect(result.updates).toEqual([
      { day: 7, orderedPoiIds: ['tokyo'] },
      { day: 8, orderedPoiIds: ['sapporo'] },
    ]);
  });

  it('空的多日输入返回完整的零值汇总', () => {
    expect(optimizeMultiDayRoute([], stationMap)).toEqual({
      updates: [],
      totalOriginalKm: 0,
      totalOptimizedKm: 0,
      savedKm: 0,
      estimatedSavedMinutes: 0,
    });
  });
});

describe('KML 2.2 行程导出', () => {
  it('真实冬季前三天包含 XML 声明、KML 命名空间和三个独立文件夹', () => {
    const days = WINTER_DAYS.slice(0, 3);
    const kml = generateItineraryKml('winter', days, POI_MAP);

    expect(days).toHaveLength(3);

    expect(kml.startsWith('<?xml version="1.0"')).toBe(true);

    expect(kml).toMatch(
      /^<\?xml version="1\.0" encoding="UTF-8"\?>\s*<kml xmlns="http:\/\/www\.opengis\.net\/kml\/2\.2">\s*<Document>/u,
    );

    expect(kml).toContain(
      'xmlns="http://www.opengis.net/kml/2.2"',
    );

    expect(kml.match(/<Document>/gu)).toHaveLength(1);
    expect(kml.match(/<\/Document>/gu)).toHaveLength(1);
    expect(kml.match(/<Folder>/gu)).toHaveLength(3);
    expect(kml.match(/<\/Folder>/gu)).toHaveLength(3);

    expect(kml).toContain('<LineString>');
    expect(kml).toMatch(/<\/Document>\s*<\/kml>$/u);

    const folders = captures(
      kml,
      /<Folder>([\s\S]*?)<\/Folder>/g,
    );

    expect(folders).toHaveLength(3);

    for (const [index, day] of days.entries()) {
      const name =
        `第${day.day}天 · ${day.dateLabel} · ${day.title}`;

      expect(folders[index]).toContain(
        `<name>${escapeXml(name)}</name>`,
      );
    }
  });

  it('逐项验证所有景点和折线坐标均为经度、纬度、海拔，并保持访问顺序', () => {
    const days = WINTER_DAYS.slice(0, 3);
    const kml = generateItineraryKml('winter', days, POI_MAP);

    const folders = captures(
      kml,
      /<Folder>([\s\S]*?)<\/Folder>/g,
    );

    expect(folders).toHaveLength(3);

    const expectedAllCoordinates: string[] = [];
    let expectedPointCount = 0;
    let expectedLineCount = 0;

    for (const [index, day] of days.entries()) {
      const folder = folders[index]!;

      expect(day.spots.length).toBeGreaterThan(0);

      const expectedPoints = day.spots.map((item) => {
        const poi = POI_MAP[item.poiId]!;

        expect(poi, `景点 ${item.poiId} 必须存在`).toBeDefined();

        return `${poi.lng},${poi.lat},0`;
      });

      const actualPoints = captures(
        folder,
        /<Point>\s*<coordinates>([^<]*)<\/coordinates>\s*<\/Point>/g,
      );

      expect(actualPoints).toEqual(expectedPoints);

      for (const [pointIndex, coordinate] of
        actualPoints.entries()) {
        const poi = POI_MAP[day.spots[pointIndex]!.poiId]!;
        const values = coordinate.split(',').map(Number);

        expect(values).toHaveLength(3);
        expect(values[0]).toBe(poi.lng);
        expect(values[1]).toBe(poi.lat);
        expect(values[2]).toBe(0);

        expect(values[0]).toBeGreaterThanOrEqual(122);
        expect(values[0]).toBeLessThanOrEqual(146);
        expect(values[1]).toBeGreaterThanOrEqual(24);
        expect(values[1]).toBeLessThanOrEqual(46);
      }

      const actualLines = captures(
        folder,
        /<LineString>[\s\S]*?<coordinates>([^<]*)<\/coordinates>[\s\S]*?<\/LineString>/g,
      );

      const expectedLines =
        expectedPoints.length >= 2
          ? [expectedPoints.join(' ')]
          : [];

      expect(actualLines).toEqual(expectedLines);

      expectedAllCoordinates.push(
        ...expectedPoints,
        ...expectedLines,
      );

      expectedPointCount += expectedPoints.length;
      expectedLineCount += expectedLines.length;
    }

    expect(expectedLineCount).toBeGreaterThan(0);
    expect(expectedPointCount).toBeGreaterThanOrEqual(3);

    expect(kml.match(/<Point>/gu)).toHaveLength(
      expectedPointCount,
    );

    expect(kml.match(/<LineString>/gu)).toHaveLength(
      expectedLineCount,
    );

    expect(
      captures(kml, /<coordinates>([^<]*)<\/coordinates>/g),
    ).toEqual(expectedAllCoordinates);
  });

  it('严格转义 XML 五种保留字符并替换 XML 1.0 禁止的控制字符', () => {
    const raw = `& < > " '`;

    expect(escapeXml(raw)).toBe(
      '&amp; &lt; &gt; &quot; &apos;',
    );

    expect(escapeXml('A&B <東京> "北" \'南\'')).toBe(
      'A&amp;B &lt;東京&gt; &quot;北&quot; &apos;南&apos;',
    );

    const escaped = escapeXml(raw);

    const withoutEntities = escaped.replace(
      /&(?:amp|lt|gt|quot|apos);/gu,
      '',
    );

    expect(withoutEntities).not.toMatch(/[&<>"']/u);

    expect(
      escapeXml('𠮷🚆\t\n\r\u0000\u000B\uD800\uFFFF'),
    ).toBe(`𠮷🚆\t\n\r${'\uFFFD'.repeat(4)}`);
  });

  it('自定义标题与笔记不能提前关闭 CDATA 或插入新的 XML 节点', () => {
    const original = WINTER_DAYS[0]!;

    const edited: DayPlan = {
      ...original,
      title: 'A & B <札幌>',
      spots: [
        {
          ...original.spots[0]!,
          customNote:
            ']]><foreign> "新" & \'旧\'\r\n第二行',
        },
      ],
    };

    const kml = generateItineraryKml(
      'winter',
      [edited],
      POI_MAP,
    );

    expect(kml).toContain(
      'A &amp; B &lt;札幌&gt;</name>',
    );

    expect(kml).toContain(
      '个人笔记：]]&gt;&lt;foreign&gt; &quot;新&quot; &amp; &apos;旧&apos;<br/>第二行',
    );

    expect(kml).not.toContain('<foreign>');
    expect(kml).not.toContain(']]><foreign>');

    expect(kml.match(/<Point>/gu)).toHaveLength(1);
    expect(kml).not.toContain('<LineString>');

    expect(kml.match(/<!\[CDATA\[/gu)).toHaveLength(2);
    expect(kml.match(/\]\]>/gu)).toHaveLength(2);
  });
});

describe('RFC 5545 日历导出', () => {
  it('冬季前两天使用东京时区、20270122 起始日期和逐晚酒店入住事件', () => {
    const days = WINTER_DAYS.slice(0, 2);

    const calendar = generateItineraryIcs(
      'winter',
      days,
      POI_MAP,
    );

    expect(calendar).toContain(
      'DTSTART;TZID=Asia/Tokyo:20270122',
    );

    expect(calendar).toContain(
      'DTSTART;TZID=Asia/Tokyo:20270123',
    );

    expectValidCalendar(
      'winter',
      days,
      ['20270122', '20270123'],
      calendar,
    );
  });

  it('夏季前两天使用东京时区、20270718 起始日期和逐晚酒店入住事件', () => {
    const days = SUMMER_DAYS.slice(0, 2);

    const calendar = generateItineraryIcs(
      'summer',
      days,
      POI_MAP,
    );

    expect(calendar).toContain(
      'DTSTART;TZID=Asia/Tokyo:20270718',
    );

    expect(calendar).toContain(
      'DTSTART;TZID=Asia/Tokyo:20270719',
    );

    expectValidCalendar(
      'summer',
      days,
      ['20270718', '20270719'],
      calendar,
    );
  });

  it('TEXT 属性正确转义反斜杠、逗号、分号和三种换行形式', () => {
    const raw = '甲\\乙,丙;丁\r\n戊\r己\n庚';

    expect(escapeIcsText(raw)).toBe(
      '甲\\\\乙\\,丙\\;丁\\n戊\\n己\\n庚',
    );

    expect(escapeIcsText('札幌\u0000駅\u0007')).toBe(
      '札幌\uFFFD駅\uFFFD',
    );
  });

  it('按 UTF-8 字节折行且不拆分汉字、代理对和接续行空格', () => {
    const firstLine = '旅'.repeat(25);
    const emoji = '🎐'.repeat(19);
    const raw = firstLine + emoji;

    const folded = escapeIcsText(raw);

    expect(folded).toBe(
      `${firstLine}\r\n ${'🎐'.repeat(18)}\r\n 🎐`,
    );

    const physicalLines = folded.split('\r\n');

    expect(physicalLines).toHaveLength(3);

    expect(
      physicalLines.map((line) => Buffer.byteLength(line, 'utf8')),
    ).toEqual([75, 73, 5]);

    expect(physicalLines[1]!.startsWith(' ')).toBe(true);
    expect(physicalLines[2]!.startsWith(' ')).toBe(true);
    expect(unfoldIcs(folded)).toBe(raw);
  });

  it('全角时刻与翌日标记生成准确的跨午夜起止时间', () => {
    const first = WINTER_DAYS[0]!;

    const edited: DayPlan = {
      ...first,
      spots: [
        {
          ...first.spots[0]!,
          timeSlot: '２３：４５～翌日０：１５',
          stayMinutes: 30,
        },
      ],
    };

    const calendar = generateItineraryIcs(
      'winter',
      [edited],
      POI_MAP,
    );

    const events = calendarEvents(calendar);

    expect(events).toHaveLength(2);

    expect(events[0]).toContain(
      'DTSTART;TZID=Asia/Tokyo:20270122T234500',
    );

    expect(events[0]).toContain(
      'DTEND;TZID=Asia/Tokyo:20270123T001500',
    );

    expect(events[0]!.join('\r\n')).toContain(
      '预计停留：30 分钟',
    );
  });

  it('同日重复访问产生独立 UID，自定义换行无法伪造额外事件', () => {
    const first = WINTER_DAYS[0]!;
    const item = first.spots[0]!;

    const edited: DayPlan = {
      ...first,
      spots: [
        {
          ...item,
          timeSlot: '09:00-10:00',
          customNote:
            '上午记录\r\nBEGIN:VEVENT\r\nSUMMARY:额外日程\r\nEND:VEVENT',
        },
        {
          ...item,
          timeSlot: '16:00-17:00',
        },
      ],
    };

    const calendar = generateItineraryIcs(
      'winter',
      [edited],
      POI_MAP,
    );

    const events = calendarEvents(calendar);

    expect(events).toHaveLength(3);

    const firstUid = eventProperty(events[0]!, 'UID:');
    const secondUid = eventProperty(events[1]!, 'UID:');

    expect(firstUid).not.toBe(secondUid);
    expect(firstUid).toMatch(/-1@seichi-junrei\.local$/u);
    expect(secondUid).toMatch(/-2@seichi-junrei\.local$/u);

    expect(events[0]!.join('\r\n')).toContain(
      '上午记录\\nBEGIN:VEVENT\\nSUMMARY:额外日程\\nEND:VEVENT',
    );

    expect(
      unfoldIcs(calendar)
        .split('\r\n')
        .filter((line) => line === 'BEGIN:VEVENT'),
    ).toHaveLength(3);
  });
});

describe('URL 压缩分享码与二维码', () => {
  it('自定义双季顺序、酒店、笔记和多条朱印记录经过压缩后深度无损还原', () => {
    const payload = createSharePayload();
    const original = createSharePayload();

    expect(payload.itineraries.winter).toHaveLength(2);
    expect(payload.itineraries.summer).toHaveLength(1);
    expect(payload.stamps).toHaveLength(3);

    expect(payload.itineraries.winter[0]!.poiIds).toEqual([
      ALL_POIS[2]!.id,
      ALL_POIS[0]!.id,
      ALL_POIS[1]!.id,
    ]);

    const code = encodeSharePayload(payload);

    expect(code).toMatch(/^[A-Za-z0-9+-]+$/u);
    expect(code.length).toBeGreaterThan(0);

    expect(decodeSharePayload(code)).toEqual(original);
    expect(decodeSharePayload(encodeSharePayload(payload))).toEqual(
      payload,
    );

    expect(payload).toEqual(original);
  });

  it('百分号编码和表单对加号的空格转换均可无损还原', () => {
    const payload = createSharePayload();
    const code = encodeSharePayload(payload);

    expect(
      decodeSharePayload(encodeURIComponent(code)),
    ).toEqual(payload);

    const encodedEveryCharacter = Array.from(
      code,
      (character) =>
        `%${character.charCodeAt(0).toString(16).padStart(2, '0')}`,
    ).join('');

    expect(decodeSharePayload(encodedEveryCharacter)).toEqual(
      payload,
    );

    expect(
      decodeSharePayload(code.replace(/\+/gu, ' ')),
    ).toEqual(payload);
  });

  it('空码、截断、非法字符、错误百分号编码和超长输入均安全返回 null', () => {
    const code = encodeSharePayload(createSharePayload());

    const damagedCodes = [
      '',
      '   ',
      '%',
      '%E0%A4%A',
      'not/a/valid/code',
      code.slice(0, Math.floor(code.length / 2)),
      `${code.slice(0, 5)}!${code.slice(6)}`,
      'A'.repeat(512 * 1024 + 1),
    ];

    for (const damaged of damagedCodes) {
      expect(
        decodeSharePayload(damaged),
        `长度为 ${damaged.length} 的损坏分享码必须被拒绝`,
      ).toBeNull();
    }
  });

  it('篡改压缩流首标记或追加合法字母时拒绝非完整规范编码', () => {
    const payload = createSharePayload();
    const code = encodeSharePayload(payload);

    expect(decodeSharePayload(code)).toEqual(payload);

    // w 的高两位为 11，对应不允许的首标记。
    const changedHeader = `w${code.slice(1)}`;

    expect(changedHeader).not.toBe(code);
    expect(changedHeader).toMatch(/^[A-Za-z0-9+-]+$/u);

    expect(decodeSharePayload(changedHeader)).toBeNull();
    expect(decodeSharePayload(`${code}A`)).toBeNull();
    expect(decodeSharePayload(`${code}AAAA`)).toBeNull();
  });

  it('编码器拒绝重复天序、越界日期以及不安全的景点键', () => {
    const payload = createSharePayload();
    const firstDay = payload.itineraries.winter[0]!;

    const duplicateDays: SharePayload = {
      ...payload,
      itineraries: {
        ...payload.itineraries,
        winter: [firstDay, { ...firstDay }],
      },
    };

    const invalidDate: SharePayload = {
      ...payload,
      itineraries: {
        ...payload.itineraries,
        winter: [{ ...firstDay, day: 31 }],
      },
    };

    const unsafeId: SharePayload = {
      ...payload,
      itineraries: {
        ...payload.itineraries,
        winter: [
          {
            ...firstDay,
            poiIds: ['constructor'],
          },
        ],
      },
    };

    expect(() => encodeSharePayload(duplicateDays)).toThrow(
      TypeError,
    );

    expect(() => encodeSharePayload(invalidDate)).toThrow(
      TypeError,
    );

    expect(() => encodeSharePayload(unsafeId)).toThrow(
      TypeError,
    );
  });

  it('buildShareUrl 生成含 ?share= 的合法 HTTPS 地址并可从查询参数还原', () => {
    const payload = createSharePayload();

    const link = buildShareUrl(
      payload,
      'https://junrei.test/travel/',
    );

    expect(link).toContain('?share=');

    const url = new URL(link);

    expect(url.protocol).toBe('https:');
    expect(url.origin).toBe('https://junrei.test');
    expect(url.pathname).toBe('/travel/');
    expect(url.searchParams.getAll('share')).toHaveLength(1);

    const code = url.searchParams.get('share');

    expect(code).toBe(encodeSharePayload(payload));
    expect(decodeSharePayload(code!)).toEqual(payload);

    const encodedParameter = url.search.slice('?share='.length);

    expect(decodeSharePayload(encodedParameter)).toEqual(payload);
  });

  it('替换已有分享参数时保留路径、其他参数和哈希，并移除 URL 中的凭据', () => {
    const payload = createSharePayload();

    const link = buildShareUrl(
      payload,
      'https://visitor:travel@junrei.test/atlas/?lang=ja&share=old&share=older&day=7#route',
    );

    const url = new URL(link);

    expect(url.username).toBe('');
    expect(url.password).toBe('');
    expect(url.origin).toBe('https://junrei.test');
    expect(url.pathname).toBe('/atlas/');
    expect(url.searchParams.get('lang')).toBe('ja');
    expect(url.searchParams.get('day')).toBe('7');
    expect(url.hash).toBe('#route');

    expect(url.searchParams.getAll('share')).toEqual([
      encodeSharePayload(payload),
    ]);

    expect(
      decodeSharePayload(url.searchParams.get('share')!),
    ).toEqual(payload);

    expect(() =>
      buildShareUrl(payload, 'file:///travel/index.html'),
    ).toThrow(TypeError);
  });

  it('真实分享链接可以生成具有完整 PNG 文件结构的正方形二维码', async () => {
    const payload: SharePayload = {
      v: 1,
      season: 'winter',
      itineraries: {
        winter: [
          {
            day: 1,
            poiIds: [ALL_POIS[0]!.id, ALL_POIS[1]!.id],
          },
        ],
        summer: [],
      },
      stamps: [],
    };

    const url = buildShareUrl(
      payload,
      'https://junrei.test/',
    );

    const dataUrl = await generateShareQrDataUrl(url);
    const prefix = 'data:image/png;base64,';

    expect(dataUrl.startsWith(prefix)).toBe(true);

    const base64 = dataUrl.slice(prefix.length);

    expect(base64).toMatch(/^[A-Za-z0-9+/]+={0,2}$/u);

    const png = Buffer.from(base64, 'base64');

    expect(png.length).toBeGreaterThan(100);

    expect(png.subarray(0, 8).toString('hex')).toBe(
      '89504e470d0a1a0a',
    );

    expect(png.readUInt32BE(8)).toBe(13);
    expect(png.toString('ascii', 12, 16)).toBe('IHDR');

    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);

    expect(width).toBeGreaterThanOrEqual(1024);
    expect(height).toBe(width);

    expect(
      png.toString('ascii', png.length - 8, png.length - 4),
    ).toBe('IEND');

    expect(
      png.subarray(png.length - 4).toString('hex'),
    ).toBe('ae426082');
  });

  it('二维码生成拒绝空链接及超过单张容量的 UTF-8 文本', async () => {
    await expect(
      generateShareQrDataUrl('   '),
    ).rejects.toThrow(TypeError);

    const excessive = '旅'.repeat(2364);

    expect(Buffer.byteLength(excessive, 'utf8')).toBe(7092);

    await expect(
      generateShareQrDataUrl(excessive),
    ).rejects.toThrow(RangeError);
  });
});

describe('全库数据契约冒烟测试', () => {
  it('至少收录 200 个不同 POI，且所有景点均具有一致的映射索引', () => {
    expect(ALL_POIS.length).toBeGreaterThanOrEqual(200);

    const ids = ALL_POIS.map((poi) => poi.id);

    expect(new Set(ids).size).toBe(ALL_POIS.length);
    expect(Object.keys(POI_MAP).sort()).toEqual([...ids].sort());

    for (const poi of ALL_POIS) {
      const indexed = POI_MAP[poi.id]!;

      expect(indexed, `POI_MAP 缺少 ${poi.id}`).toBeDefined();
      expect(indexed.id).toBe(poi.id);
      expect(indexed.lat).toBe(poi.lat);
      expect(indexed.lng).toBe(poi.lng);
    }
  });

  it('冬季与夏季各有 30 个连续且季节标识正确的日程', () => {
    const expectedDays = Array.from(
      { length: 30 },
      (_, index) => index + 1,
    );

    expect(WINTER_DAYS.length).toBe(30);
    expect(SUMMER_DAYS.length).toBe(30);

    expect(WINTER_DAYS.map((day) => day.day)).toEqual(
      expectedDays,
    );

    expect(SUMMER_DAYS.map((day) => day.day)).toEqual(
      expectedDays,
    );

    expect(
      WINTER_DAYS.every((day) => day.season === 'winter'),
    ).toBe(true);

    expect(
      SUMMER_DAYS.every((day) => day.season === 'summer'),
    ).toBe(true);
  });

  it('解析后的作品目录保留原 83 部并新增 6 部音乐巡礼共 89 个独立作品 ID，覆盖全部五个档位', () => {
    expect(RESOLVED_WORKS_CATALOG.length).toBe(89);

    const ids = RESOLVED_WORKS_CATALOG.map((work) => work.id);
    const idSet = new Set(ids);

    expect(idSet.size).toBe(89);

    for (const musicWorkId of [
      'kamitsubaki-studio',
      'kamitsubaki-city',
      'albemuth-sinsekai',
      'yorushika',
      'atarayo',
      'bokuyaba',
    ]) {
      expect(idSet.has(musicWorkId)).toBe(true);
    }

    expect(
      ids.every(
        (id) => typeof id === 'string' && id.trim().length > 0,
      ),
    ).toBe(true);

    const tiers = new Set(
      RESOLVED_WORKS_CATALOG.map((work) => work.tier),
    );

    expect(Array.from(tiers).sort((a, b) => a - b)).toEqual([
      1,
      2,
      3,
      4,
      5,
    ]);
  });
});
