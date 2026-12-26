import type {
  BookingDeadlineItem,
  BudgetBreakdownItem,
  DayPlan,
  LuggageForwardingNote,
  PassComparisonOption,
  RecommendedTicketItem,
  SeasonLogistics,
  TakkyubinLeg,
  TransportLeg,
} from '@/types/travel';
import { WINTER_DAYS_01_05 } from './day01-05';
import { WINTER_DAYS_06_10 } from './day06-10';
import { WINTER_DAYS_11_15 } from './day11-15';
import { WINTER_DAYS_16_20 } from './day16-20';
import { WINTER_DAYS_21_25 } from './day21-25';
import { WINTER_DAYS_26_30 } from './day26-30';

// 冬季交通与预算白皮书
// 2027年1月22日至2月20日，按1名符合适用周游券购买资格的成年旅客核算。
// 普通酒店和私汤客室均按单人独享整间房计费，预约出租车计入整车费用。
// 本人每次交寄1件大件行李。铁路、船舶、索道、门票及餐饮均按单人计费。
// 逐日日程提供住宿、交通、行李与全日费用。周游券仅替换符合条件的交通段。

const allDays: DayPlan[] = [
  ...WINTER_DAYS_01_05,
  ...WINTER_DAYS_06_10,
  ...WINTER_DAYS_11_15,
  ...WINTER_DAYS_16_20,
  ...WINTER_DAYS_21_25,
  ...WINTER_DAYS_26_30,
].sort((left, right) => left.day - right.day);

const tripStartUtc = Date.UTC(2027, 0, 22);
const millisecondsPerDay = 86400000;

function itineraryDate(day: number): Date {
  return new Date(tripStartUtc + (day - 1) * millisecondsPerDay);
}

function dateLabel(day: number, includeYear = false): string {
  const date = itineraryDate(day);
  const year = includeYear ? `${date.getUTCFullYear()}年` : '';

  return `${year}${date.getUTCMonth() + 1}月${date.getUTCDate()}日`;
}

function dayRange(start: number, end: number): string {
  if (start === end) {
    return `第${start}天（${dateLabel(start)}）`;
  }

  return `第${start}–${end}天（${dateLabel(start)}至${dateLabel(end)}）`;
}

function yen(amount: number): string {
  return `${amount.toLocaleString('ja-JP')}日元`;
}

function checkAmount(amount: number, field: string): void {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new Error(`冬季预算中的${field}必须是非负整数日元。`);
  }
}

if (allDays.length !== 30) {
  throw new Error(`冬季日程应为30天，当前读取到${allDays.length}天。`);
}

allDays.forEach((plan, index) => {
  if (plan.season !== 'winter' || plan.day !== index + 1) {
    throw new Error(`冬季日程第${index + 1}天的季节或日期编号不正确。`);
  }

  checkAmount(plan.estimatedDailyCostJpy, `第${plan.day}天全日费用`);
  checkAmount(plan.hotel.estimatedNightJpy, `第${plan.day}天住宿费用`);

  if (plan.luggageForwarding) {
    checkAmount(
      plan.luggageForwarding.estimatedJpy,
      `第${plan.day}天宅急便费用`,
    );
  }

  plan.transports.forEach((leg, indexInDay) => {
    checkAmount(
      leg.costJpy,
      `第${plan.day}天第${indexInDay + 1}段交通费用`,
    );
  });
});

// 住宿与全日预算直接取自日程，保留每一条住宿记录。

const ordinaryHotels = allDays.filter(
  (plan) => !plan.hotel.isPrivateOnsen,
);

const privateHotels = allDays.filter(
  (plan) => plan.hotel.isPrivateOnsen,
);

const ordinaryHotelJpy = ordinaryHotels.reduce(
  (sum, plan) => sum + plan.hotel.estimatedNightJpy,
  0,
);

const privateOnsenJpy = privateHotels.reduce(
  (sum, plan) => sum + plan.hotel.estimatedNightJpy,
  0,
);

const estimatedDailyTotalJpy = allDays.reduce(
  (sum, plan) => sum + plan.estimatedDailyCostJpy,
  0,
);

// 保留原始交通段及其在当日日程中的序号，区分同名的往返车票。

interface PricedLeg {
  day: number;
  sequence: number;
  leg: TransportLeg;
}

const chargedLegs: PricedLeg[] = [];

for (const plan of allDays) {
  plan.transports.forEach((leg, index) => {
    if (leg.costJpy > 0) {
      chargedLegs.push({
        day: plan.day,
        sequence: index + 1,
        leg,
      });
    }
  });
}

function sumLegs(
  rides: readonly PricedLeg[],
  eligible: (ride: PricedLeg) => boolean = () => true,
): number {
  return rides.reduce(
    (sum, ride) => sum + (eligible(ride) ? ride.leg.costJpy : 0),
    0,
  );
}

const retailTransportJpy = sumLegs(chargedLegs);

const allFerriesJpy = sumLegs(
  chargedLegs,
  ({ leg }) => leg.mode === 'ferry',
);

const allRopewaysJpy = sumLegs(
  chargedLegs,
  ({ leg }) => leg.mode === 'ropeway',
);

const allTaxisJpy = sumLegs(
  chargedLegs,
  ({ leg }) => leg.mode === 'taxi',
);

const sleeperTrainJpy = sumLegs(
  chargedLegs,
  ({ leg }) => leg.mode === 'sleeper-train',
);

const seikanFerryJpy = sumLegs(
  chargedLegs,
  ({ day, leg }) =>
    day === 22 &&
    leg.mode === 'ferry' &&
    /青森|函馆|函館|津轻|津軽|青函/.test(
      `${leg.from} ${leg.to} ${leg.lineName}`,
    ),
);

const abashiriCruiseJpy = sumLegs(
  chargedLegs,
  ({ leg }) =>
    leg.mode === 'ferry' &&
    /网走|網走|极光|極光|おーろら|Aurora|流冰|流氷/i.test(
      `${leg.from} ${leg.to} ${leg.lineName}`,
    ),
);

const finalTenTransportJpy = sumLegs(
  chargedLegs,
  ({ day }) => day >= 21,
);

const finalTenDailyTotalJpy = allDays
  .filter((plan) => plan.day >= 21)
  .reduce((sum, plan) => sum + plan.estimatedDailyCostJpy, 0);

// 宅急便以日程中的实际交寄记录为准。
// 收件日优先采用交寄提示与住宿地点共同指向的日期，其次采用目的地首次入住日。

function normalizePlace(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/東/g, '东')
    .replace(/長/g, '长')
    .replace(/岡/g, '冈')
    .replace(/館/g, '馆')
    .replace(/澤/g, '泽')
    .replace(/驛|駅/g, '站')
    .replace(/區/g, '区')
    .replace(/溫/g, '温')
    .replace(/湯/g, '汤')
    .replace(/飯/g, '饭')
    .replace(
      /(?:酒店|饭店|旅馆|ホテル|住宿点|住宿地|收件处|前台|附近|周边|一带|站前|站旁|车站|市内)/g,
      '',
    )
    .replace(/[\s·・,，、()（）「」『』\-—–/]/g, '');
}

function matchesDestination(
  plan: DayPlan,
  destination: string,
): boolean {
  const target = normalizePlace(destination);

  if (target.length < 2) {
    return false;
  }

  const names = [
    plan.hotel.nameZh,
    plan.hotel.nameJa,
    plan.hotel.area,
    plan.baseCity,
    ...plan.baseCity.split(/[→⇄↔、,，/／・·]/),
    ...plan.hotel.area.split(/[→⇄↔、,，/／・·]/),
  ];

  return names.some((name) => {
    const normalized = normalizePlace(name);

    return (
      normalized.length >= 2 &&
      (target.includes(normalized) || normalized.includes(target))
    );
  });
}

function mentionsDeliveryDay(
  note: LuggageForwardingNote,
  day: number,
): boolean {
  const date = itineraryDate(day);
  const month = date.getUTCMonth() + 1;
  const dateOfMonth = date.getUTCDate();
  const text = `${note.toHotelArea} ${note.tip}`.normalize('NFKC');

  const datePattern = new RegExp(
    `(?:第\\s*0?${day}\\s*(?:天|日)|` +
      `(?:Day|D)\\s*0?${day}(?!\\d)|` +
      `(?:^|\\D)0?${month}\\s*(?:月|[./-])\\s*0?${dateOfMonth}(?!\\d))`,
    'i',
  );

  return datePattern.test(text);
}

function createLuggageLeg(
  plan: DayPlan,
  note: LuggageForwardingNote,
): TakkyubinLeg {
  const laterDays = allDays.filter(
    (candidate) => candidate.day > plan.day,
  );

  const nextDispatch = laterDays.find(
    (candidate) => candidate.luggageForwarding !== undefined,
  );

  const matchingHotels = laterDays.filter(
    (candidate) => matchesDestination(candidate, note.toHotelArea),
  );

  const mentionedDays = laterDays.filter(
    (candidate) => mentionsDeliveryDay(note, candidate.day),
  );

  const confirmedByBoth = matchingHotels.find(
    (candidate) =>
      mentionedDays.some((mentioned) => mentioned.day === candidate.day),
  );

  const destination =
    confirmedByBoth ??
    matchingHotels[0] ??
    mentionedDays[0];

  const receiveDay =
    destination?.day ?? nextDispatch?.day ?? allDays.length;

  const nightsInTransit = receiveDay - plan.day;

  const receiptInstructions = destination
    ? `计划${dateLabel(receiveDay)}在${note.toHotelArea}收取，按入住姓名和运单号码核对行李。`
    : `以${dateLabel(receiveDay)}作为计划最迟取件日，交寄前向${note.toHotelArea}确认签收日期与保管条件。`;

  const overnightInstructions =
    nightsInTransit > 0
      ? `随身包准备${nightsInTransit}晚换洗衣物及雪地用品。`
      : '交寄前确认当天可用的配送服务与收件时间。';

  return {
    sendDay: plan.day,
    receiveDay,
    fromCity: note.fromCity,
    toCity: note.toHotelArea,
    estimatedJpy: note.estimatedJpy,
    reason:
      `${dateLabel(plan.day)}从${note.fromCity}由本人使用${note.carrier}交寄1件大箱，` +
      `本次运费预算${yen(note.estimatedJpy)}。` +
      receiptInstructions +
      overnightInstructions +
      '护照、药品、现金、车船票和充电宝随身携带。冬季跨区运输需跟踪运单，并提前取得酒店代收许可。',
  };
}

const luggageStrategy: TakkyubinLeg[] = [];

for (const plan of allDays) {
  if (plan.luggageForwarding) {
    luggageStrategy.push(
      createLuggageLeg(plan, plan.luggageForwarding),
    );
  }
}

const luggageTotalJpy = luggageStrategy.reduce(
  (sum, shipment) => sum + shipment.estimatedJpy,
  0,
);

// 日程提供餐饮与门票体验的合并余额。
// 餐饮按余额的80%取整至日元，门票体验承接全部余数，宅急便单独并入杂费。

const nonLodgingTransitPoolJpy =
  estimatedDailyTotalJpy -
  retailTransportJpy -
  ordinaryHotelJpy -
  privateOnsenJpy -
  luggageTotalJpy;

checkAmount(nonLodgingTransitPoolJpy, '餐饮与门票体验余额');

const foodAndSweetsJpy = Math.round(
  (nonLodgingTransitPoolJpy * 4) / 5,
);

const admissionsJpy =
  nonLodgingTransitPoolJpy - foodAndSweetsJpy;

const ticketsMiscJpy = admissionsJpy + luggageTotalJpy;

// 周游券按连续自然日计算。每个收费交通段最多抵扣一次。
// 区域券同时检查日程的覆盖标记、交通方式、起讫地点及线路边界。

interface RailPass {
  name: string;
  startDay: number;
  endDay: number;
  priceJpy: number;
  eligible: (leg: TransportLeg) => boolean;
  purchaseMethod: string;
}

const passPrices = {
  national21: 100000,
  northernKyushu5: 17000,
  kansaiWide5: 12000,
  hokkaido7: 28000,
} as const;

function isConventionalRail(leg: TransportLeg): boolean {
  return (
    leg.mode === 'limited-express' ||
    leg.mode === 'local-rail' ||
    leg.mode === 'scenic-rail'
  );
}

function isRailMode(leg: TransportLeg): boolean {
  return (
    isConventionalRail(leg) ||
    leg.mode === 'shinkansen' ||
    leg.mode === 'sleeper-train'
  );
}

function bothStationsMatch(
  leg: TransportLeg,
  stations: RegExp,
): boolean {
  return stations.test(leg.from) && stations.test(leg.to);
}

const northernKyushuStations =
  /博多|福冈|福岡|小仓|小倉|门司|門司|折尾|黑崎|黒崎|八幡|香椎|鸟栖|鳥栖|久留米|筑后船小屋|筑後船小屋|大牟田|玉名|熊本|武雄|嬉野|大村|谏早|諫早|长崎|長崎|佐贺|佐賀|佐世保|有田|早岐|豪斯登堡|ハウステンボス|江北|肥前山口|唐津|由布院|汤布院|湯布院|日田|别府|別府|大分|杵筑|杵築|宇佐|中津|行桥|行橋|阿苏|阿蘇|丰后竹田|豊後竹田|Hakata|Kokura|Nagasaki|Ureshino|Takeo|Kumamoto|Beppu|Oita|Yufuin/i;

const northernKyushuShinkansenStations =
  /博多|新鸟栖|新鳥栖|久留米|筑后船小屋|筑後船小屋|新大牟田|新玉名|熊本|武雄温泉|嬉野温泉|新大村|谏早|諫早|长崎|長崎|Hakata|Kumamoto|Takeo|Ureshino|Nagasaki/i;

const kansaiWideStations =
  /大阪|梅田|天王寺|京桥|京橋|难波|難波|大阪城|鹤桥|鶴橋|福岛|福島|樱岛|桜島|关西机场|関西空港|关西空港|日根野|和歌山|海南|白滨|白浜|纪伊田边|紀伊田辺|京都|宇治|黄檗|木幡|六地藏|六地蔵|稻荷|稲荷|东福寺|東福寺|嵯峨|岚山|嵐山|二条|圆町|円町|龟冈|亀岡|奈良|木津|大津|石山|膳所|草津|米原|彦根|敦贺|敦賀|福知山|城崎温泉|西宫|西宮|尼崎|芦屋|宝冢|宝塚|神户|神戸|三宫|三宮|三ノ宮|元町|滩|灘|明石|姬路|姫路|相生|冈山|岡山|仓敷|倉敷|宇野|高松|坂出|儿岛|児島|茶屋町|Osaka|Kyoto|Uji|Kobe|Himeji|Okayama|Takamatsu|Kojima|Maibara|Wakayama/i;

const kansaiWideShinkansenStations =
  /新大阪|新神户|新神戸|西明石|姬路|姫路|相生|冈山|岡山|Shin[-\s]?Osaka|Shin[-\s]?Kobe|Himeji|Okayama/i;

const hokkaidoStations =
  /函馆|函館|北斗|五稜郭|五棱郭|大沼|森站|八云|八雲|长万部|長万部|洞爷|洞爺|伊达纹别|伊達紋別|室兰|室蘭|登别|登別|白老|苫小牧|千岁|千歳|惠庭|恵庭|北广岛|北広島|札幌|桑园|桑園|琴似|手稻|手稲|小樽|岩见泽|岩見沢|美呗|美唄|砂川|泷川|滝川|深川|旭川|上川|远轻|遠軽|北见|北見|美幌|网走|網走|名寄|音威子府|天盐中川|天塩中川|幌延|丰富|豊富|稚内|稚內|Hakodate|Hokuto|Noboribetsu|Chitose|Sapporo|Otaru|Asahikawa|Abashiri|Wakkanai|Kitami/i;

function northernKyushuEligible(leg: TransportLeg): boolean {
  const route = `${leg.from} ${leg.to} ${leg.lineName}`;

  if (
    /臼杵|佐伯|宫崎|宮崎|鹿儿岛|鹿児島|山阳新干线|山陽新幹線|西铁|西鉄|松浦铁道|松浦鉄道|岛原铁道|島原鉄道|肥萨橙色|肥薩おれんじ|地下铁|地下鉄/.test(
      route,
    )
  ) {
    return false;
  }

  if (leg.mode === 'shinkansen') {
    return bothStationsMatch(
      leg,
      northernKyushuShinkansenStations,
    );
  }

  return (
    isConventionalRail(leg) &&
    bothStationsMatch(leg, northernKyushuStations)
  );
}

function kansaiWideEligible(leg: TransportLeg): boolean {
  if (
    /京阪|阪急|阪神电车|阪神電車|南海|近铁|近鉄|叡山|岚电|嵐電|地下铁|地下鉄|地铁|神户电铁|神戸電鉄|伊予铁|伊予鉄|樽见铁道|樽見鉄道/.test(
      leg.lineName,
    )
  ) {
    return false;
  }

  if (leg.mode === 'shinkansen') {
    return (
      !/东海道新干线|東海道新幹線|Tokaido/i.test(leg.lineName) &&
      bothStationsMatch(leg, kansaiWideShinkansenStations)
    );
  }

  return (
    isConventionalRail(leg) &&
    bothStationsMatch(leg, kansaiWideStations)
  );
}

function hokkaidoEligible(leg: TransportLeg): boolean {
  if (!isConventionalRail(leg)) {
    return false;
  }

  const route = `${leg.from} ${leg.to} ${leg.lineName}`;

  if (
    /新干线|新幹線|Shinkansen|东京|東京|上野|大宫|大宮|青森|惠比寿|恵比寿|台场|台場|涩谷|渋谷|立川|道南渔火|道南いさりび|地下铁|地下鉄|地铁|札幌市电|札幌市電/i.test(
      route,
    )
  ) {
    return false;
  }

  return bothStationsMatch(leg, hokkaidoStations);
}

const nationalPass: RailPass = {
  name: 'JR Pass全国版普通车21日券',
  startDay: 10,
  endDay: 30,
  priceJpy: passPrices.national21,
  eligible: isRailMode,
  purchaseMethod:
    '通过JAPAN RAIL PASS官方销售渠道购买成人普通车21日券，核对护照、适用入境资格、领取车站及营业时间。指定1月31日启用，至2月20日结束。提前办理五能线观光列车、北海道特急与适用新干线的指定席，并保存各段预约记录。',
};

const northernKyushuPass: RailPass = {
  name: 'JR九州北部九州铁路周游券5日券',
  startDay: 6,
  endDay: 10,
  priceJpy: passPrices.northernKyushu5,
  eligible: northernKyushuEligible,
  purchaseMethod:
    '通过JR九州官方铁路周游券销售渠道购买，凭符合资格的护照领取。1月27日启用，核对武雄温泉接力特急、西九州新干线海鸥号及日丰本线适用特急。确认指定席次数、北部区域边界及大分以南的独立车票。',
};

const kansaiWidePass: RailPass = {
  name: 'JR西日本关西广域铁路周游券5日券',
  startDay: 12,
  endDay: 16,
  priceJpy: passPrices.kansaiWide5,
  eligible: kansaiWideEligible,
  purchaseMethod:
    '在JR西日本官方销售渠道购买Kansai WIDE Area Pass，2月2日启用。核实儿岛、冈山、新大阪、京都及米原方向的实际使用边界，提前办理适用的山阳新干线及特急指定席。京都至新大阪优先使用适用的JR在来线。',
};

const hokkaidoPass: RailPass = {
  name: 'JR北海道铁路周游券7日券',
  startDay: 24,
  endDay: 30,
  priceJpy: passPrices.hokkaido7,
  eligible: hokkaidoEligible,
  purchaseMethod:
    '通过JR北海道官方海外销售渠道购买成人7日券，核实领取地点与预约权限。2月14日启用，提前办理北斗号、鄂霍次克号、宗谷号及其他适用列车的指定席。新函馆北斗至东京的新干线另购。',
};

function coveredByPass(
  ride: PricedLeg,
  pass: RailPass,
): boolean {
  return (
    ride.day >= pass.startDay &&
    ride.day <= pass.endDay &&
    ride.leg.passCovered &&
    pass.eligible(ride.leg)
  );
}

function passCoveredAmount(pass: RailPass): number {
  return sumLegs(
    chargedLegs,
    (ride) => coveredByPass(ride, pass),
  );
}

interface FareQuote {
  passes: RailPass[];
  uncoveredLegs: PricedLeg[];
  passPriceJpy: number;
  coveredJpy: number;
  supplementJpy: number;
  totalCostJpy: number;
}

function calculateFare(...passes: RailPass[]): FareQuote {
  const uncoveredLegs = chargedLegs.filter(
    (ride) => !passes.some((pass) => coveredByPass(ride, pass)),
  );

  const passPriceJpy = passes.reduce(
    (sum, pass) => sum + pass.priceJpy,
    0,
  );

  const supplementJpy = sumLegs(uncoveredLegs);
  const coveredJpy = retailTransportJpy - supplementJpy;

  return {
    passes,
    uncoveredLegs,
    passPriceJpy,
    coveredJpy,
    supplementJpy,
    totalCostJpy: passPriceJpy + supplementJpy,
  };
}

const nationalQuote = calculateFare(nationalPass);

// 区域方案保留北海道7日券，比较两张西日本区域券的不同搭配。
// 各组合使用同一套逐段票价，选取实际总支出最低的组合。

const regionalCandidates: FareQuote[] = [
  calculateFare(kansaiWidePass, hokkaidoPass),
  calculateFare(northernKyushuPass, hokkaidoPass),
  calculateFare(northernKyushuPass, kansaiWidePass, hokkaidoPass),
];

const regionalQuote = regionalCandidates.reduce(
  (best, candidate) =>
    candidate.totalCostJpy < best.totalCostJpy
      ? candidate
      : best,
);

const singleQuote = calculateFare();

const nationalCoveredJpy = nationalQuote.coveredJpy;
const regionalCoveredJpy = regionalQuote.coveredJpy;
const nationalTotalJpy = nationalQuote.totalCostJpy;
const regionalTotalJpy = regionalQuote.totalCostJpy;

const regionalPasses = [
  northernKyushuPass,
  kansaiWidePass,
  hokkaidoPass,
];

function regionalPassDescription(pass: RailPass): string {
  const coveredJpy = passCoveredAmount(pass);
  const included = regionalQuote.passes.includes(pass);
  const differenceJpy = coveredJpy - pass.priceJpy;

  const comparison =
    differenceJpy > 0
      ? `购券可节省${yen(differenceJpy)}`
      : differenceJpy < 0
        ? `逐段购买可节省${yen(-differenceJpy)}`
        : '购券与逐段购买金额相等';

  return (
    `${pass.name}用于${dayRange(pass.startDay, pass.endDay)}，` +
    `券价${yen(pass.priceJpy)}，适用车段单买${yen(coveredJpy)}，` +
    `${comparison}。${included ? '已纳入本组合。' : '本组合保留该区域的区间票。'}`
  );
}

interface ComparisonCandidate {
  name: string;
  coverage: string;
  quote: FareQuote;
  pros: string[];
  cons: string[];
}

const nationalOption: ComparisonCandidate = {
  name: '方案一｜JR Pass全国版普通车21日券＋区间票与渡轮',
  coverage:
    `${dayRange(nationalPass.startDay, nationalPass.endDay)}连续启用全国版21日券。` +
    `按日程逐段核对可覆盖的铁路费用，共抵扣${yen(nationalCoveredJpy)}。` +
    `全国券${yen(nationalPass.priceJpy)}＋窗口外及非覆盖交通${yen(nationalQuote.supplementJpy)}` +
    `＝${yen(nationalTotalJpy)}。` +
    '第1至9天独立购票，保留原定寝台、跨海渡轮、观光船、地方交通、索道及整车出租车。',
  quote: nationalQuote,
  pros: [
    `全国版普通车21日券的连续有效期从${dateLabel(nationalPass.startDay)}至${dateLabel(nationalPass.endDay)}，完整保留北海道长距离铁路与返东京的适用新干线。`,
    `以全程单买${yen(retailTransportJpy)}为基数，窗口内符合条件的铁路原价合计${yen(nationalCoveredJpy)}。`,
    '同一张全国券可用于多家JR公司的适用线路，东北及北海道遇到降雪时，可根据余席调整有效期内的列车预约。',
    '五能线Resort白神号、北斗号、鄂霍次克号、宗谷号及适用的新干线普通车指定席均需提前办理座席手续。',
  ],
  cons: [
    `21个连续自然日不能拆分，券外交通仍需准备${yen(nationalQuote.supplementJpy)}。提前启用会缩短返东京阶段的覆盖时间。`,
    '青函渡轮、九四橙色渡轮、网走极光号、宗谷巴士、津轻铁道、地方私铁、路面电车及山岳索道均须独立购票。',
    '希望号与瑞穗号涉及全国券专用追加票规则，变更车次前核对追加费用并重新比较购票成本。',
    'Sunrise私人寝台安排在全国券启用之前，乘车券、特急费用及寝台费用均按当日交通记录计入。',
  ],
};

const regionalOption: ComparisonCandidate = {
  name: `方案二｜区域周游券组合＋渡轮与区间票`,
  coverage:
    regionalQuote.passes
      .map(
        (pass) =>
          `${pass.name}用于${dayRange(pass.startDay, pass.endDay)}，抵扣${yen(passCoveredAmount(pass))}`,
      )
      .join('。') +
    `。区域券合计${yen(regionalQuote.passPriceJpy)}，` +
    `覆盖原价${yen(regionalCoveredJpy)}，` +
    `其余交通逐段购买${yen(regionalQuote.supplementJpy)}，` +
    `全程交通${yen(regionalTotalJpy)}。`,
  quote: regionalQuote,
  pros: [
    ...regionalPasses.map(regionalPassDescription),
    '分别比较北部九州与北海道、关西广域与北海道、三张区域券同时使用的实际支出，按本次行程选取费用最低的搭配。',
    '长途铁路和地方接驳分别核算。未计入日程的早购折扣不预先冲减预算，取得实际优惠票后可以重新对账。',
  ],
  cons: [
    '北海道铁路周游券仅用于区域内适用的JR在来线。新函馆北斗至东京的北海道、东北新干线，以及抵京后的市内交通均需另行核对。',
    '北部九州券不覆盖山阳新干线博多至小仓区间，大分至臼杵等超出使用范围的车段独立购买。',
    '关西广域券不覆盖东海道新干线京都至新大阪区间。京阪、阪急、南海及其他地方私铁依各自规则购票。',
    '跨越区域边界且日程未拆分票价的车段按完整区间预算保留，避免在缺少分段票价时高估抵扣额。',
    '领取前分别核实各发行方的成人购券资格、渠道售价、兑换期限、指定席预约次数与车站窗口营业时间。',
  ],
};

const singleOption: ComparisonCandidate = {
  name: '方案三｜全部铁路、渡轮、索道与地方交通逐段单买',
  coverage:
    `全程${allDays.length}天共${chargedLegs.length}条收费交通记录，` +
    `逐段合计${yen(retailTransportJpy)}。` +
    `其中船舶及渡轮${yen(allFerriesJpy)}、` +
    `索道${yen(allRopewaysJpy)}、` +
    `出租车整车费用${yen(allTaxisJpy)}、` +
    `寝台列车${yen(sleeperTrainJpy)}。` +
    '保留日程中的全部铁路、市电、地铁、私铁、巴士及港口接驳。',
  quote: singleQuote,
  pros: [
    '每段车票直接对应当日交通记录，可逐笔核对出发站、到达站、指定席与实际票面金额。',
    '无需安排周游券兑换与连续使用日期，适合根据暴雪、海况或临时列车运行情况调整部分行程。',
    `第21至30天单买交通共${yen(finalTenTransportJpy)}，东北、北海道与东京收官段可以独立检查车票成本。`,
    '涩谷神椿、立川、富山雨晴海岸及越中国分、惠比寿与台场的交通均随逐日日程纳入账本。',
  ],
  cons: [
    '长距离铁路按日程单买价格逐笔支付，全车指定席列车仍需在开放预约后尽早订位。',
    '冬季跨区列车因天气中断时，需要按各出票渠道的退改规则分别处理车票。',
    '寝台、观光列车、船票以及预约车辆由不同运营方管理，需分别保存订单号码、付款状态及联络方式。',
  ],
};

const comparisonCandidates: ComparisonCandidate[] = [
  nationalOption,
  regionalOption,
  singleOption,
];

const chosenOption = comparisonCandidates.reduce(
  (best, candidate) =>
    candidate.quote.totalCostJpy < best.quote.totalCostJpy
      ? candidate
      : best,
);

const passComparisons: PassComparisonOption[] =
  comparisonCandidates.map((candidate) => ({
    name: candidate.name,
    coverage: candidate.coverage,
    totalCostJpy: candidate.quote.totalCostJpy,
    recommended: candidate === chosenOption,
    pros: candidate.pros,
    cons: candidate.cons,
  }));

const recommendedTransportJpy = chosenOption.quote.totalCostJpy;
const transportSavingsJpy =
  retailTransportJpy - recommendedTransportJpy;

// 推荐购票清单由实际选中的周游券和全部未抵扣交通段共同生成。

function purchaseChannel({ day, leg }: PricedLeg): string {
  const route = `${leg.from} ${leg.to} ${leg.lineName}`;

  switch (leg.mode) {
    case 'shinkansen':
      if (day === 30) {
        return '通过JR东日本えきねっと、JR-EAST Train Reservation或JR指定席窗口购买新函馆北斗至东京隼号。确认新干线电子票绑定、取票地点及北斗号晚点后的改签条件。';
      }

      if (/山阳新干线|山陽新幹線|冈山|岡山|博多/.test(route)) {
        return '通过SmartEX、JR西日本e5489或JR指定席窗口购买。核实山阳新干线实际车次、座席等级、候车站台与寝台列车的换乘时间。';
      }

      if (/西九州|嬉野|武雄|长崎|長崎/.test(route)) {
        return '通过JR九州官方预约服务或指定席窗口办理，核对武雄温泉接力特急与海鸥号的接续车次、乘车券和特急券。';
      }

      if (/北陆|北陸|金泽|金沢|富山|上越妙高/.test(route)) {
        return '通过JR西日本e5489、JR东日本えきねっと或JR指定席窗口购买北陆新干线。核实上下车站、指定席及地方铁路换乘余量。';
      }

      return '按乘车区间通过JR官方订票服务或指定席窗口购买，确认乘车券、特急券、指定席及大件行李座席要求。';

    case 'limited-express':
      if (day === 27) {
        return '通过JR北海道官方售票渠道、JR-EAST Train Reservation或指定席窗口预约鄂霍次克方向列车，核对抵达网走及返回旭川的时间，与破冰船报到截止时间一起确认。';
      }

      if (day === 28 || day === 29) {
        return '提前预约宗谷号或适用的萨罗别号指定席，核对旭川、稚内及札幌之间的运行信息，保存经旭川换乘的备用车次。';
      }

      if (day >= 24 && hokkaidoStations.test(route)) {
        return '通过JR北海道官方订票服务或指定席窗口预约适用特急，核对全车指定席要求、车厢号码、取票地点与冬季换乘时间。';
      }

      if (/下吕|下呂|飞驒|飛騨|高山|ひだ|Hida/i.test(route)) {
        return '通过JR东海车站指定席窗口或适用的JR官方预约服务预订飞驒方向特急，确认列车编组、停靠站及下吕温泉接送时间。';
      }

      if (/西武|秩父|Laview|ラビュー/i.test(route)) {
        return '通过西武铁道官方特急订票服务或车站窗口办理，分别确认普通乘车费用与特急指定席费用，保留山区返程余量。';
      }

      return '通过对应铁路运营方的官方订票渠道或车站指定席窗口购买，核实乘车券、特急券、座席号码和实际停靠站。';

    case 'local-rail':
      if (/雨晴|越中国分|越中國分|冰见|氷見|高冈|高岡/.test(route)) {
        return '核对冰见线高冈、越中国分与雨晴之间的冬季时刻。按可用售票设备购买区间票，提前确认无人站乘降方式、返程列车及交通IC卡适用范围。';
      }

      if (/津轻|津軽|金木/.test(route)) {
        return '在津轻铁道车站确认当日普通列车与暖炉列车的编组及售票方式，普通乘车券和暖炉车厢附加费用按实际需要分别办理。';
      }

      if (/樽见|樽見/.test(route)) {
        return '在大垣站樽见铁道售票处确认冬季班表、往返票及山区运行状态，出发前锁定返回大垣的可用列车。';
      }

      if (/北越急行|越后心跳|えちごトキめき|ほくほく/.test(route)) {
        return '核实第三部门铁路与JR的票价边界，按实际换乘路线购买纸质车票或适用的联络乘车券，确认终点站补票办法。';
      }

      if (/台场|台場|临海|りんかい|百合海鸥|ゆりかもめ/.test(route)) {
        return '按临海线或百合海鸥线的实际运营区间购票。使用交通IC卡时留意跨公司计费，核对台场返程末班车及换乘站。';
      }

      return '在车站售票机购买对应区间车票，符合条件的区间可使用交通IC卡。跨越不同IC区域或进入无人站前确认纸票与补票规则。';

    case 'scenic-rail':
      if (/五能|白神|しらかみ|Resort/i.test(route)) {
        return '通过JR东日本えきねっと或JR指定席窗口预约Resort白神号，确认冬季运行日、千叠敷停靠安排及鰺泽返程指定席。';
      }

      if (/津轻|津軽|暖炉|ストーブ/.test(route)) {
        return '查询津轻铁道暖炉列车冬季运行公告，确认个人旅客售票方式、普通乘车券与暖炉车厢附加券，并提前到站排队。';
      }

      return '通过观光铁路运营方官方渠道核实运行日与预约规则，确认乘车券、指定席和观光车厢附加费用。';

    case 'sleeper-train':
      return '通过JR西日本e5489或JR指定席窗口预订Sunrise单人寝台，按始发日期计算开售日，核对房型、房号、乘车券、特急券与寝台券。';

    case 'ferry':
      if (/网走|網走|极光|極光|おーろら|Aurora|流冰|流氷/i.test(route)) {
        return '通过网走流冰观光破冰船极光号官方预约系统购买成人舱位，确认实际出航时刻、报到截止、无冰观光处理及停航退款条件。';
      }

      if (/青森|函馆|函館|青函|津轻海峡|津軽海峡/.test(route)) {
        return '通过津轻海峡渡轮官方预约系统购买青森至函馆步行成人舱位，核对青森航站楼、报到截止、实际开船时间与抵达后的交通安排。';
      }

      if (/臼杵|八幡浜|九四|オレンジ/.test(route)) {
        return '通过九四橙色渡轮官方渠道查询冬季航班，确认步行旅客登船手续、燃油调整费、码头位置及八幡浜侧接驳。';
      }

      if (/高松|小豆岛|小豆島|土庄|土莊|直岛|直島|宫浦|宮浦/.test(route)) {
        return '按濑户内海实际使用港口向航运公司或港口售票处购票，区分普通渡轮与高速船，先确认当日最后一班返程船。';
      }

      return '向航运公司官方预约系统或港口售票处购买成人船票，确认出发港、到达港、舱位、燃油调整费与登船截止时间。';

    case 'tram':
      return '按当地路面电车运营规则使用现金、交通IC卡或适用的一日乘车券，核对上下车门、票价与末班车。';

    case 'bus':
      if (/宗谷|稚内|稚內|天北/.test(route)) {
        return '向稚内站前巴士总站确认宗谷巴士天北宗谷岬线冬季班次，购买适用的往返票或单程票，并核对国道238号与返程末班车状态。';
      }

      if (/白川乡|白川郷|浓飞|濃飛/.test(route)) {
        return '通过浓飞巴士、北陆铁道或其官方预约服务预订相应班次，确认乘车站、行李限制、付款期限及山区暴雪停运时的退票规则。';
      }

      if (/支笏湖|登别|登別|千岁|千歳/.test(route)) {
        return '核对北海道中央巴士、道南巴士及旅馆接驳安排，确认冬季站牌、返回车站的末班车和道路中断时的联络方式。';
      }

      return leg.reservationRequired
        ? '通过巴士运营方官方预约渠道订购指定日期与班次的车票，核实上下车站、行李限制、集合时间及取消费用。'
        : '在巴士窗口、售票机或车内按当地规则付费，提前确认现金与交通IC卡的使用范围。';

    case 'taxi':
      if (day === 21 || day === 22) {
        return '提前向当地正规出租车公司预约整车，确认弘前、五所川原、千叠敷及港口相关接车地点。取得包含冬季附加费、等候费、回送费和通行费的整车报价，并保存停运取消条件。';
      }

      if (day === 27) {
        return '预约网走站与破冰船码头之间的整车接送，提供实际列车到站和船舶靠港时间。确认整车费用、等候时长、接车位置及停航取消规则。';
      }

      return leg.reservationRequired
        ? '提前联系当地出租车公司或酒店前台预约整车，确认上车地点、接车时间、等候费用及取消条件。整车费用由本人全额承担。'
        : '从正规出租车乘车点上车，按计价器或事先确认的整车价格结算，核对深夜附加费及收费道路费用。';

    case 'ropeway':
      return '先查看索道当日运行公告、山顶能见度、强风限制及下行末班时间，再购买对应成人车票。往返联票已经包含的返程区间不重复付款。';

    case 'walk':
      return '沿开放步道和公共通道通行。日程列明的必要通行费用按现场管理规定支付，并确认冬季积雪及封闭范围。';
  }
}

function ticketValidity(leg: TransportLeg): string {
  switch (leg.mode) {
    case 'sleeper-train':
      return '指定始发日期及跨夜乘车区间';

    case 'ferry':
      return '指定乘船日期、航班与舱位';

    case 'taxi':
      return '约定的整车接送日期及服务时段';

    case 'ropeway':
      return '所购单程票或往返联票的有效期';

    case 'shinkansen':
    case 'limited-express':
    case 'scenic-rail':
      return '按乘车券有效区间及所选列车的座席规则';

    case 'local-rail':
    case 'tram':
    case 'bus':
    case 'walk':
      return leg.reservationRequired
        ? '预约当日及指定班次'
        : '行程当日对应区间';
  }
}

const recommendedTicketList: RecommendedTicketItem[] =
  chosenOption.quote.passes.map((pass) => ({
    name: pass.name,
    priceJpy: pass.priceJpy,
    validDays: `连续${pass.endDay - pass.startDay + 1}个自然日，按日本当地日期计算`,
    usageDays: dayRange(pass.startDay, pass.endDay),
    purchaseMethod: pass.purchaseMethod,
  }));

for (const ride of chosenOption.quote.uncoveredLegs) {
  const { day, sequence, leg } = ride;

  recommendedTicketList.push({
    name: `第${day}天·${sequence}｜${leg.lineName}｜${leg.from} → ${leg.to}`,
    priceJpy: leg.costJpy,
    validDays: ticketValidity(leg),
    usageDays: dayRange(day, day),
    purchaseMethod: purchaseChannel(ride),
  });
}

const ticketListTotalJpy = recommendedTicketList.reduce(
  (sum, ticket) => sum + ticket.priceJpy,
  0,
);

// 预约日历以日本当地自然日为准。
// 每一项同时记录使用日和提前办理日，区分首轮查询、正式售票及出发前复核。

const bookingCalendar: BookingDeadlineItem[] = [];

function addBooking(
  dayNumber: number,
  daysBefore: number,
  item: string,
  channel: string,
  criticalNote: string,
): void {
  bookingCalendar.push({
    dayNumber,
    daysBefore,
    item,
    channel,
    criticalNote:
      `${dateLabel(dayNumber - daysBefore, true)}为办理节点，` +
      `对应${dateLabel(dayNumber)}的行程。${criticalNote}`,
  });
}

function addJrBooking(
  dayNumber: number,
  item: string,
  channel: string,
  criticalNote: string,
): void {
  const travelDate = itineraryDate(dayNumber);
  const saleDate = new Date(
    Date.UTC(
      travelDate.getUTCFullYear(),
      travelDate.getUTCMonth() - 1,
      travelDate.getUTCDate(),
    ),
  );

  const daysBefore = Math.round(
    (travelDate.getTime() - saleDate.getTime()) / millisecondsPerDay,
  );

  addBooking(
    dayNumber,
    daysBefore,
    item,
    channel,
    '按JR通常规则，乘车日前一个月同日日本时间10:00（北京时间09:00）开始正式售票。' +
      criticalNote,
  );
}

function visitDay(pattern: RegExp): number | undefined {
  const byPoi = allDays.find((plan) =>
    plan.spots.some((spot) => pattern.test(spot.poiId)),
  );

  if (byPoi) {
    return byPoi.day;
  }

  const byDescription = allDays.find((plan) =>
    pattern.test(
      [
        plan.title,
        plan.subtitle,
        ...plan.spots.map(
          (spot) =>
            `${spot.highlight} ${spot.mealOrDessertNote ?? ''} ${spot.customNote ?? ''}`,
        ),
      ].join(' '),
    ),
  );

  if (byDescription) {
    return byDescription.day;
  }

  return allDays.find((plan) =>
    plan.transports.some((leg) =>
      pattern.test(`${leg.from} ${leg.to} ${leg.lineName}`),
    ),
  )?.day;
}

function addVisitBooking(
  pattern: RegExp,
  daysBefore: number,
  item: string,
  channel: string,
  criticalNote: string,
): void {
  const dayNumber = visitDay(pattern);

  if (dayNumber !== undefined) {
    addBooking(dayNumber, daysBefore, item, channel, criticalNote);
  }
}

interface PrivateBathBookingRule {
  pattern: RegExp;
  daysBefore: number;
  instructions: string;
}

const privateBathBookingRules: PrivateBathBookingRule[] = [
  {
    pattern: /嬉野|和多屋|ureshino|wataya/i,
    daysBefore: 90,
    instructions:
      '指定明确标有温泉露天浴池的客室，确认浴池水源、单人入住可售房型、早晚餐内容、住宿税与入汤税。核对嬉野温泉站接送方式和晚餐最迟报到时间。',
  },
  {
    pattern: /道后|道後|道后御汤|御湯|dogo|miyu/i,
    daysBefore: 90,
    instructions:
      '确认所订客室的专属露天温泉、用餐场次和入汤税。核对道后温泉站至旅馆的交通及抵达时间，提前登记冬季船班或铁路迟延时的联络方式。',
  },
  {
    pattern: /花筏|岚山|嵐山|hanaikada|arashiyama/i,
    daysBefore: 80,
    instructions:
      '住宿确认后另行锁定屋顶贷切浴时段，询问单次使用时间、费用是否已经包含在订房产品内，以及降雪导致露天浴池关闭时的退款办法。',
  },
  {
    pattern: /下吕|下呂|汤之岛|湯之島|gero|yunoshimakan/i,
    daysBefore: 75,
    instructions:
      '核实所订房型的专属浴池或家族风吕使用方式，确认是否需要抵店后登记时段。同步预约下吕站接送，核对雪天道路、晚餐时间与翌日退房交通。',
  },
  {
    pattern: /越后汤泽|越後湯沢|松泉阁|松泉閣|花月|yuzawa|kagetsu/i,
    daysBefore: 75,
    instructions:
      '确认私汤时段、贷切浴使用时长、餐食和滑雪旺季取消政策。核实越后汤泽站接送时间，次日清晨搭乘上越新干线时提前协调早餐与退房。',
  },
  {
    pattern: /支笏湖|鹤雅|鶴雅|水之谣|水の謌|shikotsu|tsuruga/i,
    daysBefore: 90,
    instructions:
      '指定温泉露天浴池客室，确认单人入住条件、晚餐和翌日早餐、冰涛祭期间的接驳及露天浴池冬季使用条件。提前询问道路中断时的住宿变更和取消规则。',
  },
];

privateHotels.forEach((plan, index) => {
  const hotel = plan.hotel;

  const rule = privateBathBookingRules.find((candidate) =>
    candidate.pattern.test(
      `${hotel.nameZh} ${hotel.nameJa} ${hotel.area} ${hotel.poiId ?? ''}`,
    ),
  );

  const bathInstructions =
    hotel.privateBathType === 'in-room-rotenburo'
      ? '核对客室专属露天浴池的温泉水源、冬季使用时间和维护安排。'
      : hotel.privateBathType === 'reservable-kashikiri'
        ? '确认贷切浴的预约方式、独立使用时段、附加费用及取消条件。'
        : '确认客室浴池与可预约私汤的使用方式、开放时间和费用范围。';

  addBooking(
    plan.day,
    rule?.daysBefore ?? 90,
    `私汤 #${index + 1}｜${hotel.nameZh}`,
    `${hotel.nameJa || hotel.nameZh}官方住宿预约系统及旅馆预约部`,
    `单人独享整间客房，按当日日程预留房费${yen(hotel.estimatedNightJpy)}。` +
      (rule?.instructions ?? bathInstructions) +
      '确认订单中的入住人数、房型、税费和实际应付总额。首轮查询日期已过时及时检查取消回流房。',
  );
});

const sunriseDay =
  allDays.find((plan) =>
    plan.transports.some((leg) => leg.mode === 'sleeper-train'),
  )?.day ?? 5;

const kamitsubakiDay =
  visitDay(/神椿|kami[\s_-]*t?subaki/i) ??
  visitDay(/涩谷|渋谷|澀谷|shibuya/i) ??
  1;

const am晴Day =
  visitDay(/雨晴|越中国分|越中國分|amaharashi|etchu[-_ ]?kokubu/i) ??
  19;

const abashiriDay =
  visitDay(/网走流冰|網走流氷|abashiri[-_ ]?(?:aurora|ice)|极光号|おーろら/i) ??
  27;

const soyaCapeDay =
  visitDay(/宗谷岬|宗谷海角|soya[-_ ]?(?:cape|misaki)|cape[-_ ]?soya/i) ??
  28;

const seikanDay =
  allDays.find((plan) =>
    plan.transports.some(
      (leg) =>
        leg.mode === 'ferry' &&
        /青森|津轻海峡|津軽海峡|青函/.test(
          `${leg.from} ${leg.to} ${leg.lineName}`,
        ),
    ),
  )?.day ?? 22;

const privateHotelNames = privateHotels
  .map((plan) => plan.hotel.nameZh)
  .join('、');

addBooking(
  1,
  60,
  '全程普通住宿与东京末晚收箱酒店',
  '各住宿设施官方订房系统、预约部及前台',
  `核对${ordinaryHotels.length}晚普通住宿的入住姓名、单人独享整间标准房价格、税费、晚到手续和免费取消期限。` +
    '优先落实长崎、京都、弘前、函馆、札幌、旭川、稚内及东京末晚住宿。逐家确认大件行李代收、提前到件保管及退房后交寄服务。',
);

addBooking(
  1,
  45,
  '周游券资格、购买渠道与指定席预约权限',
  'JAPAN RAIL PASS、JR九州、JR西日本及JR北海道官方销售渠道',
  `本次账本推荐${chosenOption.name}，交通预算${yen(recommendedTransportJpy)}。` +
    '核对护照姓名、入境资格、成人票价、兑换凭证期限以及可用的领取车站。提前注册实际需要的官方购票账户，确认购券后何时能够在线预约指定席。',
);

addBooking(
  1,
  27,
  '出发前集中核验住宿、寝台及船舶订单',
  '旅馆预约确认邮件、JR官方订单、船公司预约系统及宅急便收件确认',
  '距1月22日出发27天，优先检查已开放销售的客室、私汤时段和寝台席。逐笔确认付款是否完成、取消期限、入住姓名及取票地点，将车票、船票、住宿地址和紧急联络方式保存为离线资料。',
);

addBooking(
  kamitsubakiDay,
  45,
  '涩谷神椿 POP-UP 事前预约与活动会期查询',
  'KAMITSUBAKI STUDIO官方活动公告、官方社交账号及主办方指定预约平台',
  '确认冬季到访日是否有正式公布的神椿 POP-UP、展览或合作商店。核对会场地址、营业日期、抽选与先到先得规则、入场整理券及商品购买限制。事前预约制活动按主办方公布的开放时间申请1名成人入场资格。',
);

addBooking(
  kamitsubakiDay,
  7,
  '神椿 POP-UP 入场凭证与涩谷现场动线复核',
  '活动主办方预约账户、入场邮件及涩谷会场官方公告',
  '检查抽选结果、入场时段、电子票显示要求、身份核验、集合地点与迟到处理。未取得预约时遵守会场当日入场规则，保留涩谷常设店铺和公共街景行程。限定商品购物单独管理。',
);

addVisitBooking(
  /立川|tachikawa/i,
  14,
  '立川巡礼交通与文化设施开放日',
  'JR东日本、多摩都市单轨电车及立川相关场馆官方营业日历',
  '确认中央线与多摩都市单轨的实际换乘站、周末运行时刻及返程方向。对照当日巡礼点核查文化设施闭馆日、展览预约及摄影规定，并给东京市内后续行程留出换乘余量。',
);

addVisitBooking(
  /秩父|chichibu/i,
  35,
  '秩父与奥秩父西武特急、山区巴士',
  '西武铁道特急订票服务、秩父铁道及西武观光巴士官方公告',
  '先确认实际使用的西武特急开售时间，再核对秩父铁道和山区巴士的冬季末班。需要指定席时优先购买返程车票，遇积雪封路或巴士停运时缩短山区停留。',
);

addVisitBooking(
  /镰仓|鎌倉|江之岛|江ノ島|江之电|江ノ電|kamakura|enoshima|enoden/i,
  14,
  '镰仓、江之岛与湘南海岸冬季交通',
  'JR东日本、江之电、小田急电铁及相关观光设施官方公告',
  '核对湘南方向JR与江之电换乘时间、海岸日落时刻和冬季强风影响。逐段比较交通IC卡与当日可用乘车券，确认海岸步道、展望设施和返东京的末班车。',
);

addVisitBooking(
  /横滨|横浜|yokohama/i,
  14,
  '横滨港夜景与摩天轮营业确认',
  '横滨港未来地区观光设施、摩天轮运营方及铁路公司官方公告',
  '核查冬季检修、最后入场时间和强风停运规则。衔接海岸巡礼与横滨夜景时预留铁路迟延余量，先确认返回东京的交通再安排晚间餐饮。',
);

addVisitBooking(
  /惠比寿|恵比寿|ebisu/i,
  14,
  '惠比寿街景、展馆与餐饮预约',
  '惠比寿花园广场、相关展馆及餐厅官方订位渠道',
  '核对巡礼地点的公开开放范围、冬季点灯日期和展馆休馆日。需要预约的餐厅申请单人席，确认到店时间、取消条件及JR与地铁之间的换乘路径。',
);

addVisitBooking(
  /台场|台場|odaiba|daiba/i,
  14,
  '台场临海交通与夜景设施',
  '百合海鸥线、临海线、台场海滨公园及相关设施官方公告',
  '确认百合海鸥线与临海线的实际进出站、交通IC卡计费和末班车。查询临海设施检修、海滨步道开放范围及强风影响，预留返回东京住宿地的时间。',
);

addJrBooking(
  sunriseDay,
  'Sunrise寝台特急首卖',
  'JR西日本e5489及JR指定席窗口',
  '优先预约东京出发的Single单人B寝台。核对始发日期、抵达冈山时间、房号以及乘车券、特急券和寝台券。首卖后仍可追踪取消回流席位，并核实其他可用的单人寝台房型。',
);

addBooking(
  sunriseDay,
  30,
  '寝台车票与次日山阳新干线联程复查',
  'JR西日本e5489、SmartEX及JR车站指定席窗口',
  '复核寝台订单的付款状态、取票期限和车厢号码。按实际抵达冈山的时刻选择后续新干线，给夜车迟延留出换乘时间。卧铺售罄时同时比较其他席别、日间新干线和必要住宿的完整费用。',
);

addJrBooking(
  6,
  '冈山至博多山阳新干线指定席',
  'JR西日本e5489、SmartEX及JR指定席窗口',
  '核实寝台列车抵达冈山的站台、步行换乘时间及博多方向可用列车。比较普通指定席与实际开放的早购产品，确认延误时能否变更车次以及大件行李座席要求。',
);

addBooking(
  6,
  30,
  '北部九州与关西区域券资格、兑换及边界复查',
  'JR九州官方铁路周游券网站、JR西日本官方铁路通票预约网站',
  `${regionalPassDescription(northernKyushuPass)}` +
    `${regionalPassDescription(kansaiWidePass)}` +
    '核对护照、实际渠道售价、指定席预约次数与领取窗口。仅购买最终选中方案需要的产品，避免为同一乘车区间重复付款。',
);

addJrBooking(
  7,
  '武雄温泉接力特急与西九州新干线海鸥号',
  'JR九州官方订票服务及JR指定席窗口',
  '确认长崎、武雄温泉与嬉野温泉方向实际乘车区间，核对接力特急和新干线的对应班次。提前登记温泉旅馆到达时间，检查车站至旅馆的接送条件。',
);

addJrBooking(
  8,
  '九州横向移动与大分方向特急',
  'JR九州官方列车时刻表、网络预约系统及指定席窗口',
  '按当日日程核实九州跨城铁路的停靠站和指定席，确认在博多、小仓或其他实际换乘站的接续条件。检查北部九州券适用范围，并为大分方向后续交通保留余量。',
);

addBooking(
  9,
  30,
  '九四橙色渡轮臼杵港至八幡浜港',
  '九四オレンジフェリー官方预约渠道及两港旅客服务窗口',
  '核对臼杵至八幡浜冬季实际出航时刻、步行成人票、登船截止、燃油调整费和抵港后的巴士接续。港口位置与铁路车站分别确认，出航前再次检查丰后水道海况。',
);

addBooking(
  10,
  30,
  '予赞线、松山接驳与道后温泉入住',
  'JR四国官方列车信息、伊予铁道及道后温泉旅馆预约部',
  '确认八幡浜至松山方向的特急、下滩等海岸站的往返班次及松山市电末班。根据最终购票方案办理适用的JR座席，核对抵达道后温泉的时间和单人入住手续。',
);

addBooking(
  11,
  30,
  '高松港与濑户内海冬季往返船班',
  '高松港旅客服务窗口、小豆岛及当日使用航线的运营方',
  '按当日实际港口确认普通渡轮、高速船和岛内巴士的冬季运行。先确定返回高松的可用末班，再安排岛内停留。核查步行旅客购票方式及风浪停航后的退款条件。',
);

addJrBooking(
  12,
  '濑户大桥线、冈山与关西方向铁路接续',
  'JR四国、JR西日本e5489及JR指定席窗口',
  '按实际铁路走向核实高松、儿岛、冈山及关西方向的联程车票。检查区域券覆盖边界和山阳新干线指定席，跨公司车段分别确认，避免重复购买已覆盖的乘车券。',
);

addVisitBooking(
  /宇治|黄檗|木幡|uji[-_]|kyoani/i,
  30,
  '宇治与京阿尼巡礼交通、场馆开放日',
  'JR西日本、京阪电车、宇治市观光部门及各设施官方营业日历',
  '核对JR与京阪在宇治、黄檗、木幡方向的实际上下车站。确认茶屋预约、冬季闭馆日、最后入场和摄影范围。住宅、学校及工作场所周边遵守公共道路的通行规定。',
);

addVisitBooking(
  /神户|神戸|摩耶山|kobe|maya[-_]?san/i,
  21,
  '神户夜景与摩耶山冬季登山交通',
  '摩耶缆车及索道运营方、神户市巴士官方运行信息',
  '核实冬季检修、休业日、上行与下行末班以及山麓巴士接续。先确认两段山岳交通均运行，再安排日落前到达。遇强风或低云时保留神户港区夜景。',
);

addVisitBooking(
  /大原|三千院|ohara|sanzenin/i,
  14,
  '京都大原冬季巴士与寺院参观',
  '京都巴士及大原相关寺院官方参观日历',
  '核对大原方向冬季首末班、积雪对山区道路的影响及寺院最后入场时间。确认回到京都市区的可用班次，雪天增加步行时间并准备防滑鞋具。',
);

addBooking(
  16,
  21,
  '米原、大垣及樽见铁道冬季班表',
  'JR西日本、JR东海及樽见铁道官方运行公告',
  '核对米原至大垣的区域券边界和普通列车接续。检查樽见铁道山区积雪、列车间隔及往返票销售方式，提前记录能够衔接岐阜住宿的返程列车。',
);

addJrBooking(
  17,
  '飞驒特急、下吕温泉接送与高山方向接续',
  'JR东海官方列车信息、JR指定席窗口及下吕住宿设施预约部',
  '确认岐阜至下吕方向特急的实际车次，核对次日前往高山的接续安排。将到达时间告知旅馆，检查车站接送、积雪影响与晚餐最迟报到时间。',
);

addBooking(
  18,
  45,
  '高山、白川乡与金泽跨区巴士预约',
  '浓飞巴士、北陆铁道及官方高速巴士预约系统',
  '查明高山至白川乡、白川乡至金泽两段巴士的实际开售时间，优先购齐连续车程。冬季保留至少一班车的延误余量，核对行李限制、集合站牌、山区暴雪停运及退票渠道。',
);

addBooking(
  18,
  3,
  '白川乡积雪、道路与村内参观范围',
  '白川村官方观光信息、道路管理部门及浓飞巴士运行公告',
  '检查高速公路通行限制、村内积雪、展望台开放和巴士准点状态。特别点灯活动须遵守当届预约规定，未取得相应资格时按普通公开参观范围行动。',
);

addJrBooking(
  19,
  '北陆新干线与越后汤泽方向联程',
  'JR西日本e5489、JR东日本えきねっと及JR指定席窗口',
  '核实金泽、富山、上越妙高等实际使用车站的指定席。逐段确认越后心跳铁道、北越急行及JR接续，检查第三部门铁路单独计费区间和抵达越后汤泽的时间。',
);

addBooking(
  am晴Day,
  14,
  '富山雨晴海岸、越中国分与冰见线冬季班表',
  'JR西日本冰见线运行信息、高冈市及雨晴海岸观光部门',
  '核对高冈、越中国分和雨晴之间的实际乘车顺序、海岸步行距离及返程班次，记录错过列车后的下一班时间。确认无人站购票和乘降规则，给北陆新干线接续留出足够余量。',
);

addBooking(
  am晴Day,
  1,
  '雨晴海岸风浪与立山连峰能见度',
  '日本气象厅、富山湾沿岸气象信息及JR西日本运行公告',
  '查看海岸高浪、积雪、结冰及冰见线运行状况。优先使用正式开放的观景区和人行通道，遇高浪或警戒信息时取消靠近岸线的步行，保留高冈及富山市内行程。',
);

addJrBooking(
  20,
  '上越、东北新干线与弘前联程指定席',
  'JR东日本えきねっと、JR-EAST Train Reservation及JR指定席窗口',
  '核对越后汤泽经大宫前往东北的实际换乘路线，按花卷等停留安排分段办理指定席。确认新青森至弘前的接续与文学设施闭馆时间，保留东北降雪造成的迟延余量。',
);

addBooking(
  21,
  30,
  '津轻铁道暖炉列车及弘前整车预约',
  '津轻铁道官方运行公告 tsutetsu.com、弘前及五所川原当地出租车公司',
  '2月11日为日本节假日，核实暖炉列车运营期、个人售票方式、普通车厢与暖炉车厢的配置。按当日日程预约弘前市内及前往津轻五所川原的整车，书面确认接车时间、冬季报价与取消条件。',
);

addBooking(
  21,
  1,
  '东北至北海道冰雪天气与离线资料复核',
  '日本气象厅、JR东日本、JR北海道、津轻海峡渡轮及各地交通运营方',
  '从2月10日晚开始，每晚核查次日降雪、强风、海况、铁路与公路状态。保存车票、住宿地址、船票、行李运单和紧急联系电话。出现迟延时优先保护已确认的跨海、住宿及长距离铁路接续。',
);

addBooking(
  seikanDay,
  60,
  '青函渡轮｜青森港至函馆港傍晚航班',
  '津軽海峡フェリー官方预约系统 www.tsugarukaikyo.co.jp',
  '按运营方当季开放窗口购买青森至函馆的步行成人普通舱。17:15为《铃兰》章节的文学目标时刻，乘船使用正式公布的可用航班。记录实际开船时间、报到截止、青森航站楼、函馆抵港地点及订单号码。',
);

addBooking(
  22,
  60,
  '北海道普通住宿与东京末晚收箱安排',
  '函馆、札幌、旭川、稚内及东京各住宿设施官方订房渠道',
  '逐日核对北海道住宿与末晚东京酒店的房价、晚到手续、可取消期限以及宅急便签收条件。重点确认网走出海后返回旭川的住宿与翌日前往稚内的清晨交通。',
);

addJrBooking(
  22,
  'JR五能线Resort白神号双向指定席',
  'JR东日本えきねっと及JR东日本指定席售票窗口',
  '先确认冬季观光列车实际运行日和西行列车是否停靠千叠敷，再办理弘前方向出发及鰺泽至青森方向的指定席。检查海岸停留时间和出租车接续，保留普通列车及青森湾岸行程。',
);

addBooking(
  22,
  30,
  '五能线、千叠敷整车接驳与青函渡轮联合复查',
  'JR东日本、津轻海峡渡轮及深浦或鰺泽当地出租车公司',
  '核对五能线座席、千叠敷站前接车、鰺泽返程列车及青森港报到时间。向车辆运营方提供列车名称和接车位置，取得整车报价，确认海岸高浪、铁路停运及船班调整时的取消手续。',
);

addBooking(
  seikanDay,
  1,
  '青森港报到、函馆抵港与夜间入住',
  '津轻海峡渡轮运行公告、青函两港交通服务窗口及函馆酒店前台',
  '再次确认当日船舶、实际航站楼、步行旅客集合时间及海况。检查青森站至港口、函馆港至住宿地的接驳车辆，并向酒店登记预计抵达时间和船班迟延联络方式。',
);

addBooking(
  23,
  14,
  '函馆山夜景、藻岩山索道与小樽玻璃体验复核',
  '函馆山缆车、札幌藻岩山缆车、NORBESA及小樽工坊官方营业日历',
  '核对冬季检修、日落时间、上山排队和下行末班。检查札幌摩天轮营业安排及小樽玻璃工坊预约条件，确认成品冷却时间、当日领取和寄送选择。',
);

addBooking(
  23,
  1,
  '函馆山强风限制与北海道铁路取票',
  '函馆山缆车运行公告、JR北海道函馆站及官方订票账户',
  '查询山顶能见度、强风停运和市电返程。核对次日起使用的北海道铁路车票与指定席，按实际购买方案在营业时间内完成领取，确认函馆至登别方向的出发站台。',
);

addBooking(
  24,
  60,
  '六家私汤住宿书面复核与取消期限',
  '各温泉旅馆官方预约部、住宿确认邮件及订单管理页面',
  `逐家核对${privateHotelNames}的入住日期、单人入住资格、整间房费、私汤类型、餐食、税费和取消期限。` +
    '需要单独预约贷切浴的住宿应取得明确时段。房型调整时同时核实整间房实际报价与接送交通。',
);

addJrBooking(
  24,
  '北斗号指定席与北海道铁路周游券7日券',
  'JR北海道官方铁路周游券网站、JR-EAST Train Reservation及指定售票窗口',
  '分别核对函馆至登别、登别至南千岁方向的北斗号指定席。确认北海道铁路周游券的取票条件、实际启用日期和兑换前预约权限。使用全国券时直接按全国券规则办理适用车次。',
);

addBooking(
  24,
  30,
  '支笏湖冰涛祭与登别、千岁湖区公交接续',
  '北海道中央巴士、道南巴士、千岁市观光部门及支笏湖住宿设施预约部',
  '核实登别温泉往返巴士、千岁至支笏湖的午后班次及次日上午返程。确认冰涛祭会期、点灯时段、支付方式和入场限制。樽前山维持湖岸远眺安排，冬季不安排登山交通。',
);

addBooking(
  24,
  3,
  '支笏湖湖区积雪与旅馆接驳最终确认',
  '北海道道路交通信息、北海道中央巴士及支笏湖旅馆前台',
  '确认千岁至支笏湖道路状态、公交站牌与旅馆接送集合地点。遇暴雪或道路中断时先联系住宿设施，核实晚餐保留、迟到入住和取消手续。',
);

addBooking(
  25,
  90,
  '札幌雪祭、小樽雪灯之路与支笏湖冰涛祭会期确认',
  '札幌雪祭执行委员会 snowfes.com、小樽雪灯之路执行委员会 yukiakarinomichi.org、千岁市及支笏湖冰涛祭主办方',
  '分别核对2027年正式会期和点灯时间。2月15日札幌及2月16日小樽均有活动已经闭幕的可能，按当届公告确认。活动结束后保留城市雪景、运河、甜品店与常设夜景设施。',
);

addBooking(
  25,
  14,
  '札幌藻岩山、nORIA摩天轮与深夜芭菲',
  '札幌藻岩山缆车、NORBESA及当日餐饮店官方营业公告',
  '确认山麓接驳、索道与迷你缆车的最后上行和下行时间。核对nORIA冬季营业及检修安排，七号座舱以现场分配为准。检查汤咖喱和深夜芭菲店的排队方式与最后点单时间。',
);

addBooking(
  26,
  30,
  '小樽运河、玻璃工艺与甜品店预约',
  '小樽观光协会、堺町地区玻璃工坊及当日甜品店官方预约渠道',
  '确认玻璃工艺体验是否接受单人预约、制作题材、实际时长、冷却时间及成品领取方式。核查小樽运河冬季步道和甜品店营业日，保留返回札幌及次日清晨乘车的时间。',
);

addBooking(
  abashiriDay,
  90,
  '网走极光号冬季航班开放查询',
  '网走流冰观光破冰船おーろら官方预约站 www.ms-aurora.com/abashiri/',
  '优先查询与早班鄂霍次克号接续的14时前后可用航班。记录船公司正式公布的开售时间，开放后购买成人普通舱，确认无冰观光、最低出航条件、取消期限及退款渠道。',
);

addJrBooking(
  abashiriDay,
  '网走往返鄂霍次克号指定席',
  'JR北海道官方售票渠道及JR-EAST Train Reservation',
  '优先落实札幌至网走的清晨直达车及网走返回旭川的傍晚西行车。计划在列车抵达与破冰船出航之间留出至少90分钟，同时核对站港整车接送和船舶报到截止时间。',
);

addBooking(
  abashiriDay,
  14,
  '网走极光号订单、整车接送与室内行程',
  '极光号运营方、鄂霍次克流冰馆及网走当地出租车公司',
  '复核实际航班、报到截止、站港接车、无冰观光与停航退款规则。预约网走站至码头的整车往返，确认等候费和取消条件。保存天都山流冰馆冬季营业时间及返站车辆联系方式。',
);

addBooking(
  abashiriDay,
  1,
  '网走流冰分布与破冰船最终运行确认',
  '网走极光号运行公告、海上保安部门流冰信息及JR北海道列车运行信息',
  '查看最新海况和船公司出航判断，确认流冰观赏条件及列车运行。遇铁路迟延立即联系船公司处理预约，遇停航则根据退款规则调整当地活动，并保留返回旭川的列车。',
);

addJrBooking(
  28,
  '宗谷本线旭川至稚内北行指定席',
  'JR北海道官方售票渠道及JR指定席窗口',
  '优先取得上午北行宗谷号指定席，核对实际抵达稚内时间、稚内站前巴士总站位置和宗谷岬往返班次。记录经名寄等站运行的替代车次及列车中断公告渠道。',
);

addBooking(
  soyaCapeDay,
  14,
  '宗谷巴士天北宗谷岬线冬季往返计划',
  '宗谷巴士官方时刻表、稚内站前巴士总站及稚内市观光部门',
  '核实宗谷岬往返车票的销售方式与有效期，提前记录稚内站前上车处、宗谷岬返程站牌及末班时间。将可用返程班次与抵达稚内的铁路时刻共同核对。',
);

addBooking(
  soyaCapeDay,
  3,
  '宗谷巴士冬季班表与国道238号道路检查',
  '宗谷巴士官方运行公告、稚内站前巴士总站及北海道道路交通信息',
  '确认去程和返程均实际运行。出发当日清晨及抵达稚内后再次查询，遇吹雪、视距不足、巴士停运或国道238号封闭时取消前往海角的行程。',
);

addJrBooking(
  29,
  '稚内至札幌南返宗谷号指定席',
  'JR北海道官方预约服务、JR-EAST Train Reservation及JR指定席窗口',
  '核对稚内南返札幌的宗谷号指定席，保存萨罗别号经旭川换乘的备用组合。需要补访宗谷岬时先确认巴士往返均能衔接已购南行列车，保证次日跨区返东京的出发条件。',
);

addBooking(
  29,
  1,
  '稚内南返与次日北海道新干线联程复核',
  'JR北海道运行公告、札幌住宿设施及JR东日本订票账户',
  '查询宗谷本线、函馆本线及北海道新干线的降雪影响。检查南返列车是否能够按时抵达札幌，确认翌日清晨退房条件、前往札幌站的路线和全部指定席取票状态。',
);

addJrBooking(
  30,
  '新函馆北斗至东京隼号及札幌始发北斗号',
  'JR东日本えきねっと、JR北海道官方售票渠道及JR指定席窗口',
  '先锁定新函馆北斗至东京隼号指定席，再选择具有至少60分钟换乘余量的北斗号。核实北海道区域券的使用边界、全国券可用车次和电子票取票条件，准备前后各一组接续方案。',
);

addBooking(
  30,
  30,
  '全程新干线、周游券与实际成交价最终对账',
  'JAPAN RAIL PASS、JR九州、JR西日本、JR北海道、えきねっと及SmartEX',
  `全国券方案${yen(nationalTotalJpy)}，区域券方案${yen(regionalTotalJpy)}，全程单买${yen(retailTransportJpy)}。` +
    `当前推荐${chosenOption.name}。` +
    '逐笔核查已经出票的座席、实际优惠价格与可退款条件，尚未付款的票券按相同交通段重新比较。提前购买的区间票不得与同一车段的周游券抵扣重复计入。',
);

addBooking(
  30,
  14,
  '东京丸之内告别晚餐与末晚收箱',
  '丸之内大厦、新丸之内大厦餐厅官方预约系统及东京末晚酒店前台',
  '优先预订2月20日19:00前后的单人晚餐席，选择可延迟报到或允许取消的餐厅。核对北海道返东京列车的到达时间、酒店代收行李记录和晚到入住手续。',
);

addBooking(
  30,
  1,
  '东京收官夜交通、行李运单与返程资料',
  'JR北海道、JR东日本、东京住宿设施及黑猫宅急便运单查询服务',
  '确认札幌始发列车、隼号车厢和东京站抵达时间，检查末晚市内交通与餐厅预约。提前查询最后一件大箱的配送状态，保存酒店预约姓名、运单号码及行李领取凭证。',
);

// 每一条真实交寄记录生成独立的收发确认节点。

luggageStrategy.forEach((shipment, index) => {
  addBooking(
    shipment.sendDay,
    7,
    `黑猫宅急便 #${index + 1}｜${shipment.fromCity}至${shipment.toCity}`,
    'Yamato Takkyubin配送天数查询、寄件住宿设施及收件酒店前台',
    `本人交寄1件大箱，运费预算${yen(shipment.estimatedJpy)}，` +
      `计划${dateLabel(shipment.receiveDay)}取件。` +
      '核实收件地址、邮编、电话、入住姓名、可指定送达日期和提前签收期限。交寄前确认行李尺寸、重量、禁寄物品及冬季跨海运输影响，保存运单号码并跟踪配送。',
  );
});

// 对没有专项预约项目的日期，依据当天实际交通和住宿生成独立核验事项。

for (const plan of allDays) {
  if (
    bookingCalendar.some((entry) => entry.dayNumber === plan.day)
  ) {
    continue;
  }

  const dayRides = chargedLegs.filter(
    (ride) => ride.day === plan.day,
  );

  const primaryRide =
    dayRides.find((ride) => ride.leg.reservationRequired) ??
    dayRides.find(
      (ride) =>
        ride.leg.mode === 'limited-express' ||
        ride.leg.mode === 'shinkansen',
    ) ??
    dayRides[0];

  const hotel = plan.hotel;

  if (primaryRide) {
    const leg = primaryRide.leg;

    const reservationLead =
      leg.mode === 'shinkansen' ||
      leg.mode === 'limited-express' ||
      leg.mode === 'sleeper-train'
        ? 31
        : leg.reservationRequired
          ? 30
          : 7;

    addBooking(
      plan.day,
      reservationLead,
      `${plan.baseCity}｜${leg.lineName}与当日住宿接续`,
      `${leg.lineName}运营方官方渠道及${hotel.nameZh}前台`,
      `核对${leg.from}至${leg.to}的实际出发时间与乘车条件。` +
        purchaseChannel(primaryRide) +
        `当日收费交通共${dayRides.length}段，逐段单买${yen(sumLegs(dayRides))}。` +
        `确认${hotel.nameZh}的入住时间、行李寄存及整间房费${yen(hotel.estimatedNightJpy)}。`,
    );
  } else {
    addBooking(
      plan.day,
      14,
      `${plan.baseCity}｜住宿确认与冬季步行动线`,
      `${hotel.nameZh}官方预约系统及当地观光设施营业公告`,
      `确认${hotel.area}的住宿地址、入住时间及单人独享整间房的费用${yen(hotel.estimatedNightJpy)}。` +
        `逐项检查当日${plan.spots.length}个到访点的冬季开放时间、步行距离和积雪影响，保存返回住宿地的交通信息。`,
    );
  }
}

bookingCalendar.sort((left, right) => {
  const leftDeadline = left.dayNumber - left.daysBefore;
  const rightDeadline = right.dayNumber - right.daysBefore;

  return (
    leftDeadline - rightDeadline ||
    left.dayNumber - right.dayNumber ||
    right.daysBefore - left.daysBefore
  );
});

// 五类预算统一按推荐方案结算。周游券节省额只影响交通项。

const privateHotelBreakdown = privateHotels
  .map(
    (plan) =>
      `第${plan.day}天${plan.hotel.nameZh}${yen(plan.hotel.estimatedNightJpy)}`,
  )
  .join('、');

const luggageBreakdown = luggageStrategy
  .map(
    (shipment) =>
      `第${shipment.sendDay}天${shipment.fromCity}至${shipment.toCity}${yen(shipment.estimatedJpy)}`,
  )
  .join('、');

const budgetBreakdown: BudgetBreakdownItem[] = [
  {
    category: 'rail-ferry',
    labelZh: '铁路周游券、车船票、索道与整车接驳',
    amountJpy: recommendedTransportJpy,
    note:
      `采用${chosenOption.name}，推荐购票清单${recommendedTicketList.length}项合计${yen(ticketListTotalJpy)}。` +
      `全程逐段单买${yen(retailTransportJpy)}，选用推荐方案节省${yen(transportSavingsJpy)}。` +
      `其中周游券支出${yen(chosenOption.quote.passPriceJpy)}，券外交通${yen(chosenOption.quote.supplementJpy)}。` +
      `全部船舶及渡轮${yen(allFerriesJpy)}，其中青函渡轮${yen(seikanFerryJpy)}、网走极光号${yen(abashiriCruiseJpy)}。` +
      `山岳索道${yen(allRopewaysJpy)}，出租车整车费用${yen(allTaxisJpy)}，寝台列车${yen(sleeperTrainJpy)}。` +
      '以上交通明细均已计入本项，周游券覆盖的车段不重复收费。',
  },
  {
    category: 'daily-hotel',
    labelZh: `普通酒店${ordinaryHotels.length}晚｜单人独享整间标准房`,
    amountJpy: ordinaryHotelJpy,
    note:
      `逐日汇总${ordinaryHotels.length}晚普通住宿的整间房费，合计${yen(ordinaryHotelJpy)}。` +
      '本人全额承担标准客房费用，保留日程中的全部普通住宿记录及东京末晚住宿。房价已经包含的早餐、服务与税费不再重复计入其他类别。' +
      '夜行列车的车票和寝台费用依当日交通记录结算。',
  },
  {
    category: 'private-onsen',
    labelZh: `私汤温泉${privateHotels.length}晚｜单人独享整间客室`,
    amountJpy: privateOnsenJpy,
    note:
      `按各住宿记录的整间客室费用逐晚汇总，共${yen(privateOnsenJpy)}。` +
      `${privateHotelBreakdown}。` +
      '客室露天温泉或预约制贷切浴依各旅馆房型办理，已包含在住宿产品中的餐食和私汤费用不重复收费。付款前核对单人入住条件、入汤税和住宿税。',
  },
  {
    category: 'food-sweets',
    labelZh: '单人三餐、地方料理、甜品与告别晚餐',
    amountJpy: foodAndSweetsJpy,
    note:
      `逐日总费用${yen(estimatedDailyTotalJpy)}扣除单买交通、普通住宿、私汤住宿及宅急便后，` +
      `餐饮与门票体验合计${yen(nonLodgingTransitPoolJpy)}。` +
      `其中80%按整日元计入餐饮，共${yen(foodAndSweetsJpy)}，` +
      `平均每日约${yen(Math.round(foodAndSweetsJpy / allDays.length))}。` +
      '涵盖东京咖啡与甜品、京都宇治抹茶、岐阜地方甜点、津轻苹果派、函馆海鲜、札幌汤咖喱与深夜芭菲、小樽甜点及丸之内告别晚餐。住宿套餐已含的餐食不另行加价。',
  },
  {
    category: 'tickets-misc',
    labelZh: '景点门票、摩天轮、玻璃工艺与黑猫宅急便',
    amountJpy: ticketsMiscJpy,
    note:
      `餐饮与体验余额扣除餐饮后，门票及体验费用为${yen(admissionsJpy)}。` +
      `另计本人交寄大件行李${luggageStrategy.length}次，每次1件，共${yen(luggageTotalJpy)}。` +
      `${luggageBreakdown}。` +
      `门票体验与宅急便合计${yen(ticketsMiscJpy)}。` +
      '包含文学设施、展馆、摩天轮、玻璃工艺及日程列明的其他入场体验。渡轮、破冰船、索道和出租车已经在交通项结算。',
  },
];

const totalBudgetJpy = budgetBreakdown.reduce(
  (sum, item) => sum + item.amountJpy,
  0,
);

// 对账检查确保日程、比价、购票清单与预算使用相同的整数日元账本。

const directLuggageTotalJpy = allDays.reduce(
  (sum, plan) => sum + (plan.luggageForwarding?.estimatedJpy ?? 0),
  0,
);

const directRetailTransportJpy = allDays.reduce(
  (sum, plan) =>
    sum +
    plan.transports.reduce(
      (daySum, leg) => daySum + leg.costJpy,
      0,
    ),
  0,
);

if (
  ordinaryHotels.length + privateHotels.length !== allDays.length
) {
  throw new Error('冬季住宿记录未完整归入普通酒店与私汤温泉。');
}

if (directRetailTransportJpy !== retailTransportJpy) {
  throw new Error('冬季交通明细与逐日交通费用合计不一致。');
}

if (
  luggageTotalJpy !== directLuggageTotalJpy ||
  luggageStrategy.length !==
    allDays.filter((plan) => plan.luggageForwarding !== undefined).length
) {
  throw new Error('冬季宅急便记录数量或费用与逐日日程不一致。');
}

if (
  foodAndSweetsJpy + ticketsMiscJpy !==
  nonLodgingTransitPoolJpy + luggageTotalJpy
) {
  throw new Error('冬季餐饮、体验与宅急便费用未完整对账。');
}

if (singleQuote.totalCostJpy !== retailTransportJpy) {
  throw new Error('冬季全程单买方案与逐段交通原价不一致。');
}

for (const candidate of comparisonCandidates) {
  const { quote } = candidate;

  checkAmount(quote.totalCostJpy, `${candidate.name}总价`);

  if (
    quote.coveredJpy + quote.supplementJpy !== retailTransportJpy ||
    quote.passPriceJpy + quote.supplementJpy !== quote.totalCostJpy
  ) {
    throw new Error(`${candidate.name}的周游券抵扣金额未完整对账。`);
  }
}

if (
  passComparisons.length !== 3 ||
  new Set(
    passComparisons.map((option) => option.totalCostJpy),
  ).size !== 3
) {
  throw new Error('冬季三套交通方案需要分别核对实际票价及覆盖范围。');
}

if (
  passComparisons.filter((option) => option.recommended).length !== 1 ||
  recommendedTransportJpy !==
    Math.min(
      ...passComparisons.map((option) => option.totalCostJpy),
    )
) {
  throw new Error('冬季交通比价未选出唯一的最低价方案。');
}

if (ticketListTotalJpy !== recommendedTransportJpy) {
  throw new Error(
    `推荐购票清单合计${yen(ticketListTotalJpy)}，与推荐方案${yen(recommendedTransportJpy)}不一致。`,
  );
}

const requiredBudgetCategories: BudgetBreakdownItem['category'][] = [
  'rail-ferry',
  'daily-hotel',
  'private-onsen',
  'food-sweets',
  'tickets-misc',
];

if (
  budgetBreakdown.length !== requiredBudgetCategories.length ||
  requiredBudgetCategories.some(
    (category) =>
      budgetBreakdown.filter((item) => item.category === category)
        .length !== 1,
  )
) {
  throw new Error('冬季五类预算存在缺失或重复记录。');
}

for (const item of budgetBreakdown) {
  checkAmount(item.amountJpy, item.labelZh);
}

if (
  totalBudgetJpy !== estimatedDailyTotalJpy - transportSavingsJpy
) {
  throw new Error(
    '冬季推荐总预算与逐日总费用扣除交通节省额后的金额不一致。',
  );
}

if (
  allDays.some(
    (plan) =>
      !bookingCalendar.some(
        (entry) => entry.dayNumber === plan.day,
      ),
  )
) {
  throw new Error('冬季预约日历未覆盖全部30天日程。');
}

export const WINTER_LOGISTICS: SeasonLogistics = {
  season: 'winter',
  dateWindow: `${dateLabel(1, true)}–${dateLabel(allDays.length)}，共${allDays.length}天，含东京末晚住宿`,
  strategySummary:
    '冬季全境交通与预算白皮书。按1名符合适用周游券购买资格的成年单人旅客核算，普通酒店与私汤均由本人独享整间客房并承担全部房费，预约出租车计入整车费用，本人每次交寄1件大件行李。铁路、渡轮、索道、门票与餐饮均按单人计费。' +
    `全部${allDays.length}天逐日原始预算合计${yen(estimatedDailyTotalJpy)}，` +
    `包括${ordinaryHotels.length}晚普通住宿${yen(ordinaryHotelJpy)}、` +
    `${privateHotels.length}晚私汤温泉${yen(privateOnsenJpy)}、` +
    `逐段单买交通${yen(retailTransportJpy)}、` +
    `${luggageStrategy.length}次宅急便${yen(luggageTotalJpy)}及餐饮门票体验${yen(nonLodgingTransitPoolJpy)}。` +
    `三套交通方案使用完全相同的逐日交通记录，全国版21日券方案${yen(nationalTotalJpy)}，` +
    `区域周游券组合${yen(regionalTotalJpy)}，全程逐段单买${yen(retailTransportJpy)}。` +
    `当前推荐${chosenOption.name}，购票清单${recommendedTicketList.length}项精确合计${yen(ticketListTotalJpy)}，` +
    `较全程单买节省${yen(transportSavingsJpy)}。` +
    `第21至30天逐段单买交通${yen(finalTenTransportJpy)}，含住宿、餐饮及其他日用的原始预算${yen(finalTenDailyTotalJpy)}。` +
    '预约日历采用日本当地时间，JR指定席通常于乘车日前一个月同日10:00开售。六家私汤、神椿 POP-UP、寝台特急、青函渡轮、网走极光号与宗谷巴士分别设置查询及复核节点。' +
    '票价与房费采用本次行程预算，付款前核对2027年销售价格、实际开放日期、临时列车、船班、燃油调整费及住宿税。' +
    `全程五类预算合计${yen(totalBudgetJpy)}，不含国际往返机票、大额商品购物及天气中断引发的额外住宿。`,
  passComparisons,
  recommendedTicketList,
  bookingCalendar,
  luggageStrategy,
  budgetBreakdown,
  totalBudgetJpy,
};
