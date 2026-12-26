import type {
  BookingDeadlineItem,
  BudgetBreakdownItem,
  DayPlan,
  PassComparisonOption,
  RecommendedTicketItem,
  SeasonLogistics,
  TakkyubinLeg,
  TransportLeg,
} from '@/types/travel';
import { SUMMER_DAYS_01_05 } from './day01-05';
import { SUMMER_DAYS_06_10 } from './day06-10';
import { SUMMER_DAYS_11_15 } from './day11-15';
import { SUMMER_DAYS_16_20 } from './day16-20';
import { SUMMER_DAYS_21_25 } from './day21-25';
import { SUMMER_DAYS_26_30 } from './day26-30';

// 冬夏两季共60天采用统一的单人旅行预算口径。
// 1名符合适用周游券购买资格的成年旅客独享整间客房，承担全部房费。
// 出租车及观光包车按全车实付不均摊，本人每次交寄1件大件行李。
// 铁路、渡轮、索道、门票及餐饮均按1名成人核算。
// 逐日预算采用交通单买基准，推荐方案只扣除实际可实现的交通节省额。
const allDays: DayPlan[] = [
  ...SUMMER_DAYS_01_05,
  ...SUMMER_DAYS_06_10,
  ...SUMMER_DAYS_11_15,
  ...SUMMER_DAYS_16_20,
  ...SUMMER_DAYS_21_25,
  ...SUMMER_DAYS_26_30,
];

interface PricedLeg {
  day: number;
  leg: TransportLeg;
}

interface PassWindow {
  start: number;
  end: number;
  coveredJpy: number;
}

interface DailySpendingAllocation {
  day: number;
  balanceJpy: number;
  foodJpy: number;
  admissionsJpy: number;
}

type LegEligibility = (ride: PricedLeg) => boolean;

type SpendingWeights = readonly [
  foodAndSweets: number,
  admissions: number,
];

// 普通车成人周游券预算基准，付款前核对出行年度及购买渠道的售价。
const passPrices = {
  national21: 100000,
  kansaiWide5: 12000,
  hokkaido7: 28000,
} as const;

const daysByNumber = new Map<number, DayPlan>();
const dailyRetailTransportJpy = new Map<number, number>();
const chargedLegs: PricedLeg[] = [];

for (const plan of allDays) {
  daysByNumber.set(plan.day, plan);

  let transportJpy = 0;

  for (const leg of plan.transports) {
    if (leg.costJpy > 0) {
      chargedLegs.push({ day: plan.day, leg });
      transportJpy += leg.costJpy;
    }
  }

  dailyRetailTransportJpy.set(plan.day, transportJpy);
}

function sumLegs(eligible: LegEligibility): number {
  return chargedLegs.reduce(
    (sum, ride) => sum + (eligible(ride) ? ride.leg.costJpy : 0),
    0,
  );
}

function hasSpot(plan: DayPlan, poiId: string): boolean {
  return (
    plan.hotel.poiId === poiId ||
    plan.spots.some((spot) => spot.poiId === poiId)
  );
}

function visitDay(poiId: string, calendarDay: number): number {
  return allDays.find((plan) => hasSpot(plan, poiId))?.day ?? calendarDay;
}

function dayRange(start: number, end: number): string {
  return `Day ${start}–${end}`;
}

function yen(value: number): string {
  return `${value.toLocaleString('ja-JP')}日元`;
}

function verifyAmount(
  account: string,
  calculatedJpy: number,
  expectedJpy: number,
): void {
  if (
    !Number.isSafeInteger(calculatedJpy) ||
    !Number.isSafeInteger(expectedJpy) ||
    calculatedJpy !== expectedJpy
  ) {
    throw new Error(
      `夏季${account}对账失败，分项合计${yen(calculatedJpy)}，应为${yen(expectedJpy)}。`,
    );
  }
}

function routeText(leg: TransportLeg): string {
  return `${leg.from} ${leg.to} ${leg.lineName}`;
}

function isRailMode(leg: TransportLeg): boolean {
  return (
    leg.mode === 'shinkansen' ||
    leg.mode === 'limited-express' ||
    leg.mode === 'local-rail' ||
    leg.mode === 'scenic-rail'
  );
}

function nationalEligible({ leg }: PricedLeg): boolean {
  if (!leg.passCovered) {
    return false;
  }

  if (leg.mode === 'ferry') {
    return /JR西日本宮島|JR西日本宫岛|JR宮島|JR宫岛/.test(leg.lineName);
  }

  if (leg.mode === 'sleeper-train') {
    return /ノビノビ|Nobi[\s-]?Nobi|伸展座席/i.test(leg.lineName);
  }

  if (!isRailMode(leg)) {
    return false;
  }

  const restrictedService =
    /のぞみ|みずほ|NOZOMI|MIZUHO|希望号|瑞穗号/i.test(leg.lineName);

  const includedAlternative =
    /ひかり|こだま|さくら|つばめ|HIKARI|KODAMA|SAKURA|TSUBAME|光号|回声号|樱花号|燕号/i.test(
      leg.lineName,
    );

  return !restrictedService || includedAlternative;
}

const kansaiWideStationPattern =
  /大阪|梅田|天王寺|京桥|京橋|难波|難波|新大阪|关西机场|関西空港|关西空港|日根野|和歌山|和歌山市|京都|宇治|稻荷|稲荷|嵯峨|岚山|嵐山|奈良|木津|大津|石山|膳所|草津|米原|彦根|敦贺|敦賀|福知山|城崎温泉|西宫|西宮|尼崎|芦屋|宝塚|宝冢|神户|神戸|三宫|三宮|三ノ宮|明石|姬路|姫路|相生|冈山|岡山|仓敷|倉敷|宇野|高松|坂出|儿岛|児島|茶屋町|海南|白浜|白滨|纪伊田边|紀伊田辺/;

const kansaiWideShinkansenPattern =
  /新大阪|新神户|新神戸|西明石|姬路|姫路|相生|冈山|岡山/;

function kansaiWideEligible({ day, leg }: PricedLeg): boolean {
  if (day > 20 || !isRailMode(leg)) {
    return false;
  }

  if (
    /京阪|京阪電車|阪急|阪神電車|南海|近铁|近鉄|叡山|岚电|嵐電|地下铁|地下鉄|神户电铁|神戸電鉄|伊予铁|伊予鉄|樽见铁道|樽見鉄道/.test(
      leg.lineName,
    )
  ) {
    return false;
  }

  if (leg.mode === 'shinkansen') {
    return (
      !/东海道新干线|東海道新幹線/.test(leg.lineName) &&
      kansaiWideShinkansenPattern.test(leg.from) &&
      kansaiWideShinkansenPattern.test(leg.to)
    );
  }

  const recognizedJrLine =
    leg.passCovered ||
    /JR|西日本旅客铁道|西日本旅客鉄道|マリンライナー|Marine Liner|大阪环状线|大阪環状線|琵琶湖线|琵琶湖線|奈良线|奈良線|阪和线|阪和線|京都线|京都線|神户线|神戸線|山阳本线|山陽本線|宇野线|宇野線|濑户大桥线|瀬戸大橋線|关空快速|関空快速/i.test(
      leg.lineName,
    );

  return (
    recognizedJrLine &&
    kansaiWideStationPattern.test(leg.from) &&
    kansaiWideStationPattern.test(leg.to)
  );
}

function hokkaidoEligible({ day, leg }: PricedLeg): boolean {
  if (day < 24 || day > 30 || !leg.passCovered) {
    return false;
  }

  if (
    leg.mode !== 'limited-express' &&
    leg.mode !== 'local-rail' &&
    leg.mode !== 'scenic-rail'
  ) {
    return false;
  }

  return !/东京|東京|四谷|四ツ谷|中央线|中央線/.test(routeText(leg));
}

function findBestWindow(
  length: number,
  lastPossibleDay: number,
  eligible: LegEligibility,
): PassWindow {
  let best: PassWindow = {
    start: 1,
    end: length,
    coveredJpy: -1,
  };

  for (
    let start = 1;
    start + length - 1 <= lastPossibleDay;
    start += 1
  ) {
    const end = start + length - 1;
    const coveredJpy = sumLegs(
      (ride) => ride.day >= start && ride.day <= end && eligible(ride),
    );

    if (coveredJpy >= best.coveredJpy) {
      best = { start, end, coveredJpy };
    }
  }

  return best;
}

const nationalWindow = findBestWindow(21, allDays.length, nationalEligible);
const kansaiWindow = findBestWindow(5, 20, kansaiWideEligible);

function coveredByNational(ride: PricedLeg): boolean {
  return (
    ride.day >= nationalWindow.start &&
    ride.day <= nationalWindow.end &&
    nationalEligible(ride)
  );
}

function coveredByRegional(ride: PricedLeg): boolean {
  return (
    (ride.day >= kansaiWindow.start &&
      ride.day <= kansaiWindow.end &&
      kansaiWideEligible(ride)) ||
    hokkaidoEligible(ride)
  );
}

const retailTransportJpy = sumLegs(() => true);
const nationalCoveredJpy = sumLegs(coveredByNational);
const regionalCoveredJpy = sumLegs(coveredByRegional);
const hokkaidoCoveredJpy = sumLegs(hokkaidoEligible);

const nationalSupplementJpy = retailTransportJpy - nationalCoveredJpy;
const regionalSupplementJpy = retailTransportJpy - regionalCoveredJpy;
const regionalPassPriceJpy = passPrices.kansaiWide5 + passPrices.hokkaido7;

const nationalTotalJpy = passPrices.national21 + nationalSupplementJpy;
const regionalTotalJpy = regionalPassPriceJpy + regionalSupplementJpy;

const sarushimaPattern =
  /猿岛|猿島|Sarushima|三笠桟橋|三笠栈桥/i;

const tomogashimaPattern =
  /友之岛|友ヶ島|友之島|加太/;

const allFerriesJpy = sumLegs(({ leg }) => leg.mode === 'ferry');

const sarushimaFerryJpy = sumLegs(
  ({ leg }) =>
    leg.mode === 'ferry' && sarushimaPattern.test(routeText(leg)),
);

const setouchiFerriesJpy = sumLegs(
  ({ leg }) =>
    leg.mode === 'ferry' &&
    /高松|直岛|直島|宫浦|宮浦|男木|女木|小豆岛|小豆島|土庄|土莊|宇野|濑户内|瀬戸内|宫岛|宮島/.test(
      routeText(leg),
    ),
);

const tomogashimaFerryJpy = sumLegs(
  ({ leg }) =>
    leg.mode === 'ferry' && tomogashimaPattern.test(routeText(leg)),
);

const seikanFerryJpy = sumLegs(
  ({ day, leg }) => day === 22 && leg.mode === 'ferry',
);

const heartlandFerriesJpy = sumLegs(
  ({ day, leg }) => day === 29 && leg.mode === 'ferry',
);

const taxiTotalJpy = sumLegs(({ leg }) => leg.mode === 'taxi');

const finalTenDaysTransportJpy = sumLegs(({ day }) => day >= 21);

const finalTenDaysSinglePurchaseJpy = allDays
  .filter((plan) => plan.day >= 21)
  .reduce((sum, plan) => sum + plan.estimatedDailyCostJpy, 0);

function taxiBudgetNote(dayNumber: number): string {
  const amountJpy = sumLegs(
    ({ day, leg }) => day === dayNumber && leg.mode === 'taxi',
  );

  return amountJpy > 0
    ? `Day ${dayNumber}出租车及包车按全车费用合计${yen(amountJpy)}，已计入当日交通预算。`
    : '以运营方确认的整车报价为准。';
}

const nationalOption: PassComparisonOption = {
  name: '方案一｜JR Pass全国版普通车21日券＋区间补票与渡轮',
  coverage:
    `${dayRange(nationalWindow.start, nationalWindow.end)}连续使用全国版21日券。` +
    `逐日检查全部${allDays.length - 21 + 1}种连续有效窗口，当前窗口可抵扣${yen(nationalCoveredJpy)}。` +
    `周游券${yen(passPrices.national21)}＋有效期外车票、非覆盖线路及独立交通${yen(nationalSupplementJpy)}＝${yen(nationalTotalJpy)}。` +
    '有效期内可使用符合条件的东北、北海道新干线普通车指定席、北斗号、宗谷号及Resort白神号。',
  totalCostJpy: nationalTotalJpy,
  recommended: false,
  pros: [
    `覆盖本次路线中可抵扣金额最高的连续21天，适用区间单买票价合计${yen(nationalCoveredJpy)}。`,
    '同一张全国版周游券可跨JR公司使用，适用的普通车指定席仍需逐段预约。',
    '天气导致路线变化时，可在有效区间内重新预约适用的JR普通车座席。',
  ],
  cons: [
    `全程${allDays.length}天中有${allDays.length - 21}天处于券期之外，券外和非覆盖交通合计${yen(nationalSupplementJpy)}。`,
    '希望号与瑞穗号需依全国版专用追加票规则办理，未经确认的专用追加服务不计入普通券覆盖金额。',
    '横须贺猿岛渡轮、青函渡轮、Heartland Ferry、友之岛汽船及大多数濑户内海民营航线需另付，整车包车、市电和观光索道也需独立购票或结算。',
    'Sunrise私人寝台的寝台费和相应特急费用另计，只有符合规则且已预约的普通车伸展座席可按适用范围抵扣。',
  ],
};

const regionalOption: PassComparisonOption = {
  name: '方案二｜关西广域5日券＋北海道铁路周游券7日券＋渡轮与区间单买',
  coverage:
    `关西广域铁路周游券用于${dayRange(kansaiWindow.start, kansaiWindow.end)}，` +
    `在前20日的连续5日窗口中抵扣${yen(kansaiWindow.coveredJpy)}。` +
    `北海道铁路周游券用于Day 24–30，抵扣${yen(hokkaidoCoveredJpy)}。` +
    `两券${yen(regionalPassPriceJpy)}＋剩余单买交通${yen(regionalSupplementJpy)}＝${yen(regionalTotalJpy)}。` +
    '新函馆北斗至东京的北海道、东北新干线另购。',
  totalCostJpy: regionalTotalJpy,
  recommended: false,
  pros: [
    `关西广域5日券按${yen(passPrices.kansaiWide5)}计，覆盖适用的JR西日本在来线及新大阪至冈山区间山阳新干线。`,
    `北海道7日券按${yen(passPrices.hokkaido7)}计，连续覆盖登别、札幌、小樽、富良野、旭川、稚内及返回新函馆北斗的适用JR路线。`,
    `将全程渡轮单买预算${yen(allFerriesJpy)}独立列明，便于调整离岛船班与座席等级。`,
    '可分别根据西日本和北海道实际移动日期启用两张周游券。',
  ],
  cons: [
    '北海道铁路周游券不覆盖北海道新干线、道南渔火铁道及多数民营巴士，跨青函隧道返东京需要独立车票。',
    '关西广域券不覆盖东海道新干线及超出适用区域的连续乘车，京阪、南海、阪急和京都市内主要私铁须查各自票价。',
    '两张区域券均有连续日期限制，办理前需核对短期滞在资格、购买渠道与领取地点营业时间。',
  ],
};

const singleOption: PassComparisonOption = {
  name: '方案三｜全部新干线、特急、普通列车及渡轮逐段单买',
  coverage:
    `按${allDays.length}天中所有收费交通段逐项相加，共${yen(retailTransportJpy)}。` +
    `其中全部渡轮${yen(allFerriesJpy)}，横须贺猿岛渡轮${yen(sarushimaFerryJpy)}，` +
    `青函渡轮${yen(seikanFerryJpy)}，Heartland Ferry三段${yen(heartlandFerriesJpy)}。` +
    `其余铁路、市电、巴士、出租车、包车及索道等交通共${yen(retailTransportJpy - allFerriesJpy)}。` +
    `出租车与观光包车按全车费用计${yen(taxiTotalJpy)}，已包含在上述合计中。`,
  totalCostJpy: retailTransportJpy,
  recommended: false,
  pros: [
    '行程不受连续启用日期约束，可直接选择符合时刻需求的列车和座席。',
    '可逐段比较早购票、指定席、区域优惠票及IC卡价格，适合已经确定每一天移动时间的旅行者。',
    '每段车票独立，符合改签条件时可单独处理因天气取消的区间。',
  ],
  cons: [
    '盂兰盆节应优先保证指定席，临时购买长途新干线和北海道特急容易遇到满席。',
    '跨公司长距离车票、私人寝台和限定列车的预订渠道较分散，需要分别保存订单与取票信息。',
    '逐段客票采用1名成人单买口径，实际购买通算乘车券、电子早购票或特别优惠票后金额可能变化。',
  ],
};

const comparisonCandidates: PassComparisonOption[] = [
  nationalOption,
  regionalOption,
  singleOption,
];

// 费用相同时优先采用后列方案，避免为相同总价增加购券手续。
const chosenOption = comparisonCandidates.reduce(
  (best, candidate) =>
    candidate.totalCostJpy <= best.totalCostJpy ? candidate : best,
  nationalOption,
);

const passComparisons: PassComparisonOption[] = comparisonCandidates.map(
  (option) => ({
    ...option,
    recommended: option === chosenOption,
  }),
);

function coveredByChosenOption(ride: PricedLeg): boolean {
  if (chosenOption === nationalOption) {
    return coveredByNational(ride);
  }

  if (chosenOption === regionalOption) {
    return coveredByRegional(ride);
  }

  return false;
}

function purchaseChannel({ day, leg }: PricedLeg): string {
  switch (leg.mode) {
    case 'shinkansen':
      if (day === 30) {
        return '通过JR东日本えきねっと、适用的JR官方订票服务或JR指定席窗口购买新函馆北斗至东京隼号，开售时锁定车次及1个普通车指定席，核对取票地点。';
      }
      return '按运行区间使用JR官方订票服务或JR指定席窗口，确认1名成人的乘车券、特急券以及超大行李座席需求。';

    case 'limited-express':
      if (day === 27) {
        return '查看JR北海道夏季临时列车公告，通过适用的JR订票服务或车站指定席窗口预约富良野薰衣草特急。';
      }
      if (day >= 24) {
        return '通过JR北海道指定席售票机、绿色窗口或适用的官方订票服务预约，提前确认全车指定席、车次与换乘站。';
      }
      return '通过对应铁路运营方官网、车站指定席窗口或售票机订购乘车券及特急券，核对实际停靠站。';

    case 'scenic-rail':
      if (day === 22) {
        return '通过JR东日本えきねっと或JR指定席窗口预约Resort白神号，选十二湖至青森的北上班次，提前领取纸质车票。';
      }
      return '查看观光列车运行日历，通过运营方指定渠道预约席位，确认乘车券和观光列车附加费。';

    case 'local-rail':
      return '在车站售票机购买适用区间车票，IC卡可用区间可直接刷卡。跨越不同IC区域或进入无IC设备车站时提前购买纸票。';

    case 'sleeper-train':
      return '向JR绿色窗口或支持该车次的官方订票服务申请单人寝台或伸展座席，分别核对乘车券、特急券、寝台券及房型，按始发站发车日期计算开售日。';

    case 'ferry':
      if (sarushimaPattern.test(routeText(leg))) {
        return '通过横须贺猿岛航线运营方官方公告核对三笠码头出航时间、末班返航、风浪停航及售票方式。购买1名成人所需船票，核对船票与入园费是否合并收取，避免重复付款。';
      }
      if (day === 22) {
        return '在津軽海峡フェリー官方预约渠道选择青森至函馆、步行成人标准舱，核对17:15目标航班、旺季票价和青森航站楼。';
      }
      if (day === 29) {
        return '通过Heartland Ferry官方预约渠道逐段订购1名成人可预约座席，确认步行乘客身份、登船港、到达港、座席等级及燃油附加费。';
      }
      if (tomogashimaPattern.test(routeText(leg))) {
        return '查友ヶ島汽船当日运行公告，按加太港实际售票规则购买成人往返船票，登岛前确认返航班次与候船顺序。';
      }
      return '按具体航线向渡轮运营方官网或港口售票处购票，区分普通船、高速船、旅客码头和返程末班。';

    case 'tram':
      return '按当地市电规则使用现金、可用交通IC卡或适用的一日乘车券，提前确认上车门和下车结算方式。';

    case 'bus':
      if (day === 28) {
        return '在稚内站前宗谷巴士窗口查询天北宗谷岬线成人往返车票，确认当天返程班次、站牌和最后可用车辆。';
      }
      return leg.reservationRequired
        ? '通过巴士运营方官方预约渠道预订对应日期、上下车站和1个座位，提前核对行李限制。'
        : '在巴士窗口、售票机或车内按当地规则支付，确认现金与IC卡适用范围。';

    case 'taxi':
      if (day === 22 || day === 24) {
        return '向当地出租车或观光包车公司取得书面整车报价，登记1名乘客，明确上车时间、等候、回送、收费道路及行李费用。本人承担全车实付金额。';
      }
      if (day === 29) {
        return '向礼文岛或利尻岛当地出租车公司预约接船与回送，填写船名、实际停靠港、步道折返时间和取消条件。每次用车按整车报价结算。';
      }
      return leg.reservationRequired
        ? '提前联系当地出租车公司或酒店前台预约，登记1名乘客，确认上车点、时间、整车费用及取消条件。'
        : '从正规出租车乘车点上车，确认目的地，按计价器或事先确认的整车费用结算。';

    case 'ropeway':
      return '查看索道当天运行公告和山顶能见度，确认下行末班后购买1名成人所需车票。返程已含在往返票时不再单独付款。';

    case 'walk':
      return '沿公开步道通行，按现场管理规则支付已经列入交通段的必要通行费用。';
  }
}

const recommendedTicketList: RecommendedTicketItem[] = [];

if (chosenOption === nationalOption) {
  recommendedTicketList.push({
    name: 'JR Pass全国版普通车21日券',
    priceJpy: passPrices.national21,
    validDays: '连续21个自然日，按日本当地日期计算',
    usageDays: dayRange(nationalWindow.start, nationalWindow.end),
    purchaseMethod:
      '在JAPAN RAIL PASS官方销售渠道购买1张成人普通车周游券，符合短期滞在等适用资格后凭护照领取。按选定日期启用，分别办理白神号、北海道特急与适用新干线的指定席。',
  });
}

if (chosenOption === regionalOption) {
  recommendedTicketList.push(
    {
      name: 'JR西日本关西广域铁路周游券',
      priceJpy: passPrices.kansaiWide5,
      validDays: '连续5个自然日',
      usageDays: dayRange(kansaiWindow.start, kansaiWindow.end),
      purchaseMethod:
        '通过JR西日本官方销售渠道购买1张成人Kansai WIDE Area Pass，凭护照按规定领取，核对山阳新干线适用边界以及指定席办理规则。',
    },
    {
      name: 'JR北海道铁路周游券7日券',
      priceJpy: passPrices.hokkaido7,
      validDays: '连续7个自然日',
      usageDays: 'Day 24–30',
      purchaseMethod:
        '按海外预购成人普通车预算购买1张Hokkaido Rail Pass，提前在适用车站办理领取和指定席，8月10日启用。北海道新干线另购。',
    },
  );
}

for (const ride of chargedLegs) {
  if (!coveredByChosenOption(ride)) {
    const { day, leg } = ride;

    recommendedTicketList.push({
      name: `${leg.lineName}｜${leg.from} → ${leg.to}`,
      priceJpy: leg.costJpy,
      validDays:
        leg.mode === 'ferry'
          ? '指定乘船日及所购航次'
          : leg.mode === 'taxi'
            ? '行程当日对应整车服务'
            : leg.reservationRequired
              ? '预约当日及所选车次或接送时段'
              : '行程当日对应区间',
      usageDays: `Day ${day}`,
      purchaseMethod: purchaseChannel(ride),
    });
  }
}

const ticketListTotalJpy = recommendedTicketList.reduce(
  (sum, ticket) => sum + ticket.priceJpy,
  0,
);

const transportSavingsJpy =
  retailTransportJpy - chosenOption.totalCostJpy;

verifyAmount(
  '推荐购票清单',
  ticketListTotalJpy,
  chosenOption.totalCostJpy,
);

verifyAmount(
  '全国版交通方案',
  nationalCoveredJpy + nationalSupplementJpy,
  retailTransportJpy,
);

verifyAmount(
  '区域券交通方案',
  regionalCoveredJpy + regionalSupplementJpy,
  retailTransportJpy,
);

// 寄件记录完全取自每日行程，寄件日、寄件城市、目的地和运费逐笔保留。
// 日程契约未单列收件日，优先识别目的地或寄件说明中的日期，
// 再匹配后续入住酒店。收件日表示旅客在住宿节点领取大箱的日期。
function normalizeLocation(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/東京都|东京都|東京/g, '东京')
    .replace(/函館/g, '函馆')
    .replace(/長崎/g, '长崎')
    .replace(/金沢|金澤/g, '金泽')
    .replace(/駅/g, '站')
    .replace(/ホテル|旅館|酒店|饭店|旅馆/g, '')
    .replace(/[\s·・,，、/／｜|（）()[\]【】\-–—]/g, '');
}

function shipmentMatchesStay(
  destination: string,
  plan: DayPlan,
): boolean {
  const normalizedDestination = normalizeLocation(destination);

  if (normalizedDestination.length < 2) {
    return false;
  }

  const labels = [
    plan.baseCity,
    plan.hotel.area,
    plan.hotel.nameZh,
    plan.hotel.nameJa,
  ];

  return labels.some((label) => {
    const parts = label.split(/[\s·・,，、/／｜|（）()【】]+/);

    return [label, ...parts].some((part) => {
      const normalizedPart = normalizeLocation(part);

      if (
        normalizedPart.length < 2 ||
        /^(市区|站前|市中心|温泉|温泉街|客室|住宿)$/.test(
          normalizedPart,
        )
      ) {
        return false;
      }

      return (
        normalizedDestination.includes(normalizedPart) ||
        normalizedPart.includes(normalizedDestination)
      );
    });
  });
}

function shipmentMentionsDay(
  value: string,
  dayNumber: number,
): boolean {
  const date = new Date(Date.UTC(2027, 6, 18 + dayNumber - 1));
  const month = date.getUTCMonth() + 1;
  const dayOfMonth = date.getUTCDate();

  const dayPattern = new RegExp(
    `(?:Day\\s*|\\bD\\s*|第\\s*)0?${dayNumber}(?!\\d)`,
    'i',
  );

  const datePattern = new RegExp(
    `(?:^|\\D)0?${month}\\s*(?:月|/)\\s*0?${dayOfMonth}(?!\\d)`,
  );

  const normalized = value.normalize('NFKC');

  return dayPattern.test(normalized) || datePattern.test(normalized);
}

function shipmentReceipt(
  sendDay: number,
  destination: string,
  tip: string,
): { receiveDay: number; inferredDeadline: boolean } {
  const nextShipment = allDays.find(
    (plan) =>
      plan.day > sendDay && plan.luggageForwarding !== undefined,
  );

  // 同一件大箱需要在下一次交寄前取回，末段以行程最后一晚为界。
  const receiptLimit = nextShipment?.day ?? allDays.length;

  const candidates = allDays.filter(
    (plan) => plan.day > sendDay && plan.day <= receiptLimit,
  );

  const matchingStays = candidates.filter((plan) =>
    shipmentMatchesStay(destination, plan),
  );

  const explicitDestinationDay = candidates.find((plan) =>
    shipmentMentionsDay(destination, plan.day),
  );

  const datedMatchingStay = matchingStays.find((plan) =>
    shipmentMentionsDay(tip, plan.day),
  );

  const datedTip = candidates.find((plan) =>
    shipmentMentionsDay(tip, plan.day),
  );

  const receivingStay =
    explicitDestinationDay ??
    datedMatchingStay ??
    matchingStays[0] ??
    datedTip;

  if (receivingStay) {
    return {
      receiveDay: receivingStay.day,
      inferredDeadline: false,
    };
  }

  return {
    receiveDay: receiptLimit,
    inferredDeadline: true,
  };
}

const luggageStrategy: TakkyubinLeg[] = [];

for (const plan of allDays) {
  const forwarding = plan.luggageForwarding;

  if (!forwarding) {
    continue;
  }

  const receipt = shipmentReceipt(
    plan.day,
    forwarding.toHotelArea,
    forwarding.tip,
  );

  const receiptNote = receipt.inferredDeadline
    ? `Day ${receipt.receiveDay}为衔接后续行程的最迟取件日，交寄时向承运商和收件酒店确认实际到达时间。`
    : `计划于Day ${receipt.receiveDay}在目的地住宿节点领取，提前确认酒店的代收与保管条件。`;

  luggageStrategy.push({
    sendDay: plan.day,
    receiveDay: receipt.receiveDay,
    fromCity: forwarding.fromCity,
    toCity: forwarding.toHotelArea,
    estimatedJpy: forwarding.estimatedJpy,
    reason:
      `黑猫宅急便（${forwarding.carrier}），本人交寄1件大件行李，运费${yen(forwarding.estimatedJpy)}。` +
      `${receiptNote}${forwarding.tip}`,
  });
}

const luggageTotalJpy = allDays.reduce(
  (sum, plan) => sum + (plan.luggageForwarding?.estimatedJpy ?? 0),
  0,
);

verifyAmount(
  '宅急便逐笔运费',
  luggageStrategy.reduce(
    (sum, shipment) => sum + shipment.estimatedJpy,
    0,
  ),
  luggageTotalJpy,
);

const finalTokyoShipment = luggageStrategy.find(
  (shipment) =>
    shipment.receiveDay === 30 &&
    /东京|東京|四谷|四ツ谷/.test(shipment.toCity),
);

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

function privateRoomBudgetNote(dayNumber: number): string {
  const hotel = daysByNumber.get(dayNumber)?.hotel;

  if (hotel?.isPrivateOnsen) {
    return `本晚按1名成人独享整间私汤客室估算，整间房费${yen(hotel.estimatedNightJpy)}。`;
  }

  return '预订时选择1名成人入住，核对整间客房的含税总价及餐食范围。';
}

const ureshinoDay = visitDay('poi-kyushu-ureshino-wataya', 7);
const dogoDay = visitDay('poi-cs-matsuyama-dogo-miyu', 10);
const hanaikadaDay = visitDay('poi-kansai-kyoto-hanaikada', 15);
const geroDay = visitDay('poi-chubu-gero-yunoshimakan', 18);
const kibuneDay = visitDay('poi-kansai-kyoto-kibune-kawadoko', 15);
const kamoDay = visitDay('poi-kansai-kyoto-kamogawa-yuka', 14);
const tomogashimaDay = visitDay('poi-kansai-wakayama-tomogashima', 13);
const naoshimaDay = visitDay('poi-cs-naoshima-miyanoura', 11);

const sunriseDay =
  allDays.find((plan) =>
    plan.transports.some((leg) => leg.mode === 'sleeper-train'),
  )?.day ?? visitDay('poi-cs-takamatsu-station', 11);

const bookingCalendar: BookingDeadlineItem[] = [
  {
    daysBefore: 180,
    item: '私汤 #5｜支笏湖鹤雅水之谣温泉露天风吕付客室',
    channel: 'しこつ湖 鶴雅リゾートスパ 水の謌官方住宿预约',
    dayNumber: 24,
    criticalNote:
      '8月10日入住，提前约半年开始查看开放日历。选择明确标注温泉露天風呂付客室的一泊二食方案，核实单人入住资格、整间房费、入汤税与晚餐截止时间。' +
      privateRoomBudgetNote(24) +
      '房型满额时同步查看定山溪森之谣露天小屋的单人入住方案。',
  },
  {
    daysBefore: 180,
    item: '私汤 #1｜嬉野温泉和多屋别庄',
    channel: '和多屋別荘官方订房系统及旅馆预约部门',
    dayNumber: ureshinoDay,
    criticalNote:
      '确认房型拥有独立温泉露天浴池，核对花鸟苑、みやび馆或其他实际出售房型的设施与餐食。' +
      privateRoomBudgetNote(ureshinoDay) +
      '确认单人入住附加条件、含税总价及全额取消费起算日。',
  },
  {
    daysBefore: 150,
    item: '私汤 #2｜道后御汤全客室露天温泉',
    channel: '道後御湯官方住宿日历',
    dayNumber: dogoDay,
    criticalNote:
      '核对含早晚餐方案的整间总价、露天浴池、入住时间和餐厅预约场次。' +
      privateRoomBudgetNote(dogoDay) +
      '松山当日涉及渡轮时，向旅馆登记预计到达时间与联络方式。',
  },
  {
    daysBefore: 150,
    item: '私汤 #3｜岚山温泉彩四季之宿花筏',
    channel: '嵐山温泉 彩四季の宿 花筏官方预约及旅馆前台',
    dayNumber: hanaikadaDay,
    criticalNote:
      '确认单人可订的含早晚餐房型，并在住宿订单之外核对屋顶贷切浴可预约时段。' +
      privateRoomBudgetNote(hanaikadaDay) +
      '核实整次贷切浴费用是否已含在住宿方案中，确认雨天关闭后的退款或改期方式。',
  },
  {
    daysBefore: 150,
    item: '私汤 #4｜下吕温泉汤之岛馆',
    channel: '下呂温泉 湯之島館官方住宿预约',
    dayNumber: geroDay,
    criticalNote:
      '分清普通客房配贷切浴与专属露天温泉客房，优先锁定接受单人入住的含两餐房型。' +
      privateRoomBudgetNote(geroDay) +
      '核对家庭浴室使用顺序、预约规则、入汤税和下吕站接送安排。',
  },
  {
    daysBefore: 120,
    item: '稚内港与札幌盂兰盆节连住客房',
    channel: 'サフィールホテル稚内、JRイン札幌及东京四谷酒店官方预约',
    dayNumber: 28,
    criticalNote:
      '8月14日至15日稚内连住两晚，8月11日至12日札幌连住两晚。均按1名成人独享整间标准房查询订单总价，分别确认离岛停航时的取消规则、清晨出入和行李寄存。东京末晚酒店需同意提前签收大箱。',
  },
  {
    daysBefore: 100,
    item: '京都贵船川床会席',
    channel: '貴船 料理旅館ひろ文官方会席预约渠道',
    dayNumber: kibuneDay,
    criticalNote:
      '开始查询当年川床营业和餐饮开放日期。选择接受1名客人预约的川床会席，核对午餐时间、接送、雨天移席及取消费用。流水素面按店方当年现场受理规则参加，会席预约不能替代流水素面排队。',
  },
  {
    daysBefore: 90,
    item: 'Heartland Ferry礼文岛与利尻岛三段联程',
    channel: 'Heartland Ferry官方运航日历、预约系统及稚内营业所',
    dayNumber: 29,
    criticalNote:
      '从8月15日往前约三个月查看夏季时刻和预约开放规则。三段分别为稚内至香深、香深至沓形、鸳泊至稚内。记录实际开售日、步行成人票价、可订座席和退改费，开放后逐段确认，保存三个独立订位号码。',
  },
  {
    daysBefore: 90,
    item: '樽前山七合目与支笏湖观光包车',
    channel: '登别、苫小牧地区正规出租车公司及支笏湖旅馆前台',
    dayNumber: 24,
    criticalNote:
      '询价范围包括登别温泉街接客、七合目登山口、90分钟步道等候、支笏湖旅馆送达、通行费和回送。登记1名乘客，取得完整整车报价。' +
      taxiBudgetNote(24) +
      '书面确认道路封闭时改走湖畔的费用。',
  },
  {
    daysBefore: 75,
    item: '弘前清晨至十二湖预约包车',
    channel: '弘前市及深浦町正规观光出租车公司',
    dayNumber: 22,
    criticalNote:
      '预约05:00酒店接人、07:45前后奥十二湖停车区、09:05返站。按1名乘客独享整车询价。' +
      taxiBudgetNote(22) +
      '核实早朝附加费、停车场开放时间、司机等候与五能线停运取消条件。',
  },
  {
    daysBefore: 70,
    item: '京都鸭川纳凉床晚餐',
    channel: '先斗町烹祥庵官方订位渠道',
    dayNumber: kamoDay,
    criticalNote:
      '查当日是否为周一休业日，确认接受1名客人的鸭川侧纳凉床订位，核对会席价、服务费、雨天室内安排和最后入店时间。',
  },
  {
    daysBefore: 61,
    item: '离岛预约窗口复查与两岛出租车锁定',
    channel: 'Heartland Ferry官方预约系统、礼文岛与利尻岛出租车公司',
    dayNumber: 29,
    criticalNote:
      '6月15日前后再查8月15日的开放情况。优先落实可预约座席，再预约香深港至桃岩往返、沓形港至姬沼再到鸳泊港。两岛分别取得含等候和回送的整车报价。午间岛际船必须足够早，确保利尻返航前60分钟到港。',
  },
  {
    daysBefore: 60,
    item: '青函渡轮青森至函馆',
    channel: '津軽海峡フェリー官方预约系统',
    dayNumber: 22,
    criticalNote:
      '提前查看8月8日运价与开售规则，目标17:15青森开船、20:55函馆抵达。选择1名步行成人标准舱，核对青森冲馆码头、函馆港町码头、旺季报到截止和晚到入住安排。',
  },
  {
    daysBefore: 60,
    item: '直岛与濑户内海夏季船班、预约制美术设施',
    channel: '四国汽船、雌雄岛海运、小豆岛相关运营方及各美术设施官方预约',
    dayNumber: naoshimaDay,
    criticalNote:
      '逐日核对高松、宇野、宫浦、土庄等实际使用港口。普通渡轮和高速船分开检查，预约制展馆按官方开票时间购买1张成人票，最后一班返航前至少留出45分钟到港。',
  },
  {
    daysBefore: 45,
    item: '友之岛汽船与冲之岛公开路线',
    channel: '友ヶ島汽船、和歌山市官方登岛与步道公告',
    dayNumber: tomogashimaDay,
    criticalNote:
      '先确认暑期周三特例、当天售票办法及返航班次。核对冲之岛灯塔和各步道开放范围，遵守虎岛、深蛇池等限制公告。提前准备饮水、防蚊和防滑用品。',
  },
  {
    daysBefore: 45,
    item: 'JR周游券购买与指定席预约资格',
    channel:
      'JAPAN RAIL PASS、JR西日本、JR北海道、神椿官方活动公告及横须贺猿岛航线运营方',
    dayNumber: 1,
    criticalNote:
      '按推荐方案核对短期滞在资格、护照姓名、销售渠道、可购买日期与领取地点。检查所选渠道是否支持出发前指定席预约，提前注册购票账户。同步核对涩谷神椿期间限定POP-UP的实际会期、场地与预约入场规则，以及横须贺猿岛渡轮夏季船班、入园收费和风浪停航条件。出发前再次确认活动是否举办及航线是否正常运行。',
  },
  {
    daysBefore: 35,
    item: 'Sunrise濑户／出云寝台列车开售准备',
    channel: 'JR绿色窗口、JR西日本e5489及适用的JR官方订票服务',
    dayNumber: sunriseDay,
    criticalNote:
      '若选择高松、冈山或出云市至东京的独立夜车体验，先确定始发站发车日。分别确认Single、Solo单人寝台与ノビノビ座席的票价及适用条件。通常于始发日期前一个月同日日本时间10:00开售，跨午夜上车按始发日期计算。',
  },
  {
    daysBefore: 31,
    item: '东北新干线与弘前联程指定席',
    channel: 'JR东日本えきねっと、JR指定席窗口',
    dayNumber: 21,
    criticalNote:
      '7月7日日本时间10:00按通常开售规则办理8月7日东京至新花卷、新花卷经盛冈至新青森的指定席。优先保证花卷两馆和弘前喫茶室的营业时间。',
  },
  {
    daysBefore: 31,
    item: '五能线Resort白神号全车指定席',
    channel: 'JR东日本えきねっと或JR指定席窗口',
    dayNumber: 22,
    criticalNote:
      '7月8日日本时间10:00按通常开售规则抢订8月8日十二湖至青森的北上列车。核对实际经过千叠敷的时刻，优先保证13:40左右抵达青森及17:15渡轮的报到余量。',
  },
  {
    daysBefore: 31,
    item: '函馆至登别特急北斗早班指定席',
    channel: 'JR北海道、JR指定席窗口及适用的官方订票服务',
    dayNumber: 24,
    criticalNote:
      '7月10日日本时间10:00检查8月10日清晨北斗号指定席。购票后立即核对登别温泉巴士和观光包车接客时间。',
  },
  {
    daysBefore: 31,
    item: '富良野薰衣草特急与临时花田站',
    channel: 'JR北海道夏季临时列车公告与指定席预约服务',
    dayNumber: 27,
    criticalNote:
      '7月13日日本时间10:00检查8月13日临时特急是否开行，开放后预约札幌至富良野普通车指定席。未开行时同步选择经旭川换乘的方案。',
  },
  {
    daysBefore: 31,
    item: '宗谷本线旭川至稚内指定席',
    channel: 'JR北海道官方列车信息及JR指定席窗口',
    dayNumber: 28,
    criticalNote:
      '7月14日日本时间10:00按通常开售规则抢订8月14日特急宗谷，目标12:40前后抵达稚内。同步检查稚内站前往返宗谷岬的宗谷巴士时刻。',
  },
  {
    daysBefore: 31,
    item: '盂兰盆节返程指定席首发抢票',
    channel: 'JR北海道、JR东日本えきねっと及适用的JR指定席窗口',
    dayNumber: 30,
    criticalNote:
      '8月16日返程按通常规则于7月16日日本时间10:00开售，对应北京时间09:00。优先锁定新函馆北斗至东京隼号，再落实稚内至旭川、旭川至札幌及札幌至新函馆北斗三段特急。准备前后各一组接续方案。',
  },
  {
    daysBefore: 30,
    item: '盂兰盆节新干线指定席提前30天秒抢复查',
    channel: 'JR官方订票账户、指定席窗口及车票订单页面',
    dayNumber: 30,
    criticalNote:
      '7月17日复查8月16日四段联程、车厢号码、付款和取票期限。JR通常在前一个月同日开售，8月16日对应7月16日，首发抢票应提前到前一天完成。目标席位售罄时先确保本人持有能够完成全程接续的车票，再查退票释放和其他班次。',
  },
  {
    daysBefore: 30,
    item: '小樽玻璃铃兰与玻璃工艺预约',
    channel: '小樽堺町地区玻璃工坊官方预约及店铺电话',
    dayNumber: 26,
    criticalNote:
      '确认8月12日上午的制作题材、单人体验名额、成品冷却时间与配送条件。优先选择当日可取件的工艺或已完成玻璃饰品。',
  },
  {
    daysBefore: 21,
    item: '函馆山与藻岩山夏季夜景交通',
    channel: '函館山ロープウェイ、札幌もいわ山ロープウェイ官方运行日历',
    dayNumber: 23,
    criticalNote:
      '检查8月9日和11日的检修、末班及山麓接驳时间。两山均计划日落前到达，遇低云、强风或雷电时保留临时调整空间。',
  },
  {
    daysBefore: 14,
    item: '札幌大通啤酒花园、七号座舱与深夜芭菲',
    channel: '札幌夏祭、NORBESA nORIA、GARAKU与Parfaiteria PaL官方公告',
    dayNumber: 25,
    criticalNote:
      '核对8月11日啤酒花园是否仍在当年会期内、摩天轮检修安排和各店排队方式。七号座舱到场询问，不能预先保证指定成功。',
  },
  {
    daysBefore: 7,
    item: '黑猫宅急便北海道至东京寄送确认',
    channel: 'ヤマト運輸配送天数查询、札幌酒店和东京四谷酒店前台',
    dayNumber: finalTokyoShipment?.sendDay ?? 26,
    criticalNote:
      (finalTokyoShipment
        ? `核对Day ${finalTokyoShipment.sendDay}从${finalTokyoShipment.fromCity}交寄、Day ${finalTokyoShipment.receiveDay}在${finalTokyoShipment.toCity}领取的配送安排，本人交寄1件大箱，预算${yen(finalTokyoShipment.estimatedJpy)}。`
        : '核对北海道至东京末晚住宿酒店的配送时效、最晚交寄时间与代收条件。') +
      '登记东京住宿姓名、入住日期、邮编和联系电话，检查航空与陆运禁寄物品。证件、药品与充电宝随身携带。',
  },
  {
    daysBefore: 3,
    item: '樽前山夏季道路、火山与步道状态',
    channel: '北海道道路信息、苫小牧市、气象厅火山资讯及包车公司',
    dayNumber: 24,
    criticalNote:
      '核对五合目至七合目通行范围、停车管理、步道施工、火山警戒与天气。确认见晴台往返可执行，进山受限时提前把包车目的地改为支笏湖，并确认调整后的整车费用。',
  },
  {
    daysBefore: 1,
    item: '礼文、利尻三航段与风浪最终确认',
    channel: 'Heartland Ferry运航信息、礼文与利尻当地出租车公司',
    dayNumber: 29,
    criticalNote:
      '8月14日晚及15日清晨各检查一次三段运航情况。保存香深直返稚内的可用班次，明确沓形接船与鸳泊返航安排。出现全线停航风险时优先保留稚内住宿和翌日铁路，及时联系包车公司处理取消手续。',
  },
];

// 逐日估算总额是单买基准下的预算依据。
// 住宿、交通、宅急便均来自各自的日程字段，餐饮与门票共享剩余金额。
// 周游券优惠只作用于交通项，不改变任何一天的餐饮或体验额度。
const estimatedDailyTotalJpy = allDays.reduce(
  (sum, plan) => sum + plan.estimatedDailyCostJpy,
  0,
);

const nonLodgingTransitPoolJpy =
  estimatedDailyTotalJpy -
  retailTransportJpy -
  ordinaryHotelJpy -
  privateOnsenJpy -
  luggageTotalJpy;

// 日程未单列餐饮和门票的实付金额，因此保留原有消费结构作为分配权重。
// 以下金额只决定每一天的分配比例，不会额外增加日程总预算。
const spendingReference = {
  ordinaryFood: 4800,
  includedDinner: 1800,
  includedBreakfast: 700,
  kibuneDining: 10500,
  kamoDining: 6500,
  ordinaryAdmissions: 1800,
  huisTenBosch: 7600,
  hakonePrivateRoom: 6200,
  naoshimaArt: 3000,
} as const;

// 东北及北海道各日的餐饮、门票体验参考金额。
// Day 24和Day 25已考虑支笏湖住宿提供的晚餐和次日早餐。
const northernSpendingWeights: Partial<Record<number, SpendingWeights>> = {
  21: [4400, 900],
  22: [4200, 500],
  23: [5600, 400],
  24: [2400, 500],
  25: [5500, 1300],
  26: [5200, 2500],
  27: [4500, 600],
  28: [4800, 600],
  29: [4600, 800],
  30: [4600, 300],
};

function spendingWeights(plan: DayPlan): SpendingWeights {
  const northernWeights = northernSpendingWeights[plan.day];

  if (northernWeights) {
    return northernWeights;
  }

  const previousStay = daysByNumber.get(plan.day - 1);

  let foodWeight: number = spendingReference.ordinaryFood;
  let admissionsWeight: number = spendingReference.ordinaryAdmissions;

  if (plan.hotel.isPrivateOnsen) {
    foodWeight -= spendingReference.includedDinner;
  }

  if (previousStay?.hotel.isPrivateOnsen) {
    foodWeight -= spendingReference.includedBreakfast;
  }

  if (hasSpot(plan, 'poi-kansai-kyoto-kibune-kawadoko')) {
    foodWeight += spendingReference.kibuneDining;
  }

  if (hasSpot(plan, 'poi-kansai-kyoto-kamogawa-yuka')) {
    foodWeight += spendingReference.kamoDining;
  }

  if (hasSpot(plan, 'poi-kyushu-huistenbosch-wheel')) {
    admissionsWeight += spendingReference.huisTenBosch;
  }

  if (hasSpot(plan, 'poi-kanto-hakone-yuryo-kaden')) {
    admissionsWeight += spendingReference.hakonePrivateRoom;
  }

  if (hasSpot(plan, 'poi-cs-naoshima-miyanoura')) {
    admissionsWeight += spendingReference.naoshimaArt;
  }

  return [foodWeight, admissionsWeight];
}

// 每天独立计算餐饮及门票余额，只对餐饮进行一次日元取整。
// 当日余额减去餐饮即为门票和体验金额，避免两项分别取整造成差额。
const dailySpendingAllocations: DailySpendingAllocation[] = allDays.map(
  (plan) => {
    const dayTransportJpy = dailyRetailTransportJpy.get(plan.day) ?? 0;
    const dayLuggageJpy = plan.luggageForwarding?.estimatedJpy ?? 0;

    const balanceJpy =
      plan.estimatedDailyCostJpy -
      dayTransportJpy -
      plan.hotel.estimatedNightJpy -
      dayLuggageJpy;

    const [foodWeight, admissionsWeight] = spendingWeights(plan);
    const combinedWeight = foodWeight + admissionsWeight;

    const foodJpy = Math.round(
      (balanceJpy * foodWeight) / combinedWeight,
    );

    const admissionsJpy = balanceJpy - foodJpy;

    verifyAmount(
      `Day ${plan.day}逐日预算`,
      dayTransportJpy +
        plan.hotel.estimatedNightJpy +
        dayLuggageJpy +
        foodJpy +
        admissionsJpy,
      plan.estimatedDailyCostJpy,
    );

    return {
      day: plan.day,
      balanceJpy,
      foodJpy,
      admissionsJpy,
    };
  },
);

verifyAmount(
  '逐日餐饮及门票余额',
  dailySpendingAllocations.reduce(
    (sum, allocation) => sum + allocation.balanceJpy,
    0,
  ),
  nonLodgingTransitPoolJpy,
);

const foodAndSweetsJpy = dailySpendingAllocations.reduce(
  (sum, allocation) => sum + allocation.foodJpy,
  0,
);

const admissionsJpy =
  nonLodgingTransitPoolJpy - foodAndSweetsJpy;

const ticketsMiscJpy = admissionsJpy + luggageTotalJpy;

verifyAmount(
  '门票及体验逐日分配',
  dailySpendingAllocations.reduce(
    (sum, allocation) => sum + allocation.admissionsJpy,
    0,
  ),
  admissionsJpy,
);

verifyAmount(
  '餐饮及门票合计',
  foodAndSweetsJpy + admissionsJpy,
  nonLodgingTransitPoolJpy,
);

const earlySpendingAllocations = dailySpendingAllocations.filter(
  (allocation) => allocation.day <= 20,
);

const earlyFoodJpy = earlySpendingAllocations.reduce(
  (sum, allocation) => sum + allocation.foodJpy,
  0,
);

const earlyAdmissionsJpy = earlySpendingAllocations.reduce(
  (sum, allocation) => sum + allocation.admissionsJpy,
  0,
);

const northernFoodJpy = foodAndSweetsJpy - earlyFoodJpy;
const northernAdmissionsJpy = admissionsJpy - earlyAdmissionsJpy;

const singlePurchaseTotalJpy =
  retailTransportJpy +
  ordinaryHotelJpy +
  privateOnsenJpy +
  foodAndSweetsJpy +
  ticketsMiscJpy;

verifyAmount(
  '全程单买五项预算',
  singlePurchaseTotalJpy,
  estimatedDailyTotalJpy,
);

const budgetBreakdown: BudgetBreakdownItem[] = [
  {
    category: 'rail-ferry',
    labelZh: '铁路周游券、车船票、整车包车与全程接驳',
    amountJpy: ticketListTotalJpy,
    note:
      `采用${chosenOption.name}，购票清单逐项合计${yen(ticketListTotalJpy)}。` +
      `全程单买交通基数${yen(retailTransportJpy)}，推荐方案节省${yen(transportSavingsJpy)}。` +
      `按单买票价统计，渡轮合计${yen(allFerriesJpy)}，其中横须贺猿岛${yen(sarushimaFerryJpy)}、` +
      `濑户内海相关航线${yen(setouchiFerriesJpy)}、友之岛${yen(tomogashimaFerryJpy)}、` +
      `青函${yen(seikanFerryJpy)}、礼文利尻三段${yen(heartlandFerriesJpy)}。` +
      `全程出租车及包车共${yen(taxiTotalJpy)}，含4天整车观光包车，按全车实付不均摊。` +
      '铁路、渡轮、市电、巴士及索道按1名成人所需票价计入，各项均已包含在交通账内。',
  },
  {
    category: 'daily-hotel',
    labelZh: '普通住宿整间房费与东京收官夜',
    amountJpy: ordinaryHotelJpy,
    note:
      `逐日汇总${ordinaryHotels.length}晚普通住宿，按1名成人独享整间标准房的全部房费计算，合计${yen(ordinaryHotelJpy)}。` +
      '包括函馆、札幌和稚内各两晚连住，以及8月16日东京四谷末晚。住宿方案已经包含的餐食及服务费不重复计入其他项目。',
  },
  {
    category: 'private-onsen',
    labelZh: '私汤温泉整间客室与含餐住宿',
    amountJpy: privateOnsenJpy,
    note:
      `按日程中${privateHotels.length}晚私汤住宿的整间房费逐晚汇总，共${yen(privateOnsenJpy)}。` +
      '预约主线为嬉野和多屋别庄、道后御汤、岚山花筏、下吕汤之岛馆及支笏湖水之谣。' +
      '客室温泉与预约制贷切浴按实际订单区分，预订时核对单人入住条件、含餐范围和整间含税价格。' +
      `Day 24支笏湖${privateRoomBudgetNote(24)}该晚按含晚餐和次日早餐安排。`,
  },
  {
    category: 'food-sweets',
    labelZh: '单人三餐、地方料理、甜品与夏季川床',
    amountJpy: foodAndSweetsJpy,
    note:
      `30天日程扣除单买交通、整间住宿和宅急便后，餐饮与门票体验共${yen(nonLodgingTransitPoolJpy)}。` +
      `其中餐饮及甜品分配${yen(foodAndSweetsJpy)}，Day 1–20为${yen(earlyFoodJpy)}，Day 21–30为${yen(northernFoodJpy)}。` +
      `前20日以${yen(spendingReference.ordinaryFood)}为日常餐饮参考，私汤含餐日扣除晚餐参考额${yen(spendingReference.includedDinner)}，` +
      `次晨扣除早餐参考额${yen(spendingReference.includedBreakfast)}。` +
      `贵船川床与鸭川纳凉床分别按${yen(spendingReference.kibuneDining)}和${yen(spendingReference.kamoDining)}的餐饮差额调整当日权重。` +
      '后10日结合津轻苹果派、函馆海鲜、札幌汤咖喱与深夜芭菲、小樽甜点、富良野哈密瓜及离岛用餐逐日分配。' +
      '餐饮分项按每天实际预算余额与消费结构估算，住宿已含餐食不重复收费。',
  },
  {
    category: 'tickets-misc',
    labelZh: '单人门票、工艺体验、寄物与宅急便',
    amountJpy: ticketsMiscJpy,
    note:
      `门票、工艺体验及寄物等共${yen(admissionsJpy)}，其中Day 1–20为${yen(earlyAdmissionsJpy)}，` +
      `Day 21–30为${yen(northernAdmissionsJpy)}。` +
      `前20日以${yen(spendingReference.ordinaryAdmissions)}为日常门票体验参考，` +
      `实际到访豪斯登堡、箱根花传日归私汤和直岛艺术设施时，分别按${yen(spendingReference.huisTenBosch)}、` +
      `${yen(spendingReference.hakonePrivateRoom)}及${yen(spendingReference.naoshimaArt)}调整当日权重。` +
      '后10日结合展馆、摩天轮、玻璃工艺等逐日分配。每天扣除餐饮分配额后的余额完整计入门票及体验。' +
      `另计${luggageStrategy.length}次黑猫宅急便，本人每次交寄1件大件行李，运费合计${yen(luggageTotalJpy)}。` +
      `本项最终合计${yen(ticketsMiscJpy)}。索道、出租车、包车及渡轮均已在交通项结算。`,
  },
];

const totalBudgetJpy = budgetBreakdown.reduce(
  (sum, item) => sum + item.amountJpy,
  0,
);

// 推荐方案与单买方案共用住宿、餐饮、门票及行李账目。
// 两者的最终差额必须完全等于推荐购票清单实现的交通节省额。
verifyAmount(
  '推荐方案五项预算',
  totalBudgetJpy,
  estimatedDailyTotalJpy - transportSavingsJpy,
);

verifyAmount(
  '推荐方案与单买方案差额',
  singlePurchaseTotalJpy - totalBudgetJpy,
  transportSavingsJpy,
);

verifyAmount(
  '推荐方案还原单买基准',
  totalBudgetJpy - ticketListTotalJpy + retailTransportJpy,
  estimatedDailyTotalJpy,
);

export const SUMMER_LOGISTICS: SeasonLogistics = {
  season: 'summer',
  dateWindow: '7月18日–8月16日｜30天，含8月16日东京住宿',
  strategySummary:
    '夏季全境交通与预算白皮书。冬夏两季共60天统一按1名符合适用周游券购买资格的成年单人旅客核算。' +
    '单人独享整间标准房或整间私汤客室，全部房费由本人承担。双人同行可按房型差额另行分摊。' +
    '观光出租车及包车按全车实付不均摊，本人每次交寄1件大件行李，铁路、渡轮、索道、门票及餐饮均按1名成人计费。' +
    `三案采用相同的${allDays.length}天收费交通段，全国21日券方案${yen(nationalTotalJpy)}，` +
    `关西广域与北海道区域券组合${yen(regionalTotalJpy)}，全程单买交通${yen(retailTransportJpy)}。` +
    `当前推荐${chosenOption.name}，购票清单合计${yen(ticketListTotalJpy)}，节省${yen(transportSavingsJpy)}。` +
    `普通住宿${ordinaryHotels.length}晚共${yen(ordinaryHotelJpy)}，私汤住宿${privateHotels.length}晚共${yen(privateOnsenJpy)}，` +
    `${luggageStrategy.length}次宅急便共${yen(luggageTotalJpy)}。` +
    `30天餐饮与门票体验余额为${yen(nonLodgingTransitPoolJpy)}，其中餐饮甜品${yen(foodAndSweetsJpy)}、门票体验${yen(admissionsJpy)}。` +
    `Day 21–30单买交通${yen(finalTenDaysTransportJpy)}，含住宿、餐饮及各项日用的单买总预算${yen(finalTenDaysSinglePurchaseJpy)}。` +
    '横须贺猿岛、濑户内海、友之岛、青函及Heartland Ferry离岛航线按实际适用范围独立购票。' +
    '预约日历按日本当地时间执行，JR指定席通常于乘车日前一个月同日10:00开售。' +
    '季节列车和船班采用行程目标时间，神椿期间限定POP-UP须核对正式会期。付款前确认2027年实际票价、燃油附加费、住宿税、单人入住条件与开放日历。' +
    `全程单买五项合计${yen(singlePurchaseTotalJpy)}，与30天逐日估算总额${yen(estimatedDailyTotalJpy)}完全一致。` +
    `扣除交通节省额${yen(transportSavingsJpy)}后，推荐方案五项预算合计${yen(totalBudgetJpy)}。` +
    '预算不含国际往返机票、大额购物及停航引发的额外住宿。',
  passComparisons,
  recommendedTicketList,
  bookingCalendar,
  luggageStrategy,
  budgetBreakdown,
  totalBudgetJpy,
};
