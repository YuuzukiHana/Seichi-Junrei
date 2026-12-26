import type { RegionId, Season } from '../types/travel';

export type OnsenBathMode =
  | 'in-room-rotenburo'
  | 'reservable-kashikiri'
  | 'both';

export type OnsenSource = `[${string}](https://${string})`;

export interface OnsenWaterProfile {
  silkySkin: number;
  mineralRich: number;
  snowView: number;
  privacy: number;
  kaiseki: number;
}

export interface OnsenSingleRoomBudget {
  min: number;
  max: number;
  estimate: number;
  basis: 'published' | 'formula' | 'inquiry';
  roomJa: string;
  calculation: string;
  extraBathFeeJpy: number;
}

export interface OnsenKashikiri {
  method: 'advance' | 'check-in' | 'vacancy';
  feeJpy: number;
  durationMinutes: number | null;
  hours: string;
  instructions: string;
}

export interface OnsenNearbyStay {
  nameZh: string;
  nameJa: string;
  description: string;
  budgetNote: string;
  mealTimes: string;
  tattooPolicy: string;
  bookingUrl: string;
  sources: OnsenSource[];
}

export interface OnsenRyokanEntry {
  id: string;
  nameZh: string;
  nameJa: string;
  shortName: string;
  region: RegionId;
  prefecture: string;
  city: string;
  springType: string;
  springNotes: string;
  waterProfile: OnsenWaterProfile;
  privateBathMode: OnsenBathMode;
  roomBath: 'open-air' | 'semi-open-air' | 'none';
  bathDetail: string;
  kashikiri?: OnsenKashikiri;
  reservationTimeline: string;
  officialBookingDays?: number;
  mealTimes: {
    dinner: string;
    breakfast: string;
    notes: string;
  };
  singleRoomBudgetJpy: OnsenSingleRoomBudget;
  twinShareNote: string;
  winterHighlight: string;
  summerHighlight: string;
  seasonTag: Record<Season, string>;
  seasonOrder: Record<Season, number>;
  tattooPolicy: string;
  nearestStationAccess: string;
  bookingUrl: string;
  bookingNotice?: string;
  nearbyStays?: OnsenNearbyStay[];
  sources: OnsenSource[];
}

export const ONSEN_VERIFIED_ON = '2026-12-26';

export const ONSEN_BUDGET_BASIS: Record<
  OnsenSingleRoomBudget['basis'],
  { label: string; explanation: string }
> = {
  published: {
    label: '有单人标价',
    explanation: '订房资料列出一位成人独住一间、含晚餐与早餐的价格。',
  },
  formula: {
    label: '按旅馆公式',
    explanation: '旅馆公布单住计价方式，金额展示扣减餐费之前的备款范围。',
  },
  inquiry: {
    label: '先询价',
    explanation: '金额用于预留旅行资金。单住资格、晚餐及最终总价须由旅馆确认。',
  },
};

export const ONSEN_WATER_AXES: {
  key: keyof OnsenWaterProfile;
  label: string;
  explanation: string;
}[] = [
  {
    key: 'silkySkin',
    label: '柔滑感',
    explanation: '结合泉种、酸碱性及旅馆描述评估入浴触感。',
  },
  {
    key: 'mineralRich',
    label: '矿物感',
    explanation: '综合泉种、气味、颜色与矿物特征，数值不代表实测浓度。',
  },
  {
    key: 'snowView',
    label: '雪见',
    explanation: '综合当地冬季积雪机会、浴池视线及周边雪景。',
  },
  {
    key: 'privacy',
    label: '私密度',
    explanation: '考虑浴池是否随房独享、视线遮挡与预约限制。',
  },
  {
    key: 'kaiseki',
    label: '会席体验',
    explanation: '考虑季节料理、食材、出餐形式与用餐空间。',
  },
];

export const ONSEN_RYOKAN_CATALOG: OnsenRyokanEntry[] = [
  {
    id: 'onsen-shikotsuko-mizunouta',
    nameZh: '支笏湖鹤雅水之谣',
    nameJa: 'しこつ湖 鶴雅リゾートスパ 水の謌',
    shortName: '水之谣',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '千岁市',
    springType: '碳酸氢盐泉（旧称重曹泉）',
    springNotes:
      '支笏湖温泉的水感柔滑。馆方说明大浴场、露天风吕及客室露天均会为维持适宜水温而加水、加热。',
    waterProfile: {
      silkySkin: 94,
      mineralRich: 65,
      snowView: 91,
      privacy: 96,
      kaiseki: 84,
    },
    privateBathMode: 'in-room-rotenburo',
    roomBath: 'open-air',
    bathDetail:
      '认准「温泉露天風呂付和洋室」或「温泉露天風呂付特別室」。和洋室约77或80平方米，朝向中庭。「展望シルキーバス」使用普通热水。',
    reservationTimeline:
      '建议雪季提前4至6个月、初夏提前2至3个月查房。直接选温泉露天房型，入住后可独享。单人早订方案须在入住至少7天前预订，接驳车须另约。',
    mealTimes: {
      dinner: '17:45–21:00',
      breakfast: '07:00–09:00',
      notes:
        'AMAM自助晚餐最晚20:00入场，19:30后才办理入住将无法供应晚餐。天之谣日式会席18:00开始，最晚19:30入场。',
    },
    singleRoomBudgetJpy: {
      min: 98857,
      max: 104060,
      estimate: 104060,
      basis: 'published',
      roomJa: '温泉露天風呂付和洋室',
      calculation:
        '一位成人独住温泉露天和洋室，晚早自助餐。提前7天单人方案起价98,857日元，普通单人方案起价104,060日元。特选会席单人早订另见117,249日元起。',
      extraBathFeeJpy: 0,
    },
    twinShareNote:
      '同类露天和洋室，标准两餐自助方案两人入住时每人52,030日元起，整间104,060日元起。单人早订优惠另计。',
    winterHighlight:
      '清晨看中庭树枝上的积雪，傍晚沿湖岸去看支笏湖冰涛祭的冰雕。房间朝中庭，想看湖面可把散步安排在晚餐前。',
    summerHighlight:
      '沿湖畔步道和红色山线铁桥散步，天气晴朗时能看到支笏湖深浅不同的蓝色。回房后可在绿树旁独享露天汤。',
    seasonTag: { winter: '冰雕与庭雪', summer: '湖蓝与绿荫' },
    seasonOrder: { winter: 3, summer: 5 },
    tattooPolicy:
      '官网明确禁止有纹身、刺青及纹身贴的客人使用大浴场，未列遮盖贴豁免。纹身旅客宜订客室温泉露天，并在预订时确认住宿规定。',
    nearestStationAccess:
      'JR千岁站或新千岁机场可搭免费预约接驳车。千岁站至酒店约60分钟，机场出发约40分钟，至少提前5天订座。',
    bookingUrl: 'https://www.489pro-x.com/ja/tsurugagroup/mizunouta/search/',
    sources: [
      '[水之谣 · 泉质和调温方式](https://www.mizunouta.com/hotspring/)',
      '[水之谣 · 客室种类及朝向](https://www.mizunouta.com/rooms/)',
      '[水之谣 · 浴池与纹身规定](https://www.mizunouta.com/faq/)',
      '[水之谣 · 晚餐与早餐时间](https://www.mizunouta.com/tw/dining/)',
      '[水之谣 · 接驳预约](https://www.mizunouta.com/en/access/)',
      '[Jalan · 单人提前7天](https://www.jalan.net/yad395279/plan/plan04303613/)',
      '[Jalan · 普通单人两餐](https://www.jalan.net/yad395279/plan/plan01196274/)',
      '[Jalan · 双人标准两餐](https://www.jalan.net/yad395279/plan/plan02645867/)',
      '[水之谣 · 支笏湖冰涛祭](https://www.mizunouta.com/press/vol15/)',
    ],
  },
  {
    id: 'onsen-toyako-nonokaze',
    nameZh: '洞爷湖乃之风度假酒店',
    nameJa: 'ザ レイクビュー TOYA 乃の風リゾート',
    shortName: '乃之风',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '洞爷湖町',
    springType: '钠・钙－氯化物泉',
    springNotes:
      '天空贷切浴室使用天然温泉放流。馆内另有循环、加水浴池，以及使用普通热水的香味浴池。各浴槽的供水方式有区别。',
    waterProfile: {
      silkySkin: 74,
      mineralRich: 82,
      snowView: 94,
      privacy: 86,
      kaiseki: 83,
    },
    privateBathMode: 'reservable-kashikiri',
    roomBath: 'none',
    bathDetail:
      '官网明确说明没有客室露天。乃之风俱乐部馆部分房型配室内展望温泉浴池。希望独占湖景，可预约Spa Resort馆顶层的天空贷切风吕。',
    kashikiri: {
      method: 'advance',
      feeJpy: 4400,
      durationMinutes: 50,
      hours: '16:00–23:00，最后22:00开始',
      instructions:
        '共两室，每个整点开始。取得住宿预约号码后提交专用表格。距入住只剩两天时直接电话确认。入住后可向前台询问空位。',
    },
    reservationTimeline:
      '建议冬季及夏季花火期间提前3至5个月订房。订房成功后立即另约天空贷切风吕，若准备看花火，应先核对当年的举办日期和时间。',
    mealTimes: {
      dinner: '17:00–21:00',
      breakfast: '07:00–10:00',
      notes:
        '对应湖景自助餐厅。乃之风茶寮及和风法餐的晚餐时段按当日入住顺序协商，办理入住时一起确认私汤和晚餐。',
    },
    singleRoomBudgetJpy: {
      min: 88000,
      max: 94600,
      estimate: 92000,
      basis: 'published',
      roomJa: '乃の風倶楽部 デラックスツイン',
      calculation:
        '俱乐部馆56平方米豪华双床房，按成人一人独住并含Le Vent晚早自助餐查询。另加一次天空贷切费。室内展望温泉双床房的单住方案另见105,600日元起。',
      extraBathFeeJpy: 4400,
    },
    twinShareNote:
      '同一豪华双床房、相同餐别，两人同行每人44,000至47,300日元，整间88,000至94,600日元。天空贷切按一室收取4,400日元。',
    winterHighlight:
      '日落前入浴，窗外有湖面、雪岸与天气晴朗时的羊蹄山。顶层公共露天和独立贷切浴室的视角不同。',
    summerHighlight:
      '白天沿湖滨步道看绿树与中岛。夏季长跑花火大会通常在20:45至21:05举行，适合早吃晚餐，再去岸边看完整场。',
    seasonTag: { winter: '雪山与洞爷湖', summer: '湖上花火' },
    seasonOrder: { winter: 5, summer: 4 },
    tattooPolicy:
      '第三方订房资料列出大浴场纹身限制，官网未公布遮盖贴尺寸或豁免。优先申请独占浴室，或订俱乐部馆展望温泉房并预先确认。',
    nearestStationAccess:
      'JR洞爷站换道南巴士前往洞爷湖温泉，车程约15至20分钟，巴士总站步行约5分钟。冬季预留候车和雪路时间。',
    bookingUrl: 'https://nonokaze-resort.com/',
    bookingNotice:
      '馆方检修公告标题为2027年4月10日至16日，正文年份写成2026年。计划2027年4月入住时请直接向酒店核实休馆日期。',
    sources: [
      '[乃之风 · 客室与用餐常见问题](https://nonokaze-resort.com/faq)',
      '[乃之风 · 天空贷切预约表](https://nonokaze-resort.com/spa_contact)',
      '[乃之风 · 客房目录](https://nonokaze-resort.com/room)',
      '[乃之风 · 交通](https://nonokaze-resort.com/access/)',
      '[乃之风 · 检修公告原文](https://nonokaze-resort.com/news/3690)',
      '[北海道ぐうたび · 泉质](https://www.gutabi.jp/hotel/base/818)',
      '[乐天旅行 · 双床房一人及两人价格](https://hotel.travel.rakuten.co.jp/hotelinfo/plan/139962/?f_camp_id=2867858&f_teikei=bij0203)',
      '[icotto · 入浴限制](https://icotto.jp/hotels-1512/)',
      '[洞爷湖温泉观光协会 · 湖上花火](https://www.laketoya.com/event/fireworks/)',
    ],
  },
  {
    id: 'onsen-noboribetsu-daiichi-takimotokan',
    nameZh: '登别第一泷本馆',
    nameJa: '登別温泉 第一滝本館',
    shortName: '第一泷本馆',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '登别市',
    springType: '客室为食盐泉；大浴场另有硫磺泉等五种泉质',
    springNotes:
      '西馆特别室的客室露天引入食盐泉。大浴场汇集硫磺泉、食盐泉、酸性绿矾泉、重曹泉和芒硝泉，乳白色硫磺汤需要到大浴场体验。',
    waterProfile: {
      silkySkin: 76,
      mineralRich: 99,
      snowView: 94,
      privacy: 96,
      kaiseki: 91,
    },
    privateBathMode: 'in-room-rotenburo',
    roomBath: 'open-air',
    bathDetail:
      '选择61平方米的「プレミアム西館特別室 温泉露天風呂付」或同系列角部屋。两类均设源泉放流露天风吕，可望地狱谷。普通客房浴缸不引温泉。',
    reservationTimeline:
      '建议提前4至6个月查西馆特别室，留意提前60天方案。单住者先指定西馆露天房型询价。取得房型确认后无需另抢贷切时段。',
    mealTimes: {
      dinner: '18:00–19:00开始',
      breakfast: '07:00–09:00',
      notes:
        '对应「滝本御膳」与特别和早餐，在本馆5楼汤之里用餐。晚餐入席时间在入住时安排，19:00后抵达可能无法供应且不退款。',
    },
    singleRoomBudgetJpy: {
      min: 122800,
      max: 130800,
      estimate: 130800,
      basis: 'inquiry',
      roomJa: 'プレミアム西館特別室 温泉露天風呂付',
      calculation:
        '西馆露天特别室有独住记录，但对应两餐方案未取得可复核的单人结算价。这里按普通特别室及角部屋两份成人餐的整间起价保守备款，单人报价须向旅馆索取。普通西馆和室的单人价不适用。',
      extraBathFeeJpy: 0,
    },
    twinShareNote:
      '汤之里晚餐及和早餐方案，两人入住西馆特别室每人61,400日元起，角部屋每人65,400日元起，整间分别122,800与130,800日元起。',
    winterHighlight:
      '从西馆房内看地狱谷雪坡间升起的白色蒸汽。白天去步道近看喷气口，雪后步道容易结冰，建议穿有抓地力的鞋。',
    summerHighlight:
      '清晨沿地狱谷步道走一段，绿色山林衬出裸露的岩壁。下午回房泡食盐泉，再按个人情况体验大浴场其他泉种。',
    seasonTag: { winter: '雪谷蒸汽', summer: '火山步道' },
    seasonOrder: { winter: 4, summer: 9 },
    tattooPolicy:
      '纹身接待资料记录该馆接受有纹身的浴客。官网常见问题未列统一贴纸规定。可先使用客室露天，需进入大浴场时向前台确认当日安排。',
    nearestStationAccess:
      'JR登别站乘路线巴士约20分钟进入登别温泉区，或乘出租车约15分钟至酒店。札幌直达巴士须提前订座。',
    bookingUrl:
      'https://www.489pro-x.com/ja/takimotokan/dai-ichi-takimotokan/search/',
    bookingNotice:
      '官网公布2027年4月5日至15日全馆检修休业，这段日期不安排住宿及日归入浴。',
    sources: [
      '[第一泷本馆 · 温泉客房规定](https://takimotokan.co.jp/ja/faq/)',
      '[第一泷本馆 · 西馆特别室](https://takimotokan.co.jp/ja/roomtype/premium/onsen/west/)',
      '[第一泷本馆 · 五种泉质](https://takimotokan.co.jp/ja/spa/)',
      '[第一泷本馆 · 西馆客室食盐泉说明](https://www.jalan.net/yad364904/blog/entry0006102930.html)',
      '[Jalan · 滝本御膳、客室价格和餐时](https://www.jalan.net/yad364904/plan/plan02893005/)',
      '[第一泷本馆 · 雪后地狱谷](https://takimotokan.co.jp/ja/news/Snowscene/)',
      '[第一泷本馆 · 2027年休馆公告](https://takimotokan.co.jp/ja/news/annual-maintenance2027/)',
      '[Tattoo Navi · 纹身接待记录](https://www.tattoonavi.com/facilities/hokkaido-noboribetsu-daiichi-takimotokan)',
    ],
  },
  {
    id: 'onsen-arashiyama-hanaikada',
    nameZh: '岚山温泉花筏',
    nameJa: '嵐山温泉 彩四季の宿 花筏',
    shortName: '花筏',
    region: 'kansai',
    prefecture: '京都府',
    city: '京都市',
    springType: '碱性单纯温泉',
    springNotes:
      '低张性碱性温泉，水质温和。馆内有展望露天、内汤及独占露天，房型说明中的「温泉露天風呂付」是选房关键。',
    waterProfile: {
      silkySkin: 88,
      mineralRich: 50,
      snowView: 45,
      privacy: 93,
      kaiseki: 96,
    },
    privateBathMode: 'both',
    roomBath: 'open-air',
    bathDetail:
      '山怀庵离馆特别室及本馆10叠温泉露天和室可以房内独享。10叠房官网注明没有眺望。普通房旅客可另约本馆屋顶的贷切露天。',
    kashikiri: {
      method: 'advance',
      feeJpy: 2200,
      durationMinutes: 40,
      hours: '11:00起，末次受理23:00',
      instructions:
        '住宿或用餐客人可以预订，每组40分钟。订房时一并要求希望时段，到店再次确认。选择含贷切或优惠的套餐时按套餐规则结算。',
    },
    reservationTimeline:
      '官网通常提前6个月受理，年末年始从10月1日起受理。樱花、红叶与连休期间宜在开放预订时选房，随后联系旅馆确认屋顶贷切。',
    mealTimes: {
      dinner: '17:30–19:30',
      breakfast: '07:30–08:30',
      notes:
        '标准方案晚餐在房内享用月替怀石，早餐在餐厅。要求19:00前入住。山怀庵早餐可选08:00或08:30，并可协商用餐地点。',
    },
    singleRoomBudgetJpy: {
      min: 55000,
      max: 63800,
      estimate: 59400,
      basis: 'inquiry',
      roomJa: '本館 和室8畳・貸切露天風呂希望',
      calculation:
        '官网基础月替怀石方案列出的7.5、8及10叠普通和室均以两位起订。独住时以这三类房间的整间起价55,000、59,400、63,800日元预留，先询问是否接受一位成人。另计屋顶贷切。',
      extraBathFeeJpy: 2200,
    },
    twinShareNote:
      '普通和室基础两餐方案，两人入住时每人27,500至31,900日元起。独立露天特别室另有房价，屋顶贷切按组收取2,200日元。',
    winterHighlight:
      '遇到降雪时，清晨的渡月桥和岚山山脊会被薄雪覆盖。京都城区冬天也有许多无雪日，晴冷天气适合看山间晨雾。',
    summerHighlight:
      '渡月桥上游是层层青枫，沿大堰川散步后回旅馆吃季节怀石。想从房内看初夏树影，优先比较山怀庵的实际视线。',
    seasonTag: { winter: '渡月桥薄雪', summer: '青枫与京怀石' },
    seasonOrder: { winter: 9, summer: 6 },
    tattooPolicy:
      '旅游资料记录公共浴场原则上不接待纹身客。可改约独占露天或温泉露天房。馆方未公开统一遮盖贴豁免，预订时请确认。',
    nearestStationAccess:
      '阪急岚山站步行约5分钟。JR嵯峨岚山站乘车约5分钟，住宿客可抵站后联系旅馆询问接送，接送受当日运力限制。',
    bookingUrl: 'https://reserve.489ban.net/client/hanaikada/0/plan/search',
    sources: [
      '[花筏 · 订房开放日与餐时](https://www.hanaikada.co.jp/faq/)',
      '[花筏 · 泉质及屋顶贷切费](https://www.hanaikada.co.jp/spa/)',
      '[花筏 · 温泉露天房型](https://www.hanaikada.co.jp/facilities/)',
      '[花筏 · 山怀庵四季景观](https://www.hanaikada.co.jp/facilities/room1.php?id=sec1)',
      '[花筏 · 月替怀石官方房价](https://reserve.489ban.net/client/hanaikada/0/detail/184883)',
      '[花筏 · 交通](https://www.hanaikada.co.jp/access/)',
      '[LIVE JAPAN · 公共浴场纹身限制](https://livejapan.com/ja/in-kansai/in-pref-kyoto/in-arashiyama_uzumasa/article-a2000756/)',
    ],
  },
  {
    id: 'onsen-kyoto-ohara-sanso',
    nameZh: '京都大原温泉大原山庄',
    nameJa: '大原温泉 湯元のお宿 民宿大原山荘',
    shortName: '大原山庄',
    region: 'kansai',
    prefecture: '京都府',
    city: '京都市左京区',
    springType: '弱碱性单纯温泉',
    springNotes:
      '大原山庄的温泉为弱碱性单纯泉，公共露天旁的信乐烧壶汤使用原泉。官网对独占内汤未单列供水方式，若只接受天然温泉私汤，订时一并确认。',
    waterProfile: {
      silkySkin: 83,
      mineralRich: 45,
      snowView: 61,
      privacy: 83,
      kaiseki: 63,
    },
    privateBathMode: 'reservable-kashikiri',
    roomBath: 'none',
    bathDetail:
      '可独占的是带庭院窗景的室内浴室，公共露天不能包场。客房以简洁日式民宿为主。附近另有经营味噌锅的「大原の里」，两家预订渠道独立。',
    kashikiri: {
      method: 'advance',
      feeJpy: 3300,
      durationMinutes: 60,
      hours: '16:00–22:00，每小时一场',
      instructions:
        '16:00、17:00、18:00、19:00、20:00、21:00开始共六场。可事前预约或当天到前台登记，已预约者优先。携带房内毛巾。',
    },
    reservationTimeline:
      '建议一般日期提前1至2个月、红叶和连休提前3个月查房。订房后马上预约独立浴室，建议17:00入浴、18:30晚餐，或晚餐后选择20:00场。',
    mealTimes: {
      dinner: '17:00–19:00开始',
      breakfast: '08:00–08:30开始',
      notes:
        '餐厅或大广间用餐。可选自家味噌锅、近江军鸡寿喜烧等。民宿采用部分自助服务，通常由客人自己铺床。',
    },
    singleRoomBudgetJpy: {
      min: 15400,
      max: 16500,
      estimate: 16500,
      basis: 'published',
      roomJa: 'シンプルな京の和室4.5畳',
      calculation:
        '4.5叠京式和室，卫浴共用。乐天两餐方案列出一人独住15,400或16,500日元的档位，另加整组独占浴室费。',
      extraBathFeeJpy: 3300,
    },
    twinShareNote:
      '同类4.5叠普通和室，两人入住味噌锅方案每人12,100至15,400日元。贷切浴室3,300日元为每组费用，可以共同分担。',
    winterHighlight:
      '大原山村比京都市中心更容易遇见薄雪。白天走寂光院一带，傍晚在庭院窗边泡汤，再吃热气腾腾的味噌锅。',
    summerHighlight:
      '从三千院的苔庭走到山村小径，雨后青枫格外鲜亮。傍晚回到山庄，选窗外仍有天光的独占浴室时段。',
    seasonTag: { winter: '山村味噌锅', summer: '苔庭与青枫' },
    seasonOrder: { winter: 8, summer: 3 },
    tattooPolicy:
      '京都综合观光案内所的日归温泉表将大原山庄列为接受纹身，面积较大时也常获许可。住宿客若希望完全独立，可另订私浴室。',
    nearestStationAccess:
      '地铁国际会馆站换京都巴士19系约21分钟至大原，步行约15分钟。15:00后到达大原巴士站的住宿客可电话询问接送。',
    bookingUrl: 'https://www.ohara-sansou.com/',
    bookingNotice:
      '请核对日文店名。大原山庄有预约制独立内汤，大原之里以共用五右卫门露天风吕闻名。',
    nearbyStays: [
      {
        nameZh: '京都大原之里',
        nameJa: '大原温泉 湯元 京の民宿 大原の里',
        description:
          '弱碱性单纯温泉，采用循环加温。直径约两米的五右卫门露天风吕可同时容纳多人。京都市温泉资料明确登记为无贷切风吕。雪天看山村，夏天看庭院新绿。',
        budgetNote:
          'JTB一位成人一间、含晚早两餐的小和室方案14,000至17,300日元。两人入住另有每人12,400至14,100日元等套餐，按各自房型和餐别选择。',
        mealTimes:
          '晚餐18:00至21:00，早餐08:00至09:00。京都巴士大原站步行约12至13分钟。',
        tattooPolicy:
          '京都综合观光案内所日归温泉表列为可接受纹身。露天池无法独占。',
        bookingUrl: 'https://www.oohara-no-sato.co.jp/',
        sources: [
          '[大原之里 · 五右卫门浴池](https://oohara-no-sato.co.jp/onsen/)',
          '[京都市温泉资料 · 无贷切风吕](https://onsen-tourism.kyoto/LB/LB_oohara-no-sato.html)',
          '[JTB · 大原之里单人方案](https://www.jtb.co.jp/kokunai-hotel/htl/6241322/plan/?area=26&dateunspecified=1&room=1&roomassign=m1&staynight=1&tycode=b2bandb2c-hitori_on)',
          '[JTB · 大原之里双人方案](https://www.jtb.co.jp/kokunai-hotel/htl/6241322/plan/)',
          '[Jalan · 住宿餐时](https://www.jalan.net/yad307947/plan/plan00267158/)',
        ],
      },
    ],
    sources: [
      '[大原山庄 · 贷切风吕预约与费用](https://ohara-sansou.com/kashikiri/index.php)',
      '[大原山庄 · 泉质和男女汤轮换](https://www.ohara-sansou.com/ohuro/index.php)',
      '[大原山庄 · 接送及入浴说明](https://www.ohara-sansou.com/smart/qa_s.php)',
      '[京都市温泉资料 · 大原山庄](https://www.onsen-tourism.kyoto/LB/LB_oohara.html)',
      '[乐天旅行 · 一人入住两餐价格](https://hotel.travel.rakuten.co.jp/hotelinfo/plan/71953)',
      '[Jalan · 两餐开始时间](https://www.jalan.net/yad313840/plan/plan00743699/)',
      '[京都综合观光案内所 · 纹身接待表](https://global.kyoto.travel/resource/global/download/27-pdf.pdf#page=1)',
      '[京都观光 · 大原新绿散步](https://totteoki.kyoto.travel/15724/)',
    ],
  },
  {
    id: 'onsen-gero-yunoshimakan',
    nameZh: '下吕温泉汤之岛馆',
    nameJa: '下呂温泉 湯之島館',
    shortName: '汤之岛馆',
    region: 'chubu',
    prefecture: '岐阜县',
    city: '下吕市',
    springType: '碱性单纯温泉',
    springNotes:
      '馆方描述为无色透明、气味很淡、触感柔滑的温泉。别馆「千種之間」的专用露天及内汤均使用源泉放流。',
    waterProfile: {
      silkySkin: 98,
      mineralRich: 49,
      snowView: 74,
      privacy: 98,
      kaiseki: 95,
    },
    privateBathMode: 'both',
    roomBath: 'open-air',
    bathDetail:
      '别馆千种之间、红叶之间等设客室露天。娱乐栋地下另有四间昭和风格家族风吕，马赛克瓷砖走廊保留了老旅馆的气氛。',
    kashikiri: {
      method: 'check-in',
      feeJpy: 0,
      durationMinutes: null,
      hours: '入住后由前台安排',
      instructions:
        '住宿客免费使用，须在入住后到前台登记。办完入住先确认家族风吕和晚餐时间，实际场次及单次时长按当天安排。',
    },
    reservationTimeline:
      '建议提前3至5个月查露天房，红叶、赏樱和连休宜更早。普通房可在15:00入住后立即登记免费家族风吕。旅馆没有候补名单。',
    mealTimes: {
      dinner: '17:30–19:00开始',
      breakfast: '07:00–08:30',
      notes:
        '晚餐每30分钟可选一个开始时间。早餐依房型在早餐会场或独立餐室享用日式定食，私餐室须确定到场时间。',
    },
    singleRoomBudgetJpy: {
      min: 66352,
      max: 69784,
      estimate: 69000,
      basis: 'published',
      roomJa: '別館 露天風呂付き客室 千種之間',
      calculation:
        '别馆千种之间的一人独住晚早两餐方案。红叶之间的其他两餐方案单住约78,478至87,859日元，选房时注意房名。',
      extraBathFeeJpy: 0,
    },
    twinShareNote:
      '同一千种之间两人入住，每人45,760至48,048日元，整间91,520至96,096日元。家族风吕不另收费。',
    winterHighlight:
      '山坡上的老木造建筑和庭院在雪后格外安静。积雪视寒潮而定，独立露天房适合避开清晨在馆内长距离移动。',
    summerHighlight:
      '飞驒山林新绿环绕，馆北侧散步道初夏可见绣球花。傍晚回到千种之间，从自己的露天汤看枝叶间透过的光。',
    seasonTag: { winter: '木造汤宿', summer: '飞驒森浴' },
    seasonOrder: { winter: 6, summer: 2 },
    tattooPolicy:
      '官网明确原则上拒绝有纹身或刺青者进入大浴场，未列遮盖贴例外。优先预约客室露天，家族风吕的使用条件可于入住前确认。',
    nearestStationAccess:
      'JR下吕站出口有免费接驳，约5分钟，无需预约。官网列出的发车时间为13:35、14:35、15:35、16:35、17:25。',
    bookingUrl: 'https://reserve.489ban.net/client/yunoshimakan/0/plan',
    sources: [
      '[汤之岛馆 · 预约、餐时、纹身与接驳](https://www.yunoshimakan.co.jp/contact)',
      '[汤之岛馆 · 四间家族风吕](https://www.yunoshimakan.co.jp/bath-family)',
      '[汤之岛馆 · 千种之间](https://www.yunoshimakan.co.jp/_room/chikusa)',
      '[汤之岛馆 · 旅馆四季](https://www.yunoshimakan.co.jp/about-seasons)',
      '[乐天旅行 · 同房型单人及双人价格](https://hotel.travel.rakuten.co.jp/hotelinfo/plan/15967)',
    ],
  },
  {
    id: 'onsen-dogo-miyu',
    nameZh: '道后温泉道后御汤',
    nameJa: '道後温泉 道後御湯',
    shortName: '道后御汤',
    region: 'chugoku-shikoku',
    prefecture: '爱媛县',
    city: '松山市',
    springType: '碱性单纯温泉',
    springNotes:
      '从道后温泉引汤，客室露天采用放流式供水。最上层另设面向松山市街的展望浴场。泉水清澈，馆方强调柔滑触感。',
    waterProfile: {
      silkySkin: 90,
      mineralRich: 46,
      snowView: 16,
      privacy: 99,
      kaiseki: 94,
    },
    privateBathMode: 'in-room-rotenburo',
    roomBath: 'open-air',
    bathDetail:
      '所有客房均配专用温泉露天风吕和露台，房内浴池可全天使用。希望独享室外温泉时，选房重点是面积、露台及眺望方向。',
    reservationTimeline:
      '建议提前2至4个月查询周末和节假日。单客应先确认两餐方案能否以一人预订。官网常见的单人旅行方案只含早餐，12岁及以下儿童不接待。',
    mealTimes: {
      dinner: '18:00–19:30开始',
      breakfast: '07:30–09:00开始',
      notes:
        '在2楼餐厅tachibana用餐。晚餐21:30结束，早餐10:00结束。选购「御湯スタンダード・朝夕付」可享御汤会席。',
    },
    singleRoomBudgetJpy: {
      min: 61900,
      max: 68500,
      estimate: 68500,
      basis: 'inquiry',
      roomJa: 'スーペリア 温泉露天風呂付和洋室',
      calculation:
        '52平方米Superior单住含早餐的公开价格为48,700至55,300日元。以同房型双人两餐起价与双人含早起价的每人差额13,200日元估算晚餐，得到独住两餐备款范围。须先确认单人会席供应及总价。',
      extraBathFeeJpy: 0,
    },
    twinShareNote:
      'Superior双人入住标准晚早两餐每人45,400至47,600日元，整间90,800至95,200日元。双人含早餐方案每人32,200日元起。',
    winterHighlight:
      '松山冬天积雪机会较低。适合傍晚从露台看城下町点灯，随后在房内泡温泉，夜间再步行去看道后温泉本馆的外观。',
    summerHighlight:
      '早晨去绿树环绕的道后公园和汤筑城遗址，午后回房拉开露台门，等山风吹过再入浴。',
    seasonTag: { winter: '城下町夜景', summer: '道后公园' },
    seasonOrder: { winter: 12, summer: 11 },
    tattooPolicy:
      '官网禁止有刺青、纹身的客人使用公共展望浴场，未公布遮盖贴例外。每间房均有专用露天温泉，预订时可直接说明只使用客室浴池。',
    nearestStationAccess:
      '伊予铁道路面电车道后温泉站步行约5至6分钟。旅馆在小高地上，携带大件行李时可乘出租车到门前。',
    bookingUrl: 'https://www.489pro.com/asp/489/menu.asp?id=38162033',
    bookingNotice:
      '道后御汤、茶玻瑠、ふなや是三家不同旅馆。选择时请核对浴池所在位置及是否引入道后温泉。',
    nearbyStays: [
      {
        nameZh: '道后温泉茶玻瑠',
        nameJa: '道後温泉 茶玻瑠',
        description:
          '本馆客室浴缸使用普通热水，屋顶展望露天为公共浴场。另馆「CHAHARU離れ 道後夢蔵」设引温泉的独立内汤，适合接受室内私浴的旅客。',
        budgetNote:
          '本馆公开单住含早餐方案约14,300日元起。双人入住8至10叠和室含自助晚早餐每人17,600至28,600日元。单住含两餐须另询。',
        mealTimes:
          '晚餐18:00至19:30开始，早餐06:30至09:00。晚餐时段在入住时确定。',
        tattooPolicy:
          '本馆官网明确禁止纹身客使用大浴场及展望露天。希望独立泡温泉可咨询道后梦藏客室内汤。',
        bookingUrl: 'https://www.chaharu.com/',
        sources: [
          '[茶玻瑠 · 客室水源、餐时与纹身规定](https://www.chaharu.com/faq/)',
          '[茶玻瑠 · 公共温泉](https://www.chaharu.com/spa/)',
          '[乐天旅行 · 茶玻瑠住宿价格](https://hotel.travel.rakuten.co.jp/hotelinfo/plan/17668)',
        ],
      },
      {
        nameZh: '道后温泉鲋屋',
        nameJa: '道後温泉 ふなや',
        description:
          '部分特别室配直接引入道后温泉的桧木内汤。两处公共浴场各有露天及桑拿，选房时请确认「温泉引き湯付き」字样。',
        budgetNote:
          '普通房与温泉特别室分开定价。独住温泉特别室时请指定日文房型、入住日期及两餐，取得一位成人的书面总价。',
        mealTimes:
          '预订房内用餐或餐厅用餐前确认该套餐的晚餐开始时间与早餐场次。道后温泉站步行即可到达。',
        tattooPolicy:
          '客室桧木温泉内汤提供独立空间。大浴场和遮盖贴的限制请直接向旅馆确认。',
        bookingUrl: 'https://www.dogo-funaya.co.jp/',
        sources: [
          '[ふなや · 温泉桧木浴池](https://www.dogo-funaya.co.jp/guestroom/type2.html)',
          '[ふなや · 公共浴场](https://www.dogo-funaya.co.jp/facility/onsen.html)',
          '[近畿日本旅行 · 设施与私浴信息](https://www.knt.co.jp/highclass/yado/planlist/S380027/)',
        ],
      },
    ],
    sources: [
      '[道后御汤 · 客室温泉与展望风吕](https://www.dogomiyu.jp/hotspring/)',
      '[道后御汤 · 住宿、餐时及纹身规定](https://www.dogomiyu.jp/faq/)',
      '[道后御汤 · 房型和全天客室露天](https://www.dogomiyu.jp/guestroom/)',
      '[乐天旅行 · 单住含早及双人两餐](https://hotel.travel.rakuten.co.jp/hotelinfo/plan/165194)',
      '[爱媛观光 · 道后公园](https://www.iyokannet.jp/spot/1512)',
    ],
  },
  {
    id: 'onsen-unzen-kyushu-hotel',
    nameZh: '云仙九州酒店',
    nameJa: '雲仙九州ホテル',
    shortName: '云仙九州',
    region: 'kyushu',
    prefecture: '长崎县',
    city: '云仙市',
    springType: '酸性硫磺泉',
    springNotes:
      '云仙温泉具有明显的硫磺特征。天气和季节会影响自然涌出的水量和水温，酒店说明可能加水、加热。入浴前应取下金属饰品。',
    waterProfile: {
      silkySkin: 53,
      mineralRich: 98,
      snowView: 52,
      privacy: 99,
      kaiseki: 89,
    },
    privateBathMode: 'in-room-rotenburo',
    roomBath: 'semi-open-air',
    bathDetail:
      '酒店没有大浴场，全房配温泉半露天浴室。宿泊栋部分房型正对云仙地狱，另有注明无眺望的房间。部分离馆还配独立露台露天和桑拿。',
    reservationTimeline:
      '建议提前3至5个月查询正对云仙地狱的露台房，单客可直接查「テラスプレミアキング」。办理入住后使用自己的浴室，无需另行排队。',
    mealTimes: {
      dinner: '18:00–21:00',
      breakfast: '07:00–09:30',
      notes:
        '主餐厅1917提供晚餐与早餐。入住时核对实际入席时间，预计18:00后到达应提前联系。公共休息室的营业时间另计。',
    },
    singleRoomBudgetJpy: {
      min: 62700,
      max: 91300,
      estimate: 80000,
      basis: 'published',
      roomJa: '温泉半露天風呂付 テラスプレミアキング 3階',
      calculation:
        '三楼61.9平方米露台特大床房，成人一位独住并含两餐。价格取同一房型的公开两餐档位，特价期间另有折扣。',
      extraBathFeeJpy: 0,
    },
    twinShareNote:
      '同一三楼露台特大床房，两人入住每人45,100至59,400日元，整间90,200至118,800日元。离馆露台露天及桑拿房另计。',
    winterHighlight:
      '低温时云仙地狱的蒸汽很醒目。遇到合适天气，可往仁田峠看雾凇。半露天浴室有遮蔽，适合在寒风中慢慢调节入浴时间。',
    summerHighlight:
      '云仙是九州山间避暑地。早晨看地狱蒸汽穿过新绿，白天沿林间步道散步，傍晚回房享受露台上的凉风。',
    seasonTag: { winter: '雾凇与白烟', summer: '高原避暑' },
    seasonOrder: { winter: 10, summer: 1 },
    tattooPolicy:
      '全房设独立温泉浴室，馆内没有公共大浴场，因此没有公共浴池的遮盖贴环节。公共区域着装及住宿要求仍按馆规执行。',
    nearestStationAccess:
      'JR谏早站乘岛铁巴士前往云仙，约80分钟，在「お山の情報館前」下车步行约1分钟。雪天上山须留足换乘时间。',
    bookingUrl: 'https://d-reserve.jp/GSEA001F01300/GSEA001A01?hotelCode=0000003536',
    sources: [
      '[云仙九州酒店 · 半露天、泉质与调温](https://kyushuhtl.co.jp/faq)',
      '[云仙九州酒店 · 房型](https://kyushuhtl.co.jp/rooms)',
      '[云仙九州酒店 · 1917餐厅](https://kyushuhtl.co.jp/meal)',
      '[云仙九州酒店 · 交通](https://kyushuhtl.co.jp/access)',
      '[乐天旅行 · 露台房单人及双人两餐](https://hotel.travel.rakuten.co.jp/hotelinfo/plan/4915)',
      '[云仙温泉观光协会 · 四季](https://unzenonsen.unzen.org/principle/seasons/)',
    ],
  },
  {
    id: 'onsen-ureshino-wataya-besso',
    nameZh: '嬉野温泉和多屋别庄',
    nameJa: '嬉野温泉 和多屋別荘',
    shortName: '和多屋别庄',
    region: 'kyushu',
    prefecture: '佐贺县',
    city: '嬉野市',
    springType: '钠－碳酸氢盐・氯化物泉',
    springNotes:
      '自家源泉，低张性弱碱性高温泉，源泉温度约85℃。嬉野温泉以柔滑水感闻名，实际入浴温度由浴池调节。',
    waterProfile: {
      silkySkin: 99,
      mineralRich: 81,
      snowView: 12,
      privacy: 97,
      kaiseki: 89,
    },
    privateBathMode: 'in-room-rotenburo',
    roomBath: 'open-air',
    bathDetail:
      '可选雅馆「やよい」桧木内汤加独立露天、花鸟苑「桃」岩石露天等房型。部分雅馆客房须走较陡的楼梯，行动不便者请先确认路线。',
    reservationTimeline:
      '建议提前2至4个月查露天房。预订时指定带露天的客房和晚餐档位，入住后直接使用房内浴池。公共贷切区域恢复营业前，不把它计入行程。',
    mealTimes: {
      dinner: '17:30–19:00',
      breakfast: '07:00–09:30',
      notes:
        '对应李荘庵佐贺牛与若楠猪涮锅方案，晚餐固定17:30开始、用餐90分钟，不能改时。早餐最晚09:00入场，形式由旅馆安排。',
    },
    singleRoomBudgetJpy: {
      min: 46200,
      max: 47300,
      estimate: 47000,
      basis: 'published',
      roomJa: 'みやび館「やよい」檜内風呂・露天風呂付和室6畳',
      calculation:
        '雅馆弥生六叠和室，一位成人独住，含温泉汤豆腐、佐贺牛和若楠猪涮锅晚餐及次日早餐。客室浴池已含在房费内。',
      extraBathFeeJpy: 0,
    },
    twinShareNote:
      '同房同餐方案，两人入住每人28,600至31,900日元，整间57,200至63,800日元。花鸟苑和水明庄采用其他房价。',
    winterHighlight:
      '嬉野冬天较少积雪。清晨泡完柔滑的温泉，早餐尝尝用温泉水烹制的汤豆腐，再沿嬉野川慢走。',
    summerHighlight:
      '白天看层层茶园和嬉野川两岸绿意，回馆品嬉野茶。晚餐选早场，饭后还有时间在自己的露台上休息。',
    seasonTag: { winter: '温泉汤豆腐', summer: '茶园与河风' },
    seasonOrder: { winter: 11, summer: 12 },
    tattooPolicy:
      '独立客室露天提供私密入浴空间。官网温泉页未列大浴场纹身贴尺寸或通用许可。需要进入公共浴场的旅客请在订房前确认。',
    nearestStationAccess:
      '西九州新干线嬉野温泉站乘出租车约5分钟。酒店提供固定班次预约接送，官网交通页可申请。嬉野巴士中心步行约10分钟。',
    bookingUrl: 'https://wataya.co.jp/?locale=ja&tripla_booking_widget_open=search',
    bookingNotice:
      '官网温泉页注明贷切风吕暂时休业。选购私汤住宿请确认客房名称含「露天風呂付」。',
    sources: [
      '[和多屋别庄 · 泉质与贷切休业公告](https://www.wataya.co.jp/wataya/hotspring/)',
      '[和多屋别庄 · 客室目录](https://www.wataya.co.jp/wataya/room/)',
      '[和多屋别庄 · 花鸟苑露天房](https://www.wataya.co.jp/wataya/room/roten2/)',
      '[乐天旅行 · 弥生房型、两餐时间及人数报价](https://hotel.travel.rakuten.co.jp/hotelinfo/plan/40527?f_camp_id=1265222)',
      '[和多屋别庄 · 预约接送](https://wataya.co.jp/access/)',
      '[和多屋别庄 · 嬉野川与茶乡](https://www.wataya.co.jp/about/)',
      '[Onsen Guide · 纹身规定公开情况](https://tattooallowedonsen.com/ureshino/wataya-besso/)',
    ],
  },
  {
    id: 'onsen-echigoyuzawa-shosenkaku-kagetsu',
    nameZh: '越后汤泽松泉阁花月',
    nameJa: '越後湯沢温泉 松泉閣 花月',
    shortName: '松泉阁花月',
    region: 'chubu',
    prefecture: '新潟县',
    city: '汤泽町',
    springType: '单纯温泉',
    springNotes:
      '官网标示源泉温度59.2℃。公共浴场采用源泉放流配合过滤循环，独占「だんらん」使用100%源泉放流，部分客室露天同样采用放流式。',
    waterProfile: {
      silkySkin: 78,
      mineralRich: 55,
      snowView: 99,
      privacy: 95,
      kaiseki: 93,
    },
    privateBathMode: 'both',
    roomBath: 'open-air',
    bathDetail:
      '可直接选「立」「居」等露天客室。普通房也可预订带桧木内汤与露天的「だんらん」，适合控制独住预算。',
    kashikiri: {
      method: 'advance',
      feeJpy: 2200,
      durationMinutes: 45,
      hours: '14:00起，末次23:00开始',
      instructions:
        '可事先联系旅馆，或在23:00前向前台登记。部分普通客房套餐注明15:00起使用，含贷切方案通常在入住时协商具体场次。',
    },
    reservationTimeline:
      '滑雪季建议提前4至6个月，初夏提前2个月查房。订普通房后先问「だんらん」的空位；选含贷切套餐时，办理入住即确认45分钟时段。',
    mealTimes: {
      dinner: '最晚19:00开始',
      breakfast: '07:30／08:00／08:30',
      notes:
        '晚餐为旬彩创作会席，超过18:00抵达应提前联系，19:00后无法开餐。早餐场次依套餐及当天安排，以入住时确认的时间为准。',
    },
    singleRoomBudgetJpy: {
      min: 37400,
      max: 44000,
      estimate: 40000,
      basis: 'published',
      roomJa: 'お一人様プラン スタンダード和室',
      calculation:
        '一人旅行「旬菜創作会席 花」两餐方案，标准和室37,400日元起，新现代客房44,000日元起。普通客房另计一次独占浴室。',
      extraBathFeeJpy: 2200,
    },
    twinShareNote:
      '双人花会席方案，标准和室每人28,050日元起，新现代客房每人33,550日元起。带客室露天的房型另有较高房价。',
    winterHighlight:
      '越后汤泽是积雪丰厚的温泉小镇。可选傍晚的贷切露天，在灯光下看雪，第二天早餐后再出发滑雪。',
    summerHighlight:
      '搭汤泽高原缆车看山顶绿野，回到温泉街吃笹团子。花月夏季早餐还会供应自家菜园采收的蔬菜。',
    seasonTag: { winter: '雪国露天', summer: '高原绿野' },
    seasonOrder: { winter: 2, summer: 8 },
    tattooPolicy:
      '公开资料未列公共浴场统一纹身贴政策。可事前预订独占浴室或选择客室露天，同时确认个人纹身是否影响住宿及其他公共区域使用。',
    nearestStationAccess:
      '上越新干线JR越后汤泽站步行约5分钟。大雪天从车站出来先整理行李，拉杆箱在积雪路面移动较慢。',
    bookingUrl: 'https://reserve.489ban.net/client/kagetu/0/plan',
    sources: [
      '[松泉阁花月 · 贷切时间和泉质](https://www.shousenkaku-kagetsu.com/spa/)',
      '[松泉阁花月 · 客室露天](https://www.shousenkaku-kagetsu.com/room/)',
      '[松泉阁花月 · 花会席与末次晚餐](https://reserve.489ban.net/client/kagetu/0/detail/1284648)',
      '[松泉阁花月 · 含贷切的两餐方案](https://reserve.489ban.net/client/kagetu/0/detail/1097150)',
      '[Jalan · 单人花会席方案](https://www.jalan.net/yad343953/plan/plan00968497/)',
      '[Jalan · 双人花会席方案](https://www.jalan.net/yad343953/plan/plan04378409/)',
      '[Jalan · 早餐场次](https://www.jalan.net/yad343953/plan/plan04379427/)',
      '[松泉阁花月 · 四季与交通](https://www.shousenkaku-kagetsu.com/kankou/seasons.html)',
      '[松泉阁花月 · 车站步行路线](https://www.shousenkaku-kagetsu.com/access/)',
    ],
  },
  {
    id: 'onsen-ginzan-fujiya',
    nameZh: '银山温泉藤屋',
    nameJa: '銀山温泉 八室の宿 藤屋',
    shortName: '藤屋',
    region: 'tohoku',
    prefecture: '山形县',
    city: '尾花泽市',
    springType: '钠－氯化物・硫酸盐泉',
    springNotes:
      '藤屋公布的泉质为钠－氯化物・硫酸盐泉，五间浴室均为源泉放流。银山温泉街的雪景主要从客室或临河街道欣赏。',
    waterProfile: {
      silkySkin: 77,
      mineralRich: 90,
      snowView: 99,
      privacy: 96,
      kaiseki: 97,
    },
    privateBathMode: 'reservable-kashikiri',
    roomBath: 'none',
    bathDetail:
      '全馆仅八间客房，五间独占浴室包括桧叶木、地下、石、竹及半露天浴室。全部按空位使用，没有公共大浴场，也没有预先购买固定时段的程序。',
    kashikiri: {
      method: 'vacancy',
      feeJpy: 0,
      durationMinutes: null,
      hours: '24小时，空室即用',
      instructions:
        '查看浴室是否空闲，进入后按馆方指引锁门。没有固定时长限制。热门半露天有人时可先体验其余浴室，离开时恢复可用状态。',
    },
    reservationTimeline:
      '官网于入住日前150天的日本时间00:00开放预订，约提前5个月。繁忙日期可能半小时内售完。单人如无法在线选择人数，应直接联系旅馆。订房后另预约车站接送。',
    officialBookingDays: 150,
    mealTimes: {
      dinner: '18:00–19:00',
      breakfast: '08:00–09:00',
      notes:
        '标准方案晚早餐通常在客室享用。入住15:00起，最晚18:00抵达。希望享用部分欢迎饮品特典时，需在16:30前入住。',
    },
    singleRoomBudgetJpy: {
      min: 82000,
      max: 86000,
      estimate: 86000,
      basis: 'formula',
      roomJa: '藤屋スタンダードナンバー Type C',
      calculation:
        '官网接受单住，原则上收取两人住宿总额再扣除一人餐费。C型平日扣减前82,000日元、休前日86,000日元。最终独住两餐总价为上述金额减旅馆核定的一人餐费，旺季附加费另计。',
      extraBathFeeJpy: 0,
    },
    twinShareNote:
      '标准C型两人入住每人平日41,000、休前日43,000日元。B型每人48,000或50,000日元，A型每人59,000或61,000日元。均为含两餐价格。',
    winterHighlight:
      '傍晚煤气灯亮起后，从面向银山川的客房看覆雪木楼。入浴可选半露天或竹浴室。冬季部分山道封闭，夜里沿河散步要留意结冰。',
    summerHighlight:
      '从温泉街走向白银瀑布，树荫、流水和石桥连成一段清凉的散步路线。回馆后可按空位轮流体验五间独占浴室。',
    seasonTag: { winter: '煤气灯雪街', summer: '白银瀑布' },
    seasonOrder: { winter: 1, summer: 10 },
    tattooPolicy:
      '馆内五间浴室均为独立使用，没有与陌生浴客共用的大浴场。官网没有公布贴纸要求，纹身旅客可在询问单人房价时一起确认住宿规定。',
    nearestStationAccess:
      '山形新干线大石田站至银山温泉约30分钟车程。旅馆预约接送通常在13:30、15:30左右发车，返程约10:30从银山温泉出发。',
    bookingUrl: 'https://tabichat.jp/engine/hotels/fujiyaginzan',
    bookingNotice:
      '旅馆不接受临时占房或取消候补，取消后空房会自动回到订房系统。官方询价表可用于确认单住扣减金额。',
    sources: [
      '[藤屋 · 五间独占温泉及泉质](https://www.fujiya-ginzan.com/bath)',
      '[藤屋 · 空室即用制度](https://www.fujiya-ginzan.com/)',
      '[藤屋 · 单住结算公式](https://www.fujiya-ginzan.com/qa)',
      '[藤屋 · A、B、C型官方价表](https://www.fujiya-ginzan.com/plan_abc)',
      '[藤屋 · 提前150天与单人询价](https://www.fujiya-ginzan.com/inquiry)',
      '[藤屋 · 订房及候补须知](https://www.fujiya-ginzan.com/reservations/)',
      '[一休 · 标准C型房内餐时](https://www.ikyu.com/00001357/11392801/10235025/)',
      '[藤屋 · 车站接送](https://www.fujiya-ginzan.com/access)',
      '[银山温泉协会 · 四季散步路线](https://www.ginzanonsen.jp/ginzan/walk.html)',
    ],
  },
  {
    id: 'onsen-hakone-gora-suiun',
    nameZh: '箱根强罗雪月花别邸翠云',
    nameJa: '強羅温泉 雪月花 別邸 翠雲',
    shortName: '翠云',
    region: 'kanto',
    prefecture: '神奈川县',
    city: '箱根町',
    springType: '钠・钙－氯化物・碳酸氢盐泉',
    springNotes:
      '馆方标示低张性、中性、高温泉，源泉名为翠玉之汤。全房配天然温泉露天。浴池附近地面较滑，起身和行走时宜放慢动作。',
    waterProfile: {
      silkySkin: 87,
      mineralRich: 79,
      snowView: 50,
      privacy: 99,
      kaiseki: 93,
    },
    privateBathMode: 'both',
    roomBath: 'open-air',
    bathDetail:
      '全43间客房均有天然温泉露天。中庭外另有岩石、陶器、桧木三间独占露天。独占露天没有洗浴区，请先在客房完成清洗。',
    kashikiri: {
      method: 'vacancy',
      feeJpy: 0,
      durationMinutes: 45,
      hours: '15:00–次日01:00、05:00–10:00',
      instructions:
        '无需预约，查看中庭入口的使用指示灯。空闲即可使用，每次建议约45分钟。凌晨01:00至05:00关闭，房内浴池可作为备选。',
    },
    reservationTimeline:
      '建议提前2至4个月查询露天和洋室，连休和红叶季提前4至6个月。优先查单人两餐方案。到店先确认晚餐场次，再根据中庭指示灯安排独占露天。',
    mealTimes: {
      dinner: '17:30–19:30开始',
      breakfast: '07:00–09:00开始',
      notes:
        '标准馆内会席及单人方案通常每30分钟一场，入住时按顺序选择。早餐可选日式或西式。外部寿司餐厅联动方案有另外的时段。',
    },
    singleRoomBudgetJpy: {
      min: 70725,
      max: 71875,
      estimate: 71500,
      basis: 'published',
      roomJa: '天然温泉露天風呂付 庭側和洋室38平米',
      calculation:
        '「贅沢一人旅」两餐方案，庭院侧38平方米和洋室的公开单人价格。相同单人套餐中的36平方米大床房另见66,125至67,275日元。',
      extraBathFeeJpy: 0,
    },
    twinShareNote:
      '同面积庭院侧和洋室的外部餐厅联动两餐方案，两人入住每人52,580至63,580日元。餐厅与单人馆内会席方案不同，比较时同时核对餐别。',
    winterHighlight:
      '遇上箱根山区降雪，清早可从客室露天看庭院覆雪。无雪时也适合在冷空气里试试桧木和陶器两种独占浴池。',
    summerHighlight:
      '初夏搭箱根登山电车看沿线绣球花，再去强罗公园散步。午后回到树木环绕的中庭，按指示灯选择独占露天。',
    seasonTag: { winter: '庭院晨汤', summer: '绣球花列车' },
    seasonOrder: { winter: 7, summer: 7 },
    tattooPolicy:
      '官网明确禁止有刺青者进入大浴场，同时明确建议使用客室浴池或三间免费贷切风吕。未列公共大浴场遮盖贴豁免。',
    nearestStationAccess:
      '箱根登山电车强罗站步行约5分钟，或登山缆车公园下站步行约1分钟。13:45至18:00可到强罗站附近的姐妹馆季之汤雪月花前台申请接送。',
    bookingUrl: 'https://dormy-hotels.com/resort/hotels/suiun/',
    sources: [
      '[翠云 · 泉质、独占使用及纹身规定](https://dormy-hotels.com/resort/hotels/suiun/faq/)',
      '[翠云 · 三间独占露天](https://dormy-hotels.com/resort/hotels/suiun/hotspring/)',
      '[翠云 · 全房天然温泉露天](https://dormy-hotels.com/resort/hotels/suiun/facilities/)',
      '[翠云 · 交通接送](https://dormy-hotels.com/resort/hotels/suiun/access/)',
      '[乐天旅行 · 奢享单人两餐方案](https://hotel.travel.rakuten.co.jp/hotelinfo/plan/165555/?f_camp_id=4251928&f_teikei=)',
      '[乐天旅行 · 双人及餐厅联动价格](https://hotel.travel.rakuten.co.jp/hotelinfo/plan/165555)',
      '[一休 · 早餐场次](https://www.ikyu.com/00002608/)',
      '[箱根观光协会 · 绣球花季](https://www.hakone.or.jp/8201)',
    ],
  },
];

export type OnsenEtiquetteIcon =
  | 'basket'
  | 'shower'
  | 'towel'
  | 'hair'
  | 'hydrate'
  | 'yukata'
  | 'key'
  | 'curtain';

export interface OnsenEtiquetteCard {
  id: OnsenEtiquetteIcon;
  title: string;
  japanese: string;
  description: string;
  tip: string;
}

export const ONSEN_ETIQUETTE_CARDS: OnsenEtiquetteCard[] = [
  {
    id: 'basket',
    title: '在脱衣室安置衣物',
    japanese: '脱衣かご',
    description:
      '先认清入口的男女标识，再把衣物折好放进同一个篮子或储物柜。将手机和贵重物品锁好，记住柜号，把钥匙固定在手腕上。',
    tip: '脱衣室和浴场内收起手机与相机。大浴巾留在更衣区。',
  },
  {
    id: 'shower',
    title: '先清洗，再慢慢入池',
    japanese: 'かけ湯',
    description:
      '坐在洗浴凳上洗净身体，彻底冲掉泡沫。用小桶舀温水，从脚和四肢开始适应水温，最后缓慢进入浴池。',
    tip: '冲洗时留意水花方向。只有浴池的贷切风吕，应先在客房洗净。',
  },
  {
    id: 'towel',
    title: '毛巾始终留在水面外',
    japanese: 'タオルを湯船に入れない',
    description:
      '小毛巾可以在走动时遮挡，也可以拧干后放在头顶或指定置物处。池中不要漂着毛巾，不在温泉水里揉洗衣物。',
    tip: '离开湿区前，用拧干的小毛巾擦去身上的水滴。',
  },
  {
    id: 'hair',
    title: '长发盘起，头部离水',
    japanese: '髪をまとめる',
    description:
      '长发用发圈盘到后脑勺上方，确认发尾不会垂进温泉。入浴时避免潜水、游泳，也不要把脸浸在池水里。',
    tip: '随身带一根发圈。使用硫磺泉前摘下容易变色的金属饰品。',
  },
  {
    id: 'hydrate',
    title: '短泡休息，记得补水',
    japanese: 'こまめに水分補給',
    description:
      '入浴前后都要补水。初次可从3至10分钟开始，习惯后可把15分钟作为起身休息的提醒。水温很高时应更早离池。',
    tip: '头晕、心慌或不适时立即停止入浴并寻求帮助。饮酒后避免泡汤。',
  },
  {
    id: 'yukata',
    title: '浴衣左襟压右襟',
    japanese: '右前・左の衿が上',
    description:
      '从穿衣人自己的左右判断。先把自己的右襟贴向身体，再把左襟盖在右襟外面，最后系好腰带。男女穿法相同。',
    tip: '正面看，最外层衣襟从画面右上方斜向左下方。不要反穿。',
  },
  {
    id: 'key',
    title: '准时离开，归还钥匙',
    japanese: '時間厳守・鍵の返却',
    description:
      '有预约时段的私汤，应提前到场，把更衣、整理和退场时间留在预约范围内。结束后按馆规归还钥匙或使用牌。',
    tip: '空室即用型浴池，出门时确认门锁和使用指示已恢复空闲。',
  },
  {
    id: 'curtain',
    title: '早晚重新确认男女汤',
    japanese: '男女入れ替え',
    description:
      '一些旅馆夜间清扫后会互换男女浴场。第二天早晨再次入浴，请看门帘上的「男湯」「女湯」和入口时刻表。',
    tip: '以文字和现场指示为准。更换浴场时，入口与昨晚可能不同。',
  },
];

export const ONSEN_ETIQUETTE_SOURCES: OnsenSource[] = [
  '[日本政府观光局 · 温泉入浴礼仪](https://www.japan.travel/en/my/story/onsen-in-japan-etiquette-guide/)',
  '[日本政府观光局 · 洗浴文化](https://www.japan.travel/en/us/blog/enjoy-bath-culture-in-japan/)',
  '[日本环境省 · 温泉入浴时间与补水](https://www.env.go.jp/nature/onsen/docs/zentaiban.pdf#page=8)',
  '[日本旅馆协会 · 浴衣穿法](https://www.ryokan.or.jp/past/english/yukata/index.html)',
  '[丰冈观光协会 · 左襟与右襟](https://toyooka-tourism.com/news/25461/)',
  '[大原山庄 · 男女浴场轮换](https://www.ohara-sansou.com/ohuro/index.php)',
  '[松泉阁花月 · 限时独占浴室](https://www.shousenkaku-kagetsu.com/spa/)',
];
