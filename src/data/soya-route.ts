import type { DayPlan, DaySpotItem, Season, Spot, TransportLeg } from '../types/travel';
import roads from './soya-road.json';

/**
 * Timetable checked against Soya Bus's 2026-12-01 revision and HODA feed 20261225132727.
 * Stops from Soya Bus / Jorudan (HODA). The road sketch links the stops along MLIT
 * N13-24 roads. Both data sources are CC BY 4.0. See docs/soya-route.md.
 */
export const SOYA_DAY = 28;
export const SOYA = {
  terminal: 'poi-hokkaido-wakkanai-terminal',
  cape: 'poi-hokkaido-soya-cape',
  returnStop: 'poi-hokkaido-soya-return',
  station: 'poi-hokkaido-wakkanai-station',
  ferry: 'poi-hokkaido-wakkanai-ferry',
} as const;

export const SOYA_BUS_FARE = 1600;
export const SOYA_TRAIN_FARE = 9220;
export const SOYA_TIMETABLE = {
  validFrom: '2026-12-24',
  validThrough: '2027-12-22',
  outward: [['09:30', '10:20'], ['13:30', '14:20'], ['16:12', '17:02'], ['19:30', '20:20']],
  inward: [['07:21', '08:26'], ['11:04', '12:04'], ['15:20', '16:18'], ['19:16', '20:16']],
} as const;

const north = new Set<string>([SOYA.cape, SOYA.returnStop]);
const town = new Set<string>([SOYA.station, SOYA.terminal, SOYA.ferry]);

// Outbound and inbound buses take different streets south of the station.
// Never draw this leg as a straight line across Soya Bay.
export function getSoyaBusGeometry(from: Spot, to: Spot): [number, number][] | undefined {
  const path = town.has(from.id) && north.has(to.id) ? roads.outward
    : north.has(from.id) && town.has(to.id) ? roads.inward : undefined;
  if (!path) return undefined;
  return [[from.lat, from.lng], ...path.map(([lat, lng]): [number, number] => [lat, lng]), [to.lat, to.lng]];
}

/**
 * The former template only stored the monument (plus the ferry in summer).
 * Upgrade that exact itinerary shape after checking the undo anchor. A user
 * deleting, inserting, reordering or retiming a stop keeps their own plan.
 */
export function upgradeSoyaTemplate(day: DayPlan, current: DayPlan): DayPlan {
  const summer = day.season === 'summer';
  const oldCape = day.spots[0];
  const oldFerry = day.spots[1];
  if (day.day !== SOYA_DAY || day.day !== current.day || day.season !== current.season ||
      day.title !== (summer ? '宗谷岬，六月二十四日的风' : '北纬45°31′，宗谷岬的《铃兰》终章') ||
      day.spots.length !== (summer ? 2 : 1) || oldCape?.poiId !== SOYA.cape ||
      oldCape.timeSlot !== (summer ? '14:15–16:35' : '14:20–14:45') ||
      oldCape.stayMinutes !== (summer ? 140 : 25) ||
      day.estimatedDailyCostJpy !== (summer ? 43300 : 35610) ||
      (summer && (oldFerry?.poiId !== SOYA.ferry || oldFerry.timeSlot !== '18:35–18:55' || oldFerry.stayMinutes !== 20)) ||
      day.transports.filter((leg) => leg.mode === 'bus' && leg.lineName.includes('天北宗谷岬线')).length !== 2) {
    return day;
  }
  const oldNote = summer
    ? '14:15先完成纪念碑与背风方向的核心巡礼。确认较晚返程巴士后再延长停留至16:35。拍摄野花使用步道边缘视角，不踩草坡、不挖取铃兰，也不将八月的其他白花误认作故事日期的花期。'
    : '以冬季实际返程班次决定停留时长。只在碑前已清雪并开放的平地活动，避开覆雪草坡、海边岩石和封闭道路。拍照后至少提前10分钟回到返程站牌，远方岛影随当天能见度变化。';
  const spots = current.spots.map((stop) => {
    if (stop.poiId === SOYA.cape && oldCape.customNote !== oldNote) {
      const updated = { ...stop };
      if (oldCape.customNote === undefined) delete updated.customNote;
      else updated.customNote = oldCape.customNote;
      return updated;
    }
    if (stop.poiId === SOYA.ferry && oldFerry) return { ...oldFerry, timeSlot: stop.timeSlot };
    return { ...stop };
  });
  return {
    ...day, title: current.title, subtitle: current.subtitle,
    paceSummary: current.paceSummary, weatherSeasonalNote: current.weatherSeasonalNote,
    transports: current.transports.map((leg) => ({ ...leg })),
    estimatedDailyCostJpy: current.estimatedDailyCostJpy,
    hotel: summer && day.hotel.bookingTip === '盂兰盆节及离岛旺季连续预订8月14日、15日两晚，一位成人独住的整间含税预算26000日元。选择可取消的同房型，确认清晨05:00可离开酒店、返航延误后的晚归手续及行李保管安排。'
      ? { ...day.hotel, bookingTip: current.hotel.bookingTip } : day.hotel,
    dayPlanB: current.dayPlanB, spots,
  };
}

function minutes(time: string): number {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

const [depart, arrive] = SOYA_TIMETABLE.outward[1];
const [leave, returnAt] = SOYA_TIMETABLE.inward[2];
export const SOYA_STAY = minutes(leave) - minutes(arrive);
export const SOYA_TRANSFER = minutes(depart) - minutes('12:42');

export function soyaStops(season: Season): DaySpotItem[] {
  const winter = season === 'winter';
  return [
    {
      poiId: SOYA.terminal, timeSlot: '12:47–13:30', stayMinutes: 43,
      highlight: '从 JR 稚内站步行到站前总站。先到窗口确认两程都运行，再寄存行李、购票，13:20 前到 1 号乘车处等候。乘天北宗谷岬线，在「宗谷岬」下车，别提前在「宗谷」下车。',
      customNote: '普通票每程 1,600 日元。若窗口有售，纪念往返票参考价 2,880 日元，比两张单程票省 320 日元。JR 通票不含这段巴士。',
    },
    {
      poiId: SOYA.cape, timeSlot: '14:25–15:05', stayMinutes: 40,
      highlight: '14:20 下车，先认准回程站牌，再走到日本最北端之地碑。《铃兰盛放于余白》的遥在照片右边留了空位。《含羞草的告白》第五卷里，咲马和汐也在北海道的修学旅行途中来到这里。',
      mealOrDessertNote: winter
        ? '旭川早餐 1,000 日元，列车午餐 1,400 日元，热饮及点心 500 日元，稚内晚餐 2,400 日元。'
        : '旭川早餐 700 日元，列车便当 1,300 日元，热饮 300 日元，稚内晚餐 2,500 日元。',
      customNote: winter
        ? '仅在已清雪并开放的碑前平地拍照，避开结冰路面、海边岩石和封闭的山丘道路。15:05 离开纪念碑。'
        : '在公开步道上拍下三角碑与海峡。故事中的草坡没有精确坐标，勿踩踏、采摘或翻越围栏。15:05 离开纪念碑。',
    },
    {
      poiId: SOYA.returnStop, timeSlot: '15:10–15:20', stayMinutes: 10,
      highlight: '留出 5 分钟走回站牌，再提前 10 分钟等候。确认站牌和车头写着稚内方向，15:20 上车，16:18 回到稚内站前。',
      customNote: '若错过这班，表列下一班为 19:16。先核实车辆仍运行并找室内避风处。停运时联系运营方或当地出租车，不沿国道步行回城。',
    },
    {
      poiId: SOYA.station, timeSlot: '16:23–16:35', stayMinutes: 12,
      highlight: '从稚内站前下车处走回 JR 稚内站，取行李，在站前看日本最北端铁路的纪念标志。',
      customNote: winter ? '回酒店前核对次日南返的宗谷号。' : '沿开放人行道前往稚内港，确认明早前往礼文岛的登船入口。',
    },
  ];
}

export function soyaTransfers(passCovered: boolean): TransportLeg[] {
  return [
    {
      from: '旭川站', to: '稚内站', mode: 'limited-express', lineName: 'JR 宗谷本线 · 特急宗谷号',
      durationMin: 222, costJpy: SOYA_TRAIN_FARE, passCovered, reservationRequired: true,
      note: '09:00 旭川出发，12:42 抵达稚内。普通车指定席按成人常规票价估算。车上用午餐，提前确认巴士运行情况。',
    },
    {
      from: '稚内站', to: '稚内站前巴士总站', mode: 'walk', lineName: '站内通道至 1 号乘车处',
      durationMin: 5, costJpy: 0, passCovered: false,
      note: '列车准点时共 48 分钟换乘。优先确认回程，寄存行李和买票，避免绕去酒店再折返。',
    },
    {
      from: '稚内站前巴士总站', to: '宗谷岬', mode: 'bus', lineName: '宗谷巴士 · 天北宗谷岬线',
      durationMin: minutes(arrive) - minutes(depart), costJpy: SOYA_BUS_FARE, passCovered: false, reservationRequired: false,
      note: `${depart} 从 1 号乘车处发车，${arrive} 到宗谷岬。经南稚内、声问和宗谷，沿国道 238 号抵达海角。不要在宗谷站下车。`,
    },
    {
      from: '宗谷岬站牌', to: '日本最北端之地碑及回程站牌', mode: 'walk', lineName: '宗谷岬 · 海岸公共步道往返',
      durationMin: 10, costJpy: 0, passCovered: false,
      note: '往返步行各预留 5 分钟，碑前停留 40 分钟，15:10 到稚内方向站牌候车。遇风雪缩短停留。',
    },
    {
      from: '宗谷岬', to: '稚内站前巴士总站', mode: 'bus', lineName: '宗谷巴士 · 天北宗谷岬线 · 稚内方向',
      durationMin: minutes(returnAt) - minutes(leave), costJpy: SOYA_BUS_FARE, passCovered: false, reservationRequired: false,
      note: `${leave} 宗谷岬发车，${returnAt} 抵达稚内站前。去回两程按普通单程票合计 3,200 日元，纪念往返票只需计一次。`,
    },
    {
      from: '稚内站前巴士总站', to: '稚内站', mode: 'walk', lineName: '站前下车处至 JR 稚内站',
      durationMin: 5, costJpy: 0, passCovered: false, note: '回到车站取行李，预留在站前拍照与确认后续交通的时间。',
    },
  ];
}

export function soyaBudget(hotel: number, meals: number): number {
  return hotel + SOYA_TRAIN_FARE + 2 * SOYA_BUS_FARE + meals;
}

export function hasSoyaRoute(day: DayPlan): boolean {
  return day.spots.some((item) => item.poiId === SOYA.cape);
}
