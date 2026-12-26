import type { Season } from '../types/travel';

type RouteCategory =
  | 'shinkansen'
  | 'scenic-rail'
  | 'local-sparse'
  | 'sleeper'
  | 'ferry';

type WindowSide = 'left' | 'right' | 'both' | 'deck';

type ReferenceLink = readonly [label: string, url: string];

interface ReturnWindow {
  label: string;
  departure: string;
  arrival: string;
  lastWarning: string;
  note: string;
  preferredSeason?: Season;
  onwardDeparture?: string;
}

interface ReturnGuide {
  location: string;
  leadMinutes: number;
  bufferMinutes: number;
  transferTo: string;
  backup: string;
  windows: [ReturnWindow, ...ReturnWindow[]];
}

export interface RailFerryRouteCard {
  id: string;
  nameZh: string;
  nameJa: string;
  category: RouteCategory;
  fromStation: string;
  toStation: string;
  seasonAvailability: Season | 'all';
  durationRange: string;
  frequencyWarning: string;
  lastDepartureWarning: string;
  bestWindowSide: WindowSide;
  windowSeatLabel: string;
  sceneryHighlight: string;
  reservationRule: string;
  winterRiskOrPlanB: string;
  summerRiskOrPlanB: string;
  linkedDaysWinter: number[];
  linkedDaysSummer: number[];
  sources: readonly [ReferenceLink, ...ReferenceLink[]];
  returnGuide?: ReturnGuide;
}

export interface SunriseCabinGuide {
  id: 'single' | 'solo' | 'single-deluxe' | 'nobinobi';
  name: string;
  nameJa: string;
  berthFeeJpy: number;
  expressFeeJpy: number;
  privacy: string;
  difficulty: string;
  capacity: string;
  setoCars: string;
  izumoCars: string;
  comfort: string;
  drawbacks: string;
  bookingTip: string;
  passRule: string;
}

// 冬季与夏季分别采用独立的三十天日历。
type ItineraryDay =
  | 1 | 2 | 3 | 4 | 5
  | 6 | 7 | 8 | 9 | 10
  | 11 | 12 | 13 | 14 | 15
  | 16 | 17 | 18 | 19 | 20
  | 21 | 22 | 23 | 24 | 25
  | 26 | 27 | 28 | 29 | 30;

type RouteDayFields = 'linkedDaysWinter' | 'linkedDaysSummer';

type CheckedRailFerryRouteCard = Omit<RailFerryRouteCard, RouteDayFields> &
  Record<RouteDayFields, ItineraryDay[]>;

const JR_WEST: ReferenceLink = [
  'JR 西日本时刻查询',
  'https://www.jr-odekake.net/railroad/',
];

const JR_EAST: ReferenceLink = [
  'JR 东日本时刻表',
  'https://timetables.jreast.co.jp/',
];

const JR_HOKKAIDO: ReferenceLink = [
  'JR 北海道时刻查询',
  'https://www.jrhokkaido.co.jp/global/cn/train/index.html',
];

const JR_CENTRAL: ReferenceLink = [
  'JR 东海车站时刻表',
  'https://railway.jr-central.co.jp/time-schedule/search/',
];

const SMART_EX: ReferenceLink = [
  'SmartEX 预约规则',
  'https://smart-ex.jp/reservation/useful/pre_time/',
];

const SUNRISE_RESERVATION: ReferenceLink = [
  'e5489 寝台预约',
  'https://www.jr-odekake.net/goyoyaku/campaign/sunriseseto_izumo/form.html',
];

const SUNRISE_LAYOUT: ReferenceLink = [
  '285 系房间配置',
  'https://www.jr-odekake.net/railroad/train/sunriseseto_izumo/',
];

const HEARTLAND_RESERVATION: ReferenceLink = [
  'Heartland 预约与登船手续',
  'https://heartlandferry.jp/about_reservation/',
];

const HEARTLAND_RULE =
  'Heartland Ferry 官网通常提前 2 个月同日开放预约。利尻、礼文航线二等自由席也可网上预约。徒步旅客建议提前 60 分钟到港，按票种完成手续。全国 JR Pass 不含船票。';

const SUNRISE_RULE =
  '按列车始发日提前 1 个月 10:00 JST，通过 JR 西日本 e5489 专页或绿色窗口购票。全国 JR Pass 可预约 Nobinobi 普通指定席，包厢另付特急费与寝台费。';

export const SUNRISE_CABIN_GUIDES: SunriseCabinGuide[] = [
  {
    id: 'single',
    name: 'Single',
    nameJa: 'B寝台個室・シングル',
    berthFeeJpy: 7700,
    expressFeeJpy: 3300,
    privacy: '独立包厢',
    difficulty: '中等偏高',
    capacity: '80 室',
    setoCars: '1、2、5、6、7',
    izumoCars: '8、9、12、13、14',
    comfort:
      '独立房门、床铺、窗帘和插座。上层窗户向车顶延伸，适合躺着看清晨的天空。下层进出更方便。',
    drawbacks:
      '空间仍有限，大箱子会占用活动区域。靠近转向架、车门或楼梯的位置更容易听见机械声和脚步声。',
    bookingTip:
      '首次体验优先选它。先接受任意可售房号，完成购票后再核对楼层和窗侧。同行者分别订房时，不要把相邻房号作为首要条件。',
    passRule: '全国 JR Pass 覆盖基础运费，通常期另付 11,000 日元。',
  },
  {
    id: 'solo',
    name: 'Solo',
    nameJa: 'B寝台個室・ソロ',
    berthFeeJpy: 6600,
    expressFeeJpy: 3300,
    privacy: '独立包厢',
    difficulty: '较高',
    capacity: '20 室',
    setoCars: '3',
    izumoCars: '10',
    comfort:
      '费用最低的单人独立寝台。设有床铺、窗帘和插座，适合只带小背包、希望保留独处空间的旅客。',
    drawbacks:
      '上下层交错，站立空间和行李空间比 Single 更紧。上层需要爬梯，部分位置受车顶弧度影响。',
    bookingTip:
      '与 Single 的寝台费相差 1,100 日元。Solo 售罄时，可以直接查询 Single，避免反复刷新同一房型。',
    passRule: '全国 JR Pass 覆盖基础运费，通常期另付 9,900 日元。',
  },
  {
    id: 'single-deluxe',
    name: 'Single Deluxe',
    nameJa: 'A寝台個室・シングルデラックス',
    berthFeeJpy: 13980,
    expressFeeJpy: 3300,
    privacy: '独立宽间',
    difficulty: '极高',
    capacity: '6 室',
    setoCars: '4',
    izumoCars: '11',
    comfort:
      '单人 A 寝台位于上层，带洗面台、书桌、椅子和较宽的床。可使用 A 寝台旅客专用淋浴间。',
    drawbacks:
      '每个方向的七节编组仅有六间。房内没有独立卫生间，专用淋浴间也位于房外。',
    bookingTip:
      '开售时直接选择シングルデラックス。事先确定可接受的第二日期和 Single 备选，不要等到开售后再比较费用。',
    passRule: '全国 JR Pass 覆盖基础运费，通常期另付 17,280 日元。',
  },
  {
    id: 'nobinobi',
    name: 'Nobinobi',
    nameJa: '普通車指定席・ノビノビ座席',
    berthFeeJpy: 0,
    expressFeeJpy: 3830,
    privacy: '开放席位',
    difficulty: '较高',
    capacity: '28 席',
    setoCars: '5',
    izumoCars: '12',
    comfort:
      '上下两层铺设地毯的平躺指定席，头部有局部分隔。适合预算优先、能接受共用睡眠空间的旅客。',
    drawbacks:
      '没有独立房门和包厢插座。床面较硬，邻座声音、灯光和行李安全都需要考虑。',
    bookingTip:
      'e5489 会员可在正式开售前一周起申请预订。预申请不保证成功。使用全国 JR Pass 时优先通过适用的 JR 指定席渠道办理。',
    passRule: '有效全国 JR Pass 可覆盖普通指定席，仍须提前取得指定席券。',
  },
];

// 日序依据 .codex-logs/canonical-60day-transports.txt 中的实际交通段。
// 同一线路的反向乘车、区间乘车和明确列出的候选车次均可关联。
// 具名观光列车、特急及渡轮按实际服务核对，普通列车与其他运营商分别处理。
// seasonAvailability 表示线路运营季节，空日序数组表示该季仅供查阅。
// 时刻与票价沿用 2026-12-26 基准资料，出行前须核对运营方当日公告。
export const RAIL_FERRY_ROUTES: RailFerryRouteCard[] = [
  {
    id: 'tokaido-fuji',
    nameZh: '东海道新干线 · 富士山窗景',
    nameJa: '東海道新幹線・のぞみ／ひかり／こだま',
    category: 'shinkansen',
    fromStation: '东京',
    toStation: '新大阪',
    seasonAvailability: 'all',
    durationRange: '东京至新大阪约 2 小时 21 分至 3 小时 03 分',
    frequencyWarning:
      '白天班次密集。使用全国 JR Pass 常规覆盖的 Hikari 时，班次选择明显减少。京都至米原须选 Kodama 或明确停靠米原的 Hikari。',
    lastDepartureWarning:
      '东京 20:12 发 Hikari 663，23:15 到新大阪。Nozomi 常规晚段可见 21:24 发车。前往长崎须另按博多及武雄温泉的接续时间倒推。',
    bestWindowSide: 'right',
    windowSeatLabel: '博多方向普通车 E 席（右侧靠窗）',
    sceneryHighlight:
      '冬季从新横滨、夏季从品川搭乘直通博多的希望号。三岛至新富士一带看右窗，富士川桥梁附近视野短暂开阔。普通车选 E 席，绿色车厢选 D 席。两季另有京都至米原的短途乘车，该区间不经过富士山。',
    reservationRule:
      'SmartEX 或 JR 绿色窗口购票。普通指定券通常提前 1 个月 10:00 JST 开售。SmartEX 部分产品可提前一年预约，具体座位在后续确定。全国 JR Pass 覆盖 Hikari、Kodama，Nozomi 需另购专用利用券。',
    winterRiskOrPlanB:
      '冬日能见度通常较好，米原、关原附近降雪可能造成全线晚点。跨线转乘至少多留 45 分钟。京都出发时同时确认米原至大垣的在来线状态。',
    summerRiskOrPlanB:
      '夏季富士山常被积云遮挡。优先乘上午车次，台风接近时查看 JR 东海计划停运公告。京都至米原区间发生延误时重新核对樽见铁道接续。',
    linkedDaysWinter: [5, 15],
    linkedDaysSummer: [5, 16],
    sources: [
      ['JR 东海富士山选座', 'https://recommend.jr-central.co.jp/shizuoka-tabi/articles/01/'],
      ['东京站下行时刻', 'https://traininfo.jr-central.co.jp/shinkansen/pc/ja/ti06.html?bound=2&hour=9&station=1'],
      JR_CENTRAL,
      SMART_EX,
    ],
  },
  {
    id: 'gono-resort-shirakami',
    nameZh: 'JR 五能线 · Resort 白神号',
    nameJa: '五能線・リゾートしらかみ',
    category: 'scenic-rail',
    fromStation: '秋田／弘前／十二湖',
    toStation: '千叠敷／青森',
    seasonAvailability: 'all',
    durationRange: '秋田至青森全程约 5 小时至 5 小时 37 分',
    frequencyWarning:
      '按指定日期运行。秋田下行最多 3 班，冬季有全天不开观光列车的日期。3 号终到弘前。区间乘车须同时确认停站和运行日。',
    lastDepartureWarning:
      '秋田始发的 1 号 08:19→13:34 到青森，3 号 10:50→15:50 到弘前，5 号 14:00→19:37 到青森。两季均需在青森转渡轮，晚到的车次可能无法接船。',
    bestWindowSide: 'left',
    windowSeatLabel: '普通指定席 A 席（日本海侧）',
    sceneryHighlight:
      '冬季从弘前西行至千叠敷，沿海转车到鲹泽后再乘白神号前往青森。夏季从十二湖站搭乘白神 1 号。深浦、千叠敷与鲹泽之间可看日本海岩岸。往青森方向的临海区间通常看左窗，选座时核对实际编组。',
    reservationRule:
      '全车指定席。通常提前 1 个月 10:00 JST 通过 えきねっと 或 JR 绿色窗口办理。全国 JR Pass 覆盖普通指定席，须预先划位。分段乘车分别预约，包厢式座位另看编组图。',
    winterRiskOrPlanB:
      '强风、高浪和积雪可能导致海岸段停驶。先确认千叠敷至鲹泽的预约车辆和东行列车。取消观光段时可经奥羽本线前往青森，优先保留渡轮报到时间。五所川原经川部返回弘前的普通车另查常规时刻表。',
    summerRiskOrPlanB:
      '十二湖游览结束后需按预约车辆的返站时间离开。白神 1 号抵达青森后还要前往津轻海峡渡轮码头，须为暑期登船手续留足时间。',
    linkedDaysWinter: [22],
    linkedDaysSummer: [22],
    sources: [
      ['JR 东日本列车介绍', 'https://www.jreast.co.jp/railway/joyful/shirakami.html'],
      ['2026 年度运行日历', 'https://www.jreast.co.jp/press/2025/akita/20260116_a02.pdf'],
      ['普通席海侧说明', 'https://media.jreast.co.jp/articles/1600'],
      JR_EAST,
    ],
  },
  {
    id: 'hakodate-line-otaru',
    nameZh: '函馆本线 · 札幌至小樽海岸',
    nameJa: '函館本線・快速エアポート／普通列車',
    category: 'scenic-rail',
    fromStation: '札幌',
    toStation: '南小樽／小樽',
    seasonAvailability: 'all',
    durationRange: '约 33–50 分钟',
    frequencyWarning:
      '白天有快速与普通列车。部分机场快速仅到札幌或手稻。冬季计划在南小樽下车，乘车前确认该班停站。',
    lastDepartureWarning:
      '小樽返札幌的晚间班表可见 22:31、23:08。建议搭 22:31 或更早班次，冬季另查除雪调整。',
    bestWindowSide: 'right',
    windowSeatLabel: '面向小樽的右侧靠窗',
    sceneryHighlight:
      '列车经过钱函后逐渐贴近石狩湾。朝里至小樽筑港之间，海浪、岩岸和铁轨几乎连成一线。冬季在南小樽下车，夏季前往小樽站，两季均从小樽返回札幌，回程看左侧。',
    reservationRule:
      '普通车自由席可直接乘坐。带 u-seat 的机场快速可提前 1 个月预约指定席。全国 JR Pass 覆盖普通车及适用的普通指定席，须办理划位。',
    winterRiskOrPlanB:
      '沿海风雪、吹雪和高浪均可能影响运行。若已发布减班预告，下午提前回札幌。高速巴士也须确认道路通行。',
    summerRiskOrPlanB:
      '夕阳时段海侧座位紧张。可提前排队选择普通列车，避开机场旅客集中的快速车次。回札幌时预留次日富良野方向的出发准备时间。',
    linkedDaysWinter: [26],
    linkedDaysSummer: [26],
    sources: [
      ['JR 北海道机场快速', 'https://www.jrhokkaido.co.jp/global/cn/travel/airport.html'],
      JR_HOKKAIDO,
    ],
  },
  {
    id: 'enoden-shonan',
    nameZh: '江之电 · 湘南海岸',
    nameJa: '江ノ島電鉄線',
    category: 'scenic-rail',
    fromStation: '镰仓',
    toStation: '江之岛／藤泽',
    seasonAvailability: 'all',
    durationRange: '镰仓至江之岛约 23–27 分钟',
    frequencyWarning:
      '日间常规约 14 分钟一班。节假日可能实施车站入场管制，分段下车游览时须另外计入每次候车和排队时间。',
    lastDepartureWarning:
      '镰仓往藤泽方向晚间已减班。建议 21:30 前从江之岛景区开始回站，注意极乐寺、江之岛等区间终到标识。夏季另查小田急片濑江之岛站的发车时间。',
    bestWindowSide: 'left',
    windowSeatLabel: '镰仓出发左侧临海窗',
    sceneryHighlight:
      '稻村崎、七里滨和镰仓高校前一带看相模湾。冬日晴空有机会同时见到江之岛与远处富士山。冬季继续搭江之电至藤泽，夏季在江之岛下车后改乘小田急前往藤泽。',
    reservationRule:
      '江之电全线无需指定席预约，可使用适用交通 IC 卡或当日乘车券。私铁线路不含在全国 JR Pass 内。分段出站前可比较单程票与一日券费用。',
    winterRiskOrPlanB:
      '晚间海风强，日落后尽早回站。江之电异常时可经小田急片濑江之岛站返回藤泽，再前往横滨方向。',
    summerRiskOrPlanB:
      '暑假平交道附近拥挤。遵守现场引导，给七里滨、镰仓高校前的候车及江之岛弁天桥往返留足时间。江之岛站与小田急片濑江之岛站需要步行换乘。',
    linkedDaysWinter: [4],
    linkedDaysSummer: [2],
    sources: [
      ['镰仓站时刻表', 'https://www.enoden.co.jp/train/station/kamakura/time-table/'],
      ['江之岛站返程时刻', 'https://www.enoden.co.jp/train/station/enoshima/time-table/'],
    ],
  },
  {
    id: 'sanyo-shinkansen',
    nameZh: '山阳新干线 · 濑户内城景',
    nameJa: '山陽新幹線・さくら／のぞみ／ひかり',
    category: 'shinkansen',
    fromStation: '新大阪',
    toStation: '博多',
    seasonAvailability: 'all',
    durationRange: '新大阪至博多约 2 小时 24 分至 2 小时 45 分',
    frequencyWarning:
      '多种列车交错运行。Sakura 班次少于 Nozomi，大阪至九州的长距离指定席在节假日容易售罄。冈山至新大阪须核对所乘列车的停站。',
    lastDepartureWarning:
      '新大阪 20:20 发 Sakura 773、22:59 到博多可作为西行晚间警戒线。博多至广岛、冈山至新大阪均为东行，须分别查询实际出发站的末班。',
    bestWindowSide: 'right',
    windowSeatLabel: '博多方向右窗 · 新大阪方向左窗',
    sceneryHighlight:
      '两季均随希望号西行至博多，再乘樱花号从博多返回广岛。夏季另从冈山前往新大阪。经过姬路站附近可望向姬路城，福山站附近可看到紧邻铁路的福山城。普通车 3+2 编组通常选 E 席看北侧。',
    reservationRule:
      'JR 绿色窗口、SmartEX 或 e5489。通常提前 1 个月 10:00 JST 办理普通指定券。全国 JR Pass 覆盖 Sakura、Hikari、Kodama，Nozomi 和 Mizuho 须另购专用利用券。',
    winterRiskOrPlanB:
      '东海道区间积雪可能使直通列车晚点。在新大阪可改搭本站始发且正常运行的山阳方向列车。博多返广岛前先确认唐津方向铁路与福冈地下铁的接续。',
    summerRiskOrPlanB:
      '台风可能造成广岛以西区间提前停运。小豆岛返高松后还需经 Marine Liner 前往冈山，须同步检查山阳新干线及新大阪至难波的末段交通。',
    linkedDaysWinter: [5, 7],
    linkedDaysSummer: [5, 7, 10],
    sources: [JR_WEST, SMART_EX],
  },
  {
    id: 'nishi-kyushu-kamome',
    nameZh: '西九州新干线 · 大村湾',
    nameJa: '西九州新幹線・かもめ',
    category: 'shinkansen',
    fromStation: '武雄温泉',
    toStation: '嬉野温泉／长崎',
    seasonAvailability: 'all',
    durationRange: '武雄温泉至长崎约 23–31 分钟',
    frequencyWarning:
      '日间约每小时 1–2 班。嬉野温泉并非每班停靠，从博多出发通常须在武雄温泉换乘接驳特急与新干线。',
    lastDepartureWarning:
      '常规晚段 Kamome 67 为武雄温泉 23:17 发、长崎 23:44 到。该班不停嬉野温泉，入住温泉旅馆须另查较早的停靠班次和接送时间。',
    bestWindowSide: 'right',
    windowSeatLabel: '长崎方向右侧窗',
    sceneryHighlight:
      '从武雄温泉前往长崎时，嬉野温泉至新大村之间留意隧道出口和大村湾方向。两季随后还会从武雄温泉前往嬉野温泉，再从嬉野温泉折返武雄温泉。短途温泉区间不经过新大村。',
    reservationRule:
      '通过 JR 九州网络预约或绿色窗口购买，普通指定券通常提前 1 个月 10:00 JST 开售。全国 JR Pass 覆盖 Kamome 及适用 JR 接驳特急的普通车。武雄温泉换乘时核对两段票面。',
    winterRiskOrPlanB:
      '错过武雄温泉的接续车时向站员确认下一班。豪斯登堡经早岐返回武雄温泉后，须搭停靠嬉野温泉的车，并在旅馆晚餐截止前抵达。',
    summerRiskOrPlanB:
      '强降雨可能先影响博多至武雄温泉的在来线。前往嬉野温泉及从嬉野温泉返回佐贺方向时，分别核实接续班次。确认高速公路巴士正常后再考虑改乘。',
    linkedDaysWinter: [5, 6, 7],
    linkedDaysSummer: [5, 6, 7],
    sources: [
      ['武雄温泉站下行', 'https://www.jrkyushu-timetable.jp/cgi-bin/sp/sp-tt_dep.cgi/2839500/'],
      ['大村湾车窗位置', 'https://travel.watch.impress.co.jp/docs/news/1442621.html'],
    ],
  },
  {
    id: 'usuki-yawatahama-orange',
    nameZh: '九四橙色渡轮 · 九州进入四国',
    nameJa: '九四オレンジフェリー・臼杵～八幡浜',
    category: 'ferry',
    fromStation: '臼杵港',
    toStation: '八幡滨港',
    seasonAvailability: 'all',
    durationRange: '约 2 小时 15–25 分钟',
    frequencyWarning:
      '依日期、星期和检修安排采用不同船表。常规完整船表单向 7 班，检修期可能仅余 4 班。',
    lastDepartureWarning:
      '17:35→19:55 已接近转车警戒线。23:55 夜航约次日 02:15 抵达，无法直接衔接正常白天铁路。',
    bestWindowSide: 'deck',
    windowSeatLabel: '开放甲板 · 离港与进港两段',
    sceneryHighlight:
      '离开臼杵湾时看海湾两岸，横渡丰后水道后注意佐田岬半岛方向。进入八幡滨港时可看到山坡上的港城。两季既定行程均从广岛港前往松山观光港，本航线供另行规划九州至四国交通时查阅。',
    reservationRule:
      '九四橙色渡轮官网通常提前 2 个月同日接受预约。普通旅客建议提前 45 分钟到港，按运营方规定在开航前 20 分钟完成手续。全国 JR Pass 不含。',
    winterRiskOrPlanB:
      '冬季季风可能使船班取消。若跨海不稳定，留在大分或别府，次日按通行情况改经小仓、冈山转四国。',
    summerRiskOrPlanB:
      '台风期优先安排 11:30 左右的白天船。八幡滨港和 JR 八幡滨站不在同一地点，需单独计入陆路接驳。',
    linkedDaysWinter: [],
    linkedDaysSummer: [],
    sources: [
      ['九四航路时刻表', 'https://www.orange-ferry.co.jp/time-table/kyuushi/yawatahama-usuki/'],
      ['预约及乘船手续', 'https://www.orange-ferry.co.jp/flow/kyuushi/yawatahama-usuki/'],
    ],
    returnGuide: {
      location: '臼杵港 · 九四渡轮',
      leadMinutes: 45,
      bufferMinutes: 90,
      transferTo: '八幡滨港至 JR 八幡滨站，再转松山方向',
      backup:
        '停航时留在九州侧，重新确认次日船班。急需跨区时，比较小仓、冈山经铁路进入四国的全程耗时。',
      windows: [
        {
          label: '臼杵 → 八幡滨 · 白天船',
          departure: '11:30',
          arrival: '13:50',
          lastWarning: '部分星期约 13:55 到港。夜航不能作为当天铁路接续方案。',
          note: '确认当日采用的船表编号。抵达时间按当日实际船表修正。',
        },
        {
          label: '臼杵 → 八幡滨 · 傍晚船',
          departure: '17:35',
          arrival: '19:55',
          lastWarning: '19:55 到港后，必须重新核对八幡滨站的末班方向。',
          note: '预先确认车站接驳和住宿，避免依赖临时叫车。',
        },
      ],
    },
  },
  {
    id: 'yosan-shimonada',
    nameZh: 'JR 予赞线 · 下滩夕照',
    nameJa: '予讃線・愛ある伊予灘線',
    category: 'local-sparse',
    fromStation: '松山',
    toStation: '下滩',
    seasonAvailability: 'all',
    durationRange: '约 45–65 分钟',
    frequencyWarning:
      '海岸旧线班次稀少，部分时段超过 2 小时没有车。经内子运行的特急不经过下滩。松山至高松的石锤号也不经过下滩。',
    lastDepartureWarning:
      '下滩返松山可查 17:08、19:38。21:40 发车只到伊予市，继续前往松山须核对换乘。冬季当天还要乘特急前往高松，须优先满足该段接续。',
    bestWindowSide: 'right',
    windowSeatLabel: '松山往下滩右侧靠海',
    sceneryHighlight:
      '向井原分岔后沿伊予滩前进。伊予上滩至下滩能看到海面、海边聚落和站台。冬季从松山搭海岸普通列车往返，回松山时海在左边。夏季从松山直接乘特急前往高松。',
    reservationRule:
      '普通列车不需指定席预约。全国 JR Pass 覆盖 JR 普通列车。提前在松山站确认海岸线方向、当日返程及前往高松的特急指定席。',
    winterRiskOrPlanB:
      '先按松山站石锤号的发车时间倒推下滩返程。积雪、强风或降雨影响运行时取消沿海停留，返回松山市区。错过预定普通车后及时调整高松方向车票。',
    summerRiskOrPlanB:
      '单独安排夏季下滩游览时，日落可能接近晚班车时间。先确认 19:38 能否赶上，不能确定最后接续时不要把 21:40 当作直达车。',
    linkedDaysWinter: [9],
    linkedDaysSummer: [],
    sources: [
      ['下滩站官方时刻表', 'https://www.jr-shikoku.co.jp/01_trainbus/jikoku/pdf/shimonada.pdf'],
      ['JR 四国车站信息', 'https://www.jr-shikoku.co.jp/01_trainbus/kakueki/shimonada/index.html'],
    ],
    returnGuide: {
      location: '下滩站 · 予赞线',
      leadMinutes: 15,
      bufferMinutes: 35,
      transferTo: '松山站换乘石锤号前往高松，或转市内电车',
      backup:
        '错过直达车后先核实伊予市换乘和松山站后续特急。周边出租车供应有限，提前联系当地车辆。无法抵达高松时及时调整住宿及次日直岛船班。',
      windows: [
        {
          label: '下滩 → 松山 · 冬日下午',
          preferredSeason: 'winter',
          departure: '17:08',
          arrival: '18:05',
          lastWarning: '19:38 尚有松山方向直达车，但可能无法接上原定的高松方向特急。',
          note: '到达时刻按约 57 分钟估算。先核实石锤号接续，必要时乘更早的普通列车返回。',
        },
        {
          label: '下滩 → 松山 · 日落后',
          preferredSeason: 'summer',
          departure: '19:38',
          arrival: '20:35',
          lastWarning: '错过后只剩 21:40 伊予市方向的晚班，须另查接续。',
          note: '到达时刻按约 57 分钟估算。适合另行安排的夏季海岸游览，日落晚于返程警戒线时缩短拍摄。',
        },
      ],
    },
  },
  {
    id: 'miyajima-jr-ferry',
    nameZh: 'JR 宫岛渡轮 · 海上大鸟居',
    nameJa: 'JR西日本宮島フェリー',
    category: 'ferry',
    fromStation: '宫岛口',
    toStation: '宫岛',
    seasonAvailability: 'all',
    durationRange: '约 10 分钟',
    frequencyWarning:
      '常规日间约 15 分钟一班，周末繁忙时段增班。夜间间隔明显加长。夏季当日还要经广岛港前往松山，需在白天完成往返。',
    lastDepartureWarning:
      '普通船表宫岛返程末班 22:14，此前有 21:25、20:42。宫岛口 22:42 发的是进岛方向。继续前往松山时须按广岛港高速船时间提前离岛。',
    bestWindowSide: 'deck',
    windowSeatLabel: '往宫岛方向开放甲板 · 鸟居侧',
    sceneryHighlight:
      '宫岛口 09:10 至 16:10 间的大鸟居航路会靠近严岛神社海面。夏季从广岛乘山阳本线到宫岛口，渡轮往返后再回广岛站。根据潮位、航道和现场引导选择视野开阔处。',
    reservationRule:
      '步行旅客通常现场乘船。全国 JR Pass 覆盖 JR 西日本宫岛渡轮，普通游客另付宫岛访问税 100 日元。使用其他公司的船须另买票。',
    winterRiskOrPlanB:
      '元旦和跨年另有特别船表。若另行安排冬季登岛，遇风浪导致临时停航时，留在有工作人员的码头区域等候通知。',
    summerRiskOrPlanB:
      '祭典与连休会出现长队。返程须计入宫岛口至广岛的铁路、广岛站至宇品港的路面电车及高速船报到时间。出现长时间排队时提前结束岛上游览。',
    linkedDaysWinter: [],
    linkedDaysSummer: [8],
    sources: [
      ['JR 宫岛渡轮时刻', 'https://jr-miyajimaferry.co.jp/timetable/'],
      ['大鸟居航路', 'https://jr-miyajimaferry.co.jp/point/'],
      ['船费与访问税', 'https://jr-miyajimaferry.co.jp/fare/'],
    ],
    returnGuide: {
      location: '宫岛',
      leadMinutes: 25,
      bufferMinutes: 35,
      transferTo: 'JR 宫岛口站至广岛站，再乘广岛电铁 5 号线前往广岛港',
      backup:
        '先向两家渡轮分别确认运行情况。若全部停航，联系岛上住宿和码头工作人员。恢复航行后重新核实广岛至松山的船班，必要时改住广岛。',
      windows: [
        {
          label: '宫岛 → 宫岛口 · 夜间返广岛参考',
          departure: '20:00',
          arrival: '20:10',
          lastWarning: '后续还有 20:42、21:25、22:14。特别运营日以专用船表为准。',
          note: '此窗口适合当晚留宿广岛。夏季既定行程须在白天离岛，按广岛港至松山观光港的高速船时刻倒推返程。',
        },
      ],
    },
  },
  {
    id: 'sunrise-seto',
    nameZh: 'Sunrise 濑户 · 跨海晨光',
    nameJa: '寝台特急サンライズ瀬戸',
    category: 'sleeper',
    fromStation: '东京',
    toStation: '高松',
    seasonAvailability: 'all',
    durationRange: '约 10 小时 01 分',
    frequencyWarning:
      '常规每晚 1 班。与出云号连挂至冈山，东京始发通常为 1–7 号车。部分日期延长至琴平。',
    lastDepartureWarning:
      '东京 21:26 发，次日 06:27 到冈山、06:31 开，07:27 到高松。错过后当晚没有第二班常规寝台。',
    bestWindowSide: 'both',
    windowSeatLabel: '濑户大桥两侧均有海景',
    sceneryHighlight:
      '次日 06:53 左右离开儿岛，进入濑户大桥。东侧可看晨光，另一侧可看岛屿、桥梁和远处山影。冬夏既定行程均乘 Marine Liner 从高松前往冈山，Sunrise 濑户供独立夜行计划查阅。',
    reservationRule: SUNRISE_RULE,
    winterRiskOrPlanB:
      '东海道积雪、强风和濑户大桥限速都可能影响到达。若另接高松港早船，不要用 07:27 到站去硬接 08:00 开航的船班。',
    summerRiskOrPlanB:
      '暑假及盂兰盆节需求大。售罄时可改乘白天新干线至冈山，再换 Marine Liner，提前预订允许取消的高松住宿。',
    linkedDaysWinter: [],
    linkedDaysSummer: [],
    sources: [
      SUNRISE_RESERVATION,
      SUNRISE_LAYOUT,
      ['JR 东日本列车时刻', 'https://timetables.jreast.co.jp/2701/train/010/012851.html'],
    ],
  },
  {
    id: 'sunrise-izumo',
    nameZh: 'Sunrise 出云 · 宍道湖晨景',
    nameJa: '寝台特急サンライズ出雲',
    category: 'sleeper',
    fromStation: '东京',
    toStation: '出云市',
    seasonAvailability: 'all',
    durationRange: '约 12 小时 34 分',
    frequencyWarning:
      '常规每晚 1 班，东京始发通常为 8–14 号车。冈山分离后转入伯备线与山阴本线。',
    lastDepartureWarning:
      '东京 21:26 发，冈山次日 06:27 到、06:34 开，松江 09:33 到，出云市 10:00 到。核对房号所属编组。',
    bestWindowSide: 'right',
    windowSeatLabel: '东京往出云市 · 右侧湖景窗',
    sceneryHighlight:
      '清晨沿伯备线穿过山谷，松江至宍道一带留意右侧的宍道湖。日出时间随季节变化，深夜经过富士地区时通常没有清晰山景。本车供另行安排山阴夜行旅程时查阅。',
    reservationRule: SUNRISE_RULE,
    winterRiskOrPlanB:
      '山阴积雪可能造成伯备线停运。若只需前往冈山，可改订适用的其他席位或次日新干线。',
    summerRiskOrPlanB:
      '大雨时山谷线路可能限速。到出云后的预约活动留出浮动时间，返程可查 Yakumo 特急和新干线组合。',
    linkedDaysWinter: [],
    linkedDaysSummer: [],
    sources: [
      SUNRISE_RESERVATION,
      SUNRISE_LAYOUT,
      ['寝台费用', 'https://www.jreast.co.jp/kippu/1602.html'],
    ],
  },
  {
    id: 'marine-liner',
    nameZh: 'Marine Liner · 濑户大桥',
    nameJa: '快速マリンライナー',
    category: 'scenic-rail',
    fromStation: '高松',
    toStation: '冈山',
    seasonAvailability: 'all',
    durationRange: '约 52–66 分钟',
    frequencyWarning:
      '白天通常约 30 分钟一班。深夜间隔加长，部分列车停站较多。两季均在离岛渡轮返回高松后北上冈山。',
    lastDepartureWarning:
      '高松出发须查冈山方向的晚班。冈山 23:47 发、次日 00:53 到高松属于反向班次。夏季还要从冈山转山阳新干线至新大阪，须提前完成跨海。',
    bestWindowSide: 'both',
    windowSeatLabel: '两侧靠窗 · 桥上连续海景',
    sceneryHighlight:
      '从高松出发，经坂出、儿岛跨越濑户内海。北行时西侧通常位于行进方向左侧，黄昏可看金色海面和岛群。冬季从直岛返回后乘车，夏季从小豆岛返回后乘车。双层车上层视野较高。',
    reservationRule:
      '普通自由席直接乘坐，部分列车设普通指定席和绿色指定席。普通指定券通常提前 1 个月开售。全国普通 JR Pass 覆盖普通车，绿色席另核对资格。',
    winterRiskOrPlanB:
      '濑户大桥受强风影响时可能停驶。直岛返航前先查 JR 四国公告，无法跨桥时优先留宿高松，并调整冈山方向住宿与后续交通。',
    summerRiskOrPlanB:
      '台风会同时影响桥梁与渡轮。小豆岛返高松后须计入码头至车站步行、冈山换乘新干线及新大阪至难波的市内交通，提前选择有余量的普通船。',
    linkedDaysWinter: [10],
    linkedDaysSummer: [10],
    sources: [
      ['JR 四国列车介绍', 'https://www.jr-shikoku.co.jp/01_trainbus/vehicle-info/marine.html'],
      JR_WEST,
    ],
  },
  {
    id: 'naoshima-miyanoura',
    nameZh: '高松至直岛 · 宫浦港',
    nameJa: '四国汽船・高松港～宮浦港',
    category: 'ferry',
    fromStation: '高松港',
    toStation: '直岛宫浦港',
    seasonAvailability: 'all',
    durationRange: '普通船去程 50 分钟，返程 60 分钟',
    frequencyWarning:
      '普通船常规单向 5 班。高松发 08:12、10:14、12:40、15:35、18:05。高速客船约 30 分钟，另查运行状态。',
    lastDepartureWarning:
      '宫浦返高松普通船末班 17:00→18:00，此前为 14:20。19:45 高速船独立运行，不能预设一定可用。',
    bestWindowSide: 'deck',
    windowSeatLabel: '普通船上层甲板 · 宫浦进港',
    sceneryHighlight:
      '离开高松后回望 Sunport，接近直岛时看港湾和宫浦红南瓜。冬季返高松后乘 Marine Liner 前往冈山，夏季先完成女木岛往返，再从高松前往直岛。两季均乘普通渡轮进出宫浦港。',
    reservationRule:
      '四国汽船此航线不接受普通旅客预约及预售，当日排队购票。普通船和高速船的票价、码头与运行公告分开。全国 JR Pass 不含。',
    winterRiskOrPlanB:
      '强风可能先停高速船。优先搭 14:20 普通船，给高松至冈山的铁路接续留出余量。高松方向停航时，核实宫浦至宇野船班及宇野线铁路连接。',
    summerRiskOrPlanB:
      '艺术活动期间岛内巴士和码头容易满员。女木岛返高松后先确认直岛去程船。南岸黄南瓜至宫浦港的返回行程应提前完成，勿把景区闭馆时间当作离开时间。',
    linkedDaysWinter: [10],
    linkedDaysSummer: [9],
    sources: [
      ['普通船当日状态', 'https://shikokukisen.com/takamatsu-miyanoura-ferry-unko/'],
      ['高速客船当日状态', 'https://shikokukisen.com/takamatsu-miyanoura-express-unko/'],
      ['四国汽船全部航线', 'https://shikokukisen.com/routes/'],
    ],
    returnGuide: {
      location: '直岛',
      leadMinutes: 45,
      bufferMinutes: 50,
      transferTo: '高松港步行至 JR 高松站，冬季接 Marine Liner 前往冈山',
      backup:
        '高松方向停航时向四国汽船确认宫浦至宇野是否仍运行。确认可乘后经宇野、茶屋町或冈山换车。双向停航立即联系岛上住宿。',
      windows: [
        {
          label: '宫浦 → 高松 · 优先普通船',
          preferredSeason: 'winter',
          departure: '14:20',
          arrival: '15:20',
          lastWarning: '普通船下一班即 17:00 末班。高速船可能单独停航。',
          note: '建议 13:35 前到宫浦港。南岸景点返回时把候车和换乘一并算入。冬季抵港后继续前往冈山。',
        },
        {
          label: '宫浦 → 高松 · 普通末班',
          preferredSeason: 'summer',
          departure: '17:00',
          arrival: '18:00',
          lastWarning: '普通船已无后续班次。19:45 高速船须现场确认余位和运行。',
          note: '夏季先游女木岛时需核对抵达直岛的时间，建议 16:15 前返回宫浦港。天气转差时改搭较早船班。',
        },
      ],
    },
  },
  {
    id: 'ogijima-meon',
    nameZh: '雌雄岛海运 · 女木岛与男木岛',
    nameJa: '雌雄島海運・めおん',
    category: 'ferry',
    fromStation: '高松港',
    toStation: '女木港／男木港',
    seasonAvailability: 'all',
    durationRange: '至女木港约 20 分钟，至男木港约 40 分钟',
    frequencyWarning:
      '常规航线由高松经女木岛前往男木岛，约每 2 小时一班。高松发 08:00、10:00、12:00、14:00、16:00、18:10。暑期部分增班仅到女木岛。',
    lastDepartureWarning:
      '男木港返高松常规末班 17:00→17:40，经停女木港。夏季既定行程只往返女木岛，须查看女木港的实际发船时间，并为直岛方向普通船留出余量。',
    bestWindowSide: 'deck',
    windowSeatLabel: '甲板两舷 · 高松港与女木岛海岸',
    sceneryHighlight:
      '离港可回望高松城与海边建筑，接近女木岛时能看到岛岸和港口。夏季在女木港下船，游览后原路返回高松，再换四国汽船去直岛。继续前往男木岛可见山坡屋顶和港口交流馆，该延伸段仅供查阅。',
    reservationRule:
      '徒步旅客按现场先后顺序乘船，无需提前预约。车辆另向雌雄岛海运确认。全国 JR Pass 不含。前往直岛须在高松另行购票。',
    winterRiskOrPlanB:
      '海风和低能见度会影响靠港。若另行安排男木岛游览，返航不稳定时缩短灯塔行程并搭较早船返回。',
    summerRiskOrPlanB:
      '夏季仅安排女木岛往返，先确认回高松的船和直岛下一班普通船。暑期增班可能采用不同停靠顺序，登船前核对终点及方向。',
    linkedDaysWinter: [],
    linkedDaysSummer: [9],
    sources: [
      ['雌雄岛海运船表', 'https://meon.co.jp/access'],
      ['乘船与预约说明', 'https://meon.co.jp/faq'],
    ],
    returnGuide: {
      location: '女木岛／男木岛',
      leadMinutes: 30,
      bufferMinutes: 45,
      transferTo: '高松港换四国汽船前往直岛宫浦港，或步行至 JR 高松站',
      backup:
        '女木岛和男木岛均无陆路离岛通道。先向所在港口工作人员核实返航安排。若无法赶上直岛普通船，缩短或取消直岛行程并落实高松住宿。',
      windows: [
        {
          label: '女木港 → 高松 · 接直岛普通船',
          preferredSeason: 'summer',
          departure: '11:20',
          arrival: '11:40',
          onwardDeparture: '12:40',
          lastWarning: '须核对当日女木港夏季船表及停靠安排。延误时重新确认四国汽船的后续班次。',
          note: '按常规经停船规划抵达高松后约 60 分钟的换船时间。抵港后前往直岛普通船售票处，提前完成购票和排队。',
        },
        {
          label: '男木港 → 高松 · 留一班余量',
          departure: '15:00',
          arrival: '15:40',
          lastWarning: '17:00 为男木港常规末班，之后没有常规直达高松的船。',
          note: '供另行游览男木岛时查阅。从灯塔步行返回时按自身速度增加回港时间，建议 14:30 已到码头。',
        },
        {
          label: '男木港 → 高松 · 最后常规船',
          departure: '17:00',
          arrival: '17:40',
          lastWarning: '务必提前确认没有临时提前收船。18:10 的高松发船是进岛方向。',
          note: '此处发船时刻对应男木港。女木岛旅客应按女木港的经停时刻和现场指引候船。',
        },
      ],
    },
  },
  {
    id: 'shodoshima-tonosho',
    nameZh: '高松至小豆岛 · 土庄港',
    nameJa: '小豆島フェリー・高松～土庄',
    category: 'ferry',
    fromStation: '高松港',
    toStation: '小豆岛土庄港',
    seasonAvailability: 'all',
    durationRange: '普通船约 60 分钟，高速艇约 35 分钟',
    frequencyWarning:
      '普通船常规单向 14 个时刻，高速艇单向 8 班。工作日部分普通船限制一般旅客。夏季行程采用普通船往返。',
    lastDepartureWarning:
      '土庄返高松普通旅客优先按 18:40 末段规划。工作日 19:30 危险品指定便不载一般旅客。高速艇常规末班 17:50。当天继续前往大阪须优先选择较早班次。',
    bestWindowSide: 'deck',
    windowSeatLabel: '普通船外甲板 · 岛群与夕阳',
    sceneryHighlight:
      '从高松向东北横渡濑户内海，接近土庄时可见小豆岛连绵丘陵。夏季上岛后前往天使之路和橄榄公园，返航时可回望岛岸。抵达高松后继续乘 Marine Liner 横渡濑户大桥。',
    reservationRule:
      '徒步旅客和普通二轮车按当日先后乘船，车辆预约另有规定。普通船、高速艇分开购票和候船。全国 JR Pass 不含。',
    winterRiskOrPlanB:
      '风浪可能使高速艇停航，改查普通船。另行安排冬季游览时，前往天使之路前同时核对潮汐和公交班次。',
    summerRiskOrPlanB:
      '橄榄公园至土庄港的岛内巴士运行时间较长。连续假日也可能设置危险品指定便。返程需接高松至冈山、冈山至新大阪及新大阪至难波三段交通。',
    linkedDaysWinter: [],
    linkedDaysSummer: [10],
    sources: [
      ['土庄普通船时刻', 'https://www.shikokuferry.com/route2'],
      ['土庄高速艇时刻', 'https://www.shikokuferry.com/route4'],
    ],
    returnGuide: {
      location: '小豆岛',
      leadMinutes: 40,
      bufferMinutes: 50,
      transferTo: '高松港至 JR 高松站，乘 Marine Liner 至冈山转山阳新干线',
      backup:
        '土庄航线取消后可向港务人员询问其他港口航线。确认岛内交通、出港时间和后续铁路全部衔接后再换港。无法赶往大阪时及时调整高松或岛上住宿。',
      windows: [
        {
          label: '土庄 → 高松 · 普通船',
          preferredSeason: 'summer',
          departure: '17:30',
          arrival: '18:30',
          lastWarning: '下一班 18:40。工作日 19:30 不载一般旅客。',
          note: '预留岛内巴士晚点和土庄港排队时间。先确认抵达高松后尚有合适的 Marine Liner 和冈山至新大阪的新干线。',
        },
        {
          label: '土庄 → 高松 · 高速艇',
          departure: '16:30',
          arrival: '17:05',
          lastWarning: '17:50 为高速艇末班，强风可能提前停航。',
          note: '需要提前离岛时先确认高速艇运行、余位和乘船地点，再决定是否改乘。',
        },
        {
          label: '土庄 → 高松 · 晚间普通船',
          departure: '18:40',
          arrival: '19:40',
          lastWarning: '工作日及部分连休日期不可依赖 19:30 船班。',
          note: '到港后核对一般旅客可乘标识。采用此班前须确认能够接上冈山至新大阪的列车及难波方向地铁。',
        },
      ],
    },
  },
  {
    id: 'tomogashima-kada',
    nameZh: '加太至友之岛 · 纪淡海峡',
    nameJa: '友ヶ島汽船・加太港～友ヶ島',
    category: 'ferry',
    fromStation: '加太港',
    toStation: '友之岛野奈浦栈桥',
    seasonAvailability: 'all',
    durationRange: '约 20 分钟',
    frequencyWarning:
      '3 月至 12 月 28 日常规每日 4 往返，通常周三休航。黄金周和暑期另排加班。1 月 4 日至 2 月底通常仅周末及节假日运行。',
    lastDepartureWarning:
      '常规返程 09:30、11:30、13:30、16:30。冬季按 13:30 前完成返程规划，现场可能提前收船。12 月 29 日至 1 月 3 日休航。',
    bestWindowSide: 'deck',
    windowSeatLabel: '允许开放的甲板或临海舱窗',
    sceneryHighlight:
      '加太港出发后看纪淡海峡与岛屿轮廓。进岛前能看到沿岸岩壁和树林。夏季从难波经和歌山市、加太前往码头，登岛后从野奈浦栈桥原路返航。小船风浪明显，观景服从船员指示。',
    reservationRule:
      '不接受提前一日预约。现场先到先得，后续班次可能发放整理券。单船定员约 100 人。全国 JR Pass 不含。',
    winterRiskOrPlanB:
      '另行安排冬季登岛时，先查是否为运营日和当天开航公告。若天气不稳，留在加太港和淡岛神社周边。上岛后优先确认最早可返航班次。',
    summerRiskOrPlanB:
      '4/28–5/6 和 7/20–8/31 通常采用增班表。15:00 加太出发的接回用途班次不可作为日归观光出发方案。返程还需经南海加太线和南海本线返回大阪。',
    linkedDaysWinter: [],
    linkedDaysSummer: [11],
    sources: [
      ['友之岛汽船运行公告', 'https://tomogashimakisen.com/main/'],
      ['和歌山市官方船表', 'https://www.city.wakayama.wakayama.jp/kankou/kankouspot/1027585/1027593.html'],
    ],
    returnGuide: {
      location: '友之岛',
      leadMinutes: 35,
      bufferMinutes: 60,
      transferTo: '加太港步行至南海加太站，经和歌山市换乘南海本线返回难波',
      backup:
        '岛上没有陆路、常规夜船和可靠的临时住宿保障。收到提前返航通知立即回栈桥。已错过船时联系汽船公司和现场管理人员，不自行穿越封闭地带。',
      windows: [
        {
          label: '友之岛 → 加太 · 冬季保守窗口',
          preferredSeason: 'winter',
          departure: '11:30',
          arrival: '11:50',
          lastWarning: '冬季以 13:30 为计划警戒线。以当日公告和工作人员指定的末班为准。',
          note: '1/4 至 2 月底仅在公布的运营日出行。遇年末年初休航日取消登岛。',
        },
        {
          label: '友之岛 → 加太 · 常规日归',
          preferredSeason: 'summer',
          departure: '13:30',
          arrival: '13:50',
          lastWarning: '正常船表末班为 16:30，高浪时可能取消或提前。',
          note: '尽量搭加太 09:00 首班。返程须计入炮台遗址至野奈浦栈桥的完整步行时间，给大阪市内晚间活动留出余量。',
        },
        {
          label: '友之岛 → 加太 · 暑期加班',
          departure: '15:30',
          arrival: '15:50',
          lastWarning: '仅在确认增班实际运行时采用，常规运营日没有此班。',
          note: '确认船公司已经公布当天 15:30 返航，再安排南海加太线和返回难波的列车。',
        },
      ],
    },
  },
  {
    id: 'keihan-uji',
    nameZh: '京阪宇治线 · 宇治川与茶町',
    nameJa: '京阪電車・宇治線',
    category: 'scenic-rail',
    fromStation: '中书岛',
    toStation: '京阪宇治',
    seasonAvailability: 'all',
    durationRange: '约 14–16 分钟',
    frequencyWarning:
      '日间班次较密，夜间逐渐减少。在中书岛换乘京阪本线时需要确认方向。冬季从三条出发，夏季从京阪东福寺出发。',
    lastDepartureWarning:
      '宇治往中书岛的晚段可见 23:14、23:36。建议 22:45 前出发，给前往京都或大阪的本线换乘留余量。夏季从近铁大久保返回京都，须另查近铁时刻。',
    bestWindowSide: 'both',
    windowSeatLabel: '两侧窗位 · 终点前留意河谷',
    sceneryHighlight:
      '中书岛出发后经过伏见水乡和住宅区，接近宇治时河谷逐渐展开。抵达后从京阪一侧步行至宇治桥和朝雾桥。冬季乘宇治线往返三条，夏季乘宇治线进城，游览后经近铁大久保离开。',
    reservationRule:
      '普通列车无预约，使用交通 IC 卡或京阪乘车券。私铁不含在全国 JR Pass 内。持通票也可另选 JR 奈良线至 JR 宇治站。',
    winterRiskOrPlanB:
      '跨年与正月使用特别时刻表。京阪异常时，经宇治桥步行至 JR 宇治站，如遇封桥遵守绕行指引。改乘 JR 后重新确认返回三条的市内交通。',
    summerRiskOrPlanB:
      '宇治川涨水可能封闭河岸步道。沿开放道路通行，提前确认前往日产业体附近和近铁大久保站的出租车接送位置。',
    linkedDaysWinter: [12],
    linkedDaysSummer: [13],
    sources: [
      ['京阪官方时刻表', 'https://www.keihan.co.jp/traffic/time-fare/time.html'],
      ['中书岛站信息', 'https://www.keihan.co.jp/traffic/station/130/info.html'],
    ],
  },
  {
    id: 'thunderbird-biwako',
    nameZh: 'Thunderbird · 琵琶湖西岸',
    nameJa: '特急サンダーバード・湖西線',
    category: 'scenic-rail',
    fromStation: '京都',
    toStation: '敦贺',
    seasonAvailability: 'all',
    durationRange: '约 50–58 分钟',
    frequencyWarning:
      '通常每小时约 1–2 班，全车指定席。前往福井和金泽需在敦贺换乘北陆新干线。',
    lastDepartureWarning:
      '晚间可见京都 21:21 发、敦贺 22:16 到的班次。若衔接 22:28 的新干线，仅有 12 分钟。',
    bestWindowSide: 'right',
    windowSeatLabel: '京都往敦贺右侧湖景窗',
    sceneryHighlight:
      '列车沿湖西线北上，近江舞子至近江今津附近可见琵琶湖与湖岸聚落。越过山地后进入敦贺。两季既定行程离开京都时均经米原前往大垣，本车供另行规划北陆入口时查阅。',
    reservationRule:
      '全车指定席，通常提前 1 个月 10:00 JST 通过 e5489 或绿色窗口预约。全国 JR Pass 覆盖普通指定席，建议同时办理敦贺接续。',
    winterRiskOrPlanB:
      '湖西线强风可能改经米原，耗时增加。预留至少 40 分钟换乘，注意车内改签和接续通知。',
    summerRiskOrPlanB:
      '台风或雷雨来临时，查看湖西线和北陆新干线两段状态。必要时在京都或敦贺住宿。',
    linkedDaysWinter: [],
    linkedDaysSummer: [],
    sources: [
      ['JR 西日本 Thunderbird', 'https://www.jr-odekake.net/railroad/train/thunderbird/'],
      JR_WEST,
    ],
  },
  {
    id: 'hokuriku-tsurugi',
    nameZh: '北陆新干线 · 越前与加贺',
    nameJa: '北陸新幹線・つるぎ',
    category: 'shinkansen',
    fromStation: '敦贺',
    toStation: '金泽',
    seasonAvailability: 'all',
    durationRange: '约 41–60 分钟',
    frequencyWarning:
      '敦贺与关西、名古屋方向特急接续。部分速达车越过中间站，前往福井或加贺温泉须确认停站。',
    lastDepartureWarning:
      '晚段 Tsurugi 50 的参考时刻为敦贺 22:28 发、金泽 23:25 到。错过后须查当日剩余班次。',
    bestWindowSide: 'right',
    windowSeatLabel: '金泽方向右窗 · 山侧',
    sceneryHighlight:
      '经过福井平原时看东侧山地，福井站附近可寻找城市恐龙装饰。天气晴朗时加贺平原远处可见白山方向山影。两季既定行程从金泽乘白鹰号向东，冬季至高崎，夏季至上越妙高，均未经过敦贺至金泽的剑号区间。',
    reservationRule:
      '普通指定席通常提前 1 个月 10:00 JST 通过 e5489、えきねっと 或绿色窗口预约。全国 JR Pass 覆盖普通车。',
    winterRiskOrPlanB:
      '敦贺站换乘涉及不同楼层。大件行李、雪天和晚点叠加时，不采用最短接驳作为唯一方案。金泽至高崎方向另查白鹰号车次。',
    summerRiskOrPlanB:
      '北陆强降雨可能影响接驳特急。若无法准时抵达敦贺，先联系站员调整后续指定席。金泽至上越妙高方向须查对应的东行车次。',
    linkedDaysWinter: [],
    linkedDaysSummer: [],
    sources: [JR_WEST, JR_EAST],
  },
  {
    id: 'tarumi-railway',
    nameZh: '岐阜樽见铁道 · 根尾川山谷',
    nameJa: '樽見鉄道・樽見線',
    category: 'local-sparse',
    fromStation: '大垣',
    toStation: '樽见',
    seasonAvailability: 'all',
    durationRange: '约 63–73 分钟',
    frequencyWarning:
      '完整运行至樽见的班次远少于本巢区间车。部分车次必须在本巢换车，通常从大垣站 6 号站台出发。',
    lastDepartureWarning:
      '樽见返大垣优先 15:03、16:28 或 17:53。19:12 只到本巢，21:47 为常规晚间直达，22:55 到大垣。两季当天均需继续前往岐阜。',
    bestWindowSide: 'both',
    windowSeatLabel: '两侧窗位 · 根尾川反复跨桥',
    sceneryHighlight:
      '本巢以北经过谷汲口、神海、日当、高尾和水鸟。列车多次跨越根尾川，山谷和溪流交替出现在两侧。两季均从大垣往返樽见，冬季看雪窗与山林，夏季看河谷绿荫。',
    reservationRule:
      '普通车无需提前预约，按樽见铁道车站或车内规定购票，备好现金。私铁不含在全国 JR Pass 内。赏樱期须切换至专用时刻表。',
    winterRiskOrPlanB:
      '积雪会增加淡墨公园至车站的步行时间。尽量搭 15:03 或 16:28。铁路停驶后先向本巢站询问道路和替代交通。需要保留岐阜长良川沿岸活动时提前返程。',
    summerRiskOrPlanB:
      '连续暴雨时山区线路可能封锁。避免在溪谷停留至傍晚，提前在大垣确认上行时刻和本巢接续。返回后还需乘东海道本线前往岐阜。',
    linkedDaysWinter: [15],
    linkedDaysSummer: [16],
    sources: [
      ['樽见铁道时刻及车站', 'https://tarumi-railway.com/station/'],
      ['全站普通时刻表', 'https://tarumi-railway.com/pdf/station_timetable/file/3'],
      ['实时运行公告', 'https://tarumi-railway.com/'],
    ],
    returnGuide: {
      location: '樽见铁道',
      leadMinutes: 20,
      bufferMinutes: 35,
      transferTo: '大垣站换乘 JR 东海道本线快速或新快速前往岐阜',
      backup:
        '错过直达车后确认本巢站接续。常规 19:12 于 19:44 到本巢，可查 20:21 往大垣。若遇停运，联系铁路公司确认可通行道路、预约车辆与住宿。',
      windows: [
        {
          label: '樽见 → 大垣 · 冬季早返',
          preferredSeason: 'winter',
          departure: '15:03',
          arrival: '16:06',
          lastWarning: '随后可查 16:28 和 17:53。积雪时避免等到天黑。',
          note: '从淡墨公园出发前确认步道开放，把积雪路面耗时加入回站时间。抵达大垣后换乘岐阜方向列车。',
        },
        {
          label: '樽见 → 大垣 · 常规直达',
          preferredSeason: 'summer',
          departure: '16:28',
          arrival: '17:33',
          lastWarning: '下一班直达 17:53，19:12 为本巢止。',
          note: '樱花特别时刻表期间重新核对车次。普通班表的 16:28 可直达大垣，夏季须为岐阜市内后续交通留出时间。',
        },
        {
          label: '樽见 → 大垣 · 傍晚直达',
          departure: '17:53',
          arrival: '19:01',
          lastWarning: '19:12 须在本巢换乘，21:47 晚间直达于 22:55 才到大垣。',
          note: '当天还要前往名古屋、岐阜或更远地区时优先搭乘本班以前的车。',
        },
      ],
    },
  },
  {
    id: 'hida-takayama',
    nameZh: '特急飞驒 · 飞驒川峡谷',
    nameJa: '特急ひだ・高山本線',
    category: 'scenic-rail',
    fromStation: '名古屋／岐阜',
    toStation: '下吕／高山',
    seasonAvailability: 'all',
    durationRange: '岐阜至高山约 1 小时 55 分至 2 小时 15 分',
    frequencyWarning:
      '白天约 1–2 小时一班。往富山、飞驒古川的直通车比终到高山的车少。下吕至高山的普通列车另用在来线时刻表。',
    lastDepartureWarning:
      'Hida 19 常规岐阜 20:43 发、下吕 22:02、高山 22:49。旅馆晚餐与接送通常早于这个时刻结束。高山返下吕须查南行时刻。',
    bestWindowSide: 'both',
    windowSeatLabel: '两侧均可 · 沿飞驒川换岸',
    sceneryHighlight:
      '美浓太田之后进入飞驒川谷地，白川口、飞驒金山和下吕前后可见连续溪谷。冬季从岐阜搭特急至下吕，夏季从名古屋搭特急至高山，再乘特急折返下吕。名古屋出发的列车在岐阜改变行驶方向。',
    reservationRule:
      'JR 绿色窗口或适用网络售票渠道通常提前 1 个月开售。全国 JR Pass 覆盖普通车。夏季往返区间分别核对座位，大型行李提前确认车内放置空间。',
    winterRiskOrPlanB:
      '飞驒地区积雪可能打乱铁路和巴士接续。下吕住宿次晨前往高山采用普通列车，须单独核对早班。白川乡的车票另行预约，雨雪预警日优先落实住宿。',
    summerRiskOrPlanB:
      '山谷连续降雨可能导致长时间停驶。夏季游览高山后须留足返下吕的特急乘车时间。次晨下吕至高山及飞驒古川方向的普通列车分别查询。',
    linkedDaysWinter: [17],
    linkedDaysSummer: [18],
    sources: [JR_CENTRAL, JR_WEST],
  },
  {
    id: 'akita-komachi',
    nameZh: '秋田新干线 · 奥羽山间',
    nameJa: '秋田新幹線・こまち',
    category: 'shinkansen',
    fromStation: '大宫',
    toStation: '秋田',
    seasonAvailability: 'all',
    durationRange: '约 3 小时 12 分至 3 小时 35 分',
    frequencyWarning:
      '通常每小时约一班，全车指定席。与 Hayabusa 连挂的列车会在盛冈分离。',
    lastDepartureWarning:
      '常规晚段大宫 20:41 发、秋田 23:53 到。若另行安排次日接五能线，建议更早抵达，先完成取票和住宿登记。',
    bestWindowSide: 'both',
    windowSeatLabel: '盛冈后两侧山谷窗',
    sceneryHighlight:
      '盛冈至田泽湖之间穿越雫石、赤渕附近的山林河谷。大曲站改变行驶方向，随后进入秋田平原。两季既定行程均沿东北新干线经盛冈前往新青森，未乘秋田方向的小町号。',
    reservationRule:
      '全车指定席。通常提前 1 个月 10:00 JST 通过 えきねっと 或绿色窗口预约。全国 JR Pass 覆盖普通指定席。乘连挂列车时核对车厢所属方向。',
    winterRiskOrPlanB:
      '盛冈以西山区积雪造成延误时，取消当天长距离追加活动。前往秋田前确认酒店最晚入住时间。',
    summerRiskOrPlanB:
      '秋田竿灯祭及大曲花火大会期间需求陡增。提前预约并确认活动日特别运行图。',
    linkedDaysWinter: [],
    linkedDaysSummer: [],
    sources: [
      JR_EAST,
      ['田泽湖线与奥羽本线', 'https://timetables.jreast.co.jp/2701/timetable-v/258d1p.html'],
    ],
  },
  {
    id: 'tsugaru-stove',
    nameZh: '津轻暖炉列车 · 雪原与岩木山',
    nameJa: '津軽鉄道・ストーブ列車',
    category: 'local-sparse',
    fromStation: '津轻五所川原',
    toStation: '金木／津轻中里',
    seasonAvailability: 'winter',
    durationRange: '至津轻中里全程约 43–44 分钟',
    frequencyWarning:
      '2026/12/1 至 2027/3/31 公布每日 3 往返。津轻五所川原发 09:35、12:00、14:40。冬季行程去程乘暖炉列车至金木，返程乘普通列车。',
    lastDepartureWarning:
      '津轻中里暖炉末班 15:54 发、金木 16:12 发、津轻五所川原 16:37 到。普通直通末段津轻中里 18:40 发，20:30 只到金木。金木出发另查 16:51、18:57 等普通车。',
    bestWindowSide: 'left',
    windowSeatLabel: '往津轻中里左侧 · 岩木山方向',
    sceneryHighlight:
      '驶出津轻五所川原后看西侧雪原与远处岩木山。旧客车煤炉、窗霜和津轻平原是前往金木途中可见的景色。游览金木后乘普通列车返回，再从 JR 五所川原经川部前往弘前。',
    reservationRule:
      '普通个人旅客现场先到先得。另购 1,000 日元暖炉列车券，全程成人普通运费 870 日元，区间乘车按实际里程计费。备好现金。私铁不含在全国 JR Pass 内。',
    winterRiskOrPlanB:
      '暴风雪、设备检查或客车临时停用时，确认是否仍有普通柴油车。先保证金木至五所川原的返程和 JR 弘前方向接续，再安排斜阳馆等活动。',
    summerRiskOrPlanB:
      '4–11 月没有暖炉服务。另行游览金木、斜阳馆与芦野公园时可查津轻铁道普通列车。夏季既定行程未安排津轻铁道。',
    linkedDaysWinter: [21],
    linkedDaysSummer: [],
    sources: [
      ['2026–2027 暖炉列车官方说明', 'https://tsutetsu.com/zh-cn'],
      ['津轻铁道普通时刻表', 'https://tsutetsu.com/jikokuhyou'],
      JR_EAST,
    ],
    returnGuide: {
      location: '金木站 · 津轻铁道',
      leadMinutes: 25,
      bufferMinutes: 45,
      transferTo: '津轻五所川原站步行至 JR 五所川原站，经川部返回弘前',
      backup:
        '暖炉客车满员或停止连挂时，向站员确认普通柴油车。遇全线停运，核实金木至五所川原的道路和巴士情况，无法通行时在当地落实住宿。',
      windows: [
        {
          label: '金木 → 津轻五所川原 · 普通车',
          preferredSeason: 'winter',
          departure: '16:51',
          arrival: '17:11',
          lastWarning: '后续普通车可查 18:57。须同时确认 JR 五能线经川部返回弘前的接续。',
          note: '冬季行程采用金木出发的普通列车返程。到站后转至相邻的 JR 五所川原站，预留购票、候车与雪天地面通行时间。',
        },
        {
          label: '金木 → 津轻五所川原 · 暖炉车',
          departure: '16:12',
          arrival: '16:37',
          lastWarning: '这是金木出发的暖炉末班。普通车可再查 16:51、18:57。',
          note: '需要提前返回且仍有余位时可考虑此班。先确认客车仍在连挂，并按要求另购暖炉列车券。',
        },
        {
          label: '津轻中里 → 津轻五所川原 · 暖炉车',
          departure: '13:37',
          arrival: '14:21',
          lastWarning: '最后一班暖炉车 15:54 发。通常 18:40 尚有直达普通车。',
          note: '供延伸至津轻中里的冬季行程查阅。13:37 班客流较大，建议提前排队。',
        },
        {
          label: '津轻中里 → 津轻五所川原 · 普通车',
          departure: '16:35',
          arrival: '17:11',
          lastWarning: '18:40 为常规直通晚班。20:30 只运行至金木。',
          note: '此处记录普通列车全程时刻。金木登车须核对该车在金木站的实际发车时间。',
        },
      ],
    },
  },
  {
    id: 'tsugaru-kaikyo-ferry',
    nameZh: '青函渡轮 · 津轻海峡 Ferry',
    nameJa: '津軽海峡フェリー・青森～函館',
    category: 'ferry',
    fromStation: '青森港·津轻海峡码头',
    toStation: '函馆港·津轻海峡码头',
    seasonAvailability: 'all',
    durationRange: '通常约 3 小时 35–40 分钟',
    frequencyWarning:
      '正常船表青森发每日 6 班。年末年初、船舶检修和暑期另排船表，不能混用青函フェリー的时刻。两季均从青森乘津轻海峡渡轮前往函馆。',
    lastDepartureWarning:
      '冬季既定航班为青森 17:15 发、函馆 20:50 到。常规青森 22:25 发的夜船次日 02:05 才到函馆。2026/12/30–2027/1/4 的 14:20 班公布休航。',
    bestWindowSide: 'deck',
    windowSeatLabel: '开放甲板 · 青森湾与函馆山',
    sceneryHighlight:
      '两季均在五能线白神号抵达青森后转乘出租车前往冲馆码头。离港回望青森湾，北上穿过津轻海峡，进入函馆湾时寻找函馆山轮廓。冬季甲板关闭时使用客舱观景窗。',
    reservationRule:
      '津轻海峡渡轮官网、电话或窗口通常提前 3 个月同日 09:00 接受预约。建议提前 90 分钟到港。普通期须注意开航前 40 分钟手续期限，7/20–8/20 按 70 分钟准备。全国 JR Pass 不含。',
    winterRiskOrPlanB:
      '17:15 船建议 15:45 前抵达码头。五能线延误时缩短青森站前停留。若无法过海，返回青森站，经新青森换北海道新干线至新函馆北斗，再换函馆 Liner。',
    summerRiskOrPlanB:
      '暑期特别船表可能改变早班和午班时间。白神 1 号常规 13:34 到青森，无法满足 14:20 船提前 70 分钟办理手续的要求。须选择有充足报到时间的后续航班。',
    linkedDaysWinter: [22],
    linkedDaysSummer: [22],
    sources: [
      ['津轻海峡渡轮船表', 'https://www.tsugarukaikyo.co.jp/service/timetable/hakodate-aomori/'],
      ['登船手续与截止时间', 'https://www.tsugarukaikyo.co.jp/guide/embarkation/'],
      ['电话预约规则', 'https://www.tsugarukaikyo.co.jp/service/reserve/telephone/'],
    ],
    returnGuide: {
      location: '青函渡轮 · 津轻海峡',
      leadMinutes: 90,
      bufferMinutes: 120,
      transferTo: '函馆港津轻海峡渡轮航站楼至 JR 函馆站前酒店',
      backup:
        '先确认另一家船公司的独立运行公告、余位及码头位置。海峡全面停航时，青森侧改经新青森，函馆侧改经新函馆北斗乘北海道新干线。',
      windows: [
        {
          label: '青森 → 函馆 · 傍晚船',
          preferredSeason: 'winter',
          departure: '17:15',
          arrival: '20:50',
          lastWarning: '冬季行程采用本班。后续 22:25 夜船次日 02:05 才到函馆。',
          note: '建议 15:45 前抵达青森港津轻海峡码头。夏季须确认特别船表和暑期手续期限。抵达函馆后乘出租车前往站前酒店。',
        },
        {
          label: '青森 → 函馆 · 上午船',
          departure: '10:15',
          arrival: '13:55',
          lastWarning: '正常船表 17:15 到函馆已是 20:50，22:25 夜船则在次日凌晨抵达。',
          note: '供提前抵达青森的独立行程查阅。两季既定五能线游览结束后均须重新核对适用的下午或傍晚船班。',
        },
        {
          label: '青森 → 函馆 · 下午船',
          departure: '14:20',
          arrival: '18:00',
          lastWarning: '2026/12/30 至 2027/1/4 此班公布休航。暑期报到截止时间早于白神 1 号常规抵达青森的时间。',
          note: '仅适合已提前抵达码头并完成手续的旅客。抵港后不安排赶往札幌的紧迫换乘。',
        },
        {
          label: '函馆 → 青森 · 中午船',
          departure: '12:30',
          arrival: '16:05',
          lastWarning: '正常船表 22:05 为夜间末段，次日 01:45 才到青森。',
          note: '此班为反向航线。计划接新青森站新干线时，单独核算港口交通和青森站换乘。',
        },
      ],
    },
  },
  {
    id: 'seikan-ferry',
    nameZh: '青函渡轮 · Seikan Ferry',
    nameJa: '青函フェリー・青森～函館',
    category: 'ferry',
    fromStation: '青森港·青函码头',
    toStation: '函馆港·青函码头',
    seasonAvailability: 'all',
    durationRange: '约 3 小时 50 分至 4 小时',
    frequencyWarning:
      '常规单向 8 班，含深夜船。部分指定便装载危险品车辆时，旅客定员会变化。青函フェリー与津轻海峡渡轮分别售票和办理登船手续。',
    lastDepartureWarning:
      '青森及函馆两侧常规 23:30 发、次日 03:20 到。20:30 班也要次日 00:20 才到，须事先安排深夜交通。',
    bestWindowSide: 'deck',
    windowSeatLabel: '船型允许的外甲板或观景窗',
    sceneryHighlight:
      '白天航行可观察陆奥湾、津轻半岛与北海道南岸。进出青森港、函馆港时适合记录海上视角的城市轮廓。两季既定行程均使用津轻海峡渡轮，本运营商供改签和另行规划时查阅。',
    reservationRule:
      '青函フェリー通常提前 2 个月同日 09:00 接受预约。官网常规预约至乘船前 2 日 23:59，临近出发可电话咨询。普通期提前 30 分钟完成手续，特殊旅客另按要求。全国 JR Pass 不含。',
    winterRiskOrPlanB:
      '船舶检修与海况可能减少班次。与津轻海峡渡轮之间改乘前先核实另一处码头的距离，必要时改乘新干线。',
    summerRiskOrPlanB:
      '盂兰盆节车辆与旅客集中。早点完成登船手续，避免在夜航到港后才寻找住宿。更换船公司时重新确认抵港地点。',
    linkedDaysWinter: [],
    linkedDaysSummer: [],
    sources: [
      ['青函 Ferry 官方船表', 'https://www.seikan-ferry.co.jp/schedule/'],
      ['青函 Ferry 乘船手续', 'https://www.seikan-ferry.co.jp/reservation/'],
      ['网页预约条件', 'https://www.seikan-ferry.co.jp/news/about-web-reservations/'],
    ],
    returnGuide: {
      location: '青函渡轮 · 青函 Ferry',
      leadMinutes: 75,
      bufferMinutes: 120,
      transferTo: '青函 Ferry 到达港至函馆站或青森站',
      backup:
        '先查两家公司的码头、航次及剩余名额。若两家同受风浪影响，改走新青森与新函馆北斗之间的新干线，确认当日列车及座位后再离开码头。',
      windows: [
        {
          label: '青森 → 函馆 · 上午船',
          departure: '11:35',
          arrival: '15:25',
          lastWarning: '14:35 到达 18:25，18:00 到达 21:50。后续两班均跨日到港。',
          note: '核对票面为青函フェリー。此处的 11:35 与津轻海峡渡轮的 10:15 属于不同公司。',
        },
        {
          label: '函馆 → 青森 · 上午船',
          departure: '11:35',
          arrival: '15:25',
          lastWarning: '20:30 以后的船均在次日抵达。避免用夜船连接当天新干线。',
          note: '港口到青森站和新青森站还需陆路交通，预留完整转乘时间。',
        },
        {
          label: '青森 → 函馆 · 清晨船',
          departure: '08:10',
          arrival: '12:10',
          lastWarning: '本班可能因指定货物装载调整旅客定员。',
          note: '提前确认旅客名额和前往青函 Ferry 码头的早间交通。',
        },
      ],
    },
  },
  {
    id: 'hokkaido-shinkansen-seikan',
    nameZh: '北海道新干线 · 青函隧道',
    nameJa: '北海道新幹線・はやぶさ／はやて',
    category: 'shinkansen',
    fromStation: '新函馆北斗',
    toStation: '新青森／东京',
    seasonAvailability: 'all',
    durationRange: '新函馆北斗至新青森约 57–65 分钟',
    frequencyWarning:
      '通常约 1–2 小时一班。直通东京的列车须单独确认。部分保养施工日会调整运行区间，尤其要核对新函馆北斗的换乘时间。',
    lastDepartureWarning:
      '两季均从新函馆北斗乘南行隼号至东京，须按东京方向直通车末班倒推札幌出发时间。新青森 22:32→23:29 新函馆北斗属于反向晚班。',
    bestWindowSide: 'left',
    windowSeatLabel: '新函馆北斗往新青森左侧海景窗',
    sceneryHighlight:
      '两季返东京时均从札幌搭特急北斗至新函馆北斗，再乘隼号穿越青函隧道。新函馆北斗至木古内之间，左窗有机会看到函馆山和津轻海峡。隧道内没有海面视野，驶入本州后继续沿东北新干线南下。',
    reservationRule:
      '全车指定席，通常提前 1 个月 10:00 JST 通过 えきねっと 或绿色窗口预约。全国 JR Pass 覆盖普通指定席。提前同时办理特急北斗和隼号的指定席。',
    winterRiskOrPlanB:
      '北海道风雪可能使札幌出发的北斗号晚点。提前确认新函馆北斗换乘和后续东京方向车次，避免只预留最短换乘时间。',
    summerRiskOrPlanB:
      '夏季从稚内经旭川、札幌南下，连续换乘较多。青函共用区间施工和季节调速可能改变时刻，节假日建议预留 30 分钟以上换乘，并提前办妥全程指定席。',
    linkedDaysWinter: [30],
    linkedDaysSummer: [30],
    sources: [
      JR_EAST,
      JR_HOKKAIDO,
      ['青函区间检修公告', 'https://www.jrhokkaido.co.jp/CM/Info/press/pdf/20260116_KO_SeikanT.pdf'],
    ],
  },
  {
    id: 'hokuto-hokkaido',
    nameZh: '特急北斗 · 驹岳与喷火湾',
    nameJa: '特急北斗・函館本線／室蘭本線／千歳線',
    category: 'scenic-rail',
    fromStation: '函馆／札幌',
    toStation: '登别／南千岁／新函馆北斗',
    seasonAvailability: 'all',
    durationRange: '函馆至札幌全程约 3 小时 35 分至 4 小时',
    frequencyWarning:
      '常规约 11 往返，全车指定席。部分车次不停白老，去登别温泉须另接当地巴士。札幌南下转新干线时在新函馆北斗下车。',
    lastDepartureWarning:
      '函馆北斗 19 号 17:55→21:41，21 号 18:43→22:41 为札幌方向晚段参考。札幌至新函馆北斗须查反方向车次，并以东京方向隼号接续为准。',
    bestWindowSide: 'right',
    windowSeatLabel: '函馆往札幌右窗 · 札幌南下左窗',
    sceneryHighlight:
      '大沼附近可见驹岳和湖沼。森至长万部、洞爷至东室兰附近，北行右侧多次展开喷火湾海景。两季均从函馆乘车到登别，冬季还从登别乘至南千岁。返东京当天均由札幌南下至新函馆北斗。',
    reservationRule:
      '全车指定席。通常提前 1 个月 10:00 JST 通过 JR 绿色窗口或适用的 えきねっと 渠道预约。全国 JR Pass 覆盖普通指定席。登别中途下车后继续乘车须分别办理指定席。',
    winterRiskOrPlanB:
      '积雪、强风或沿海高浪可能导致局部停驶。登别返回车站后核对前往南千岁的北斗号，再换普通或快速列车至千岁。返东京当天给新函馆北斗换乘留足时间。',
    summerRiskOrPlanB:
      '夏季在登别下车后改乘巴士和预约车辆前往樽前山、支笏湖。南下返东京当天须先从稚内经旭川到札幌，北斗号与隼号均应提前锁定座位。',
    linkedDaysWinter: [24, 30],
    linkedDaysSummer: [24, 30],
    sources: [
      ['JR 北海道北斗号', 'https://www.jrhokkaido.co.jp/train/tr003_01.html'],
      ['普通车与编组', 'https://www.jrhokkaido.co.jp/global/cn/train/guide/hakodate.html'],
      JR_HOKKAIDO,
    ],
  },
  {
    id: 'soya-wakkanai',
    nameZh: '宗谷本线 · 极北旷野',
    nameJa: '特急宗谷・サロベツ',
    category: 'local-sparse',
    fromStation: '札幌／旭川',
    toStation: '稚内',
    seasonAvailability: 'all',
    durationRange: '札幌至稚内直达约 5 小时 12 分',
    frequencyWarning:
      '札幌直达宗谷号常规每日仅 1 往返。其他主要接续需在旭川换乘 Sarobetsu。北海道特急采用全车指定席。两季北上均从旭川乘宗谷号。',
    lastDepartureWarning:
      '宗谷号札幌 07:30→稚内 12:42，返程稚内 17:44→札幌 22:56。旭川晚班 20:06 发、23:47 到稚内。夏季返东京当天须乘早班 Sarobetsu 2 号南下。',
    bestWindowSide: 'left',
    windowSeatLabel: '旭川往稚内左窗 · 利尻富士侧',
    sceneryHighlight:
      '音威子府之后留意天盐川河谷，丰富以北进入开阔原野。接近南稚内时，晴天可向西寻找海上的利尻富士。冬季从稚内搭宗谷号直返札幌，夏季从稚内搭 Sarobetsu 2 号至旭川，再换札幌方向特急。',
    reservationRule:
      '普通指定席通常提前 1 个月 10:00 JST 开售。JR 绿色窗口或适用网络渠道预约。全国 JR Pass 覆盖，旭川换乘方案需分别确认两段指定席。夏季长距离南下应同时办理北斗号及隼号座位。',
    winterRiskOrPlanB:
      '吹雪可能同时阻断铁路和国道。宗谷岬往返须先查宗谷巴士公告。稚内南下时确认宗谷号运行，无法通行就优先在旭川或稚内留宿。',
    summerRiskOrPlanB:
      '花季渡轮和特急同时紧张。利尻岛返稚内后当晚留宿，次晨乘 Sarobetsu 2 号。若渡轮取消或早班特急停运，立即重新安排旭川、札幌及新函馆北斗的接续。',
    linkedDaysWinter: [28, 29],
    linkedDaysSummer: [28, 30],
    sources: [
      ['JR 北海道稚内方向', 'https://www.jrhokkaido.co.jp/global/cn/train/guide/wakkanai.html'],
      ['2026 年全车指定席说明', 'https://www.jrhokkaido.co.jp/zensha/'],
      JR_HOKKAIDO,
    ],
    returnGuide: {
      location: '稚内 · 宗谷本线',
      leadMinutes: 30,
      bufferMinutes: 45,
      transferTo: '冬季直达札幌，夏季早班至旭川后换乘札幌方向特急',
      backup:
        '暴风雪时同时查询 JR 北海道、宗谷巴士与道路状况。夏季若错过 Sarobetsu 2 号，应立即核实当日是否仍能经札幌、新函馆北斗抵达东京，必要时调整住宿与跨区车票。',
      windows: [
        {
          label: '稚内 → 札幌 · 宗谷直达',
          preferredSeason: 'winter',
          departure: '17:44',
          arrival: '22:56',
          lastWarning: '常规直达末班，抵达札幌后已接近市内末班交通时段。',
          note: '冬季采用宗谷号南返札幌。夏季返东京当天须乘更早的 Sarobetsu 2 号，此班无法完成当日铁路返东京行程。',
        },
        {
          label: '稚内 → 札幌 · 午后旭川换乘',
          departure: '13:01',
          arrival: '18:25',
          lastWarning: '本方案包含旭川换车，需要两段列车均正常运行。不能据此安排当晚常规铁路直达东京。',
          note: '供以札幌为当日终点的旅程查阅。使用 Sarobetsu 南下时，提前完成旭川后续列车的指定席办理。',
        },
      ],
    },
  },
  {
    id: 'ryuhyo-monogatari',
    nameZh: '流冰物语号 · 鄂霍次克海',
    nameJa: '釧網本線・流氷物語号',
    category: 'scenic-rail',
    fromStation: '网走',
    toStation: '知床斜里',
    seasonAvailability: 'winter',
    durationRange: '去程 51 分钟，返程 64 分钟',
    frequencyWarning:
      '2027 年公布运行日为 1/30–2/28、3/6–3/7。每日 2 往返，全车指定席。',
    lastDepartureWarning:
      '网走 09:50、13:04 发。知床斜里返程 11:40、14:10 发，最后一班观光车 15:14 回到网走。',
    bestWindowSide: 'left',
    windowSeatLabel: '网走往知床斜里左侧海景窗',
    sceneryHighlight:
      '北滨站与滨小清水之间沿鄂霍次克海运行。流冰到岸时海面呈现层叠白色冰带，去程列车在北滨设观景停留。冬季既定行程采用鄂霍次克号往返网走方向，并在网走港乘极光号破冰船，未乘本观光列车。',
    reservationRule:
      '全车指定席，通常提前 1 个月开售，可在日本 JR 窗口办理，另有适用的日文 えきねっと 服务。该季官方提示海外 JR-EAST Train Reservation 不受理此观光车。全国 JR Pass 使用普通指定席须先划位。',
    winterRiskOrPlanB:
      '流冰是否靠岸受风向影响。无冰或列车停运时改去网走市内流冰相关展馆。极光号破冰船的开航及观冰情况须独立确认。',
    summerRiskOrPlanB:
      '夏季无流冰物语号，改查钏网本线普通车。另行安排道东游览时，可沿北滨、小清水原生花园方向看夏季海岸。',
    linkedDaysWinter: [],
    linkedDaysSummer: [],
    sources: [
      ['流冰物语号官方时刻', 'https://www.jrhokkaido.co.jp/travel/ryuhyo/'],
      ['2027 运行日期', 'https://www.jrhokkaido.co.jp/CM/Info/press/pdf/20261209_KO_easthokkaido-winter.pdf'],
      ['指定席配置图', 'https://www.jrhokkaido.co.jp/travel/ryuhyo/seatingchart.pdf'],
    ],
    returnGuide: {
      location: '知床斜里 · 流冰物语号',
      leadMinutes: 20,
      bufferMinutes: 45,
      transferTo: '网走站换乘巴士或后续铁路',
      backup:
        '观光列车停驶后查钏网本线普通列车和当地巴士。普通交通也停止时，在知床斜里或网走落实住宿，避免冒雪长距离步行。',
      windows: [
        {
          label: '知床斜里 → 网走 · 流冰物语 2 号',
          preferredSeason: 'winter',
          departure: '11:40',
          arrival: '12:44',
          lastWarning: '下一班观光列车 14:10，且仅限公布的冬季运行日。',
          note: '去程 1 号 10:41 抵达知床斜里，可利用附近短暂停留时间。',
        },
        {
          label: '知床斜里 → 网走 · 流冰物语 4 号',
          departure: '14:10',
          arrival: '15:14',
          lastWarning: '这是最后一班流冰物语号，后续普通车必须另查。',
          note: '去程 3 号 13:55 到达后仅有 15 分钟折返时间，不适合出站游览。',
        },
      ],
    },
  },
  {
    id: 'heartland-rebun',
    nameZh: 'Heartland Ferry · 礼文岛',
    nameJa: 'ハートランドフェリー・稚内～香深',
    category: 'ferry',
    fromStation: '稚内港',
    toStation: '礼文岛香深港',
    seasonAvailability: 'all',
    durationRange: '直航约 1 小时 55 分',
    frequencyWarning:
      '6–9 月通常每日 3 往返，稚内 06:30、10:30、14:50 发。冬季通常每日 2 往返，部分日期经利尻岛。夏季两岛日归须优先考虑稚内早船。',
    lastDepartureWarning:
      '夏季香深返稚内 08:55、14:20、17:10。冬季常规 09:00、17:05。夏季既定行程从香深乘 12:50 岛际船前往沓形，须与直返稚内的船班区分。',
    bestWindowSide: 'deck',
    windowSeatLabel: '甲板开放区 · 南侧寻找利尻富士',
    sceneryHighlight:
      '离开稚内港可看到防波堤和宗谷海岸。向西航行时，天气晴朗可在左舷方向寻找利尻富士，接近香深港时观察礼文岛海崖。夏季抵达后乘预约出租车前往桃岩登山口，再返回香深港换岛际船。',
    reservationRule: HEARTLAND_RULE,
    winterRiskOrPlanB:
      '海况恶化可能导致全天取消。另行安排冬季登岛时准备至少一晚续住方案，冬季不安排桃岩长距离徒步。需要赶飞机时提前回稚内。',
    summerRiskOrPlanB:
      '桃岩步道风大且公交稀疏。12:50 岛际船建议 11:50 前返回香深港。若桃岩行程延误或岛际船停航，取消利尻岛段，优先确认 14:20 或 17:10 直返稚内的余位。',
    linkedDaysWinter: [],
    linkedDaysSummer: [29],
    sources: [
      ['稚内与香深船表', 'https://heartlandferry.jp/timetable/time1/'],
      HEARTLAND_RESERVATION,
      ['利尻与礼文岛间船表', 'https://heartlandferry.jp/timetable/time2/'],
    ],
    returnGuide: {
      location: '礼文岛',
      leadMinutes: 60,
      bufferMinutes: 90,
      transferTo: '夏季经香深至沓形岛际船前往利尻岛，直返方案抵达稚内港',
      backup:
        '岛际船停航或无法及时返回香深港时，优先确认直达稚内的船班。全部停航后立即联系香深港和岛内住宿延住，调整次晨从稚内南下的特急车票。',
      windows: [
        {
          label: '香深 → 沓形 · 夏季两岛行程',
          preferredSeason: 'summer',
          departure: '12:50',
          arrival: '13:30',
          onwardDeparture: '16:40',
          lastWarning: '每日仅一班香深至沓形的季节船。错过后不能按原计划完成利尻岛游览与返航。',
          note: '建议 11:50 前回到香深港。抵达沓形后使用预约车辆前往姬沼，再至鸳泊港搭 16:40 船返回稚内。',
        },
        {
          label: '香深 → 稚内 · 6–9 月早班',
          departure: '08:55',
          arrival: '10:50',
          lastWarning: '后续 14:20 到达 16:15，17:10 末班到达 19:05。',
          note: '适合在礼文岛住宿后提前返稚内的旅客。采用当日从稚内早船登岛的方案时须先核对实际抵港时间。',
        },
        {
          label: '香深 → 稚内 · 夏季直返备选',
          departure: '14:20',
          arrival: '16:15',
          lastWarning: '后续 17:10 为常规直返末班。14:20 船抵港后距 17:44 宗谷号仅 89 分钟。',
          note: '岛际航线取消时优先查询本班。夏季既定行程当晚留宿稚内，次晨再乘 Sarobetsu 2 号南下。',
        },
        {
          label: '香深 → 稚内 · 冬季常规',
          preferredSeason: 'winter',
          departure: '09:00',
          arrival: '10:55',
          onwardDeparture: '17:44',
          lastWarning: '通常下一班为 17:05→19:00，不能接 17:44 宗谷号。',
          note: '适用普通冬季船表。2027/1/1–1/2、12/31 使用特别船表。',
        },
        {
          label: '香深 → 稚内 · 2027 年首尾特别日',
          departure: '10:20',
          arrival: '12:15',
          onwardDeparture: '17:44',
          lastWarning: '2027/1/1–1/2 及 12/31 的后续 16:25 经利尻，19:10 才到稚内。',
          note: '仅在所列特别日采用，核对船公司年度选择器。',
        },
      ],
    },
  },
  {
    id: 'heartland-rishiri',
    nameZh: 'Heartland Ferry · 利尻岛',
    nameJa: 'ハートランドフェリー・鴛泊～稚内',
    category: 'ferry',
    fromStation: '利尻岛鸳泊港',
    toStation: '稚内港',
    seasonAvailability: 'all',
    durationRange: '直航约 1 小时 40 分',
    frequencyWarning:
      '6–9 月鸳泊返稚内 08:25、12:05、16:40，稚内往鸳泊 07:15、11:15、16:40。普通冬季通常每日 2 往返，稚内 06:55、14:00 发。',
    lastDepartureWarning:
      '夏季鸳泊返稚内常规末班 16:40→18:20，冬季通常 09:05、17:30。晚船均无法接当日 17:44 宗谷号。夏季既定行程返稚内后留宿。',
    bestWindowSide: 'deck',
    windowSeatLabel: '开放甲板 · 离港回望利尻富士',
    sceneryHighlight:
      '夏季从礼文岛乘岛际船抵达利尻岛沓形港，游览姬沼后从鸳泊港乘船返回稚内。驶离鸳泊港时回望利尻山、山麓聚落和港湾，天气晴朗时可以看见逐渐远去的完整山体。',
    reservationRule: HEARTLAND_RULE,
    winterRiskOrPlanB:
      '姬沼和白色恋人之丘通常 11 月至次年 4 月关闭。另行安排冬季登岛时，海况不稳定就取消环岛，必要时在鸳泊延住。',
    summerRiskOrPlanB:
      '沓形港与鸳泊港分处岛上不同区域。13:30 抵达沓形后须使用预约车辆接驳，建议 15:40 前到鸳泊港办理返航手续。遇道路延误时优先缩短姬沼游览。',
    linkedDaysWinter: [],
    linkedDaysSummer: [29],
    sources: [
      ['稚内与鸳泊船表', 'https://heartlandferry.jp/timetable/'],
      HEARTLAND_RESERVATION,
      ['岛间航线', 'https://heartlandferry.jp/timetable/time2/'],
    ],
    returnGuide: {
      location: '利尻岛',
      leadMinutes: 60,
      bufferMinutes: 90,
      transferTo: '稚内港至市区住宿，次晨前往 JR 稚内站乘 Sarobetsu 2 号',
      backup:
        '确认返航船的出发港是鸳泊。停航时询问岛内住宿延期并调整次晨南下交通。利尻机场航班也受天气影响，确认有可用航班和座位后再改变计划。',
      windows: [
        {
          label: '鸳泊 → 稚内 · 夏季两岛日归末班',
          preferredSeason: 'summer',
          departure: '16:40',
          arrival: '18:20',
          lastWarning: '常规夏季末班。此时抵达稚内已错过 17:44 宗谷号，当晚须在稚内住宿。',
          note: '建议 15:40 前到达鸳泊港。13:30 从沓形下船后，到建议报到时间共有 130 分钟，包含下船、车辆接驳和姬沼游览。',
        },
        {
          label: '鸳泊 → 稚内 · 6–9 月午班',
          departure: '12:05',
          arrival: '13:45',
          onwardDeparture: '17:44',
          lastWarning: '16:40 末班 18:20 到稚内，已错过宗谷号。',
          note: '适合前一晚已住在利尻岛或从稚内直接登岛的旅客。由香深 12:50 出发的岛际船无法衔接本班。',
        },
        {
          label: '鸳泊 → 稚内 · 6–9 月早班',
          departure: '08:25',
          arrival: '10:05',
          onwardDeparture: '17:44',
          lastWarning: '午后海况恶化时可能取消后续船班。',
          note: '适合已在利尻岛住宿、需要提前离岛的旅客。天气不稳定或必须在当天离开道北时优先考虑。',
        },
        {
          label: '鸳泊 → 稚内 · 冬季常规',
          preferredSeason: 'winter',
          departure: '09:05',
          arrival: '10:45',
          onwardDeparture: '17:44',
          lastWarning: '下一班通常为 17:30→19:10，不能接当日宗谷号。',
          note: '普通冬季船表。2027 年年初及年末特别日期须使用经礼文方案。',
        },
        {
          label: '鸳泊 → 稚内 · 2027 年首尾特别日',
          departure: '09:10',
          arrival: '12:15',
          onwardDeparture: '17:44',
          lastWarning: '该班经香深，航程超过 3 小时。晚班 17:30 到达 19:10。',
          note: '适用于 2027/1/1–1/2 和 12/31 公布的特别船表。',
        },
      ],
    },
  },
  {
    id: 'heartland-kutsugata-rebun',
    nameZh: '礼文至利尻 · 沓形季节航线',
    nameJa: 'ハートランドフェリー・香深～沓形',
    category: 'ferry',
    fromStation: '礼文岛香深港',
    toStation: '利尻岛沓形港',
    seasonAvailability: 'summer',
    durationRange: '约 40 分钟',
    frequencyWarning:
      '公布的 6 月 1 日至 9 月 30 日季节航线，每方向仅 1 班。沓形与鸳泊是不同港口。夏季既定行程采用香深至沓形方向。',
    lastDepartureWarning:
      '香深 12:50→沓形 13:30。反向沓形 14:25→香深 15:05。错过香深出发的船后，须另查直返稚内或其他实际开行的岛际航线。',
    bestWindowSide: 'deck',
    windowSeatLabel: '开放甲板 · 接近利尻山与沓形海岸',
    sceneryHighlight:
      '离开礼文岛香深港后回望港湾南侧山坡，横渡两岛之间的海面。接近利尻岛西海岸时可看利尻富士与沓形海岸。上岸后经姬沼前往鸳泊港，再乘船返回稚内。',
    reservationRule: HEARTLAND_RULE,
    winterRiskOrPlanB:
      '冬季没有沓形季节航线。仅在确认船表和岛内道路允许时，改查鸳泊与香深之间的常规航线。',
    summerRiskOrPlanB:
      '香深出发前同时确认岛际船、沓形接船车辆和鸳泊 16:40 返稚内船。岛内巴士换乘可能耗时较长，遇大风时优先保留原岛住宿或直返稚内的选择。',
    linkedDaysWinter: [],
    linkedDaysSummer: [29],
    sources: [
      ['利尻礼文岛间时刻', 'https://heartlandferry.jp/timetable/time2/'],
      ['稚内与香深船表', 'https://heartlandferry.jp/timetable/time1/'],
      ['鸳泊与稚内船表', 'https://heartlandferry.jp/timetable/'],
      HEARTLAND_RESERVATION,
    ],
    returnGuide: {
      location: '香深港 · 礼文至利尻岛际船',
      leadMinutes: 60,
      bufferMinutes: 90,
      transferTo: '沓形港乘预约车辆经姬沼至鸳泊港，换乘返回稚内的渡轮',
      backup:
        '香深至沓形停航或错过报到时，优先查询香深 14:20、17:10 直返稚内的航班。已抵达利尻岛而返稚内船取消时，联系当地住宿并调整次晨铁路。',
      windows: [
        {
          label: '香深 → 沓形 · 夏季岛际船',
          preferredSeason: 'summer',
          departure: '12:50',
          arrival: '13:30',
          onwardDeparture: '16:40',
          lastWarning: '该方向每日仅一班。后续返稚内船从鸳泊港出发，不能在沓形港原地换乘。',
          note: '建议 11:50 前抵达香深港，13:30 下船后直接与预约司机会合。须在 15:40 前抵达鸳泊港，给 16:40 返航留足手续时间。',
        },
        {
          label: '沓形 → 香深 · 反向季节船',
          departure: '14:25',
          arrival: '15:05',
          lastWarning: '反向航班每日仅一班。前往稚内须另查香深港的后续直航船。',
          note: '供先游利尻岛、再前往礼文岛的独立行程查阅。乘船前确认夏季运行日期和实际出发港。',
        },
      ],
    },
  },
  {
    id: 'sapporo-new-chitose',
    nameZh: '机场快速 · 千岁至札幌',
    nameJa: '特別快速・快速エアポート／千歳線',
    category: 'scenic-rail',
    fromStation: '千岁／新千岁机场',
    toStation: '札幌',
    seasonAvailability: 'all',
    durationRange: '新千岁机场至札幌全程约 33–45 分钟',
    frequencyWarning:
      '日间机场快速班次较密，早晚需另查。千岁、南千岁与新千岁机场为不同车站。两季从支笏湖返回时均在千岁站换乘札幌方向列车，须确认所选车次停靠千岁。',
    lastDepartureWarning:
      '千岁站往札幌的实际发车时间须与支笏湖巴士到站时间配合。另行前往机场时按航空公司值机及行李托运截止时间倒推，国际航班建议提前约 3 小时到航站楼。',
    bestWindowSide: 'both',
    windowSeatLabel: '两侧窗位 · 千岁平原与北广岛',
    sceneryHighlight:
      '从千岁往札幌经过千岁平原、北广岛和新札幌。冬季可见白桦与雪原，夏季可看开阔绿地。两季均从支笏湖乘巴士到千岁站，再利用机场快速或适用的普通列车前往札幌，行程未进入机场航站楼。',
    reservationRule:
      '普通自由席可直接乘坐，u-seat 指定席通常提前 1 个月开放。全国 JR Pass 有效期内可乘普通车，指定席先划位。仅乘千岁至札幌区间时按实际上下车站购票。',
    winterRiskOrPlanB:
      '暴雪可能同时影响支笏湖巴士、千岁线和高速公路。快速列车减班时核实札幌方向普通列车。前一日从南千岁至千岁的短途接驳另查当地列车时刻。',
    summerRiskOrPlanB:
      '暑假大件行李旅客较多。支笏湖巴士抵达千岁后，确认札幌方向快速列车的站台和停站。前往小樽的机场快速属于另一段函馆本线海岸行程。',
    linkedDaysWinter: [25],
    linkedDaysSummer: [25],
    sources: [
      ['JR 北海道机场交通', 'https://www.jrhokkaido.co.jp/global/cn/travel/airport.html'],
      JR_HOKKAIDO,
    ],
  },
] satisfies CheckedRailFerryRouteCard[];
