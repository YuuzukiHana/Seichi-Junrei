import type { RegionId, Season } from '../types/travel';

export type GourmetDishCategory =
  | 'bbq'
  | 'burger-curry'
  | 'unagi-seafood'
  | 'tofu-washoku'
  | 'street-food'
  | 'ramen-noodle';

export interface GourmetBudget {
  /** 一位成人含税消费下限，单位为日元。 */
  min: number;
  /** 一位成人含税消费上限，单位为日元。 */
  max: number;
  /** 按推荐点单组合计算的单人预算。 */
  estimate: number;
  basis: string;
}

export interface GourmetSeasonalPick {
  signatureDish: string;
  estimate: number;
}

export interface GourmetSource {
  label: string;
  url: string;
}

export type GourmetQueuePoint = readonly [
  time: string,
  description: string,
];

export interface GourmetShopEntry {
  id: string;
  nameZh: string;
  nameJa: string;
  region: RegionId;
  city: string;
  address: string;
  phone: string;
  dishCategory: GourmetDishCategory;
  signatureDish: string;
  howToEatGuide: string[];
  queueStrategy: string;
  queueTimeline: readonly [
    GourmetQueuePoint,
    GourmetQueuePoint,
    GourmetQueuePoint,
  ];
  openingHours: string;
  closedDays: string;
  budgetPerPersonJpy: GourmetBudget;
  paymentNote: string;
  bestSeason: Season | 'both';
  seasonalWarning: string;
  seasonalPick?: Partial<Record<Season, GourmetSeasonalPick>>;
  holidayNotice?: string;
  routeNote: string;
  nearbyPoiIds: string[];
  tabelogSearchUrl: string;
  googleMapsUrl: string;
  sources: GourmetSource[];
}

export const GOURMET_REVIEWED_ON = '2026-12-26';

export const GOURMET_DISH_LABELS: Record<GourmetDishCategory, string> = {
  bbq: '炭火烧肉',
  'burger-curry': '汉堡与咖喱',
  'unagi-seafood': '鳗鱼与海鲜',
  'tofu-washoku': '豆腐与和食',
  'street-food': '街头小吃',
  'ramen-noodle': '拉面与面食',
};

export const GOURMET_DISH_ORDER: GourmetDishCategory[] = [
  'bbq',
  'burger-curry',
  'unagi-seafood',
  'tofu-washoku',
  'street-food',
  'ramen-noodle',
];

type ReferenceLink = `[${string}](https://${string})`;

type GourmetShopDefinition = Omit<
  GourmetShopEntry,
  'googleMapsUrl' | 'tabelogSearchUrl' | 'nearbyPoiIds' | 'sources'
> & {
  search: readonly [area: string, keyword: string];
  references: readonly [ReferenceLink, ...ReferenceLink[]];
  nearbyPoiIds?: string[];
};

function defineShop(definition: GourmetShopDefinition): GourmetShopEntry {
  const {
    search,
    references,
    nearbyPoiIds = [],
    ...entry
  } = definition;

  const [area, keyword] = search;
  const location = `${entry.nameJa} ${entry.address}`;

  return {
    ...entry,
    nearbyPoiIds,
    googleMapsUrl:
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`,
    tabelogSearchUrl:
      `https://tabelog.com/rst/rstsearch/?vs=1&sa=${encodeURIComponent(area)}&sk=${encodeURIComponent(keyword)}`,
    sources: references.map((reference) => {
      const separator = reference.indexOf('](https://');

      return {
        label: reference.slice(1, separator),
        url: reference.slice(separator + 2, -1),
      };
    }),
  };
}

export function getGourmetSeasonalPick(
  shop: GourmetShopEntry,
  season: Season,
): GourmetSeasonalPick {
  return shop.seasonalPick?.[season] ?? {
    signatureDish: shop.signatureDish,
    estimate: shop.budgetPerPersonJpy.estimate,
  };
}

/**
 * 营业时间均采用日本当地时间。
 * 时段条中的建议到店时间属于行程安排，实际发号时刻另在排队说明中标明。
 * 2027 年仅收录核验日之前已经公布的特殊营业安排。
 * 景点关联只接受项目中实际存在的 ID，当前未提供景点记录，故默认留空。
 */
export const GOURMET_GUIDE_LIST: GourmetShopEntry[] = [
  defineShop({
    id: 'gourmet-sapporo-daruma-44',
    nameZh: '成吉思汗达摩 4.4 店',
    nameJa: '成吉思汗 だるま 4・4店',
    region: 'hokkaido',
    city: '札幌',
    address: '北海道札幌市中央区南四条西4丁目 1F',
    phone: '011-551-8844',
    dishCategory: 'bbq',
    signatureDish: '七轮炭火生羊肉与午市限定套餐',
    howToEatGuide: [
      '进店先把大衣、围巾和背包放进带锁储物柜，减少炭火和羊油沾染衣物。排队时确认自己排的是一楼 4.4 店。',
      '午间点「ランチ限定セット」，包含增量羊肉、蔬菜、泡菜、腌菜和米饭。晚间可以先点一份「成吉思汗」。',
      '让洋葱等蔬菜围在凸起烤盘的外圈，把羊肉平铺在中央，让流下来的肉汁给蔬菜添味。',
      '羊肉两面烤熟后蘸秘制酱汁。先尝原味，再在个人碟里加蒜泥或辣椒，最后用烤软的洋葱配白饭。',
    ],
    queueStrategy:
      '4.4 店不接受预约，按现场队列入店。一楼仅有15个吧台席，工作日建议11:10到门口等第一轮，或14:00左右吃迟午饭。晚餐尽量在16:30前抵达。楼上的二階亭和南五条的本店各自排队。',
    queueTimeline: [
      ['11:10', '建议早排'],
      ['11:30', '午市开门'],
      ['14:00', '午后错峰'],
    ],
    openingHours:
      '周日至周三 11:30–23:30，最后点单23:00。周四至周六 11:30–次日02:00，最后点单01:30。午市限定套餐供应至15:30。',
    closedDays: '通常无固定休息日。12月31日至1月2日休业。',
    budgetPerPersonJpy: {
      min: 2200,
      max: 4999,
      estimate: 2200,
      basis:
        '按官网午市限定套餐2,200日元计，大份米饭另加50日元。晚餐加点羊肉和饮料时，常见单人账单约4,000–4,999日元。',
    },
    paymentNote:
      '可用现金及 Visa、Mastercard、JCB、American Express。官网注明不支持电子钱包，建议备好实体卡或日元。',
    bestSeason: 'winter',
    seasonalWarning:
      '冬季排队时先穿好防风外套，进店再收进储物柜。储物柜能减少串味，不能保证衣物完全无味。炭火旁请把生肉夹和餐筷分开用。',
    routeNote:
      '从薄野站出站，往 COCONO SUSUKINO 后侧走。午饭后可接狸小路商店街，晚餐后可沿薄野夜景街区散步。',
    search: ['札幌市', 'だるま 4・4店'],
    references: [
      '[4.4 店官网与午市价格](https://sapporo-jingisukan.info/44ten/)',
      '[食べログ门店与消费记录](https://tabelog.com/hokkaido/A0101/A010103/1024278/)',
      '[储物柜与现场用餐记录](https://tabelog.com/hokkaido/A0101/A010103/1024278/dtlrvwlst/B522820537/)',
    ],
  }),

  defineShop({
    id: 'gourmet-hakodate-lucky-pierrot',
    nameZh: '幸运小丑汉堡 湾区本店',
    nameJa: 'ラッキーピエロ ベイエリア本店',
    region: 'hokkaido',
    city: '函馆',
    address: '北海道函館市末広町23-18',
    phone: '0138-26-2099',
    dishCategory: 'burger-curry',
    signatureDish: '人气第一的中华炸鸡汉堡与招牌薯条',
    howToEatGuide: [
      '直接点「ダントツ人気No.1セット」，一次吃到中华炸鸡汉堡、ラキポテ和冰乌龙茶。',
      '汉堡里夹着三块裹了甜辣酱的炸鸡和生菜。保留纸袋托住底部，从侧面轻压后咬下去，酱汁就不容易流出来。',
      '薯条上的酱料趁热拌开。想留空间继续逛街，也可以只点「チャイニーズチキンバーガー」。',
      '看看店里的旋转木马和秋千座，复古游乐园装饰是这家创始店的特色。人多时先让等位的客人入座。',
    ],
    queueStrategy:
      '官网说明普通顾客不接受座位预约，电话可提前询问外带订单。湾区本店仅32席，现场先点餐再等制作。建议10:00开门时抵达，或避开午餐和函馆山下山人流，安排在15:00左右。',
    queueTimeline: [
      ['10:00', '开店即点'],
      ['12:00', '午餐高峰'],
      ['15:00', '下午错峰'],
    ],
    openingHours: '10:00–21:00。餐点最后点单20:30，软饮20:45。',
    closedDays: '通常全年营业，特殊日程以各店公告为准。',
    budgetPerPersonJpy: {
      min: 528,
      max: 1144,
      estimate: 1144,
      basis:
        '按堂食中华炸鸡汉堡单品528日元、人气No.1套餐1,144日元计。外带税额可能不同。',
    },
    paymentNote:
      '优先准备现金。湾区本店可用PayPay等部分扫码支付，食べログ列明不支持信用卡及交通电子钱包。',
    bestSeason: 'both',
    seasonalWarning:
      '夏季红砖仓库周边团客较多，等餐时间可能长于排队时间。冬季看完夜景再来，务必留意餐点20:30截止。',
    routeNote:
      '市电末広町站步行约4分钟，靠近金森红砖仓库。店名请认准ベイエリア本店，附近另有マリーナ末広店。',
    search: ['函館市', 'ラッキーピエロ ベイエリア本店'],
    references: [
      '[湾区本店官方介绍](https://luckypierrot.jp/shop/bayarea/)',
      '[官网座位与团体预约规定](https://luckypierrot.jp/largeorder/)',
      '[食べログ支付资料](https://tabelog.com/hokkaido/A0105/A010501/1000019/)',
      '[No.1套餐堂食账单](https://tabelog.com/hokkaido/A0105/A010501/1000019/dtlrvwlst/B534760739/)',
      '[汉堡单品价格](https://hanako.tokyo/food/513407/)',
    ],
  }),

  defineShop({
    id: 'gourmet-sapporo-garaku',
    nameZh: '汤咖喱 GARAKU 札幌本店',
    nameJa: 'スープカレーGARAKU 札幌本店',
    region: 'hokkaido',
    city: '札幌',
    address: '北海道札幌市中央区南3条東2丁目6-1 プレサント南3東2 B1F',
    phone: '011-252-9843',
    dishCategory: 'burger-curry',
    signatureDish: '和风高汤炖鸡腿与北海道风味蔬菜汤咖喱',
    howToEatGuide: [
      '第一次来可以点「やわらかチキンレッグと野菜」，整只带骨鸡腿配马铃薯、胡萝卜、西兰花、莲藕和鹌鹑蛋。',
      '选好辣度和米饭分量。M份为150克，米饭采用北海道七星米混合谷物，想多吃一点可选加价的L份。',
      '先喝一小口汤，感受和风高汤和香料的层次，再用勺子盛半口饭，浸入汤中一起吃。',
      '用勺叉把鸡肉从骨头上分开，穿插着吃蔬菜。若想换口味，可以点限量炙烧角煮。',
    ],
    queueStrategy:
      '本店已迁至南三条东的地下新址。旧店发号机和LINE整理券流程已经停止，新址不接受预约，按门口现场队列等位。建议11:00左右确认入口标识后排队，晚餐16:30左右到场。汤底售罄会提前结束。',
    queueTimeline: [
      ['11:00', '建议到店'],
      ['11:30', '午市开门'],
      ['16:30', '等晚市首轮'],
    ],
    openingHours:
      '午市11:30–15:30，最后点单15:00。晚市17:00–21:00，最后点单20:30。汤底售完即止。',
    closedDays: '不定休，临时营业安排以札幌本店公告为准。',
    budgetPerPersonJpy: {
      min: 1390,
      max: 1640,
      estimate: 1480,
      basis:
        '15种蔬菜汤咖喱1,390日元，鸡腿蔬菜汤咖喱1,480日元，炙烧角煮1,640日元。另加配料另计。',
    },
    paymentNote:
      '可用现金、Visa、Mastercard、JCB、American Express、Diners及PayPay。交通电子钱包不可用。',
    bestSeason: 'winter',
    seasonalWarning:
      '冬季可能需要在室外排队，穿防滑鞋并留意地下入口台阶。夏季怕辣可以先选温和辣度，额外辣度的价格以点餐单为准。',
    routeNote:
      '从大通站步行约5分钟，靠近二条市场。导航应显示南3条東2丁目，避免前往南2条西2丁目的旧址。',
    search: ['札幌市', 'スープカレーGARAKU 札幌本店'],
    references: [
      '[官网新址与营业时间](https://www.s-garaku.com/shoplist.php)',
      '[官方菜单与价格](https://s-garaku.com/menu.php)',
      '[新址预约及支付资料](https://tabelog.com/hokkaido/A0101/A010102/1082918/)',
      '[迁址后的排队规则](https://www.hokkaido-gatewaytours.com/garaku-sapporo-numbered-ticket/)',
      '[新店现场等位记录](https://tabelog.com/hokkaido/A0101/A010102/1082918/dtlrvwlst/B516614077/)',
    ],
  }),

  defineShop({
    id: 'gourmet-hakodate-kikuyo',
    nameZh: '菊代食堂 函馆朝市本店',
    nameJa: 'きくよ食堂 本店',
    region: 'hokkaido',
    city: '函馆',
    address: '北海道函館市若松町11-15',
    phone: '0138-22-3732',
    dishCategory: 'unagi-seafood',
    signatureDish: '元祖函馆巴丼 · 海胆、鲑鱼籽、扇贝三色盖饭',
    howToEatGuide: [
      '直接点「元祖函館巴丼」，一次尝到盐水海胆、酱渍鲑鱼籽和扇贝。米饭用道南大米炭火炊制。',
      '先从扇贝开始，感受贝肉的清甜，再吃一口海胆。店里的海胆已配自制山葵酱油，先尝后决定是否加酱。',
      '鲑鱼籽本身已有咸味，和白饭分几口一起吃。避免一开始就把三种海鲜全部拌散。',
      '如果当天海胆供应紧张，可以改点「紅鮭親子丼」，由红鲑鱼和鲑鱼籽组成。',
    ],
    queueStrategy:
      '朝市本店不接受座位预约。建议05:50到门前，06:00开门吃第一轮。住在函馆站附近可先吃盖饭再回酒店整理行李。早餐团客集中时段可改在09:30后到店，但海胆等食材可能提前售完。',
    queueTimeline: [
      ['05:50', '建议抵达'],
      ['06:00', '第一轮早餐'],
      ['09:30', '早餐后错峰'],
    ],
    openingHours:
      '5月至11月 06:00–14:00，最后点单13:40。12月至次年4月 06:00–13:30，最后点单13:10。',
    closedDays: '1月1日休业，其他日期通常营业。',
    budgetPerPersonJpy: {
      min: 3058,
      max: 3718,
      estimate: 3278,
      basis:
        '官网含税价格为红鲑亲子丼3,058日元、元祖函馆巴丼3,278日元、鲑鱼籽丼3,718日元。',
    },
    paymentNote:
      '可用现金、Visa、Mastercard、JCB、American Express、Diners和交通IC卡。建议不要依赖扫码支付。',
    bestSeason: 'summer',
    seasonalWarning:
      '夏季适合清晨逛朝市。盐水海胆全年有供应安排，产地与品种会随季节变化。冬季午市提前半小时结束。生食海鲜请按个人饮食条件选择。',
    routeNote:
      'JR函馆站西口步行约2分钟。若松町11-15为本店，10-11为支店。吃完可沿朝市仲通继续逛海产摊位。',
    search: ['函館市', 'きくよ食堂 本店'],
    references: [
      '[官网朝市本店营业资料](https://hakodate-kikuyo.com/locations.html)',
      '[官网巴丼含税菜单](https://hakodate-kikuyo.com/)',
      '[函馆官方观光资料](https://www.hakobura.jp/spots/137)',
      '[食べログ支付资料](https://tabelog.com/hokkaido/A0105/A010501/1000258/)',
    ],
  }),

  defineShop({
    id: 'gourmet-otaru-masazushi',
    nameZh: '小樽政寿司 本店',
    nameJa: 'おたる政寿司 本店',
    region: 'hokkaido',
    city: '小樽',
    address: '北海道小樽市花園1丁目1番1号',
    phone: '0134-64-1101',
    dishCategory: 'unagi-seafood',
    signatureDish: '小樽港鲜鱼握寿司 · 政寿司「匠」十二贯',
    howToEatGuide: [
      '想一次吃到北海道代表鱼贝，点「政寿司 匠」。十二贯的组合通常包含牡丹虾、当季白身鱼、扇贝、北寄贝、海胆和鲑鱼籽。',
      '按师傅出餐顺序享用。白身鱼和贝类先尝原味，遇到已经刷好酱汁的寿司就直接入口。',
      '如果需要补酱油，把鱼料的一侧轻触酱油，避免米饭吸入太多酱汁。军舰寿司可以用姜片点上少量酱油。',
      '吃到一半用腌姜清口。想了解当天港口来货，可以问「今日の小樽産はどれですか」。',
    ],
    queueStrategy:
      '可通过官网TableCheck预约。常规预约时刻为11:00、11:30、13:00、17:00和19:00，其中11:30仅吧台。未预约按当天顺序登记，客满可能提前停止接待。单人建议优先查看吧台席，最迟于预约前10分钟抵达。',
    queueTimeline: [
      ['10:40', '无预约早到'],
      ['11:00', '午市首轮'],
      ['13:00', '第二时段'],
    ],
    openingHours:
      '午市11:00–15:00，最后点单14:30。晚市17:00–21:00，最后点单20:30。',
    closedDays: '通常每周三及1月1日休业，节日和特别活动期间可能调休。',
    budgetPerPersonJpy: {
      min: 4180,
      max: 6820,
      estimate: 6820,
      basis:
        '握寿司「茜」「萩」均为4,180日元，「匠」为6,820日元。按十二贯「匠」计，主厨会席另计。',
    },
    paymentNote:
      '现金及Visa、Mastercard、JCB、American Express、Diners可用。电子钱包不可用，订位时留意所选套餐的取消规定。',
    bestSeason: 'summer',
    seasonalWarning:
      '自营鲜鱼采购渠道连接小樽港市场及渔民，实际鱼料随渔获变化。夏季可问近海海胆，冬季风雪可能影响到货与列车时间。',
    holidayNotice:
      '2026年12月29日、30日仅营业11:00–15:00。12月31日仅交付预订寿司，2027年1月1日休业，1月2日起恢复午晚市。',
    routeNote:
      '位于寿司屋通。可从小樽站步行至店，餐后顺坡走向堺町通与小樽运河。预约时核对本店和ぜん庵的分店名称。',
    search: ['小樽市', 'おたる政寿司 本店'],
    references: [
      '[本店官网与含税菜单](https://masazushi.co.jp/shop-honten/)',
      '[TableCheck预约与入店规则](https://www.tablecheck.com/ja/shops/masazushi-honten/reserve)',
      '[食べログ支付资料](https://tabelog.com/hokkaido/A0106/A010601/1000209/)',
      '[小樽观光协会跨年营业表](https://otaru.gr.jp/wp-content/uploads/2026/12/028effba68e4cd19789924751550341e-2.pdf)',
    ],
  }),

  defineShop({
    id: 'gourmet-asakusa-imahan',
    nameZh: '浅草今半 国际通本店',
    nameJa: '浅草今半 国際通り本店',
    region: 'kanto',
    city: '东京·浅草',
    address: '東京都台東区西浅草3-1-12',
    phone: '03-3841-1114',
    dishCategory: 'tofu-washoku',
    signatureDish: '明治二十八年创办的黑毛和牛寿喜烧昼膳',
    howToEatGuide: [
      '想完整体验浅草风寿喜烧，点「すき焼 昼膳」。预算有限时可选每天限定20份的「明治すきやき丼」。',
      '等店员把牛肉与秘制割下酱汁放入浅锅。第一片牛肉先尝酱汁与脂香，再决定蛋液的用量。',
      '把蛋液打匀，夹出煮好的牛肉轻蘸蛋液。不能吃生蛋时，可以询问能否不配生蛋。',
      '让葱段、豆腐和蔬菜吸收肉汁，最后配白饭和赤味噌汤。百年牛丼也是适合紧凑午间行程的选择。',
    ],
    queueStrategy:
      '午市优惠菜单不接受预约，建议工作日11:00左右到场，尤其想吃每日限定盖饭时应争取首轮。普通正餐可电话预约，最晚预约开始时间为19:00。午市可能因满座提前停止接待。',
    queueTimeline: [
      ['11:00', '建议排队'],
      ['11:30', '午市开门'],
      ['14:30', '暂停迎客'],
    ],
    openingHours:
      '11:30–21:30，最后点单20:30。午市菜单11:30–14:30。14:30–16:00暂停迎客，普通正餐建议19:00前入店。',
    closedDays: '通常全年营业，临时休业另行公告。',
    budgetPerPersonJpy: {
      min: 2200,
      max: 5390,
      estimate: 5390,
      basis:
        '百年牛丼2,200日元，明治寿喜烧丼3,300日元，寿喜烧昼膳5,390日元。按昼膳不加饮料计算。单人消费达到5,500日元另收10%服务费。',
    },
    paymentNote:
      '接受现金、主流信用卡、银联卡及部分扫码支付。普通正餐菜单另收每人440日元牛肉佃煮前菜费，消费满5,500日元还需计入服务费。',
    bestSeason: 'winter',
    seasonalWarning:
      '冬天适合围锅吃寿喜烧，浅草新年参拜期间人流很大。午市限定菜单暂停时，不能按昼膳价格安排正餐预算。',
    holidayNotice:
      '2026年12月24日至2027年1月5日暂停午市限定菜单，1月6日全天休业，1月7日恢复。12月29日至1月3日营业11:30–20:30，最晚入店18:30，最后点单19:30。',
    routeNote:
      '位于浅草国际通，适合上午先逛浅草寺西侧，再到店候位。餐后可沿合羽桥道具街步行，继续浅草街区巡礼。',
    search: ['浅草', '浅草今半 国際通り本店'],
    references: [
      '[本店官网、菜单与服务费](https://www.asakusaimahan.co.jp/kokusai)',
      '[2026至2027跨年公告](https://www.asakusaimahan.co.jp/archives/7186)',
      '[今半创办沿革](https://www.asakusaimahan.co.jp/company/)',
    ],
  }),

  defineShop({
    id: 'gourmet-shibuya-midori',
    nameZh: '梅丘寿司美登利 涩谷店',
    nameJa: '梅丘寿司の美登利総本店 渋谷店',
    region: 'kanto',
    city: '东京·涩谷',
    address: '東京都渋谷区道玄坂1-12-3 渋谷マークシティイースト4F',
    phone: '03-5458-0002',
    dishCategory: 'unagi-seafood',
    signatureDish: '特上握寿司与整条穴子寿司',
    howToEatGuide: [
      '第一次到店可以选「特上にぎり」，一份包含多种握寿司，并配茶碗蒸、汤和甜点。',
      '若偏爱海胆、蟹肉和中腹金枪鱼，可升级到「超特選にぎり」。想吃整条穴子时先核对当日套餐内容。',
      '白身鱼、贝类和金枪鱼交替品尝。穴子表面的甜酱已经足够入味，可以留到最后。',
      '额外单点时，用「一貫」表示一贯。套餐之外的寿司按单点金额另计。',
    ],
    queueStrategy:
      '门口发号机每天10:00开始当日登记。周一至周五10:00–19:30还可在店铺半径约1公里内，用LINE添加涩谷店，进入「webから順番待ち」，填写人数和座位偏好，点击「発券する」。显示整理券号码后才算成功。周末优先使用现场机器，也可提前查看TableCheck席位。',
    queueTimeline: [
      ['10:00', '现场开发号'],
      ['11:00', '正式开餐'],
      ['15:00', '午后错峰'],
    ],
    openingHours:
      '11:00–21:00，最后点单20:30。2026年10月1日起中午连续营业。拥挤时可能提前结束发号。',
    closedDays: '1月1日休业，商场特殊安排另计。',
    budgetPerPersonJpy: {
      min: 2200,
      max: 4180,
      estimate: 3135,
      basis:
        '上握寿司2,200日元，特上握寿司3,135日元，超特选握寿司4,180日元。按特上套餐估算。',
    },
    paymentNote:
      '现金、主要信用卡、银联、交通IC、QUICPay及iD可用。LINE取号和TableCheck正式预约属于两种不同的入店方式，避免重复占位。',
    bestSeason: 'both',
    seasonalWarning:
      '周末、黄金周和跨年期间容易提前停发整理券。手机取号需要位置权限，网络或定位异常时直接到四楼使用发号机。',
    holidayNotice:
      '2026年12月31日营业11:00–19:00，最后点单18:30。2027年1月1日休业，1月2日恢复11:00–21:00。12月28日至1月5日午市优惠菜单有调整。',
    routeNote:
      '从涩谷站进入Mark City东馆四楼。取号后可在商场内活动，留意号码进度，接近叫号时回入口等候。',
    search: ['渋谷', '梅丘寿司の美登利総本店 渋谷店'],
    references: [
      '[涩谷店官网与LINE发号入口](https://www.sushinomidori.co.jp/shops/shibuya/)',
      '[官方握寿司菜单](https://www.sushinomidori.co.jp/grand-menu/)',
      '[TableCheck订位](https://www.tablecheck.com/ja/shops/sushinomidori-shibuya/reserve)',
      '[2026至2027年末营业表](https://www.sushinomidori.co.jp/wp-content/uploads/2026/12/2026_2027_nenmatsunenshi_3.pdf)',
    ],
  }),

  defineShop({
    id: 'gourmet-enoshima-tobiccho',
    nameZh: '吻仔鱼专门店 Tobiccho 江之岛本店',
    nameJa: 'しらす問屋 とびっちょ 江の島本店',
    region: 'kanto',
    city: '藤泽·江之岛',
    address: '神奈川県藤沢市江の島1-6-7',
    phone: '0466-23-0041',
    dishCategory: 'unagi-seafood',
    signatureDish: '湘南生吻仔鱼盖饭与生熟双拼丼',
    howToEatGuide: [
      '先确认门口当天的生吻仔鱼供应信息，或问「今日は生しらすがありますか」。有新鲜渔获时可选生しらす丼。',
      '想比较两种口感，点「生しらす釜揚げしらす丼」。先尝透明细嫩的生吻仔鱼，再吃盐水煮熟的釜扬吻仔鱼。',
      '釜扬版可以先拌开蛋黄，再分次加入店家调制的柑橘醋。保留一部分原味米饭，中途用海苔味噌汤清口。',
      '禁渔期直接点「釜揚げしらす丼」。喜欢金枪鱼也可以选釜扬吻仔鱼配ネギトロ的组合。',
    ],
    queueStrategy:
      '可在本店门口取号。EPARK免费注册后可查看等待状况、当日线上排队及次日以后的优先顺番预约。本店电话优先预约每30分钟限一组、最多4人，EPARK未来时段每60分钟限一组、最多4人。优先登记仍需等候空席，周末建议10:00前先查看现场发号情况。',
    queueTimeline: [
      ['09:40', '周末建议到岛'],
      ['10:00', '确认发号'],
      ['11:00', '第一轮入店'],
    ],
    openingHours:
      '11:00–21:00。工作日最后点单20:00，周末及日本法定假日20:30。',
    closedDays: '通常无固定休息日，台风、风浪或恶劣天气可能临时休业。',
    budgetPerPersonJpy: {
      min: 1320,
      max: 1650,
      estimate: 1380,
      basis:
        '釜扬吻仔鱼丼1,320日元，生吻仔鱼丼1,380日元，生熟双拼1,650日元。冬季清单按釜扬版1,320日元计算。',
    },
    paymentNote:
      '准备日元现金。食べログ与Hot Pepper的本店资料均列明不支持信用卡，扫码支付不要作为唯一付款方式。',
    bestSeason: 'summer',
    seasonalPick: {
      winter: {
        signatureDish: '釜扬熟吻仔鱼盖饭 · 禁渔期首选',
        estimate: 1320,
      },
      summer: {
        signatureDish: '当日鲜捕生吻仔鱼盖饭',
        estimate: 1380,
      },
    },
    seasonalWarning:
      '神奈川县法定禁渔期为每年1月1日至3月10日。禁渔期内没有当地鲜捕生吻仔鱼，吻仔鱼盖饭请选择釜扬熟食版。3月11日解禁后也要看当天渔获，风浪大、停航或歉收时仍可能停供生食。12月尚未进入法定禁渔期。',
    routeNote:
      '适合接镰仓高校前、江之电沿线和江之岛神社巡礼。过弁天桥后先去本店登记，再按号码进度安排岛内步行。',
    search: ['江ノ島', 'とびっちょ 本店'],
    references: [
      '[江之岛本店菜单与营业时间](https://tobiccho.com/shops/tobiccho)',
      '[官网EPARK及电话预约规则](https://tobiccho.com/reservation)',
      '[店方当日渔获与禁渔说明](https://tobiccho.com/)',
      '[神奈川县官方禁渔日期](https://www.pref.kanagawa.jp/docs/mx7/cnt/f430693/zukan-shirasu.html)',
      '[本店支付资料](https://tabelog.com/kanagawa/A1404/A140403/14000795/)',
    ],
  }),

  defineShop({
    id: 'gourmet-nagoya-houraiken',
    nameZh: '热田蓬莱轩 本店·阵屋',
    nameJa: 'あつた蓬莱軒 本店（蓬莱陣屋）',
    region: 'chubu',
    city: '名古屋',
    address: '愛知県名古屋市熱田区神戸町503',
    phone: '052-671-8686',
    dishCategory: 'unagi-seafood',
    signatureDish: '明治六年老铺 · 名古屋鳗鱼饭三吃',
    howToEatGuide: [
      '第一份 · 原味。用饭勺在木桶中划十字，将鳗鱼饭均分为四份。盛出第一份直接吃，品尝备长炭烤鳗的焦香、秘制酱汁和米饭。',
      '第二份 · 药味。另盛四分之一，加入葱花、山葵和海苔。先放一点山葵，感受辛香如何衬出鳗鱼脂香。',
      '第三份 · 高汤茶泡饭。盛出第三份，添上喜欢的药味，再沿碗边倒入随餐高汤。趁鳗鱼外皮仍带焦香时用勺子享用。',
      '第四份 · 自选。最后四分之一回到最喜欢的吃法。喜欢酥脆焦皮就保留原味，喜欢清爽口感就再添一轮高汤。',
    ],
    queueStrategy:
      '本店普通鳗鱼饭不接受提前订席。官网明确说明不发纸质整理券，由门口工作人员登记姓名和人数，等候较长时告知预计时间。建议平日10:45、周末10:00左右先到门口确认，当天登记开始时间随客流调整。确认允许离开后再去热田神宫，并提前返回。会席料理需至少提前3天电话预约。',
    queueTimeline: [
      ['10:00', '周末建议到店'],
      ['10:45', '平日建议到店'],
      ['11:30', '午市开门'],
    ],
    openingHours:
      '午市11:30开始，最后点单14:00。晚市16:30开始，最后点单20:30。高峰日可能因鳗鱼售罄提前结束登记。',
    closedDays:
      '每周三及每月第二、第四个周四休业。遇日本法定假日可能营业并另行补休。',
    budgetPerPersonJpy: {
      min: 4950,
      max: 6600,
      estimate: 4950,
      basis:
        '普通「ひつまぶし」4,950日元，一半份「一半ひつまぶし」6,600日元。普通款含药味、高汤、吸物和腌菜。会席另收10%服务费。',
    },
    paymentNote:
      '可使用现金及Visa、UC、DC、UFJ、JCB、American Express等信用卡。普通鳗鱼饭按菜单含税价格计算。',
    bestSeason: 'both',
    seasonalWarning:
      '夏季土用丑日和连休期间，务必为长时间等候预留空间。冬季新年参拜也会带来大量客流。神宫店公布的固定登记参考时间不能直接套用到阵屋本店。',
    holidayNotice:
      '按2026至2027年末年始营业安排，本店12月30日至1月1日及1月6日休业，1月2日至5日为特别营业，11:00开始、19:00最后点单。',
    routeNote:
      '名城线热田神宫传马町站步行约7分钟。建议先在阵屋本店登记，再按预计回店时间安排热田神宫参拜。',
    search: ['名古屋市', 'あつた蓬莱軒 本店'],
    references: [
      '[本店官方地址与定休日](https://www.houraiken.com/honten/access.html)',
      '[官方鳗鱼饭含税菜单](https://www.houraiken.com/honten/index.html)',
      '[官网登记及预约问答](https://www.houraiken.com/contact.html)',
      '[明治六年创办沿革](https://www.houraiken.com/history.html)',
      '[跨年营业时间核对表](https://blog.pc-k.co.jp/nagoya/atsuta-houraiken-stores/)',
    ],
  }),

  defineShop({
    id: 'gourmet-takayama-ajikura',
    nameZh: '味藏天国 飞驒牛烧肉',
    nameJa: '焼肉ハウス 味蔵天国',
    region: 'chubu',
    city: '飞驒高山',
    address: '岐阜県高山市花里4-308',
    phone: '0577-37-1129',
    dishCategory: 'bbq',
    signatureDish: 'JA飞驒直辖烧肉 · 飞驒牛三种部位品比',
    howToEatGuide: [
      '一人用餐可以直接点「飛騨牛３種味比べ」，包含牛肋肉、赤身和厚切牛肉块。工作日午间可选配饭、味噌汤和甜点的定食。',
      '偏爱A5等级的雪花牛肉时，先问「今日のA5の部位はどれですか」，确认当天供应的部位和价格。',
      '先烤油脂较少的赤身，再烤牛肋肉。厚切肉块需要更长时间，夹取生肉与熟肉的用具分开。',
      '先用盐尝肉香，再蘸酱汁配米饭。想尝飞驒牛饭和烧肉两种做法，可以选择平日限定的味蔵まぶし御膳。',
    ],
    queueStrategy:
      '普通散客按入口右侧受付机发出的号码依次入店，午晚市均在开门前30分钟开始发券，即10:30和16:30。建议比发券时间早15至20分钟到达。晚餐可能在开门前就排满，优先争取工作日午市。多人宴会另有预约计划。',
    queueTimeline: [
      ['10:10', '建议先排队'],
      ['10:30', '午市发券'],
      ['16:30', '晚市发券'],
    ],
    openingHours:
      '午市11:00–14:30，最后点单14:00。晚市17:00–21:30，最后点单21:00。',
    closedDays: '每周二及每月第二、第四个周三休业，节日可能调整。',
    budgetPerPersonJpy: {
      min: 2940,
      max: 5290,
      estimate: 4220,
      basis:
        '工作日赤身定食2,940日元，三种部位单人拼盘3,520日元，三种部位定食4,220日元，三种部位配牛肉饭套餐5,290日元。',
    },
    paymentNote:
      '现金、信用卡及部分电子钱包可用。食べログ列明不支持扫码支付。A5部位和特选单品应按当日菜单核价。',
    bestSeason: 'winter',
    seasonalWarning:
      '飞驒高山冬季积雪较深，候号和走回车站都要多留时间。平日限定套餐在周末、节庆期间可能无法点选。',
    holidayNotice:
      '2026年12月26日至2027年1月4日执行现场顺序接待。12月29日特别营业，12月31日至1月2日及1月6日临时休业。',
    routeNote:
      'JR高山站南侧步行可达。建议先取午餐号，餐后沿宫川朝市或三町传统街区散步，避免把赶巴士时间压得过紧。',
    search: ['高山市', '味蔵天国'],
    references: [
      '[JA飞驒门店官网](https://www.ajikura.jp/store_introduction)',
      '[官方含税烧肉与午餐菜单](https://www.ajikura.jp/menu)',
      '[高山官方观光网站发券实访](https://www.hidatakayama.or.jp/blog/detail_74.html)',
      '[官方跨年营业公告](https://www.ajikura.jp/news/870)',
      '[食べログ支付资料](https://tabelog.com/gifu/A2104/A210401/21021146/)',
    ],
  }),

  defineShop({
    id: 'gourmet-kanazawa-morimori',
    nameZh: '森森寿司 近江町店',
    nameJa: 'もりもり寿し 近江町店',
    region: 'chubu',
    city: '金泽',
    address: '石川県金沢市青草町88 近江町いちば館1F',
    phone: '076-262-7477',
    dishCategory: 'unagi-seafood',
    signatureDish: '北陆五贯盛 · 喉黑鱼、白虾与冬季寒鰤',
    howToEatGuide: [
      '想尝北陆特色，可以先点「北陸五点盛り」。常见组合包含白虾、ガスエビ、梅贝、萤乌贼黑作和喉黑鱼。',
      '白虾与贝类先吃，接着品尝油脂丰富的喉黑鱼。可以问「のどぐろの炙りはありますか」，确认当天有没有炙烧款。',
      '冬季查看黑板上的「寒ぶり」，有货时再追加。鱼料的产地、规格和当天价格请向师傅确认。',
      '若还有胃口，可以追加北陆虾三贯，或点由牡丹虾、海胆和大腹金枪鱼组成的「もりもり三点盛り」。',
    ],
    queueStrategy:
      '不接受预约。到近江町いちば館一楼找门口受付机，输入人数、选择可接受的席位并取号码。现场有07:30前后开始登记的记录，机器实际开放时间会变动。建议07:30抵达查看，保留纸券并在附近听叫号，不能依赖电话通知。',
    queueTimeline: [
      ['07:30', '查看发号机'],
      ['08:00', '早餐开店'],
      ['10:30', '午餐前入店'],
    ],
    openingHours:
      '08:00–16:30，通常最晚入店16:00，最后点单16:20。客满时可提前停止接待。',
    closedDays: '近江町市场店铺资料列为无固定休息日，特殊日程另计。',
    budgetPerPersonJpy: {
      min: 2200,
      max: 4320,
      estimate: 3680,
      basis:
        '北陆五贯盛2,200日元，北陆虾三贯1,480日元，森森三贯2,120日元。按五贯盛加虾三贯共3,680日元计。',
    },
    paymentNote:
      '近江町店请备日元现金。门店资料列明信用卡、电子钱包和扫码支付均不可用，其他分店的支付条件可能不同。',
    bestSeason: 'winter',
    seasonalWarning:
      '寒鰤是冬季重点，实际供应取决于海况和到货。五贯盛的鱼料也会轮换。夏季优先问白虾、贝类和当日近海鲜鱼。',
    routeNote:
      '确认门牌为青草町88、近江町いちば館一楼。市场内还有ふれあい館店，两店的号码和队列分别管理。',
    search: ['金沢市', 'もりもり寿し 近江町店'],
    references: [
      '[近江町市场官方门店资料](https://ohmicho-ichiba.com/gourmet/shop73401/)',
      '[食べログ预约与支付资料](https://tabelog.com/ishikawa/A1701/A170101/17000911/)',
      '[2026年北陆寿司价格实访](https://www.jalan.net/news/article/873346/)',
      '[最晚入店及营业资料](https://www.navitime.co.jp/poi?spot=02301-2500394)',
      '[现场发券与叫号记录](https://tabelog.com/ishikawa/A1701/A170101/17000911/dtlrvwlst/B535695360/)',
    ],
  }),

  defineShop({
    id: 'gourmet-kyoto-nanzenji-junsei',
    nameZh: '南禅寺顺正',
    nameJa: '南禅寺 順正',
    region: 'kansai',
    city: '京都',
    address: '京都府京都市左京区南禅寺草川町60',
    phone: '075-761-2311',
    dishCategory: 'tofu-washoku',
    signatureDish: '江户书院庭园旁的汤豆腐料理',
    howToEatGuide: [
      '第一次来可选「月コース」，主锅选择「ゆどうふ」。想体验现做豆皮，可以选择「ゆば」。',
      '豆腐温热后用漏勺捞起，先尝一口豆香，再把豆腐轻放进个人碟，淋少量顺正特制酱汁。',
      '分次加入葱、姜等药味。搭配当季小菜和米饭，保留豆腐本身柔软清淡的口感。',
      '若选择现制豆皮锅，待豆浆表面凝结薄膜后轻轻挑起，趁热蘸汁。用餐后可询问当日庭园参观安排。',
    ],
    queueStrategy:
      '普通汤豆腐套餐的网页「优先案内」适用于2至4人，指定时间起一小时内向接待处报姓名，仍可能需要等待。正式会席预约另有入口。单人旅行建议先电话确认可选方案，或10:40左右到门口排普通队列。',
    queueTimeline: [
      ['10:40', '单人建议到店'],
      ['11:00', '午市首轮'],
      ['17:00', '晚市开门'],
    ],
    openingHours:
      '午市11:00–15:30，最后点单14:30。晚市17:00–21:30，最后点单19:00。',
    closedDays: '不定休，官网会公布休业日及特别营业安排。',
    budgetPerPersonJpy: {
      min: 3850,
      max: 5830,
      estimate: 4950,
      basis:
        '普通汤豆腐花套餐3,850日元、月套餐4,950日元、雪套餐5,830日元。按月套餐计。包间汤豆腐会席税后餐费11,000–16,500日元，另收10%服务费。',
    },
    paymentNote:
      '官网确认现金及信用卡均可用。网页优先案内不保证预留座位，包间会席按独立预约条件和取消政策执行。',
    bestSeason: 'winter',
    seasonalWarning:
      '冬天推荐热汤豆腐。夏季「ゆどうふ旬彩」和汤豆腐会席可选择冷豆腐，普通花、月、雪套餐能否更换须在下单前询问。豆腐料理的高汤可能含鱼类成分。',
    holidayNotice:
      '2026年12月23日至30日休业，12月31日起及新年期间按官网公告恢复通常营业。',
    routeNote:
      '地铁东西线蹴上站2号出口步行约5分钟。顺正保留江户时代书院与约1,200坪回游式庭园，用餐前后可接南禅寺三门和水路阁。',
    search: ['京都市', '南禅寺 順正'],
    references: [
      '[顺正官方营业与支付资料](https://to-fu.co.jp/access/)',
      '[官网优先案内与会席预约](https://to-fu.co.jp/reserve/)',
      '[汤豆腐套餐价格](https://to-fu.co.jp/menu/)',
      '[夏季冷豆腐与会席服务费](https://to-fu.co.jp/kaiseki/)',
      '[庭园与登记文化财](https://to-fu.co.jp/facility/)',
      '[年末休业公告](https://to-fu.co.jp/news/1263/)',
    ],
  }),

  defineShop({
    id: 'gourmet-osaka-wanaka',
    nameZh: '章鱼烧道乐 Wanaka 千日前本店',
    nameJa: 'たこ焼道楽 わなか 千日前本店',
    region: 'kansai',
    city: '大阪·难波',
    address: '大阪府大阪市中央区難波千日前11-19',
    phone: '06-6631-0127',
    dishCategory: 'street-food',
    signatureDish: 'おおいり · 一盒八颗四味章鱼烧',
    howToEatGuide: [
      '点「おおいり、ひとつください」，一次拿到四种口味，每种两颗。常见搭配有盐葱、酱油、经典酱汁和明太子风味，限定口味随时段变化。',
      '先从盐味或酱油味开始，感受面糊里的高汤与章鱼，再吃酱汁和蛋黄酱口味。',
      '用竹签从中间轻轻掰开一颗，让内部热气散一会儿。外层薄脆，里面仍是柔软流动的面糊。',
      '赶时间可说「持ち帰りで」。拿到后在店内允许用餐的位置或合适的休息区吃完，别站在排队通道里。',
    ],
    queueStrategy:
      '不接受预约，直接排店头购买队伍。等候时先确定数量、口味和堂食或外带，到窗口一次说清。建议工作日10:30、周末09:30刚开门时购买，下午15:00左右也可避开正餐人流。',
    queueTimeline: [
      ['09:30', '周末开门'],
      ['10:30', '平日开门'],
      ['15:00', '下午错峰'],
    ],
    openingHours:
      '周一至周五10:30–21:00。周六、周日及日本法定假日09:30–21:00。',
    closedDays: '通常全年营业，特殊营业时间以门店公告为准。',
    budgetPerPersonJpy: {
      min: 750,
      max: 900,
      estimate: 900,
      basis:
        '按2026年12月千日前本店消费记录，普通八颗750日元，四味八颗「おおいり」900日元。按四味拼盘计。',
    },
    paymentNote:
      '官网列明接受现金和PayPay，不支持普通信用卡。先准备好零钱可以加快窗口结账。',
    bestSeason: 'both',
    seasonalWarning:
      '章鱼烧中心温度很高，尤其夏季不要刚出炉就整颗吞下。冬天手里拿着热盒也要先散热，外带久放会影响薄脆外皮。',
    holidayNotice:
      '2026年12月31日09:30–19:00。2027年1月1日至3日09:30–21:00。',
    routeNote:
      '南海难波站或地铁难波站步行约5分钟，靠近难波豪华花月剧场。可以接道顿堀、法善寺横丁及日本桥巡礼。',
    search: ['難波', 'たこ焼道楽 わなか 千日前本店'],
    references: [
      '[千日前本店官网与付款方式](https://www.takoyaki-wanaka.com/tenpo-sennichimae.html)',
      '[官网年末年始营业表](https://www.takoyaki-wanaka.com/)',
      '[食べログ门店资料](https://tabelog.com/osaka/A2701/A270202/27002320/)',
      '[2026年12月价格记录](https://tabelog.com/osaka/A2701/A270202/27002320/dtlrvwlst/)',
    ],
  }),

  defineShop({
    id: 'gourmet-osaka-kushikatsu-daruma',
    nameZh: '元祖串炸达摩 新世界总本店',
    nameJa: '元祖串かつ だるま 新世界総本店',
    region: 'kansai',
    city: '大阪·新世界',
    address: '大阪府大阪市浪速区恵美須東2-3-9',
    phone: '06-6645-7056',
    dishCategory: 'street-food',
    signatureDish: '新世界九串套餐与味噌牛筋土手烧',
    howToEatGuide: [
      '推荐「新世界セット」，九串炸物配一品小菜，记得选招牌「どて焼き」。成人还需单点一杯饮料，乌龙茶即可。',
      '先吃热腾腾的味噌炖牛筋，再从牛肉、虾、莲藕等炸串开始，趁外衣仍然酥脆时享用。',
      '桌上通常使用瓶装酱汁，直接淋在炸串上。想体验传统蘸酱罐可以另付费点「二度漬け禁止ソース」。',
      '使用蘸酱罐时严禁二次蘸酱。入口前一次蘸好，咬过的炸串不可再放回酱罐。生包菜可以另点，穿插着吃很解腻。',
    ],
    queueStrategy:
      '新世界总本店只有12个吧台席，明确不接受预约。工作日建议10:40左右排第一轮，周末和节日10:10左右到场。下午14:30–16:00可尝试错峰。不要把允许预约的ジャンジャン店规则套用过来。',
    queueTimeline: [
      ['10:10', '周末建议早排'],
      ['10:40', '平日建议早排'],
      ['14:30', '下午错峰'],
    ],
    openingHours:
      '工作日11:00–22:30，周末及日本法定假日10:30–22:30。最后点单22:00。',
    closedDays: '官网列为全年营业，年末年始可能调整营业时间。',
    budgetPerPersonJpy: {
      min: 2123,
      max: 2475,
      estimate: 2475,
      basis:
        '新世界套餐1,793日元加必点乌龙茶330日元，共2,123日元。再加蘸酱与包菜组合352日元，共2,475日元。',
    },
    paymentNote:
      '总本店只收现金，信用卡和扫码支付不可用。每位成人至少点一杯饮料。传统蘸酱罐和生包菜属于收费项目。',
    bestSeason: 'both',
    seasonalWarning:
      '无论冬夏，蘸酱罐都执行「ソースの二度づけ禁止」。夏天尽量避开正午户外队列，热炸物搭配茶饮和生包菜更舒适。',
    holidayNotice:
      '官网确认新世界地区门店在2026年12月26日至2027年1月3日期间连续营业，部分时段调整。1月4日起恢复通常安排。',
    routeNote:
      '从通天阁步行进入新世界街区，认准恵美須東2-3-9的12席总本店。附近有多家达摩分店，营业与支付条件各自独立。',
    search: ['新世界', '元祖串かつ だるま 新世界総本店'],
    references: [
      '[总本店官网、现金与饮料规定](https://www.kushikatu-daruma.com/location/shinsekai)',
      '[官方年末年始公告](https://www.kushikatu-daruma.com/news/detail/id=1069)',
      '[蘸酱罐与土手烧菜单](https://r.gnavi.co.jp/k471500/menu3/)',
      '[饮料含税菜单](https://r.gnavi.co.jp/k471500/menu2/)',
      '[2026年12月套餐与包菜价格](https://tabelog.com/osaka/A2701/A270206/27004260/dtlrvwlst/B541145686/)',
    ],
  }),

  defineShop({
    id: 'gourmet-uji-nakamura-tokichi',
    nameZh: '中村藤吉 宇治本店',
    nameJa: '中村藤吉本店 宇治本店',
    region: 'kansai',
    city: '京都·宇治',
    address: '京都府宇治市宇治壱番10',
    phone: '0774-22-7800',
    dishCategory: 'ramen-noodle',
    signatureDish: '宇治碾茶生茶荞麦面与抹茶生茶冻套餐',
    howToEatGuide: [
      '想把正餐和甜点一起解决，可以点「宇治てん茶を楽しむ生茶蕎麦」配抹茶「生茶ゼリイ」。',
      '夏季选「ざる」，先吃几根未蘸汁的冷荞麦面，感受茶香，再把面条前端浸入蘸汁。',
      '冬季选「かけ」，趁热喝一口汤，再把碾茶与面条一起吃。喜欢油豆腐可以选择きつね生茶蕎麦。',
      '生茶冻先尝原味，再与红豆、白玉等配料搭配。套餐甜点与单点竹器生茶冻的分量和配料会有差异。',
    ],
    queueStrategy:
      '本店咖啡室不接受普通预约。建议09:15–09:30到现场查看发号机，选择人数和座位，拿到带二维码的整理券。扫码查看等位进度，接近号码时回到入口。曾有开门前提前发券的记录，官网没有保证固定提前发券时间。',
    queueTimeline: [
      ['09:15', '建议到店'],
      ['10:00', '咖啡室开门'],
      ['16:00', '通常截止登记'],
    ],
    openingHours:
      '茶叶卖场及咖啡室10:00–17:30。咖啡室通常最晚登记16:00，饮食及荞麦面最后点单16:30，满额可提前截止。',
    closedDays: '平常无固定休息日，年末年始及临时休业除外。',
    budgetPerPersonJpy: {
      min: 1580,
      max: 2380,
      estimate: 2080,
      basis:
        '按宇治本店堂食记录，生茶荞麦面单点1,580日元，配抹茶生茶冻2,080日元，油豆腐荞麦面配茶冻2,380日元。',
    },
    paymentNote:
      '可用现金、Visa、Mastercard、JCB、American Express、Diners及部分扫码支付。交通电子钱包不宜作为唯一付款方式。',
    bestSeason: 'summer',
    seasonalPick: {
      winter: {
        signatureDish: '热汤生茶荞麦面与抹茶生茶冻',
        estimate: 2080,
      },
      summer: {
        signatureDish: '冷荞麦面「ざる」与抹茶生茶冻',
        estimate: 2080,
      },
    },
    seasonalWarning:
      '夏季冷面和茶冻需求旺盛，热门甜点可能先售完。冬季可选热汤面。荞麦过敏者应避开荞麦面，并向店员确认其他食品的交叉接触情况。',
    holidayNotice:
      '2026年12月31日咖啡室10:00–16:30，15:00截止登记，15:30最后点单。2027年1月1日休业，1月2日起恢复通常营业。',
    routeNote:
      'JR宇治站南出口步行约1分钟。可先取号，再按进度安排宇治桥通街景、平等院和宇治川沿岸的京阿尼作品巡礼。',
    search: ['宇治市', '中村藤吉本店 宇治本店'],
    references: [
      '[宇治本店官网及年末时间](https://tokichi.jp/pages/honten-store-page)',
      '[官方咖啡室菜单](https://tokichi.jp/blogs/menu/honten)',
      '[官方预约问答](https://tokichi.jp/pages/faq)',
      '[门店支付资料](https://tabelog.com/kyoto/A2607/A260701/26000722/)',
      '[荞麦面与茶冻套餐价格记录](https://tabelog.com/kyoto/A2607/A260701/26000722/dtlrvwlst/B524179633/)',
      '[现场整理券实访](https://www.funliday.com/posts/kyoto-uji-fushimi/)',
    ],
  }),

  defineShop({
    id: 'gourmet-hiroshima-micchan',
    nameZh: '小满广岛烧 八丁堀本店',
    nameJa: 'お好み焼 みっちゃん総本店 八丁堀本店',
    region: 'chugoku-shikoku',
    city: '广岛',
    address: '広島県広島市中区八丁堀6-7 チュリス八丁堀1F',
    phone: '082-221-5438',
    dishCategory: 'street-food',
    signatureDish: '层叠广岛烧 · そば肉玉子与海鲜特别版',
    howToEatGuide: [
      '第一次点「そば肉玉子、一枚お願いします」。这里的そば指加入广岛烧的炒面，想换乌冬面就说「うどんで」。',
      '想看师傅制作，可以问「鉄板の前の席は空いていますか」。薄饼皮、卷心菜、肉片、面条和鸡蛋逐层叠起。',
      '从边缘用小铁铲垂直切下一口，让每一块都保留面皮、蔬菜、炒面和蛋的层次。',
      '先尝原本的酱汁味道，再根据偏好加调料。海鲜爱好者可升级到含鲜虾与鱿鱼的「スペシャル」。',
    ],
    queueStrategy:
      '堂食不接受预约，只有外带可以提前订。工作日建议11:05到场，周末10:35左右先排队。排队期间店员可能提前递菜单和收单。吧台席有限，愿意接受普通桌席通常更容易安排。',
    queueTimeline: [
      ['10:35', '周末建议早排'],
      ['11:05', '平日建议早排'],
      ['17:00', '周末晚市'],
    ],
    openingHours:
      '工作日11:30–14:30、17:30–21:00。周末及日本法定假日11:00–14:30、17:00–21:00。每段营业结束前30分钟截止接待。',
    closedDays:
      '2026年11月起取消原有周二定休，通常无固定休息日。年末年始另有安排。',
    budgetPerPersonJpy: {
      min: 960,
      max: 1840,
      estimate: 1500,
      basis:
        '基础炒面肉蛋广岛烧960日元，海鲜特别版1,500日元，牡蛎版1,840日元。按海鲜特别版计。',
    },
    paymentNote:
      '可使用现金、Visa、Mastercard、JCB、American Express和PayPay。普通交通电子钱包不可用。',
    bestSeason: 'both',
    seasonalWarning:
      '夏季铁板席附近温度高，怕热可请店员安排普通桌席并及时补水。冬季可问当日牡蛎供应，点单时确认是否已充分加热。',
    holidayNotice:
      '2026年12月31日至2027年1月2日八丁堀本店休业，1月3日恢复通常营业。',
    routeNote:
      '广岛电铁八丁堀站步行约5分钟。可与本通商店街、广岛城和和平纪念公园组成市区步行路线。',
    search: ['広島市', 'みっちゃん総本店 八丁堀本店'],
    references: [
      '[八丁堀本店官方资料](https://www.okonomi.co.jp/hatchobori.html)',
      '[官方含税菜单](https://www.okonomi.co.jp/menu.html)',
      '[2026年11月定休日变更公告](https://www.okonomi.co.jp/information.html?id=208)',
      '[官方年末年始公告](https://www.okonomi.co.jp/information.html?id=210)',
      '[跨年各店营业整理](https://umahiro.jp/pc/info/?p=4020)',
      '[食べログ支付资料](https://tabelog.com/hiroshima/A3401/A340108/34000256/)',
    ],
  }),

  defineShop({
    id: 'gourmet-matsuyama-goshiki',
    nameZh: '乡土料理五志喜 本店',
    nameJa: '郷土料理 五志喜 本店',
    region: 'chugoku-shikoku',
    city: '爱媛·松山',
    address: '愛媛県松山市三番町3-5-4',
    phone: '089-933-3838',
    dishCategory: 'unagi-seafood',
    signatureDish: '宇和岛生鲷鱼饭与松山北条炊鲷鱼饭',
    howToEatGuide: [
      '先选流派。宇和岛鲷鱼饭用鲷鱼刺身、蛋液与酱油高汤配热白饭。松山北条鲷鱼饭则把烤鲷鱼和米饭一起炊煮。',
      '宇和岛吃法先在酱汁中打散鸡蛋，放入刺身和药味，让鱼肉沾匀，再一小份一小份盖到热饭上。',
      '松山吃法先闻米饭吸收的鱼香，再把鱼肉拨松拌入饭中。遇到带骨部位，先挑净鱼刺。',
      '午间两个流派都有套餐。晚间还可以搭配五色素面和じゃこ天，体验爱媛的另一组乡土名物。',
    ],
    queueStrategy:
      '接受预约，午晚市均有人气。订位平台的部分纯席位方案从2人起，单人建议直接致电089-933-3838确认，或10:45左右到场等午市。想吃松山炊鲷鱼饭可在电话中说明，炊饭卖完会停止供应。',
    queueTimeline: [
      ['10:45', '单人建议到店'],
      ['11:00', '午餐首轮'],
      ['17:00', '晚餐首轮'],
    ],
    openingHours:
      '午市11:00–14:00，最后点单13:30。晚市17:00开始，周一至周六及节前通常至22:00，周日及假日至21:00。部分订位平台列出更早截止时间，晚餐建议20:00前入店。',
    closedDays: '不定休，年末年始的休业日另行安排。',
    budgetPerPersonJpy: {
      min: 1500,
      max: 2600,
      estimate: 2000,
      basis:
        '宇和岛或松山鲷鱼饭单品均为1,500日元，午餐套餐各2,000日元，晚餐配五色素面等的套餐各2,600日元。',
    },
    paymentNote:
      '可用现金、Visa、Mastercard、JCB、American Express、Diners、交通IC及部分扫码支付。预订时确认所选方案是否有额外收费。',
    bestSeason: 'summer',
    seasonalPick: {
      winter: {
        signatureDish: '松山北条炊鲷鱼饭午餐',
        estimate: 2000,
      },
      summer: {
        signatureDish: '宇和岛刺身鲷鱼饭午餐',
        estimate: 2000,
      },
    },
    seasonalWarning:
      '夏季推荐宇和岛版的鲜鱼口感，冬季推荐热腾腾的松山炊饭。宇和岛版含生鱼和生蛋，不适合生食时请选松山熟食版。',
    holidayNotice:
      '松山观光协会公布的营业表显示，2026年12月27日至2027年1月3日营业，1月4日和5日休业。',
    routeNote:
      '从大街道电车站步行进入三番町。可接松山城、坂上之云博物馆和道后温泉，晚间乘市内电车返回道后。',
    search: ['松山市', '郷土料理 五志喜 本店'],
    references: [
      '[五志喜本店与预约资料](https://tabelog.com/ehime/A3801/A380101/38000375/)',
      '[含税午餐菜单](https://tabelog.com/ehime/A3801/A380101/38000375/dtlmenu/lunch/)',
      '[两派鲷鱼饭与晚市价格](https://tabelog.com/ehime/A3801/A380101/38000375/dtlmenu/)',
      '[Hot Pepper营业与订位资料](https://www.hotpepper.jp/strJ000029335/)',
      '[爱媛县官方鲷鱼饭介绍](https://www.iyokannet.jp/feature/tai/taimeshi)',
      '[松山观光协会跨年营业表](https://mcvb.jp/topics/pdf/R8nenmatsu.pdf)',
    ],
  }),

  defineShop({
    id: 'gourmet-hakata-issou',
    nameZh: '博多一双 博多站东本店',
    nameJa: '博多一双 博多駅東本店',
    region: 'kyushu',
    city: '福冈·博多',
    address: '福岡県福岡市博多区博多駅東3-1-6',
    phone: '092-472-7739',
    dishCategory: 'ramen-noodle',
    signatureDish: '豚骨卡布奇诺 · 博多泡系细面',
    howToEatGuide: [
      '在自助售券机购买「ラーメン」。第一次吃可选「ふつう」普通硬度，喜欢有嚼劲就说「カタでお願いします」。',
      '先喝一小口表面带细泡的豚骨汤，再趁细面仍有弹性时开吃。汤面上的乳化泡沫是这家店的特色。',
      '面剩约三分之一时决定是否加面，留足原汤。把加面券交给店员，说「替玉を一つお願いします」。',
      '想要偏硬的追加面，说「替玉、カタでお願いします」。替玉只追加面条，通常不另添整碗汤。后半碗再按口味加桌上配料。',
    ],
    queueStrategy:
      '不接受预约，先加入店外队列。排到前段后按工作人员指示入内购券，再回到自己原来的位置，交券时说明面条硬度。建议10:30左右等开店，或15:00–16:30到店。晚餐可在17:00前抵达，深夜前往需承担汤底售罄的风险。',
    queueTimeline: [
      ['10:30', '建议早排'],
      ['11:00', '开门首轮'],
      ['15:30', '午后错峰'],
    ],
    openingHours: '11:00–24:00，中间连续营业。汤底售罄即提前结束。',
    closedDays: '不定休，跨年营业及设备维护以店方最新公告为准。',
    budgetPerPersonJpy: {
      min: 980,
      max: 1130,
      estimate: 1130,
      basis:
        '按2026年12月本店消费记录，基础拉面980日元，替玉150日元，按一碗加一次替玉共1,130日元计。',
    },
    paymentNote:
      '现场售券机使用日元现金，信用卡、电子钱包和扫码支付不可用。建议提前备好千元纸币和零钱。',
    bestSeason: 'winter',
    seasonalWarning:
      '冬季浓厚豚骨汤适合暖身。夏季店外排队注意遮阳补水。博多细面泡久容易变软，先吃面、后加配料。汤底较浓，替玉前记得留汤。',
    routeNote:
      'JR博多站筑紫口方向步行约6分钟。准备搭乘新干线或机场线时，建议至少留出一小时弹性，避免排到一半赶车。',
    search: ['博多駅', '博多一双 博多駅東本店'],
    references: [
      '[博多一双官方地址与营业时间](https://www.hakata-issou.com/access/)',
      '[官方泡系豚骨与替玉菜单](https://www.hakata-issou.com/menu/)',
      '[食べログ预约与支付资料](https://tabelog.com/fukuoka/A4001/A400101/40032701/)',
      '[2026年12月基础拉面价格](https://tabelog.com/fukuoka/A4001/A400101/40032701/dtlrvwlst/B540896636/)',
      '[替玉与现场菜单价格](https://lunch.news-vouge.com/hakata-isso/)',
      '[店外排队与购券记录](https://tabelog.com/fukuoka/A4001/A400101/40032701/dtlrvwlst/B537818582/)',
    ],
  }),
];
