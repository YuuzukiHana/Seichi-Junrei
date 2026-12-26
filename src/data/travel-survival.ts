/**
 * 日本实地通行与应急手册。
 * 所有正文、尺寸、收费参考、电话号码及地址均随应用打包。
 * 资料核对日期为日本当地 2026-12-26。
 * 官方链接仅用于主动查阅更新，阅读和计算不依赖网络。
 */

export const SURVIVAL_VERIFIED_ON = '2026-12-26';

export type SurvivalModuleId =
  | 'transit'
  | 'luggage'
  | 'essentials'
  | 'convenience'
  | 'emergency'
  | 'tsunami';

export type SurvivalTool = 'luggage' | 'tax-date' | 'print-chart';

export type SurvivalSource = `[${string}](https://${string})`;

export type SurvivalRow = readonly [label: string, description: string];

export type LuggageDimensions = readonly [
  width: number,
  height: number,
  depth: number,
];

export interface SurvivalPhone {
  readonly name: string;
  readonly number: string;
  readonly description: string;
  readonly international?: string;
  readonly urgent?: boolean;
}

export interface ChineseMission {
  readonly id: string;
  readonly name: string;
  readonly region: string;
  readonly address: string;
  readonly addressLabel: string;
  readonly protectionPhone: string;
  readonly documentPhone: string;
  readonly internationalPhone: string;
  readonly additionalAddress?: string;
  readonly additionalAddressLabel?: string;
  readonly note?: string;
  readonly aliases: string;
  readonly source: SurvivalSource;
}

export interface SurvivalCard {
  readonly id: string;
  readonly title: string;
  readonly lead?: string;
  readonly keywords?: string;
  readonly rows?: readonly SurvivalRow[];
  readonly numbered?: boolean;
  readonly urgent?: boolean;
  readonly tool?: SurvivalTool;
  readonly phones?: readonly SurvivalPhone[];
  readonly mission?: ChineseMission;
  readonly sources: readonly SurvivalSource[];
}

export interface SurvivalModule {
  readonly id: SurvivalModuleId;
  readonly tab: string;
  readonly title: string;
  readonly summary: string;
  readonly cards: readonly SurvivalCard[];
}

export interface LockerDefinition {
  readonly id: 'S' | 'M' | 'L';
  readonly name: string;
  readonly dimensions: LuggageDimensions;
  readonly price: string;
  readonly luggage: string;
}

export interface PrintDefinition {
  readonly name: string;
  readonly widthMm: number;
  readonly heightMm: number;
  readonly sevenYen: number;
  readonly sharpYen: number;
  readonly usage: string;
}

export interface LockerFit {
  readonly fits: boolean;
  readonly tight: boolean;
  readonly orientation: LuggageDimensions;
  readonly clearance: LuggageDimensions;
  readonly minimumClearance: number;
}

export interface LuggageReport {
  readonly totalCm: number;
  readonly longestCm: number;
  readonly trainStatus: 'standard' | 'reservation' | 'prohibited';
  readonly railViolations: readonly string[];
  readonly forwardingStatus: 'convenience' | 'office' | 'oversize';
}

export const LUGGAGE_RULES = {
  reservationThresholdCm: 160,
  maximumTotalCm: 250,
  maximumSideCm: 200,
  maximumWeightKg: 30,
  maximumPieces: 2,
  unreservedFeeYen: 1000,
  convenienceTotalCm: 160,
  convenienceWeightKg: 25,
  yamatoTotalCm: 200,
  yamatoSideCm: 170,
  yamatoWeightKg: 30,
  shallowLockerDepthCm: 55,
  tightClearanceCm: 1,
  reservationLines: '东海道、山阳、九州、西九州新干线',
  otherLines: '东北、北海道、秋田、山形、上越、北陆新干线',
} as const;

export const TAX_RULES = {
  refundStart: '2026-11-01',
  foodRateStart: '2027-04-01',
  foodRateEnd: '2029-03-31',
  minimumYen: 5000,
  exportDays: 90,
} as const;

export const LOCKER_SIZES: readonly LockerDefinition[] = [
  {
    id: 'S',
    name: '小型柜',
    dimensions: [34, 32.5, 65],
    price: '300–400円',
    luggage: '背包、相机包、约 14–16 寸薄箱。20 寸登机箱通常要找 M。',
  },
  {
    id: 'M',
    name: '中型柜',
    dimensions: [34, 50, 65],
    price: '500–600円',
    luggage: '约 18–22 寸箱。部分 24 寸箱可以侧放，重点量含轮总长。',
  },
  {
    id: 'L',
    name: '大型柜',
    dimensions: [34, 86, 65],
    price: '700–900円',
    luggage: '约 24–28 寸箱。30 寸、扩容箱先检查厚度能否通过 34 cm 柜口。',
  },
];

export const PRINT_COMPARISON: readonly PrintDefinition[] = [
  {
    name: 'L 相纸',
    widthMm: 89,
    heightMm: 127,
    sevenYen: 40,
    sharpYen: 30,
    usage: '随身携带的巡礼照片',
  },
  {
    name: '2L 相纸',
    widthMm: 127,
    heightMm: 178,
    sevenYen: 100,
    sharpYen: 80,
    usage: '构图细节与双图对照',
  },
  {
    name: 'A4 彩色',
    widthMm: 210,
    heightMm: 297,
    sevenYen: 60,
    sharpYen: 60,
    usage: '地图、行程和多图拼版',
  },
];

export const EMERGENCY_PHONES: readonly SurvivalPhone[] = [
  {
    name: '警察',
    number: '110',
    description: '正在发生的犯罪、交通事故、遭跟踪或人身威胁。',
    urgent: true,
  },
  {
    name: '消防与救护车',
    number: '119',
    description: '火灾、突发重病、严重受伤、意识或呼吸异常。',
    urgent: true,
  },
  {
    name: '海上保安厅',
    number: '118',
    description: '落海、海难、船舶事故及其他海上紧急救援。',
    urgent: true,
  },
  {
    name: 'JNTO 游客热线',
    number: '050-3816-2787',
    international: '+81-50-3816-2787',
    description: '全年 24 小时。中文、英文、韩文旅游及灾害协助。',
  },
];

export const CONSULAR_PHONES: readonly SurvivalPhone[] = [
  {
    name: '外交部全球领保热线',
    number: '+86-10-12308',
    description: '中国公民境外紧急领事保护与咨询，全年 24 小时。',
  },
  {
    name: '外交部备用热线',
    number: '+86-10-65612308',
    description: '主号码无法接通时使用。国际通话可能产生费用。',
  },
];

export const JAPAN_MISSIONS: readonly ChineseMission[] = [
  {
    id: 'tokyo',
    name: '中国驻日本大使馆 · 东京',
    region: '东京、神奈川、千叶、埼玉、长野、山梨、静冈、群马、栃木、茨城',
    addressLabel: '领事部 · 护照及旅行证',
    address: '〒141-0022 東京都品川区東五反田4丁目6-6 高輪台グリーンビル',
    additionalAddressLabel: '大使馆本馆',
    additionalAddress: '〒106-0046 東京都港区元麻布3丁目4-33',
    protectionPhone: '03-6450-2195',
    internationalPhone: '+81-3-6450-2195',
    documentPhone: '03-6450-2196',
    note: '办护照和旅行证前往品川区领事部。普通签证申请中心也不受理中国公民补办护照。',
    aliases: '东京 东京大使馆 横滨 镰仓 江之岛 秩父 富士山 静冈 高轮台 五反田 枥木',
    source: '[驻日本大使馆联系方式](https://jp.china-embassy.gov.cn/chn/lsfw_0/lxfs/)',
  },
  {
    id: 'osaka',
    name: '中国驻大阪总领事馆',
    region: '大阪、京都、兵库、奈良、和歌山、滋贺、爱媛、高知、德岛、香川、广岛、岛根、冈山、鸟取',
    addressLabel: '总领馆及领事办证大厅',
    address: '〒550-0004 大阪府大阪市西区靱本町3丁目9-2',
    protectionPhone: '06-6445-9427',
    internationalPhone: '+81-6-6445-9427',
    documentPhone: '06-6445-9486',
    note: '神户、宇治、松山、下滩、直岛和小豆岛均在本馆辖区。短期游客急需旅行证时可咨询绿色通道。',
    aliases: '大阪 关西 京都 神户 宇治 四国 松山 下滩 下灘 直岛 小豆岛 友之岛',
    source: '[驻大阪总领馆](https://osaka.china-consulate.gov.cn/)',
  },
  {
    id: 'sapporo',
    name: '中国驻札幌总领事馆',
    region: '北海道、青森、秋田、岩手',
    addressLabel: '总领馆',
    address: '〒064-0913 北海道札幌市中央区南13条西23丁目5-1',
    protectionPhone: '011-513-5335',
    internationalPhone: '+81-11-513-5335',
    documentPhone: '011-563-5563',
    note: '函馆、小樽、朝里、稚内、青森五能线及盛冈在本馆辖区。',
    aliases: '札幌 北海道 函馆 小樽 朝里 青森 驫木 骉木 秋田 盛冈 岩手 稚内 宗谷岬',
    source: '[驻札幌总领馆联系方式](https://sapporo.china-consulate.gov.cn/lxwm1/)',
  },
  {
    id: 'fukuoka',
    name: '中国驻福冈总领事馆',
    region: '福冈、佐贺、大分、熊本、鹿儿岛、宫崎、冲绳、山口',
    addressLabel: '总领馆及领事大厅',
    address: '〒810-0065 福岡県福岡市中央区地行浜1丁目3-3',
    protectionPhone: '092-753-6483',
    internationalPhone: '+81-92-753-6483',
    documentPhone: '092-752-0085',
    note: '嬉野、博多、人吉、那霸由本馆负责。长崎县由驻长崎总领馆负责。',
    aliases: '福冈 博多 九州 嬉野 熊本 人吉 那霸 冲绳 佐贺 鹿儿岛',
    source: '[驻福冈总领馆办公地址](https://fukuoka.china-consulate.gov.cn/lsfw/bgxx/202405/t20240529_11313472.htm)',
  },
  {
    id: 'nagasaki',
    name: '中国驻长崎总领事馆',
    region: '长崎县',
    addressLabel: '总领馆及证件办公地点',
    address: '〒852-8114 長崎県長崎市橋口町10-35',
    protectionPhone: '095-865-9461',
    internationalPhone: '+81-95-865-9461',
    documentPhone: '095-849-3311',
    note: '2026 年 10 月 12 日起领保号码已变更。095-849-3311 现用于证件咨询，请区分用途。',
    aliases: '长崎 佐世保 五岛列岛 稻佐山 桥口町 长崎领保新号码',
    source: '[长崎领保号码变更公告](https://nagasaki.china-consulate.gov.cn/tzgg/202610/t20261010_12038023.htm)',
  },
  {
    id: 'nagoya',
    name: '中国驻名古屋总领事馆',
    region: '爱知、岐阜、福井、富山、石川、三重',
    addressLabel: '总领馆',
    address: '〒461-0005 愛知県名古屋市東区東桜2丁目8-37',
    protectionPhone: '052-932-1036',
    internationalPhone: '+81-52-932-1036',
    documentPhone: '052-932-1098',
    note: '大垣、下吕、白川乡、金泽和富山在本馆辖区。',
    aliases: '名古屋 爱知 岐阜 大垣 下吕 金泽 白川乡 富山 石川 福井 三重 北陆',
    source: '[驻名古屋总领馆介绍](https://nagoya.china-consulate.gov.cn/lgjs/)',
  },
  {
    id: 'niigata',
    name: '中国驻新潟总领事馆',
    region: '新潟、宫城、山形、福岛',
    addressLabel: '总领馆',
    address: '〒951-8104 新潟県新潟市中央区西大畑町5220-18',
    protectionPhone: '025-228-8888',
    internationalPhone: '+81-25-228-8888',
    documentPhone: '025-228-8899',
    note: '青海川站所在的柏崎市，以及仙台、山形和福岛在本馆辖区。',
    aliases: '新潟 新泻 柏崎 青海川 仙台 宫城 山形 福岛 东北',
    source: '[驻新潟总领馆联系方式](https://niigata.china-consulate.gov.cn/lxwm/gywm/202606/t20260612_11943249.htm)',
  },
];

const SOURCE_JR_BAGGAGE: SurvivalSource =
  '[JR 东海行李规则](https://railway.jr-central.co.jp/oversized-baggage/)';

const SOURCE_JR_WEST_BAGGAGE: SurvivalSource =
  '[JR 西日本中文行李指南](https://www.westjr.co.jp/travel-information/sc/train-usage-guide/luggage/)';

const SOURCE_JR_EAST_BAGGAGE: SurvivalSource =
  '[JR 东日本大型行李指南](https://www.jreast.co.jp/multi/luggage-area/)';

const SOURCE_LOCKER: SurvivalSource =
  '[Multi-E Cube 官方尺寸与规则](https://multiecube.com/faq)';

const SOURCE_YAMATO: SurvivalSource =
  '[黑猫旅行行李指南](https://www.kuronekoyamato.co.jp/ytc/promotion/takkyubin-trip/)';

const SOURCE_SEVEN_DELIVERY: SurvivalSource =
  '[7-Eleven 宅急便](https://www.sej.co.jp/services/delivery/)';

const SOURCE_FAMILY_DELIVERY: SurvivalSource =
  '[FamilyMart 宅急便](https://www.family.co.jp/services/delivery/home_delivery.html)';

const SOURCE_TAX: SurvivalSource =
  '[日本观光厅退税指南](https://www.mlit.go.jp/kankocho/tax-free/page01_000001_00028.html)';

const SOURCE_CUSTOMS: SurvivalSource =
  '[日本海关离境流程](https://www.customs.go.jp/kaigairyoko/taxrefund/C-details.html)';

const SOURCE_FOOD_TAX: SurvivalSource =
  '[日本国税厅食品税率说明](https://www.nta.go.jp/taxes/shiraberu/zeimokubetsu/shohi/keigenzeiritsu/pdf/0026012-143-02.pdf)';

const SOURCE_JNTO: SurvivalSource =
  '[JNTO 游客热线](https://www.japan.travel/en/plan/hotline/)';

const SOURCE_CONSULAR: SurvivalSource =
  '[中国驻日使领馆领保电话](https://jp.china-embassy.gov.cn/chn/zytz_0/202612/t20261208_12075150.htm)';

const SOURCE_MISSION_ADDRESS: SurvivalSource =
  '[日本外务省使领馆地址名录](https://www.mofa.go.jp/mofaj/link/emblist/asia.html)';

const SOURCE_JMA: SurvivalSource =
  '[日本气象厅海啸警报及避险](https://www.jma.go.jp/jma/kishou/know/jishin/joho/tsunamiinfo.html)';

const SOURCE_EARTHQUAKE: SurvivalSource =
  '[日本气象厅地震应对](https://www.jma.go.jp/jma/kishou/know/jishin/eew/koudou/koudou.html)';

const MISSION_CARDS: readonly SurvivalCard[] = JAPAN_MISSIONS.map(
  (mission): SurvivalCard => ({
    id: `mission-${mission.id}`,
    title: mission.name,
    mission,
    keywords: `中国使馆 总领馆 领事馆 领保 领事保护 地址 电话 护照 旅行证 ${mission.aliases}`,
    sources: [mission.source, SOURCE_CONSULAR, SOURCE_MISSION_ADDRESS],
  }),
);

/** 厘米和千克均接受两位小数。计算时转换成百分之一单位。 */
export function parseSurvivalMeasurement(raw: string): number | null {
  const value = raw.normalize('NFKC').trim().replace(',', '.');
  if (!/^(?:\d{1,4}(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) {
    return null;
  }
  const hundredths = Math.round(Number(value) * 100);
  return Number.isSafeInteger(hundredths) && hundredths > 0
    ? hundredths / 100
    : null;
}

function assertDimensions(dimensions: LuggageDimensions): void {
  if (
    dimensions.some(
      (value) =>
        !Number.isFinite(value) ||
        value <= 0 ||
        value > 9999.99 ||
        Math.round(value * 100) < 1,
    )
  ) {
    throw new RangeError('尺寸必须为有效的正数。');
  }
}

function differenceCm(available: number, required: number): number {
  return (Math.round(available * 100) - Math.round(required * 100)) / 100;
}

/**
 * 尝试六种正交方向。
 * 先最大化最窄处余量，再减少超出柜体的边数和累计超出量。
 * 结果只依据矩形外包尺寸，不假定箱体可压缩或可以斜穿柜口。
 */
export function calculateLockerFit(
  luggage: LuggageDimensions,
  locker: LuggageDimensions,
): LockerFit {
  assertDimensions(luggage);
  assertDimensions(locker);

  const [a, b, c] = luggage;
  const positions: readonly LuggageDimensions[] = [
    [a, b, c],
    [a, c, b],
    [b, a, c],
    [b, c, a],
    [c, a, b],
    [c, b, a],
  ];

  let bestOrientation: LuggageDimensions = luggage;
  let bestClearance: LuggageDimensions = [0, 0, 0];
  let bestMinimum = Number.NEGATIVE_INFINITY;
  let bestExcess = Number.POSITIVE_INFINITY;
  let bestMisses = Number.POSITIVE_INFINITY;

  for (const position of positions) {
    const clearance: LuggageDimensions = [
      differenceCm(locker[0], position[0]),
      differenceCm(locker[1], position[1]),
      differenceCm(locker[2], position[2]),
    ];
    const minimum = Math.min(...clearance);
    const misses = clearance.filter((value) => value < 0).length;
    const excess = clearance.reduce(
      (sum, value) => sum + Math.max(0, -Math.round(value * 100)),
      0,
    );

    if (
      minimum > bestMinimum ||
      (minimum === bestMinimum && misses < bestMisses) ||
      (minimum === bestMinimum && misses === bestMisses && excess < bestExcess)
    ) {
      bestMinimum = minimum;
      bestMisses = misses;
      bestExcess = excess;
      bestOrientation = position;
      bestClearance = clearance;
    }
  }

  return {
    fits: bestMinimum >= 0,
    tight:
      bestMinimum >= 0 &&
      bestMinimum < LUGGAGE_RULES.tightClearanceCm,
    orientation: bestOrientation,
    clearance: bestClearance,
    minimumClearance: bestMinimum,
  };
}

export function calculateLuggageReport(
  luggage: LuggageDimensions,
  weightKg: number | null = null,
): LuggageReport {
  assertDimensions(luggage);

  if (
    weightKg !== null &&
    (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 9999.99)
  ) {
    throw new RangeError('重量必须为有效的正数。');
  }

  const totalUnits = luggage.reduce(
    (sum, value) => sum + Math.round(value * 100),
    0,
  );
  const longestUnits = Math.max(
    Math.round(luggage[0] * 100),
    Math.round(luggage[1] * 100),
    Math.round(luggage[2] * 100),
  );
  const weightUnits = weightKg === null ? null : Math.round(weightKg * 100);

  const totalCm = totalUnits / 100;
  const longestCm = longestUnits / 100;
  const railViolations: string[] = [];

  if (totalUnits > LUGGAGE_RULES.maximumTotalCm * 100) {
    railViolations.push('三边和超过 250 cm');
  }
  if (longestUnits > LUGGAGE_RULES.maximumSideCm * 100) {
    railViolations.push('最长边超过 200 cm');
  }
  if (
    weightUnits !== null &&
    weightUnits > LUGGAGE_RULES.maximumWeightKg * 100
  ) {
    railViolations.push('单件重量超过 30 kg');
  }

  const trainStatus: LuggageReport['trainStatus'] =
    railViolations.length > 0
      ? 'prohibited'
      : totalUnits > LUGGAGE_RULES.reservationThresholdCm * 100
        ? 'reservation'
        : 'standard';

  const exceedsYamato =
    totalUnits > LUGGAGE_RULES.yamatoTotalCm * 100 ||
    longestUnits > LUGGAGE_RULES.yamatoSideCm * 100 ||
    (weightUnits !== null &&
      weightUnits > LUGGAGE_RULES.yamatoWeightKg * 100);

  const exceedsConvenience =
    totalUnits > LUGGAGE_RULES.convenienceTotalCm * 100 ||
    (weightUnits !== null &&
      weightUnits > LUGGAGE_RULES.convenienceWeightKg * 100);

  return {
    totalCm,
    longestCm,
    trainStatus,
    railViolations,
    forwardingStatus: exceedsYamato
      ? 'oversize'
      : exceedsConvenience
        ? 'office'
        : 'convenience',
  };
}

/** 使用 UTC 作纯日历运算，避免设备时区导致日期前后移动。 */
export function getTaxExportDeadline(purchaseDate: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(purchaseDate)) {
    return null;
  }

  const date = new Date(`${purchaseDate}T00:00:00.000Z`);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== purchaseDate ||
    purchaseDate < TAX_RULES.refundStart ||
    purchaseDate > '9998-12-31'
  ) {
    return null;
  }

  date.setUTCDate(date.getUTCDate() + TAX_RULES.exportDays);
  return date.toISOString().slice(0, 10);
}

export const SURVIVAL_MODULES: readonly [
  SurvivalModule,
  ...SurvivalModule[],
] = [
  {
    id: 'transit',
    tab: '交通卡',
    title: 'IC 交通卡与新干线',
    summary: '先核对上下车站所属的 IC 区域，再决定刷卡或购买全程车票。',
    cards: [
      {
        id: 'ic-boundaries',
        title: '跨区刷卡最容易被拦在出站闸机',
        urgent: true,
        lead: '同一张交通卡可以在多个地区分别使用。一次普通铁路乘车能否连续刷进刷出，取决于运营方公布的可用区域。',
        keywords: '跨区 跨公司 JR边界 出不了站 闸机 补票 精算 TOICA 热海 三岛 东海道本线 现金',
        rows: [
          ['进站前', '查出发站、到达站和经过线路。跨 JR 东日本 Suica 与 JR 东海 TOICA 等独立区域时，普通储值乘车原则上要提前购买全程票。'],
          ['东京到三岛', '经东海道本线普通列车跨过热海继续前往三岛，不要从东京直接刷卡进站一路坐到底。优先购买覆盖全程的车票。'],
          ['已经刷进站', '尽快找站员说明实际乘车区间。按指示支付票款并处理卡内进站记录，保留精算凭证。无人站可使用站内联络设备或联系乘务员。'],
          ['不要换卡出站', '进站用手机、出站用手表，或半途改用另一张实体卡，都可能留下未完成的乘车记录。'],
          ['判断依据', 'JR 公司边界是重要提醒。实际还要看 IC 区域及特别联络规则，部分同一公司的区域之间也不能连续刷卡。'],
        ],
        sources: [
          '[JR 东日本 Suica 使用区域](https://www.jreast.co.jp/suica/area/)',
          '[JR 东海 TOICA 注意事项](https://toica.jr-central.co.jp/howto/notice-stipulation/notice.html)',
        ],
      },
      {
        id: 'ic-hokkaido',
        title: '北海道 Kitaca 与东北 Suica 的时间分界',
        lead: '北海道旅行尤其要留意区域之间的空白路段。两端车站都有 IC 标识，也可能无法连续乘车。',
        keywords: '北海道 Kitaca 札幌 旭川 小樽 函馆 北斗 特急 五能线 东北 青森 秋田 盛冈 2027 2028 富良野 美瑛 稚内',
        rows: [
          ['北海道', '札幌・旭川区域与函馆区域相互独立。札幌到函馆不能仅凭 Kitaca 或 Suica 储值余额连续刷进刷出。'],
          ['札幌到函馆', '乘北斗号前购买覆盖全程的乘车券和指定席特急券，或确认周游券覆盖范围并办理指定席。'],
          ['北海道郊外', '2026／2027 年去美瑛、富良野、登别、洞爷、带广或钏路，提前查票并准备现金。JR 北海道公布的相关扩区计划在 2028 年春季。'],
          ['截至 2027-03-12', 'JR 东日本首都圈、仙台、新潟、青森、盛冈、秋田六个 Suica 区域分别管理，普通储值乘车不能跨这些独立区域连续使用。'],
          ['自 2027-03-13 起', 'JR 东日本公告计划合并上述六区，并新增一批可用车站。合并后的起终点仍须属于可用车站，北海道 Kitaca 不在此次合并内。'],
          ['海边小站', '五能线驫木站等非 IC 车站，优先在出发前买票。无人站上车按当地车内取整理券、向乘务员补票等规定操作。'],
        ],
        sources: [
          '[JR 北海道 Kitaca 区域](https://www.jrhokkaido.co.jp/faq/qa0060.html)',
          '[Kitaca 2028 年扩区公告](https://www.jrhokkaido.co.jp/CM/Info/press/pdf/20261118_KO_Kitaca.pdf)',
          '[JR 东日本 2027 年六区合并公告](https://www.jreast.co.jp/press/2026/20261211_ho01.pdf)',
          '[JR 东日本驫木站资料](https://www.jreast.co.jp/estation/station/info.aspx?StationCD=1058)',
        ],
      },
      {
        id: 'ic-physical',
        title: '实体卡怎么选、怎么买、怎么退',
        keywords: '西瓜卡 Suica PASMO ICOCA 记名 无记名 押金 退卡 充值 关西机场 成田 羽田 交通卡',
        rows: [
          ['Suica', '东京及 JR 东日本区域优先考虑。普通实体卡收取 500 円押金。无记名 Suica 与 PASMO 已于 2025 年 3 月 1 日恢复发售。'],
          ['PASMO', '东京地铁、私铁等 PASMO 运营方的售票设备或窗口购买。普通实体卡押金 500 円，可选择记名或无记名。'],
          ['ICOCA', '关西机场、大阪、京都及 JR 西日本区域可优先考虑。常见售价 2,000 円，其中 500 円为押金、1,500 円可用。'],
          ['一人一卡', '同行者各用自己的卡进出铁路闸机。兼容全国交通 IC 的线路可使用同一张卡，不必每到一座城市重新买卡。'],
          ['充值', '携带千元纸币，在支持交通 IC 的车站设备或便利店柜台充值。普通储值上限通常为 20,000 円。不要预设所有机器都支持信用卡。'],
          ['退卡', '返回对应发卡方受理地点。JR 东日本发行的普通 Suica 和 JR 西日本普通 ICOCA 退卡时通常从余额扣除最多 220 円手续费，再退押金。PASMO 按其运营方规则办理。'],
          ['遗失', '记名卡保留卡号和登记信息，尽快联系发卡方办理挂失。无记名实体卡通常无法按遗失补发，卡内不宜长期存放大额余额。'],
        ],
        sources: [
          '[Suica 实体卡说明](https://www.jreast.co.jp/sc/pass/suica.html)',
          '[无记名卡恢复发售公告](https://www.jreast.co.jp/press/2024/20250218_ho02.pdf)',
          '[PASMO 购买方法](https://www.pasmo.co.jp/ic-card/buy/adults/)',
          '[PASMO 退卡方法](https://www.pasmo.co.jp/ic-card/procedure/repayment/)',
          '[ICOCA 购买方法](https://www.jr-odekake.net/icoca/purchase/icoca.html)',
          '[ICOCA 退卡方法](https://www.jr-odekake.net/icoca/guide/refund.html)',
        ],
      },
      {
        id: 'welcome-suica',
        title: 'Welcome Suica 的三个有效期',
        keywords: 'Welcome Suica 游客卡 红色西瓜卡 28天 180天 参考纸 余额 到期 手机',
        rows: [
          ['普通游客实体卡', '购买当日开始计算 28 天，第 29 天失效。免押金，正常使用后的余额不退。建议按实际行程少量多次充值。'],
          ['购买地点', '寻找 Welcome Suica 专用售卡机或 JR EAST Travel Service Center 等指定窗口。带好购卡时的参考纸，凭此确认期限和附加票券。'],
          ['长期实体卡', '另有 180 天长期产品，面向批量采购渠道，并非普通车站旅行中心常规零售产品。以实际购入产品和参考纸为准。'],
          ['Welcome Suica Mobile', '访日游客手机产品通常从发行起有效 180 天，余额到期失效且不退。与普通 Mobile Suica 的账户规则分开管理。'],
          ['离境前', '先留出最后一次机场交通所需余额，再到支持交通 IC 的商店消费剩余金额。故障卡按 JR 专门的故障处理程序申请。'],
        ],
        sources: [
          '[Welcome Suica 实体卡](https://www.jreast.co.jp/en/multi/welcomesuica/purchase.html)',
          '[长期 Welcome Suica](https://www.jreast.co.jp/en/multi/welcomesuica/welcomesuica_long_purchase.html)',
          '[Welcome Suica Mobile](https://www.jreast.co.jp/en/multi/wsmlp/)',
        ],
      },
      {
        id: 'ic-mobile',
        title: '手机交通卡 · 安卓与 iPhone',
        keywords: 'Android 安卓 NFC FeliCa Osaifu Keitai おサイフケータイ Apple Pay Apple Wallet Google Wallet Mobile Suica Mobile PASMO Mobile ICOCA Samsung Galaxy 2027',
        rows: [
          ['iPhone 与 Apple Watch', '在兼容设备的钱包中选择交通卡，可新开 Suica、PASMO 或 ICOCA。充值需要受支持的支付卡，境外银行卡可能验证失败。'],
          ['实体卡转入钱包', '只转入符合条件的实体卡。转入完成后原塑料卡失效，押金计入电子余额。同一张卡不能同时驻留在手机和手表上。'],
          ['Android', '普通 Mobile Suica、移动 PASMO 和移动 ICOCA 要核对官方支持机型及日本移动钱包能力。只有通用 NFC 的海外版手机可能无法开卡。'],
          ['海外版 Galaxy', 'JR 东日本公布的 Welcome Suica Mobile 海外 Galaxy 支持目标为 2027 年上半年，面向符合条件的新机型。实际开放地区及型号以最终公告为准。'],
          ['出发前实测', '完成开卡、充值和快捷交通卡设置。若手机无法开卡，直接准备实体卡。电子钱包充值通常需要网络，进出闸机时保持设备可用。'],
          ['手机没电', '先找站员处理原卡的乘车记录。携带充电宝和现金，旅游期间不要在乘车途中换机、转移卡片或删除钱包中的交通卡。'],
        ],
        sources: [
          '[Apple 日本交通卡指南](https://support.apple.com/ja-jp/108772)',
          '[JR 东日本 Android 版](https://www.jreast.co.jp/mobilesuica/whats/smartphone.html)',
          '[Mobile PASMO 开通](https://www.pasmo.co.jp/mobile-and/start/)',
          '[Mobile ICOCA 支持机型](https://www.jr-odekake.net/icoca/mobileicoca/start/models/)',
          '[海外 Galaxy 支持计划](https://www.jreast.co.jp/press/2026/20260421_ho02.pdf)',
        ],
      },
      {
        id: 'shinkansen-baggage',
        title: '新干线特大行李席 · 160 cm 分界',
        urgent: true,
        lead: '普通行李箱按含轮子、把手、突出部和扩容后的最大外尺寸计算长＋宽＋高。',
        keywords: '新干线 新幹線 特大行李 预约 预订 指定席 罚款 手续费 1000 160 250 Smart EX 东海道 山阳 九州 西九州',
        rows: [
          ['三边和 ≤ 160 cm', '不用因为尺寸预约特大行李席。确认能安全收纳，过重或不稳定的箱子不要举到头顶行李架。'],
          ['160 cm ＜ 三边和 ≤ 250 cm', '乘东海道、山阳、九州、西九州新干线必须提前预订附带特大行李空间的指定席。恰好 160 cm 不触发预约，恰好 250 cm 仍须检查其他限制。'],
          ['预约操作', '在 SmartEX 或对应 JR 订票渠道选择「特大荷物スペースつき座席」，也可在车站售票设备或窗口办理。费用与对应等级的指定席相同。'],
          ['未预约上车', '按规定收取 1,000 円含税行李手续费，并按乘务员指示放置。不能将这笔手续费视为现场保证有空间的替代方案。'],
          ['预约已满', '换前后班次、拆分行李或提前寄送。没有附带行李空间的普通席和自由席不能保证收纳特大行李。'],
          ['一般携带上限', '普通行李每人原则上最多 2 件，每件不超过 30 kg、最长边不超过 200 cm、三边和不超过 250 cm。超限时预订行李席也不能解决。'],
          ['车厢连接处', '东海道、山阳部分列车自 2025 年 7 月起试行免预约公共行李区。携带超过 160 cm 的普通行李箱仍需预约规定的附带空间座席。'],
          ['其他新干线', '东北、北海道、秋田、山形、上越、北陆新干线的公共行李空间通常无需预约，先到先用，仍适用一般携带上限。'],
          ['特殊物品', '婴儿车、乐器、体育器材等有各自规定。需要使用附带预约的专用空间时仍应提前确认。'],
        ],
        sources: [
          SOURCE_JR_BAGGAGE,
          SOURCE_JR_WEST_BAGGAGE,
          SOURCE_JR_EAST_BAGGAGE,
          '[SmartEX 特大行李席预约流程](https://smart-ex.jp/reservation/reserve_smart/oversized-baggage/)',
          '[JR 九州行李规定](https://www.jrkyushu.co.jp/railway/ticket/rule/tokudai_baggage/)',
        ],
      },
      {
        id: 'train-ticket-check',
        title: '交通卡、特急券和新干线车票',
        keywords: '周游券 JR PASS SmartEX 新干线 特急券 乘车券 电子票 绑定 IC',
        rows: [
          ['普通列车', '确认全程支持 IC 后，用同一张卡完成进出站。余额不足时到精算机或人工窗口处理。'],
          ['特急列车', '普通交通 IC 储值通常只承担可用区域内的基础车费。需要特急券、指定席券时另行购买。'],
          ['新干线', '大多数长距离新干线不能靠普通 IC 储值直接乘坐。已购买电子票并绑定 IC 后，刷卡承担验票功能。'],
          ['JR 周游券', '检查列车种类、区域、有效日期及指定席要求。使用周游券也要办理所需的特大行李席预约。'],
        ],
        sources: [
          '[JR 东日本 Suica 乘车范围](https://www.jreast.co.jp/suica/area/)',
          '[JR 北海道 Kitaca 乘车规则](https://www.jrhokkaido.co.jp/kitaca/05guide.html)',
          SOURCE_JR_WEST_BAGGAGE,
        ],
      },
    ],
  },
  {
    id: 'luggage',
    tab: '寄存行李',
    title: 'Coin Locker 与黑猫宅急便',
    summary: '用实际外尺寸选柜。大站满柜时，及时转到人工寄存或提前寄往下一家酒店。',
    cards: [
      {
        id: 'luggage-calculator',
        title: '我的行李箱放得下吗？',
        lead: '量好包含轮子和把手的三条外边。输入顺序不影响计算，会自动尝试六种摆放方向。',
        keywords: '行李箱 计算器 长宽高 三边和 多少寸 20寸 24寸 26寸 28寸 30寸 Coin Locker 寄存柜 新干线 特大行李 S M L 宅急便',
        tool: 'luggage',
        rows: [
          ['尺寸参考', '下表使用 Multi-E Cube 常规柜体净尺寸。不同车站及厂商的柜口、门框、锁舌和内部空间会有差异。'],
          ['费用参考', '价格区间用于安排零钱和预算。部分市中心、机场、热门大站或预约柜收费更高，另有预约费与按小时计费产品。'],
          ['特殊柜型', '标注预约专用的部分柜型深度为 55 cm。另有宽约 56 cm、高约 86 cm、深约 65 cm 的 LW 宽柜，可输入实际尺寸检查。'],
          ['柜口余量', '最窄处不足 1 cm 时建议先试柜。硬壳凸角、软箱鼓包和外置挂件可能导致无法关门。'],
        ],
        sources: [
          SOURCE_LOCKER,
          '[西铁车站寄存柜收费](https://www.nishitetsu.ne.jp/nss/coin_locker/)',
          '[京王线寄存柜尺寸](https://www.keiochika.co.jp/locker/service/size.html)',
          SOURCE_JR_WEST_BAGGAGE,
          '[黑猫宅急便尺寸上限](https://www.kuronekoyamato.co.jp/ytc/customer/send/search/payment/size/)',
        ],
      },
      {
        id: 'locker-operation',
        title: '从找到空柜到取回行李',
        numbered: true,
        keywords: '投币寄存柜 硬币 找零 IC钥匙 二维码 密码 收据 跨夜 末班车 闸内 闸外',
        rows: [
          ['确认位置', '先看柜子在检票口内还是外。记录车站、出口、楼层、柜区颜色和柜号，拍下周围标志，避免回程在大型车站迷路。'],
          ['检查取件时间', '确认营业时间、跨日计费点和最长寄存期限。车站关闭后可能无法取件，午夜或凌晨跨日可能加收一天费用。'],
          ['装箱锁门', '先试放，确认拉链和轮子完全进入。普通投币柜准备百元硬币，电子柜按屏幕选择柜号和支付方式。'],
          ['保存开柜凭证', '使用 IC 卡作钥匙时保留同一卡片或同一台手机。现金电子柜保管密码小票、二维码或实体钥匙。不要把凭证留在柜里。'],
          ['取回检查', '使用原凭证解锁并按需补费。取出全部物品，检查角落、挂钩和充电设备，再离开柜区。'],
        ],
        sources: [
          SOURCE_LOCKER,
          '[JR 东日本交通卡寄存柜操作](https://www.jreast.co.jp/e/downloads/pdf/jr-east_guide_e.pdf)',
        ],
      },
      {
        id: 'locker-full',
        title: '东京、新宿、京都、大阪满柜时',
        keywords: 'ecbo cloak 人工寄存 行李寄存 空柜 预约 酒店前台 行李服务中心 车站 寄存处 Multi E Cube',
        rows: [
          ['先换柜区', '从最靠近主闸机的柜区移到其他出口、地下通道、相邻商场或邻站。先确认回程能否从同一侧进入。'],
          ['车站人工寄存', '找行李服务柜台、旅游服务中心或商场寄存处，明确收费、停止收件时间和最迟领取时间。'],
          ['ecbo cloak', '有网络时按地点、寄取日期和行李数量预约合作店。查看店铺休息时段、楼梯及大件限制，保存订单号和地址。'],
          ['酒店前台', '入住前或退房后先问能否当日保管。转移酒店时，比较来回取箱的交通时间与直接寄送成本。'],
          ['断网应对', '直接走人工柜台或酒店前台，准备现金。已预约的寄存点应提前保存订单、接待地址、营业时间和取件要求。'],
        ],
        sources: [
          '[ecbo cloak 寄存预约](https://cloak.ecbo.io/)',
          SOURCE_LOCKER,
          SOURCE_YAMATO,
        ],
      },
      {
        id: 'yamato-hotel',
        title: '黑猫宅急便 · 酒店寄到下一家酒店',
        numbered: true,
        keywords: '黑猫 雅玛多 Yamato Takkyubin TA-Q-BIN クロネコ 宅急便 寄行李 运单 前台 着付 元付 预付 酒店 追踪',
        rows: [
          ['先确认下一家酒店', '确认前台能够提前代收、允许的到达日期和保管时长。无人经营的民宿、无前台公寓或自助入住点要另行确认。'],
          ['留出运输时间', '黑猫旅行指南通常建议入住前两天交寄，部分地区提前三天。北海道、冲绳、离岛、暴雪和台风期间应核对具体邮编的到达日。'],
          ['整理随身包', '护照、现金、银行卡、贵重物品、不可替代的票券、处方药、充电宝和至少一晚的换洗用品随身带。'],
          ['填写收件资料', '准备酒店邮编、完整日文地址、电话、酒店名、入住日期、订房人全名和订单号。收件姓名与酒店订单保持一致。'],
          ['选择寄付方式', '通常选择寄件人预付运费，避免酒店拒收货到付款。清楚填写实际内容物，选择可能安全送达的日期并核对目的地。'],
          ['交件与追踪', '在提供服务的酒店前台、黑猫营业所或合作便利店交件。拍下运单和查询编号，保留收据至行李完好取回。'],
          ['到店领取', '出示预订信息及必要的身份证明。若未到，先用运单编号确认物流状态，再联系寄件点、酒店或承运方。'],
        ],
        sources: [
          SOURCE_YAMATO,
          '[黑猫行李箱包装说明](https://www.kuronekoyamato.co.jp/ytc/customer/send/preparations/packing/takkyubin/suitcase/)',
          '[黑猫运单填写](https://www.kuronekoyamato.co.jp/ytc/customer/send/preparations/invoice/)',
          '[黑猫禁寄物品](https://www.kuronekoyamato.co.jp/ytc/customer/send/preparations/inability/index.html)',
        ],
      },
      {
        id: 'yamato-cutoff',
        title: '17:00–18:00 前交件也可能赶不上当天发运',
        urgent: true,
        lead: '便利店全天营业不代表承运车辆全天取件。末班集货时间由门店和线路决定。',
        keywords: '截止时间 17:00 18:00 17点 18点 集货 最终收件 当日发货 次日送达 机场行李 延误',
        rows: [
          ['建议交件时间', '需要当天发运时尽量上午交件。17:00–18:00 属于应特别确认末班集货的傍晚时段，部分门店会更早结束。'],
          ['必须核对', '交钱前确认今天是否还会取件、预计哪天送到，以及能否指定日期。已过末班集货的包裹可能按次日交寄处理。'],
          ['便利店尺寸', '7-Eleven 和 FamilyMart 的普通黑猫宅急便一般限三边和 160 cm 以内、重量 25 kg 以内。超过时直接咨询黑猫营业所。'],
          ['营业所上限', '普通宅急便最大三边和 200 cm、30 kg，通常最长边 170 cm。运输中不能翻转的物品还受更严格的单边限制。'],
          ['机场交件', '机场宅急便按机场、航班日期与寄件地区另设截止日。先确认取件柜台和最晚交寄日，不能套用普通酒店配送时间。'],
          ['天气变坏', '遇暴雪、停船或交通管制时，不把第二天必用物品寄走。先确认承运方是否暂停收件或配送。'],
        ],
        sources: [
          '[7-Eleven 最终集货说明](https://faq.sej.co.jp/article/?knowledge_id=cidqbpsvr0h8m5o3rrf0)',
          SOURCE_SEVEN_DELIVERY,
          SOURCE_FAMILY_DELIVERY,
          '[黑猫尺寸与重量](https://www.kuronekoyamato.co.jp/ytc/customer/send/search/payment/size/)',
          SOURCE_YAMATO,
        ],
      },
    ],
  },
  {
    id: 'essentials',
    tab: '网络退税',
    title: '网络、支付、退税与电源',
    summary: '把通信、现金和离境手续分开准备。即使手机只剩离线功能，也能找到下一步。',
    cards: [
      {
        id: 'esim-setup',
        title: 'eSIM 安装与双卡设置',
        numbered: true,
        keywords: 'eSIM SIM 手机卡 安卓 Android iPhone 流量 漫游 APN 短信 验证码 网络 Wi-Fi 热点',
        rows: [
          ['购买前', '核对手机具体型号、销售地区、运营商锁和添加 eSIM 的能力。部分中国大陆销售的设备有独立的地区与激活条件。'],
          ['确认套餐', '检查开始计时的条件、有效天数、每日高速流量、限速、热点共享、覆盖运营商和是否附带日本语音号码。'],
          ['准备安装', '在稳定 Wi-Fi 环境下载配置。保存订单、客服入口、安装说明和 APN 参数。激活二维码可能只能使用一次，妥善保管。'],
          ['设置双卡', '默认移动数据选日本旅行线路。关闭主卡数据漫游及自动数据切换。需要国内验证码时保留主卡并提前确认运营商国际漫游收费。'],
          ['落地启用', '按套餐说明开启旅行线路及必要的数据漫游。部分漫游型 eSIM 需要开启，部分本地套餐无需开启。'],
          ['离开机场前', '关闭 Wi-Fi，实测地图、网页、订票账户和热点。确认语音线路是否可用，记住纯流量套餐不能保证接通当地紧急电话。'],
        ],
        sources: [
          '[Apple 国际旅行 eSIM 指南](https://support.apple.com/zh-cn/118227)',
          '[Apple 中国大陆 eSIM 说明](https://support.apple.com/zh-cn/123879)',
          '[Google Pixel 双卡设置](https://support.google.com/pixelphone/answer/9449293?hl=zh-Hans)',
          '[IIJ Japan Travel SIM 安装指南](https://tr.iijmio.jp/esimapn/)',
        ],
      },
      {
        id: 'esim-offline',
        title: '落地没网与山区断网',
        keywords: '无网络 没信号 断网 离线地图 eSIM 飞行模式 APN 漫游 WiFi 网络故障 离岛',
        rows: [
          ['先看线路', '确认旅行 eSIM 已启用、有剩余流量、默认数据线路正确。检查套餐是否要求数据漫游和指定 APN。'],
          ['重新注册网络', '切换一次飞行模式，等待重新搜网。必要时重启手机，并按运营商说明选择允许接入的网络。不要随意删除 eSIM。'],
          ['覆盖空白', '山区、隧道、偏远海岸及离岛可能没有稳定信号。出发前保存酒店地址、车次、返程末班时间、船班和当地灾害地图。'],
          ['票据备份', '保存允许离线展示的车票和预约凭证。动态二维码、本人认证或规定使用原应用的票券，应提前确认断网时的受理方式。'],
          ['完全断网', '用预存的日文地址、纸质票、站内线路图和人工窗口继续移动。急救时立即请旁人或工作人员使用可通话设备求助。'],
        ],
        sources: [
          '[IIJ 网络故障与 eSIM 注意事项](https://tr.iijmio.jp/qa/)',
          '[JNTO 网络连接指南](https://www.japan.travel/en/plan/wifi-and-connectivity/)',
          '[日本消防厅紧急通报](https://www.fdma.go.jp/mission/enrichment/kyukyumusen_kinkyutuhou/119.html)',
        ],
      },
      {
        id: 'cash-and-payment',
        title: '现金什么时候一定要留在身上',
        keywords: '日元 现金 零钱 硬币 信用卡 银联 Visa Mastercard PayPay 拉面 朱印 御朱印 幸运小丑 函馆 Lucky Pierrot 地方巴士 无人站',
        rows: [
          ['每天出门', '建议随身留 5,000–10,000 円应急现金，另备千元纸币和百元硬币。偏远地区按下一次可取现地点增加储备。'],
          ['小店与寺社', '小城拉面店的食券机、部分寺庙御朱印、参拜捐献和小型售货亭可能只接受现金或指定本地支付方式。'],
          ['函馆幸运小丑', '部分门店不接受普通银行卡或交通 IC，部分支持 PayPay。境外游客应带日元现金，结账前看门店实际标识。'],
          ['地方巴士', '确认能否用全国交通 IC。现金线路可能需要上车取整理券、下车按显示金额投币，车内换零钱设备不一定接受大额纸币。'],
          ['无人站', '确认是否设售票机、简易 IC 读卡器或车内售票。准备零钱和目的地资料，不能默认所有站都接受手机刷卡。'],
          ['银行卡', '携带两种不同支付渠道，分开存放。遇到境外银行卡汇率选择时查看日元金额、换算汇率及附加费用。'],
        ],
        sources: [
          '[JNTO 日本无现金支付指南](https://www.japan.travel/en/plan/cashless-payments-in-japan/)',
          '[JNTO 铁路及巴士指南](https://www.japan.travel/en/guide/how-to-travel-by-train-and-bus-in-japan/)',
          '[幸运小丑户仓店支付资料](https://tabelog.com/hokkaido/A0105/A010501/1009947/dtlmap/)',
        ],
      },
      {
        id: 'tax-reform',
        title: '2026／2027 日本免税购物新制度',
        urgent: true,
        lead: '按购买日期判断制度。2026 年 11 月 1 日起，符合条件的游客先支付含税价，离境时经海关确认带出，再由商店或退款服务方办理退款。',
        keywords: '退税 免税 Tax Free Refund 2026 2027 护照 消耗品 密封袋 5000 50万 90天 托运 海关 购物',
        rows: [
          ['购物资格', '普通短期访日游客应携带本人护照，在有资质的免税店办理。店铺有权确认入境资格、在留情况和商品是否符合要求。'],
          ['金额门槛', '原则上同一人、同一店、同一天，符合条件的商品税前合计达到 5,000 円。指定联合柜台能否合并计算由该柜台确认。'],
          ['2026-10-31 及以前', '适用原购买时免税制度。旧制消耗品通常要求税前 5,000–500,000 円并特殊封装，在日本境内不要打开免税密封袋或消费。'],
          ['2026-11-01 起', '新制取消一般物品与消耗品的分类、消耗品 50 万円上限及特殊包装要求。食品、饮料、化妆品等仍须完整带出，不能在日本消费后要求退款。'],
          ['一笔交易缺一件', '同一购买记录内如有商品不能向海关出示，可能导致整笔交易无法获得退款。计划在日本使用的商品应分开结账。'],
          ['退款去向', '购买时按店铺指引登记退款方式，保存收据和查询资料。实际退款时间、到账渠道及服务费由店铺或服务方说明。'],
        ],
        sources: [
          SOURCE_TAX,
          SOURCE_CUSTOMS,
          '[日本国税厅退税制度变更](https://www.nta.go.jp/publication/pamph/shohi/menzei/201805/pdf/0025003-110_01.pdf)',
          '[原免税制度说明](https://www.mlit.go.jp/kankocho/tax-free/page01_000113.html)',
        ],
      },
      {
        id: 'tax-deadline',
        title: '离境期限计算与食品税率',
        tool: 'tax-date',
        keywords: '退税日期 90天 期限 购买日 次日起算 消费税 2027年4月 1% 8% 10% 食品 饮料',
        rows: [
          ['90 天期限', '新制按购买日的次日开始计数，最晚在第 90 天离境时完成海关确认。不同购物日期分别计算。'],
          ['食品税率', '国税厅公布，2027 年 4 月 1 日至 2029 年 3 月 31 日，原适用 8% 的合资格食品和饮料销售临时适用 1%。酒类、餐厅堂食不属于该范围。'],
          ['核对小票', '普通标准税率商品与适用食品税率的商品可能在同一张小票上分行计算。退款依据实际消费税额，不能统一按商品含税金额乘 10%。'],
        ],
        sources: [
          '[日本国税厅 90 天计算规则](https://www.nta.go.jp/publication/pamph/shohi/menzei/201805/pdf/0025003-110_01.pdf)',
          SOURCE_FOOD_TAX,
          '[日本财务省相关政省令](https://www.mof.go.jp/tax_policy/tax_reform/outline/fy2027/shouhizei_seirei_syourei/index.html)',
        ],
      },
      {
        id: 'tax-airport',
        title: '机场退税顺序 · 必须先于托运行李',
        numbered: true,
        urgent: true,
        keywords: '机场 海关 托运 退税 离境 Visit Japan Web VJW 成田 羽田 关西 新千岁 福冈 那霸 中部 绿色 红色',
        rows: [
          ['整理商品', '把当次要退税的商品、护照、收据放在方便检查的位置。需要托运的液体也要先保留在手中接受海关确认。'],
          ['抵达离境口岸', '先找免税手续终端、海关检查区。转乘日本国内段航班时，提前向航司确认行李安排，确保最终出境口岸仍能出示全部商品。'],
          ['读取护照', '在终端办理离境确认。部分大型机场允许符合资格的旅客在国际出发大厅指定无线网络范围内使用 Visit Japan Web。'],
          ['看结果', '绿色表示无需进一步检查。红色须到海关检查区出示商品，接受确认后再继续。缺少商品时先向海关人员如实说明。'],
          ['完成后再托运', '确认海关手续完成，随后交托行李、通过安检并离境。已经交给航空公司的行李通常无法为了退税重新取出。'],
          ['追踪退款', '按店铺登记的方式等待退款，保留购物记录直至到账。海关负责确认携带出境，退款问题向店铺或其退款服务方查询。'],
        ],
        sources: [SOURCE_TAX, SOURCE_CUSTOMS],
      },
      {
        id: 'electricity',
        title: '双孔 A 型插座与 100 V 电压',
        keywords: '电压 100V 110V 220V 240V A型 Type A 双孔 两脚 扁插头 转接头 变压器 充电器 吹风机 50Hz 60Hz',
        rows: [
          ['插座', '日本常见 A 型两根平行扁脚插座。三脚或不同外形的插头需要合规转接器，接地设备应保持有效接地。'],
          ['电压', '日本交流供电为 100 V。东日本多数地区 50 Hz，西日本多数地区 60 Hz。检查设备铭牌上的输入电压与频率。'],
          ['手机和电脑', '标有 INPUT 100–240 V、50/60 Hz 的合规充电器通常只需解决插头适配。'],
          ['吹风机与卷发棒', '仅标明 220–240 V 的设备不能假定在日本正常工作。优先使用酒店设备或明确支持 100 V 的产品。'],
          ['用电安全', '普通转接头不改变电压。大功率设备核对额定功率，不串联插线板，不在潮湿浴室使用不适合的电器。'],
        ],
        sources: [
          '[JNTO 日本插头与电力指南](https://www.japan.travel/en/plan/plug-and-electricity/)',
        ],
      },
    ],
  },
  {
    id: 'convenience',
    tab: '便利店',
    title: '便利店的取现、取票、打印和寄件',
    summary: '先认服务商和机器，再看订单要求。三家便利店的取件系统、打印编号和承运方并不通用。',
    cards: [
      {
        id: 'atm',
        title: '7-Eleven、Lawson、FamilyMart 取现',
        keywords: 'ATM 取钱 提现 银联 UnionPay Visa Mastercard Seven Bank Lawson Bank E-net 邮储 ゆうちょ DCC 汇率',
        rows: [
          ['7-Eleven', '找 Seven Bank ATM。核对机器上的银行卡组织标志，选择语言、取款、账户种类和日元金额，按提示输入密码。'],
          ['Lawson', '部分 Lawson Bank ATM 支持海外发行的 Visa、Mastercard、JCB、银联等银行卡。先看机器上的海外卡标识。'],
          ['FamilyMart', '门店可能配置 E-net、邮储银行 ATM 或逐步上线的 Seven Bank 合作机型。按实际机型和银行卡标志确认。'],
          ['汇率选择', '出现 DCC 自国货币结算时，查看换算金额和费用。希望由发卡行进行换汇时选择日元 JPY 结算。'],
          ['费用与限额', 'ATM 和发卡行可能分别收费。信用卡取现可能产生预借现金利息。境外取款权限、限额和维护时段均需留意。'],
          ['操作失败', '检查银行卡是否开通境外取现、密码是否正确。不要连续反复输入密码。尝试另一合作机型，并保留失败凭条。'],
          ['离开前', '取回银行卡、现金和凭条。发现吞卡或扣款未出钞时，记录机号、时间、地点并联系机器运营方和发卡行。'],
        ],
        sources: [
          '[Seven Bank 海外卡取现步骤](https://www.sevenbank.co.jp/intlcard/service2.html)',
          '[Lawson Bank 海外卡支持](https://faq.lawsonbank.jp/faq/show/350?site_domain=default)',
          '[FamilyMart ATM 服务](https://www.family.co.jp/services/application/atm.html)',
        ],
      },
      {
        id: 'ticket-lawson',
        title: 'Lawson Loppi · 演出和美术馆取票',
        numbered: true,
        keywords: 'Loppi 罗森 Lawson 演唱会 演出 美术馆 门票 罗森票务 ローチケ 预约号码 电话号码 二维码',
        rows: [
          ['先看订单', '核对取票连锁店、开放取票时间、付款期限、能否代领及是否要求本人证件。手机电子票有独立流程。'],
          ['找到 Loppi', '按订单要求使用专用二维码，或进入预约票受取菜单，输入预约编号和预订时登记的电话号码。'],
          ['核对内容', '确认公演日期、场馆、票数、姓名和应付费用。还未付款与已经付款的订单均可能需要到收银台正式出票。'],
          ['领取申领单', '机器打印的申领单通常须在 30 分钟内带到收银台。超时后应按订单要求重新操作。'],
          ['检查正式票', '当场确认日期、场次、座位、入场时间和票数。保管正式票及付款收据，申领单不能直接替代入场券。'],
        ],
        sources: [
          '[Lawson Ticket 取票所需信息](https://faq.l-tike.com/--672b34261e73b86f5f001962)',
          '[Loppi 取票流程](https://l-tike.com/oc/lt/visiter/c-id.html)',
        ],
      },
      {
        id: 'ticket-family',
        title: 'FamilyMart 旧 FamiPort 功能与高速巴士',
        keywords: '全家 FamilyMart FamiPort Famiポート 多功能复印机 取票 高速巴士 夜行巴士 演出 门票 预约编号',
        rows: [
          ['找到正确机器', '原 FamiPort 的主要票务与付款功能已迁入多功能复印机。寻找机器主页的票务、预约取票或号码输入入口。'],
          ['演出与展览', '按平台指定流程输入取票编号、第一及第二号码，或使用平台提供的条码。不同售票平台的编号长度和输入顺序可能不同。'],
          ['高速巴士', '对支持便利店取票的已预约订单，按服务商要求输入预约编号和预约时的电话。核对上车站、方向、发车时刻及乘车日期。'],
          ['正式出票', '机器打印申领单后按提示在 30 分钟内到柜台结算、取票。夜行巴士跨午夜时，仔细核对实际登车日期。'],
          ['7-Eleven', '已指定便利店付款或取票的订单按邮件说明出示条码或对应号码。支持店内购买的票种可从多功能复印机申请，再到柜台付款。'],
        ],
        sources: [
          '[FamilyMart 多功能机整合公告](https://www.family.co.jp/company/news_releases/2021/20211201_01.html)',
          '[FamilyMart 高速巴士取票](https://www.family.co.jp/services/ticket/bus.html)',
          '[FamilyMart 取票编号说明](https://www.inq.family.co.jp/familymart/QA_Customer/web/knowledge15632.html)',
          '[7-Eleven 票务服务](https://www.sej.co.jp/services/multicopy/tickets/)',
        ],
      },
      {
        id: 'netprint',
        title: 'Netprint 彩印照片对比图',
        lead: '下图按纸张实际长宽比例绘制，单价按常规网络打印服务计算。特殊纸张、贴纸及授权内容另计。',
        keywords: 'Netprint 网络打印 照片 彩印 打印机 相纸 L 2L A4 巡礼对照图 复印 PDF JPEG Sharp PrintSmash 二维码',
        tool: 'print-chart',
        rows: [
          ['7-Eleven', '用 netprint 或かんたんnetprint 登记照片、PDF 等受支持文件。保存打印预约号或二维码，在店内选择网络打印并确认预览。'],
          ['Lawson 与 FamilyMart', '使用 SHARP Network Print 登记文件，保存用户号码或二维码。到支持该服务的多功能复印机选择网络打印。'],
          ['有效期', '上传后立刻检查文件保管期限。打印编号通常只在对应服务内有效，不能拿 7-Eleven 的编号到另一套系统使用。'],
          ['巡礼对照图', '把有权使用的参考图与实拍照片排成上下两幅，保留地平线和站台边缘。选 2L 看细节，若要并排多组照片则用 A4 彩色。'],
          ['没有移动数据', '提前安装相应门店的本地传输应用，按机型使用直连 Wi-Fi 或支持的存储介质。网络打印的文件登记仍需联网完成。'],
          ['隐私', '护照、证件及订单资料优先选可控的本地打印方式。取走原件、输出纸张和存储介质，完成后退出机器操作。'],
        ],
        sources: [
          '[7-Eleven 网络打印尺寸与价格](https://www.printing.ne.jp/support/lite/pricelist_lite.html)',
          '[SHARP Network Print 价格](https://smj.jp.sharp/bs/networkprint/household.html)',
          '[7-Eleven 手机直连打印](https://www.sej.co.jp/services/multicopy/print.html)',
          '[FamilyMart 打印服务](https://www.family.co.jp/services/print/print.html)',
        ],
      },
      {
        id: 'store-delivery',
        title: '便利店寄收黑猫行李',
        keywords: '7-11 711 全家 罗森 黑猫 Yamato 宅急便 寄件 取件 收件 到店自取 便利店地址 160 25kg 日本邮便',
        rows: [
          ['7-Eleven 与 FamilyMart', '支持门店可受理黑猫普通宅急便。一般上限为三边和 160 cm、25 kg。柜台确认尺寸后填写运单或使用承运方认可的电子运单。'],
          ['Lawson', '纸质运单寄送主要使用日本邮便的ゆうパック。不要直接拿黑猫纸质运单到 Lawson 办理。'],
          ['寄到酒店', '先取得酒店同意，填入酒店完整地址、订房人姓名与入住日期，优先预付运费。确认今天的最后一次集货是否结束。'],
          ['便利店收件', '只有承运方及订单支持的到店领取服务才能使用。通常需要会员账户、到货通知和指定门店，不能直接把任意便利店地址写成收件地址。'],
          ['大箱限制', '7-Eleven 的黑猫指定到店收件通常限三边和 100 cm、10 kg 以内等合资格包裹。大行李箱优先使用酒店或黑猫营业所受取。'],
          ['保留凭据', '保存寄件收据、查询编号、受取通知和本人证件。领取时按通知使用条码、号码或指定取件设备。'],
        ],
        sources: [
          SOURCE_SEVEN_DELIVERY,
          SOURCE_FAMILY_DELIVERY,
          '[Lawson 日本邮便寄件](https://www.lawson.co.jp/sp/service/shipment/yupack/index.html)',
          '[黑猫变更收件地点](https://www.kuronekoyamato.co.jp/ytc/customer/redelivery/change/place/index.html)',
        ],
      },
    ],
  },
  {
    id: 'emergency',
    tab: '紧急求助',
    title: '紧急求助与医疗防灾卡',
    summary: '生命受到威胁时先联系当地救援。拨号按钮调用系统电话，号码和地址可完全离线查看。',
    cards: [
      {
        id: 'emergency-numbers',
        title: '日本紧急号码',
        urgent: true,
        lead: '首先确保自己处于安全位置。需要救护车或消防直接拨 119，遇到犯罪或交通事故拨 110。',
        keywords: '报警 警察 消防 救护车 急救 海上 落水 海难 JNTO 游客热线 中文 求救 SOS 110 119 118 05038162787',
        phones: EMERGENCY_PHONES,
        rows: [
          ['报告地点', '说清所在市町村、车站名称、站台或出口、道路标志、店名和附近地标。列车上同时报告线路、车次、车厢及最近车站。'],
          ['报告情况', '说明发生了什么、受伤人数、意识和呼吸情况、现场危险及可回拨号码。按接线员指示行动。'],
          ['拨号条件', '110、119、118 是日本境内紧急短号，直接拨打，不加国际区号。游客热线提供协助，紧急出动仍先联系对应救援单位。'],
        ],
        sources: [
          SOURCE_JNTO,
          '[日本海上保安厅 118](https://www.kaiho.mlit.go.jp/doc/tel118.html)',
          '[日本消防厅救护车指南](https://www.fdma.go.jp/publication/portal/items/portal001_pamphiet_english.pdf)',
        ],
      },
      {
        id: 'no-voice',
        title: '只有流量卡或紧急电话拨不通',
        urgent: true,
        keywords: '纯流量 eSIM 无语音 没信号 公用电话 红色按钮 110 119 118 拨不通 无法通话',
        rows: [
          ['立即换途径', '不要反复等待数据线路恢复。请附近店员、站员、乘务员或路人用能通话的电话代为报警。'],
          ['绿色公用电话', '拿起听筒，有红色紧急通报按钮时先按红钮，听到拨号音后拨 110、118 或 119。没有红钮的机型拿起听筒后直接拨紧急号码。'],
          ['弱覆盖地区', '人身安全允许时，到有人值守的车站、商店或旅馆寻找固定电话。正在发生海啸威胁时先撤离，到高地后再联络。'],
          ['手机显示无服务', '不能保证无 SIM、纯数据套餐、漫游或断网状态下都可以拨通紧急号码。电话入口只负责调起系统拨号。'],
        ],
        sources: [
          '[NTT 公用电话紧急拨号](https://www.ntt-east.co.jp/ptd/contents/mag_public_kind.html)',
          '[消防厅通信故障应对](https://www.fdma.go.jp/mission/enrichment/kyukyumusen_kinkyutuhou/119.html)',
          '[数据套餐通话能力说明](https://network.mobile.rakuten.co.jp/fee/saikyo-plan/data-type/)',
        ],
      },
      {
        id: 'first-aid',
        title: '有人突然倒下 · 成人急救',
        urgent: true,
        numbered: true,
        keywords: 'AED CPR 心肺复苏 胸外按压 心脏骤停 昏迷 意识 呼吸 心脏病 急救 119',
        rows: [
          ['确认现场安全', '先避开车流、电线、火焰、落石和水域等危险。轻拍双肩并呼叫，检查是否有反应。'],
          ['立即组织求救', '没有反应时请具体一人拨 119，另一人寻找 AED。独自一人可开电话免提，按接线员指示处理。'],
          ['检查正常呼吸', '观察胸腹起伏，不超过 10 秒。没有正常呼吸、仅有濒死喘息或无法判断时，立即开始胸外按压。'],
          ['持续胸外按压', '成人胸部中央，双手重叠、手臂伸直，垂直按压约 5 cm，每分钟 100–120 次。每次让胸廓充分回弹，减少中断。'],
          ['使用 AED', '开机并按语音和图示贴好电极片。分析心律或放电时确保无人接触患者，之后按设备提示立即恢复按压。'],
          ['等待救援接手', '持续至救援人员接手、患者恢复正常呼吸或现场变得危险。已恢复正常呼吸者继续观察并遵从 119 指导。'],
        ],
        sources: [
          '[日本红十字会现场与伤员评估](https://www.jrc.or.jp/study/safety/observe/)',
          '[日本消防厅胸外按压指南](https://www.fdma.go.jp/relocation/kyukyukikaku/oukyu/02jokyu/05shinpai/02_05_04.html)',
          '[日本消防厅基础救命流程](https://www.fdma.go.jp/laws/tutatsu/items/1435f659281c3ff8fcbaf3ad14b16b5ad1e97683.pdf)',
        ],
      },
      {
        id: 'medical',
        title: '就医、保险与医疗资料',
        keywords: '医院 看病 生病 发烧 受伤 药物 处方 过敏 旅行保险 医疗费 急诊 诊断书',
        rows: [
          ['危急情况', '意识异常、呼吸困难、严重胸痛、突然出现的肢体无力或言语障碍、大量出血等情况立即拨 119，不要为了确认保险而延误救治。'],
          ['非紧急就诊', '联系旅行保险救援中心或 JNTO 热线，确认附近能接诊的医院、语言支持、预约要求及费用结算方式。'],
          ['携带资料', '护照、保险单、正在服用的药物及通用名、过敏史、既往疾病、症状出现时间和紧急联系人。'],
          ['费用准备', '境外游客可能需要先行支付医疗费用。保留诊断书、医疗明细、收据和处方，按保险合同办理报销。'],
          ['出发前备份', '将保险救援号码和保单号记录在纸上或手机离线文件中，不要只保存在需要登录的邮箱。'],
        ],
        sources: [
          '[JNTO 旅行保险指南](https://www.japan.travel/en/plan/travel-insurance-in-japan/)',
          '[JNTO 紧急情况与医疗指南](https://www.japan.travel/en/plan/emergencies/)',
          SOURCE_JNTO,
        ],
      },
      {
        id: 'lost-passport',
        title: '护照遗失 · 立即执行的 4 步',
        urgent: true,
        numbered: true,
        keywords: '护照丢失 遗失 被盗 挂失 旅行证 回国 交番 报案 受理号码 中国领事 APP 临时证件',
        rows: [
          ['联系遗失地点', '立即联系最后经过的车站、列车、酒店或商场失物招领。记录遗失时间、地点、车次和座位。银行卡一起丢失时尽快冻结。'],
          ['向警方报失', '到附近警署或交番办理遗失或被盗申报，索取受理号码、受理机关信息并申请可取得的遗失证明。仍有人身危险时先拨 110。'],
          ['联系中国使领馆', '按当前所在地联系对应使领馆，说明回国日期。按受理馆要求通过“中国领事”APP 申请护照或紧急旅行证，准备护照信息页备份、身份证明、照片、报案资料和行程。'],
          ['确认离境安排', '领取有效旅行证件后联系航司确认值机与转机要求，必要时向日本出入境管理机关确认手续。已被宣布作废的原护照即使找回也不能继续使用。'],
        ],
        sources: [
          '[驻大阪总领馆遗失护照指南](https://osaka.china-consulate.gov.cn/chn/lsfw/lsbh/202506/t20250612_11646511.htm)',
          '[驻日本大使馆护照与旅行证须知](https://jp.china-embassy.gov.cn/chn/lsfw_0/zjfw_138408/zhjfw1/202405/t20240507_11300521.htm)',
          '[驻日使馆证件常见问题](https://jp.china-embassy.gov.cn/chn/lsfw_0/zjfw_138408/zhjfw1/202507/t20250729_11679056.htm)',
        ],
      },
      {
        id: 'consular-hotlines',
        title: '中国公民全球领事保护',
        phones: CONSULAR_PHONES,
        keywords: '中国 外交部 全球领保 12308 65612308 使领馆 总领事馆 大使馆 国际电话',
        rows: [
          ['联系顺序', '遇险先联系当地警察、消防或海上救援，安全后联系所在辖区中国使领馆。'],
          ['拨打日本号码', '在日本使用本地号码。在日本境外拨打日本固定电话时使用 +81 并去掉本地号码最前面的 0。'],
          ['办证咨询', '证件咨询通常有工作时间。前往使领馆前核对节假日、受理要求和预约情况，紧急领保电话用于紧急保护与协助。'],
          ['行前安全', '留意中国外交部及驻日使领馆发布的最新赴日安全提醒。携带证件备份、保险资料和能够联系到自己的亲友号码。'],
        ],
        sources: [
          SOURCE_CONSULAR,
          '[中国驻日使领馆辖区划分](https://jp.china-embassy.gov.cn/lsfw_0/lsbjj/202405/t20240507_11300561.htm)',
          '[外交部 12308 热线](https://cs.mfa.gov.cn/zggmcgx/lsbhyxz/12308lbrx/202607/t20260713_11981004.html)',
        ],
      },
      ...MISSION_CARDS,
    ],
  },
  {
    id: 'tsunami',
    tab: '地震海啸',
    title: '地震与海边巡礼避险',
    summary: '海边遇强震，或虽不强却持续很久的摇晃，先护住头部，能够安全移动时立即往高处撤。',
    cards: [
      {
        id: 'five-tsunami-rules',
        title: '黄金高地撤离 5 原则',
        urgent: true,
        lead: '不要等手机收到警报，不要等看见海水后退。近海地震引起的海啸可能比警报更早到达。',
        numbered: true,
        keywords: '强震 海啸 黄金五原则 撤离 高地 警报 大津波 避难 无人站 海边 巡礼 逃生',
        rows: [
          ['强震或长摇，立刻准备撤离', '剧烈摇晃中先保护头颈，避开玻璃、灯具和坠落物。能够安全移动后立即离开海岸。即使没有震感，收到海啸警报或当地撤离指令也立刻行动。'],
          ['往更高处，远离海岸和河口', '遵循海啸避难标志，前往附近安全高地。避开海滩、码头、河道、河堤和沿海低洼道路。海啸会沿河向内陆推进。'],
          ['来不及上山就垂直避难', '优先选择标明可用于海啸避难的坚固建筑或避难塔，走楼梯到规定安全楼层或更高处。不要把任意低层建筑、站台或普通天桥当作安全地点。'],
          ['原则上步行，不折返取物', '不要为了相机、行李箱或车票返回海边。避开拥堵车辆、倒塌围墙、陡坡和落石。行动困难时立即请求协助，并遵从当地针对行动不便者的安排。'],
          ['警报解除前绝不回海边', '海啸可能反复持续数小时甚至更久，第一波未必最大。继续停留在安全地点，等待官方解除警报和注意报，并确认当地允许返回。'],
        ],
        sources: [
          SOURCE_JMA,
          SOURCE_EARTHQUAKE,
          '[日本防灾部门地震与步行撤离指南](https://www.bousai.go.jp/kaigirep/hakusho/r08/honbun/t1_3s_04_03.html)',
          '[日本防灾部门海啸避难要点](https://www.bousai.go.jp/kyoiku/chikubousai/chikubo/chikubo/pdf/01_007.pdf)',
        ],
      },
      {
        id: 'tsunami-warnings',
        title: '警报、注意报与红白方格旗',
        urgent: true,
        keywords: '大津波警報 津波警報 津波注意報 红白旗 海啸旗 津波フラッグ 预警 红色 黄色 紫色',
        rows: [
          ['大海啸警报', '预计最大波高超过 3 米的严重情形。沿岸及河边人员立即撤往尽可能高的安全地点。'],
          ['海啸警报', '预计最大波高超过 1 米至 3 米等危险情形。沿岸和河边立即撤离到高地或指定避难建筑。'],
          ['海啸注意报', '即使预计波高只有 0.2–1 米，水流也可能把人卷走。立即离水、离开海岸，停止海边拍摄和垂钓。'],
          ['红白方格旗', '海滩上的红白方格海啸旗是警报或注意报的视觉信号。看到后立即上岸并远离水边，按现场引导撤离。'],
          ['不要用预报估高度', '公布的预计波高会更新，局部地形可能放大海啸。预报数字不能用来判定某个站台、堤坝或楼层绝对安全。'],
        ],
        sources: [
          SOURCE_JMA,
          '[日本气象厅海啸旗指南](https://www.jma.go.jp/jma/kishou/know/jishin/tsunami_bosai/tsunami_bosai_p2.html)',
        ],
      },
      {
        id: 'coast-asari',
        title: '朝里站 · 北海道小樽',
        keywords: '朝里 朝里駅 Asari 小樽 函馆本线 北海道 海边无人站 道口 朝里川 札幌',
        lead: '列车开走后，先确认站外通向内陆高处的公共通道，再开始拍摄。',
        rows: [
          ['出发前', '保存小樽市防灾地图第 13 区朝里地区，检查海啸淹没范围、朝里川附近低地、避难地点和两条可用步行路线。'],
          ['震后', '离开海岸和河口方向的低地，沿现场开放的避难通道上行。遵守道口警示，绝不钻过栏杆、横穿轨道或进入铁路用地。'],
          ['冬季', '积雪可能遮住台阶和路缘，提前辨认可步行的上坡道路。不要为避开雪堆而走上轨道或沿海堤绕行。'],
          ['求助定位', '记录北海道小樽市朝里、JR 函馆本线朝里站及所在出口。中国领保由驻札幌总领馆负责。'],
        ],
        sources: [
          '[小樽市朝里地区防灾图](https://www.city.otaru.lg.jp/docs/2020101000813/file_contents/13asari.pdf)',
          '[小樽市防灾地图目录](https://www.city.otaru.lg.jp/docs/2020101000813/)',
          '[JR 北海道朝里站安全提醒](https://www.jrhokkaido.co.jp/CM/Info/press/pdf/20250219_KO_inbound.pdf)',
        ],
      },
      {
        id: 'coast-todoroki',
        title: '驫木站（骉木）· 青森五能线',
        keywords: '驫木 骉木 轟木 驫木駅 Todoroki 青森 深浦町 五能线 无人车站 日本海 海边巡礼',
        lead: '这里是无人站。任何时候都应具备在没有站员、没有手机信号时独立离开的能力。',
        rows: [
          ['出发前', '保存深浦町海啸及土砂灾害地图。确认驫木站周边通往内陆高处的正式道路、当地避难标志、下一处有人设施和返程车次。'],
          ['震后', '从正式出口离开临海站区，向标识指向的安全高地撤离。不要沿海岸寻找另一个车站，不要进入铁路隧道。'],
          ['坡面风险', '沿海道路可能同时面临落石和边坡崩塌。优先使用远离危险崖面的开放避难道路，不攀爬松散土坡。'],
          ['求助定位', '记录青森县西津轻郡深浦町、JR 五能线驫木站。中国领保由驻札幌总领馆负责。'],
        ],
        sources: [
          '[深浦町防灾地图及海啸避难计划](https://www.town.fukaura.lg.jp/doc/2023030100029/)',
          '[JR 东日本驫木站信息](https://www.jreast.co.jp/estation/station/info.aspx?StationCD=1058)',
          SOURCE_JMA,
        ],
      },
      {
        id: 'coast-omigawa',
        title: '青海川站 · 新潟柏崎',
        keywords: '青海川 青海川駅 Omigawa 新潟 柏崎 米山 信越本线 无人站 河口 海岸 土砂灾害',
        lead: '站台靠海，附近还有河谷与陡坡。海边、河口和崖脚都要纳入撤离判断。',
        rows: [
          ['出发前', '保存柏崎市海啸防灾地图 D 区米山地区青海川图，核对站区、海水浴场、河口和指定紧急避难地点。'],
          ['震后', '立刻离开站下方海滩和河口低地，按当地海啸避难标志使用通往安全高处的开放道路。不要沿海岸或河道平行移动。'],
          ['避开次生灾害', '不要停在桥下、挡土墙边或松动坡面下。发现道路裂缝、崩塌或落石时，转向预先确认的另一条安全通道。'],
          ['求助定位', '记录新潟县柏崎市青海川、JR 信越本线青海川站。中国领保由驻新潟总领馆负责。'],
        ],
        sources: [
          '[柏崎市青海川海啸防灾图](https://www.city.kashiwazaki.lg.jp/material/files/group/19/d-oumigawa.pdf)',
          '[柏崎市海啸地图目录](https://www.city.kashiwazaki.lg.jp/soshikiichiran/kikikanribu/bosai_genshiryokuka/2/1/5185.html)',
          '[柏崎市青海川站资料](https://www.city.kashiwazaki.lg.jp/kanko_bunka_sports/kanko/miru/shiseki_jinja_bukkaku/3/9875.html)',
        ],
      },
      {
        id: 'coast-shimonada',
        title: '下灘站（下滩）· 爱媛伊予',
        keywords: '下滩 下灘 下灘駅 Shimonada 爱媛 伊予 双海町 予赞线 松山 濑户内海 黄昏 海边巡礼',
        lead: '不要因为站台看起来高于海面，就把它视作已经确认过的海啸避难地点。',
        rows: [
          ['出发前', '保存伊予市双海町串及大久保地区防灾地图，查看海啸淹没范围、坡面危险区域和支持海啸避难的指定设施。'],
          ['震后', '不要继续沿海岸公路拍照或往渔港移动。经开放的正式通道前往更高且远离危险坡面的地点，遵循市政府和现场应急指示。'],
          ['日落后', '提前确认夜间可辨认的路口、照明和返程安排。准备手电与备用电源，不能依靠最后一班电车完成撤离。'],
          ['求助定位', '记录爱媛县伊予市双海町、JR 予赞线下灘站。中国领保由驻大阪总领馆负责。'],
        ],
        sources: [
          '[伊予市双海町防灾图](https://www.city.iyo.lg.jp/bousai/kurashi/map/documents/p46-47.pdf)',
          '[伊予市指定紧急避难地点](https://www.city.iyo.lg.jp/bousai/kurashi/bosai/bosai/hinanjo/documents/siteikinkyuhinannjoichirann.pdf)',
          SOURCE_JMA,
        ],
      },
      {
        id: 'coastal-trains',
        title: '沿海电车、站台与途中停车',
        urgent: true,
        keywords: '江之电 江ノ電 电车 火车 五能线 予赞线 站台 月台 车厢 轨道 乘务员 紧急停车 逃生',
        rows: [
          ['列车行驶中', '握紧扶手或吊环，降低重心，保护头颈，远离可能掉下的箱子。列车可能突然制动。'],
          ['站间紧急停车', '听取车内广播及乘务员指挥。不要自行开门、跳车或进入轨道。确认存在海啸危险时及时向乘务员报告，并立即配合疏散。'],
          ['组织下车时', '按指定方向与设备离车，服从现场铁路人员的疏散安排。不要携带影响撤离的大件行李，注意其他轨道、架空电线和落差。'],
          ['站台上', '远离站台边缘、玻璃、广告牌和倒塌物。强烈晃动减弱后，经开放安全出口离开临海危险区，发现海啸威胁时不要等待下一班列车。'],
          ['恢复乘车', '即便道路开放，铁路仍可能检查线路。等待运营方正式恢复通知，不走上铁轨寻找替代路线。'],
        ],
        sources: [
          SOURCE_EARTHQUAKE,
          '[JR 东日本紧急疏散指南](https://www.jreast.co.jp/saferelief/operationguide/pdf/emergency.pdf)',
          '[JR 东日本防灾业务计划](https://www.jreast.co.jp/company/pdf/bousaigyoumukeikaku.pdf)',
        ],
      },
      {
        id: 'island-ferry',
        title: '离岛与渡轮 · 友之岛、直岛、小豆岛',
        keywords: '离岛 渡轮 码头 港口 停船 船员 救生衣 友之岛 直岛 小豆岛 瀬户内海 瀬戸内海 海难',
        rows: [
          ['登岛前', '保存当天往返船班、停航通知入口、岛上防灾地图和可联系的住宿点。上岸后立即确认港口之外的高地路线。'],
          ['在岛上或岸边', '收到海啸警报或经历强震、长摇时，离开码头、防波堤、低洼海滩和候船区。不要为了赶最后一班船返回港口。'],
          ['缺少高地', '提前辨认当地指定的海啸避难塔或坚固避难建筑。优先前往可及时到达的安全地点，避免进入无出口的海岸岩洞。'],
          ['已经在船上', '服从船长和船员关于集合、救生衣、靠岸或海上避险的指挥。不要擅自跳海、离船或返回车辆甲板取行李。'],
          ['停航滞留', '到安全地点后再询问临时避难、饮水、住宿与恢复船班的安排。发生海上事故或人员落海拨 118。'],
        ],
        sources: [
          SOURCE_JMA,
          '[国土交通省旅客船避难训练](https://www.mlit.go.jp/maritime/content/001731513.pdf)',
          '[日本海上保安厅 118](https://www.kaiho.mlit.go.jp/doc/tel118.html)',
        ],
      },
      {
        id: 'disaster-prep',
        title: '出发前把撤离路线存到手机里',
        keywords: '防灾地图 Hazard Map 逃生路线 离线 准备 地震 台风 暴雪 冬季 夏季 失联 集合点 灾害留言 171',
        phones: [
          {
            name: '灾害留言电话',
            number: '171',
            description: 'NTT 在灾害期间开通时使用。拨通后按语音提示选择 1 录音、2 收听。',
          },
        ],
        rows: [
          ['到站先找高地', '先确认两条通往安全地点的步行路线，记录沿途路口和避难标志。避难设施必须明确能够应对海啸。'],
          ['准备离线资料', '在有网时保存当地政府最新的海啸及土砂灾害图、住宿位置和集合点。手机里的本手册不接收实时警报，也不判断当前所在位置是否安全。'],
          ['冬季', '注意积雪、结冰、路牌被雪遮挡及手机低温掉电。手套、防滑鞋、手电和必须药物放在随身小包。'],
          ['夏季', '台风、暴雨、高潮和高温都可能干扰离岛交通。带水、遮阳用品和便携电源，提前确认停航或取消标准。'],
          ['同行失散', '提前约定安全高地集合点。先各自撤离，不返回危险区找人。到达安全地点后发送位置、人数和身体情况。'],
          ['灾害留言', 'NTT 开通 171 时，按提示输入约定的日本电话号码作为留言标识。固定电话包含市外区号，服务是否可用取决于线路与灾害开通范围。'],
          ['实时信息', '安全后再查看气象厅、当地政府、车站广播或 NHK 信息。离线保存的历史地图不能代替当前的撤离指令。'],
        ],
        sources: [
          '[NTT 灾害留言 171](https://www.ntt-east.co.jp/saigai/voice171s/rec.html)',
          '[日本气象厅中文防灾信息](https://www.data.jma.go.jp/multi/index.html?lang=cn_zs)',
          '[日本国土地理院地图](https://maps.gsi.go.jp/)',
          '[JNTO 旅日安全信息](https://www.japan.travel/en/japan-safe-travel-information/)',
        ],
      },
    ],
  },
];
