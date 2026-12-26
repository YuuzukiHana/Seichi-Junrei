// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { ALL_POIS, POI_MAP } from '../../src/data/pois';
import { SHARE_POI_REGISTRY } from '../../src/data/poi-share-registry';
import { WINTER_DAYS } from '../../src/data/winter';
import { SUMMER_DAYS } from '../../src/data/summer';
import roads from '../../src/data/soya-road.json';
import {
  getSoyaBusGeometry, SOYA, SOYA_DAY, SOYA_STAY, SOYA_TIMETABLE,
  SOYA_TRANSFER, upgradeSoyaTemplate,
} from '../../src/data/soya-route';
import { useTravelStore } from '../../src/store/useTravelStore';
import type { DayPlan, Season } from '../../src/types/travel';
import type { SharePayload } from '../../src/types/store';
import { generateItineraryKml } from '../../src/utils/kml';
import {
  calculateRouteDistanceKm, haversineKm, optimizeMultiDayRoute, optimizeRouteTsp,
} from '../../src/utils/tsp';
import {
  decodeSharePayloadDetailed, decodeSharePayloadWithRegistry, encodeSharePayload,
} from '../../src/utils/share';

const common = [SOYA.terminal, SOYA.cape, SOYA.returnStop, SOYA.station];
const plans = { winter: WINTER_DAYS, summer: SUMMER_DAYS };
const ids = (day: DayPlan) => day.spots.map((spot) => spot.poiId);
const minutes = (clock: string) => {
  const [h, m] = clock.split(':').map(Number);
  return 60 * h + m;
};

// Only the fields that distinguished the pre-transfer template are needed.
// The old note and hotel text are deliberately replaced with personal edits.
function legacyDay(season: Season): DayPlan {
  const summer = season === 'summer';
  const day = structuredClone(plans[season][27]);
  day.title = summer ? '宗谷岬，六月二十四日的风' : '北纬45°31′，宗谷岬的《铃兰》终章';
  day.estimatedDailyCostJpy = summer ? 43300 : 35610;
  day.spots = [{
    poiId: SOYA.cape, timeSlot: summer ? '14:15–16:35' : '14:20–14:45',
    stayMinutes: summer ? 140 : 25, highlight: '旧路线', customNote: '我的拍摄备注',
  }];
  if (summer) day.spots.push({
    poiId: SOYA.ferry, timeSlot: '18:35–18:55', stayMinutes: 20,
    highlight: '渡轮入口', customNote: '我的船票备注',
  });
  day.hotel.bookingTip = '自订房间';
  day.transports = day.transports.filter((leg) => leg.mode === 'bus');
  day.transports.forEach((leg) => { leg.lineName = '宗谷巴士 天北宗谷岬线'; });
  return day;
}

describe.each(['winter', 'summer'] as const)('宗谷岬 Day 28 · %s', (season) => {
  const day = plans[season][27];
  const summer = season === 'summer';
  const expected = summer ? [...common, SOYA.ferry] : common;

  it('列车、步行、巴士与站牌候车时间逐段衔接', () => {
    expect(SOYA_DAY).toBe(28);
    expect(day.day).toBe(SOYA_DAY);
    expect(ids(day)).toEqual(expected);
    const [train, stationWalk, out, capeWalk, back, returnWalk, nextWalk] = day.transports.slice(1);
    expect(train).toMatchObject({ mode: 'limited-express', durationMin: 222, passCovered: summer });
    const [depart, arrive] = SOYA_TIMETABLE.outward[1].map(minutes);
    const [leave, returnAt] = SOYA_TIMETABLE.inward[2].map(minutes);
    expect([depart, arrive, leave, returnAt]).toEqual([810, 860, 920, 978]);
    expect([out.durationMin, back.durationMin]).toEqual([arrive - depart, returnAt - leave]);
    const slots = day.spots.map(({ timeSlot, stayMinutes }) => {
      const [start, end] = timeSlot.split('–').map(minutes);
      expect(end - start).toBe(stayMinutes);
      return [start, end];
    });
    const trainArrival = minutes('09:00') + train.durationMin;
    expect(SOYA_TRANSFER).toBe(48);
    expect(depart - trainArrival).toBe(SOYA_TRANSFER);
    expect(slots[0]).toEqual([trainArrival + stationWalk.durationMin, depart]);
    expect(SOYA_STAY).toBe(60);
    expect(leave - arrive).toBe(SOYA_STAY);
    expect(slots[1]).toEqual([arrive + 5, leave - 15]);
    expect(capeWalk.durationMin).toBe(10);
    expect(slots[2]).toEqual([slots[1][1] + 5, leave]);
    expect(slots[3]).toEqual([returnAt + returnWalk.durationMin, minutes('16:35')]);
    if (summer) expect(slots[4]).toEqual([slots[3][1] + nextWalk.durationMin, minutes('17:13')]);
  });

  it('预算只计一次火车、两次普通巴士，交通点不另收门票', () => {
    const buses = day.transports.filter((leg) => leg.mode === 'bus');
    expect(buses.map((leg) => [leg.costJpy, leg.passCovered])).toEqual([[1600, false], [1600, false]]);
    const fare = day.transports.reduce((sum, leg) => sum + leg.costJpy, 0);
    expect(fare).toBe(9220 + 3200);
    expect(day.estimatedDailyCostJpy).toBe(summer ? 43220 : 35720);
    expect(day.estimatedDailyCostJpy).toBe(day.hotel.estimatedNightJpy + fare + (summer ? 4800 : 5300));
    for (const id of [SOYA.terminal, SOYA.returnStop, SOYA.station]) {
      expect(ALL_POIS.filter((spot) => spot.id === id)).toHaveLength(1);
      expect(POI_MAP[id]).toMatchObject({ category: 'transit', region: 'hokkaido', estimatedCostJpy: 0 });
    }
  });

  it('单日与跨日优化都不反转有班次的顺序，里程沿双向公路累计', () => {
    const result = optimizeRouteTsp(expected, POI_MAP);
    expect(result.optimizedOrder).toEqual(expected);
    expect(result.savedDistanceKm).toBe(0);
    const adjacent = plans[season].slice(26, 29).map((plan) => ({ day: plan.day, poiIds: ids(plan) }));
    expect(optimizeMultiDayRoute(adjacent, POI_MAP).updates.find((u) => u.day === 28)?.orderedPoiIds).toEqual(expected);
    for (const [from, to, road] of [
      [SOYA.terminal, SOYA.cape, roads.outward],
      [SOYA.returnStop, SOYA.station, roads.inward],
    ] as const) {
      const a = POI_MAP[from], b = POI_MAP[to];
      const path = [[a.lat, a.lng], ...road, [b.lat, b.lng]];
      expect(road.length).toBeGreaterThan(50);
      expect(getSoyaBusGeometry(a, b)).toEqual(path);
      const distance = path.slice(1).reduce((sum, [lat, lng], i) =>
        sum + haversineKm(path[i][0], path[i][1], lat, lng), 0);
      expect(distance).toBeGreaterThan(haversineKm(a.lat, a.lng, b.lat, b.lng) + 5);
      expect(calculateRouteDistanceKm([from, to], POI_MAP)).toBeCloseTo(distance, 6);
    }
    expect(getSoyaBusGeometry(POI_MAP[SOYA.cape], POI_MAP[SOYA.returnStop])).toBeUndefined();
  });

  it('KML 保留停靠顺序与署名，不将跨海湾直线或道路节点导成景点', () => {
    const kml = generateItineraryKml(season, [day], POI_MAP);
    const points = expected.map((id) => `${POI_MAP[id].lng},${POI_MAP[id].lat},0`);
    const coords = (path: number[][]) => path.map(([lat, lng]) => `${lng},${lat},0`);
    expect(Array.from(kml.matchAll(/<Point><coordinates>(.*?)<\/coordinates>/g), (match) => match[1])).toEqual(points);
    const line = /<LineString>[\s\S]*?<coordinates>([^<]+)<\/coordinates>/.exec(kml);
    expect(line?.[1].split(/\s+/)).toEqual([
      points[0], ...coords(roads.outward), points[1], points[2], ...coords(roads.inward), ...points.slice(3),
    ]);
    expect(kml).toContain('CC BY 4.0');
  });

  it('旧路线补齐站点并保留私人笔记、住宿和已删除的备注，重复升级幂等', () => {
    const old = legacyDay(season);
    const upgraded = upgradeSoyaTemplate(old, day);
    expect(ids(upgraded)).toEqual(expected);
    expect(upgraded.transports).toEqual(day.transports);
    expect(upgraded.estimatedDailyCostJpy).toBe(day.estimatedDailyCostJpy);
    expect(upgraded.spots[1].customNote).toBe('我的拍摄备注');
    expect(upgraded.hotel.bookingTip).toBe('自订房间');
    if (summer) expect(upgraded.spots[4]).toMatchObject({ customNote: '我的船票备注', timeSlot: '16:53–17:13' });
    expect(upgradeSoyaTemplate(upgraded, day)).toBe(upgraded);
    delete old.spots[0].customNote;
    expect(upgradeSoyaTemplate(old, day).spots[1].customNote).toBeUndefined();
  });

  it('不覆盖手动删除、插入、改时和调序后的旧路线', () => {
    const old = legacyDay(season);
    const changed = [
      old.spots.slice(0, -1),
      [day.spots[0], ...old.spots],
      [{ ...old.spots[0], timeSlot: '14:00–14:30' }, ...old.spots.slice(1)],
    ];
    if (summer) changed.push(
      [...old.spots].reverse(),
      [old.spots[0], { ...old.spots[1], stayMinutes: 35 }],
    );
    for (const spots of changed) {
      const edited = { ...old, spots };
      expect(upgradeSoyaTemplate(edited, day)).toBe(edited);
    }
  });
});

it('导入两季旧版 JSON 时升级默认顺序并保留个人编辑，删改行程保持原样', () => {
  const initial = useTravelStore.getState();
  const archive = JSON.parse(initial.exportStateJson());
  try {
    for (const season of ['winter', 'summer'] as const) archive.itineraries[season][27] = legacyDay(season);
    expect(initial.importStateJson(JSON.stringify(archive)).ok).toBe(true);
    for (const season of ['winter', 'summer'] as const) {
      const restored = useTravelStore.getState().itineraries[season][27];
      expect(ids(restored)).toEqual(ids(plans[season][27]));
      expect(restored.spots[1].customNote).toBe('我的拍摄备注');
    }
    archive.itineraries.winter[27].spots = [];
    archive.itineraries.summer[27].spots.reverse();
    expect(initial.importStateJson(JSON.stringify(archive)).ok).toBe(true);
    expect(ids(useTravelStore.getState().itineraries.winter[27])).toEqual([]);
    expect(ids(useTravelStore.getState().itineraries.summer[27])).toEqual([SOYA.ferry, SOYA.cape]);
  } finally {
    useTravelStore.setState(initial, true);
  }
});

it('首次读取旧版浏览器存档，迁移两季并保留选定的跨年日期，不在读取时覆盖原档', async () => {
  const archive = JSON.parse(useTravelStore.getState().exportStateJson());
  archive.tripStartDates = { winter: '2031-12-10', summer: '2032-07-01' };
  for (const season of ['winter', 'summer'] as const) archive.itineraries[season][27] = legacyDay(season);
  const original = JSON.stringify(archive);
  const storage = {
    getItem: (key: string) => key === 'seichi-junrei-state-v1' ? original : null,
    setItem: vi.fn(),
  };
  vi.stubGlobal('window', { localStorage: storage, location: { search: '' } });
  vi.resetModules();
  try {
    const { useTravelStore: restored } = await import('../../src/store/useTravelStore');
    const { winter, summer } = restored.getState().itineraries;
    expect(ids(winter[27])).toEqual(common);
    expect(ids(summer[27])).toEqual([...common, SOYA.ferry]);
    expect(winter[27].dateISO).toBe('2032-01-06');
    expect(summer[27].dateISO).toBe('2032-07-28');
    expect(winter[27].spots[1].customNote).toBe('我的拍摄备注');
    expect(summer[27].spots[4].customNote).toBe('我的船票备注');
    expect(storage.setItem).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
    vi.resetModules();
  }
});

it('旧版 500 项索引仍能解码，依赖旧默认顺序的链接触发差异预览', () => {
  // Real v1 fixtures generated before appending the three transit stops.
  const indexed = decodeSharePayloadDetailed('N4IgxiBcCMA0IGcogO4nmyBtLAmAHLHrgJyy4AsArLBSSQLpPwCuUWD8ALu5yACbsqABmHwAZgA8AhgBsAFgAcQDAL5A');
  expect(indexed.payload?.itineraries.winter[0].poiIds).toEqual([SOYA.cape, SOYA.ferry, 'poi-music-senzokuike-bokuyaba']);
  expect(indexed.baselineMismatch).toBe(false);
  const omitted = decodeSharePayloadDetailed('N4IgxiBcCMA0IGcogO4nmyBtLAmAHLAAwC6J8ArlFuSAC7W0BGyAJgGa4Cc0RApuxABfIA');
  expect(omitted.encodedBaseline).toBe('df2910ef');
  expect(omitted.baselineMismatch).toBe(true);
  expect(omitted.payload?.itineraries.winter[0].poiIds).toEqual(common);
});

it('新增索引只追加，旧注册表拒绝越界，新版可解码改序后的分享', () => {
  expect(SHARE_POI_REGISTRY.slice(500, 503)).toEqual([SOYA.terminal, SOYA.returnStop, SOYA.station]);
  const payload: SharePayload = {
    v: 1, season: 'winter', stamps: [],
    itineraries: { winter: [{ day: 28, poiIds: common.slice().reverse() }], summer: [] },
  };
  const code = encodeSharePayload(payload);
  expect(decodeSharePayloadWithRegistry(code, SHARE_POI_REGISTRY.slice(0, 500))).toBeNull();
  expect(decodeSharePayloadWithRegistry(code, [...SHARE_POI_REGISTRY, 'future-item'])).toEqual(payload);
});
