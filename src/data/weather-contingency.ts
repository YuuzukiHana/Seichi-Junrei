import type { RegionId, Season } from '../types/travel';

export type WeatherHazardType =
  | 'blizzard'
  | 'typhoon'
  | 'heavy-rain'
  | 'high-wind';

export type WeatherPlaybookFamily = Exclude<WeatherHazardType, 'high-wind'>;

export type WeatherStatusCategory = 'jr' | 'ferry' | 'ropeway' | 'weather';

export interface WeatherResource {
  readonly name: string;
  readonly url: `https://${string}`;
}

export interface WeatherStatusLink extends WeatherResource {
  readonly id: string;
  readonly category: WeatherStatusCategory;
  readonly description: string;
  readonly regions: readonly RegionId[];
}

export const WEATHER_LINKS_VERIFIED_ON = '2026-12-26';

export const OFFICIAL_STATUS_LINKS = [
  {
    id: 'jr-hokkaido',
    category: 'jr',
    name: 'JR 北海道',
    url: 'https://www3.jrhokkaido.co.jp/webunkou/',
    description: '按道央、道南、道北、道东及北海道新干线查询。宗谷本线重点查看道北，机场列车查看札幌近郊。',
    regions: ['hokkaido', 'tohoku'],
  },
  {
    id: 'jr-east',
    category: 'jr',
    name: 'JR 东日本',
    url: 'https://traininfo.jreast.co.jp/train_info/service.aspx',
    description: '分别查看关东、东北、信越、在来线特急及新干线。五能线与东北新干线需要分开确认。',
    regions: ['tohoku', 'kanto', 'chubu', 'hokkaido'],
  },
  {
    id: 'jr-central',
    category: 'jr',
    name: 'JR 东海',
    url: 'https://traininfo.jr-central.co.jp/shinkansen/pc/ja/index.html',
    description: '东海道、山阳新干线运行地图。选择车站或车次查看发车、到达实绩及预计时间。',
    regions: ['kanto', 'chubu', 'kansai', 'chugoku-shikoku'],
  },
  {
    id: 'jr-west',
    category: 'jr',
    name: 'JR 西日本',
    url: 'https://trafficinfo.westjr.co.jp/',
    description: '查看近畿、北陆、中国地区及相关新干线。留意计划停运、区间折返和替代运输公告。',
    regions: ['chubu', 'kansai', 'chugoku-shikoku', 'kyushu'],
  },
  {
    id: 'jr-shikoku',
    category: 'jr',
    name: 'JR 四国',
    url: 'https://www.jr-shikoku.co.jp/info/',
    description: '重点确认濑户大桥线、予赞线、土赞线及跨区特急。强风期间也要核对列车终到站变化。',
    regions: ['chugoku-shikoku'],
  },
  {
    id: 'jr-kyushu',
    category: 'jr',
    name: 'JR 九州',
    url: 'https://www.jrkyushu.co.jp/trains/info/',
    description: '按福冈、佐贺长崎、熊本等地区查询，九州新干线与西九州新干线设有独立入口。',
    regions: ['kyushu', 'chugoku-shikoku'],
  },
  {
    id: 'seikan-ferry',
    category: 'ferry',
    name: '青函渡轮',
    url: 'https://www.seikan-ferry.co.jp/',
    description: '函馆与青森之间的青函フェリー。查看首页轮播区后的运行状态，再核对减班、检修及预约公告。',
    regions: ['hokkaido', 'tohoku'],
  },
  {
    id: 'heartland-ferry',
    category: 'ferry',
    name: 'Heart Land Ferry · 心兰渡轮',
    url: 'https://heartlandferry.jp/status/',
    description: '稚内、利尻岛鸳泊港、礼文岛香深港。逐班显示运行决定、停航及决定时间，往返需分别查看。',
    regions: ['hokkaido'],
  },
  {
    id: 'tomogashima-ferry',
    category: 'ferry',
    name: '友之岛汽船',
    url: 'https://tomogashimakisen.com/main/category/operation-contact',
    description: '和歌山加太港至友之岛。直接查看按日期排列的運航連絡，区分全天停航、临时停航和固定休航。',
    regions: ['kansai'],
  },
  {
    id: 'miyajima-ferry',
    category: 'ferry',
    name: 'JR 西日本宫岛渡轮',
    url: 'https://jr-miyajimaferry.co.jp/',
    description: '首页「本日の運航状況」显示宫岛口至宫岛运行情况。高潮可能改变大鸟居航线，车辆运输另查公告。',
    regions: ['chugoku-shikoku'],
  },
  {
    id: 'maya-ropeway',
    category: 'ropeway',
    name: '摩耶山缆车 · Maya Viewline',
    url: 'https://koberope.jp/maya',
    description: '神户摩耶山登山缆车和空中索道分别显示当日营业时间及运行状态，两段都要确认。',
    regions: ['kansai'],
  },
  {
    id: 'jma-warning',
    category: 'weather',
    name: '日本气象厅 · 大雪与气象警报',
    url: 'https://www.jma.go.jp/bosai/warning/',
    description: '按市町村查看大雪、暴风雪、暴风、波浪、大雨、滑坡和高潮等警报。刷新页面确认最新发布时刻。',
    regions: [],
  },
  {
    id: 'jma-typhoon',
    category: 'weather',
    name: '日本气象厅 · 台风路径',
    url: 'https://www.jma.go.jp/bosai/map.html#contents=typhoon',
    description: '查看台风当前位置、预测路径、暴风范围及未来影响。结合所在地警报判断返回时间和住宿安排。',
    regions: [],
  },
  {
    id: 'safety-tips',
    category: 'weather',
    name: 'Safety Tips · 中文防灾指南',
    url: 'https://www.jnto.go.jp/safety-tips/chs/app.html',
    description: '日本观光厅监修的多语言防灾应用。提供下载入口、灾害推送、避难流程及应急沟通辅助。',
    regions: [],
  },
] as const satisfies readonly WeatherStatusLink[];

export type WeatherStatusLinkId = (typeof OFFICIAL_STATUS_LINKS)[number]['id'];

export interface WeatherIndoorCity {
  readonly city: string;
  readonly indoorBackupSpots: readonly [
    string,
    string,
    string,
    ...string[],
  ];
}

export interface HighWindResponse {
  readonly triggerSignal: string;
  readonly immediateAction: string;
}

export interface RegionalWeatherPlaybook extends WeatherIndoorCity {
  readonly id: `${RegionId}-${WeatherPlaybookFamily}`;
  readonly region: RegionId;
  readonly hazardType: WeatherHazardType;
  readonly seasonRelevance: readonly [Season, ...Season[]];
  readonly headline: string;
  readonly triggerSignal: string;
  readonly affectedClassicSpots: readonly [string, string, ...string[]];
  readonly first30Minutes: readonly [string, string, string];
  readonly transitRecoveryAction: string;
  readonly gearChecklist: readonly [string, string, string, ...string[]];
  readonly priorityLinks: readonly [WeatherStatusLinkId, ...WeatherStatusLinkId[]];
  readonly localLinks: readonly WeatherResource[];
  readonly highWind?: HighWindResponse;
}

type PlaybookEntry<
  R extends RegionId,
  H extends WeatherPlaybookFamily,
> = RegionalWeatherPlaybook & {
  readonly id: `${R}-${H}`;
  readonly region: R;
  readonly hazardType: H;
} & (H extends 'typhoon' ? { readonly highWind: HighWindResponse } : unknown);

type RegionalTrio<R extends RegionId> = [
  PlaybookEntry<R, 'blizzard'>,
  PlaybookEntry<R, 'heavy-rain'>,
  PlaybookEntry<R, 'typhoon'>,
];

export const WEATHER_HAZARD_LABELS: Readonly<Record<WeatherHazardType, string>> = {
  blizzard: '暴雪',
  'heavy-rain': '暴雨',
  typhoon: '台风',
  'high-wind': '大风',
};

export const WEATHER_HAZARD_SAFETY: Readonly<Record<WeatherHazardType, string>> = {
  blizzard: '暴风雪或白茫天气出现时停止户外移动，进入安全建筑，避免驾车穿越封闭道路及在露天站台长时间等候。',
  'heavy-rain': '远离河川、崖坡、地下空间和积水道路。收到避难指示立即行动，外出已危险时就近采取最安全的防护措施。',
  typhoon: '在暴风到来前完成避难和住宿安排。风雨增强后远离玻璃窗、海岸、港口及临时建筑，勿等待风眼经过。',
  'high-wind': '停止海岸、山顶和桥面活动，远离脚手架、广告牌和树木。不要为抢乘末班船或缆车冒险外出。',
};

export const WEATHER_EMERGENCY_RESOURCES = {
  riskMap: {
    name: '气象厅 · キキクル灾害风险地图',
    url: 'https://www.jma.go.jp/bosai/risk/',
  },
  warningGuide: {
    name: '气象厅 · 2026 年防灾警报说明',
    url: 'https://www.jma.go.jp/jma/kishou/know/bosai/keiho-update2026/index.html',
  },
  visitorHotline: {
    name: 'JNTO · 访日旅客求助说明',
    url: 'https://www.japan.travel/en/plan/hotline/',
  },
  centralLocalRail: {
    name: 'JR 东海 · 在来线',
    url: 'https://traininfo.jr-central.co.jp/zairaisen/index.html',
  },
} as const satisfies Record<string, WeatherResource>;

export const REGIONAL_WEATHER_PLAYBOOKS: readonly [
  ...RegionalTrio<'hokkaido'>,
  ...RegionalTrio<'tohoku'>,
  ...RegionalTrio<'kanto'>,
  ...RegionalTrio<'chubu'>,
  ...RegionalTrio<'kansai'>,
  ...RegionalTrio<'chugoku-shikoku'>,
  ...RegionalTrio<'kyushu'>,
] = [
  {
    id: 'hokkaido-blizzard',
    region: 'hokkaido',
    hazardType: 'blizzard',
    seasonRelevance: ['winter'],
    city: '札幌市',
    headline: '先确定今晚住在哪里，再决定是否继续北上',
    triggerSignal: '所在地或前方区间发布「暴風雪警報」「大雪警報」，JR 北海道公布计划停运，或能见度已无法辨认道路和地标时，立即终止跨城移动。',
    affectedClassicSpots: [
      '宗谷本线旭川至稚内区间及特急宗谷、佐吕别',
      '稚内宗谷岬与北防波堤穹顶周边',
      '网走流冰观光破冰船 Aurora',
      '札幌至新千岁机场快速列车',
      '小樽运河夜景及藻岩山索道',
    ],
    indoorBackupSpots: [
      'AOAO SAPPORO · 狸小路商店街内的都市型水族馆',
      '札幌市青少年科学馆 · 新札幌的互动科学展与天象厅',
      '北海道立近代美术馆 · 北海道绘画与玻璃艺术',
      '大丸札幌店 · 札幌站附近的甜品、餐饮与购物楼层',
      '札幌市钟楼资料馆 · 馆内了解札幌农学校和机械钟历史',
    ],
    first30Minutes: [
      '进入最近的安全建筑，清点同行者与行李。记录当前位置、手机电量和最近一次看到的列车公告。',
      '分别查道北、道东或札幌近郊运行信息。若计划搭机，同时核实机场客运及航班，不把出租车当成必然可达的退路。',
      '联系当晚酒店申请保留房间或续住，通知下一站住宿方。保留车票，向站员说明停运区间并确认可用的后续车次。',
    ],
    transitRecoveryAction: '宗谷本线中断时优先在当前安全城市加住。札幌至旭川的高速巴士也可能因高速公路封闭停驶，须确认道路开放、巴士仍运行及有座位后再预订。网走破冰船停航直接向船公司处理订单。',
    gearChecklist: ['防滑鞋底', '防风保暖外套', '护目镜与手套', '保温水壶', '充电宝', '干燥备用袜'],
    priorityLinks: ['jr-hokkaido', 'heartland-ferry', 'seikan-ferry'],
    localLinks: [
      { name: '网走破冰船 · 当日运行', url: 'https://ms-aurora.com/abashiri/' },
      { name: '北海道中央巴士 · 停运信息', url: 'https://www.chuo-bus.co.jp/support/stop/' },
    ],
  },
  {
    id: 'hokkaido-heavy-rain',
    region: 'hokkaido',
    hazardType: 'heavy-rain',
    seasonRelevance: ['summer', 'winter'],
    city: '小樽市',
    headline: '取消积丹半岛行程，避开山坡与港湾低地',
    triggerSignal: '小樽、余市或积丹发布三级及以上大雨、滑坡相关警报，风险地图显示路线危险度持续上升，或沿海道路出现落石、封路及巴士折返公告时切换。',
    affectedClassicSpots: [
      '积丹半岛神威岬步道与海岸观景台',
      '余市至积丹的沿海巴士和公路',
      '小樽运河、北运河及港口仓库外沿',
      '支笏湖、樽前山登山口与溪谷道路',
    ],
    indoorBackupSpots: [
      '小樽市综合博物馆运河馆 · 室内了解港町与自然历史',
      '日本银行旧小樽支店金融资料馆 · 近代银行建筑与货币展',
      '小樽音乐盒堂本馆 · 堺町的音乐盒与工艺陈列',
      '似鸟美术馆 · 小樽艺术村内的绘画与玻璃艺术展',
    ],
    first30Minutes: [
      '离开运河栏杆、海堤和山体排水沟，避开地下通道。若已在半岛途中，按驾驶员或道路管理方指示就近避险。',
      '查气象厅大雨及滑坡风险，核对小樽至札幌铁路和中央巴士。确认酒店所在街区有无避难指示。',
      '取消尚未出发的神威岬行程，告知预约方当前交通情况。道路风险解除后再选一处同城场馆，提前核实开馆。',
    ],
    transitRecoveryAction: '函馆本线与沿海道路可能同时受影响。只有铁路确认恢复或高速巴士运营方明确放行时才返回札幌。若当晚车次仍未确定，在小樽安全地段续住并保留取消记录。',
    gearChecklist: ['连帽雨衣', '防水鞋', '证件防水袋', '备用上衣', '离线地图', '小型手电'],
    priorityLinks: ['jr-hokkaido', 'seikan-ferry'],
    localLinks: [
      { name: '北海道中央巴士 · 实际运行', url: 'https://www.chuo-bus.co.jp/support/stop/' },
    ],
  },
  {
    id: 'hokkaido-typhoon',
    region: 'hokkaido',
    hazardType: 'typhoon',
    seasonRelevance: ['summer', 'winter'],
    city: '稚内市',
    headline: '先确认离岛返航，再决定是否登船',
    triggerSignal: '台风或其转化的低气压可能影响宗谷海峡，发布暴风、波浪或高潮警报，或船公司将返程标为待定、停航时，取消新的登岛行程。',
    highWind: {
      triggerSignal: '宗谷及利尻、礼文沿岸发布强风或波浪注意报且海况恶化，或 Heart Land Ferry 显示「欠航」「運航見合わせ」时，按停航风险处理。',
      immediateAction: '停止宗谷岬和防波堤拍摄，进入安全建筑。已在岛上的旅客优先联系当前住宿和出发港，切勿前往海堤观察风浪。',
    },
    affectedClassicSpots: [
      '稚内至利尻岛鸳泊港渡轮',
      '稚内至礼文岛香深港及两岛间渡轮',
      '宗谷岬、野寒布岬与海岸步道',
      '神威岬、有珠山空中索道及函馆山夜景',
    ],
    indoorBackupSpots: [
      'T・JOY 稚内 · JR 稚内站 KITAcolor 综合楼内电影院',
      '稚内市桦太纪念馆 · 副港市场建筑内的历史资料展',
      '稚内市青少年科学馆 · 天文、极地与自然科学展示',
      '稚内市立图书馆 · 确认当日开放后使用阅读空间',
    ],
    first30Minutes: [
      '留在当前所在岸或岛上的安全建筑内，记录所在港口和原定去回程班次。若风暴尚未到达，尽早按当地指示完成避难。',
      '逐一核对稚内、鸳泊、香深三个港口的运行决定。向船公司询问返程改班、船票退款及下一次公布时间。',
      '已滞留岛上时立即联系原住宿续住，通知稚内及后续酒店。仍在稚内时取消登岛，重新安排陆路行程。',
    ],
    transitRecoveryAction: '渡轮停航后岛际陆路无法替代。利尻机场航班也会受到天气影响，须独立确认。优先解决住宿、饮食和处方药需求，待船公司明确复航后再重新衔接宗谷本线。',
    gearChecklist: ['防风夹克', '防水背包罩', '个人常用药', '两餐应急食品', '现金', '移动电源'],
    priorityLinks: ['heartland-ferry', 'jr-hokkaido', 'seikan-ferry'],
    localLinks: [
      { name: '有珠山缆车 · 营业与检修', url: 'https://usuzan.hokkaido.jp/ja/' },
    ],
  },
  {
    id: 'tohoku-blizzard',
    region: 'tohoku',
    hazardType: 'blizzard',
    seasonRelevance: ['winter'],
    city: '青森市',
    headline: '撤掉津轻海岸与雪山行程，先保住南下通道',
    triggerSignal: '津轻地区发布暴风雪或大雪警报，五能线宣布停运、津轻铁道变更班次，或八甲田索道因山顶强风停止运行时，立即取消山海联游。',
    affectedClassicSpots: [
      '五能线海岸区间与 Resort 白神观光列车',
      '津轻铁道暖炉列车及金木站斜阳馆接驳',
      '八甲田山缆车、树冰观赏及山岳道路',
      '青森港至函馆港青函渡轮',
    ],
    indoorBackupSpots: [
      '睡魔之家 WA RASSE · 大型睡魔灯笼与祭典文化展',
      '青森县立美术馆 · 奈良美智等青森相关艺术作品',
      '青森县观光物产馆 ASPAM · 青森物产及室内观光展示',
      '青森市民美术展示馆 · 根据当日展览选择短时参观',
    ],
    first30Minutes: [
      '终止前往八甲田山和津轻半岛的户外计划，进入站舍或酒店。确认同行者及下一站住宿联系方式。',
      '先查奥羽本线青森至新青森的接驳，再查东北新干线与五能线。暖炉列车属于津轻铁道，须另查该公司公告。',
      '向绿色窗口询问可乘后续新干线与停运票处理办法。如果无法安全抵达新青森站，先续住青森并通知对岸酒店。',
    ],
    transitRecoveryAction: '东北新干线恢复后还要确认前往新青森站的交通。若函馆方向渡轮停航，可询问新青森至新函馆北斗的新干线余票和实际运行情况，船票与铁路票分别办理。',
    gearChecklist: ['雪地防滑鞋', '护耳帽', '防雪手套', '暖贴', '便携食品', '车票与预约截图'],
    priorityLinks: ['jr-east', 'jr-hokkaido', 'seikan-ferry'],
    localLinks: [
      { name: '八甲田索道 · 当日运行', url: 'https://hakkoda-ropeway.jp/' },
      { name: '津轻铁道 · 运营公告', url: 'https://tsutetsu.com/' },
    ],
  },
  {
    id: 'tohoku-heavy-rain',
    region: 'tohoku',
    hazardType: 'heavy-rain',
    seasonRelevance: ['summer'],
    city: '仙台市',
    headline: '撤离溪谷与河岸，分别核实山线和海线',
    triggerSignal: '仙台、山形或秋田行程沿线发布三级及以上大雨、滑坡或河川泛滥警报，或仙山线、陆羽地区线路及山路巴士出现停驶时切换。',
    affectedClassicSpots: [
      '仙山线山寺方向及立石寺山阶',
      '秋保大瀑布与峡谷散步道',
      '奥入濑溪流、十和田湖山路接驳',
      '花卷北上川沿岸与宫泽贤治户外取景点',
    ],
    indoorBackupSpots: [
      '仙台市博物馆 · 伊达家与仙台城下町历史',
      '仙台媒体中心 · 图书馆、影像资料和艺术展',
      '仙台市天文台 · 天象剧场与宇宙科学展',
      '仙台站 S-PAL 本馆 · 站区餐饮、伴手礼及毛豆泥甜品',
    ],
    first30Minutes: [
      '离开广濑川岸边、地下空间及山边小路。记录所在地自治体发布的避难信息，必要时按指示前往安全地点。',
      '查仙山线、东北本线和目的地新干线，另查仙台市营交通。风险地图同时看大雨与滑坡图层。',
      '撤销山寺、秋保或溪流预约，通知住宿方可能延迟抵达。确认本市道路安全后再安排室内短行程。',
    ],
    transitRecoveryAction: '山间铁路中断时先确认官方是否提供替代运输。前往山形的高速巴士也会受到山口与高速公路管制影响。若无法确认完整返程，在仙台加住并调整下一日跨县安排。',
    gearChecklist: ['轻量雨衣', '鞋袜替换包', '防水文件袋', '充电线', '饮用水', '应急照明'],
    priorityLinks: ['jr-east'],
    localLinks: [
      { name: '仙台市交通局 · 地铁与巴士', url: 'https://www.kotsu.city.sendai.jp/unkou/' },
    ],
  },
  {
    id: 'tohoku-typhoon',
    region: 'tohoku',
    hazardType: 'typhoon',
    seasonRelevance: ['summer', 'winter'],
    city: '八户市',
    headline: '暂停太平洋沿岸移动，核对跨海连接',
    triggerSignal: '台风预计影响三陆沿岸、陆奥湾或津轻海峡，气象厅发布暴风、波浪、高潮警报，或港口通知调整航班时，取消沿岸摄影和跨海转乘。',
    highWind: {
      triggerSignal: '八户沿岸强风、波浪风险上升，八户线出现限速停运，或青函渡轮宣布停航、延后决定时，关闭海岸行程。',
      immediateAction: '停止前往种差海岸和芜岛的计划，离开港区、海堤及露天观景台。已在车上时听从乘务人员安排。',
    },
    affectedClassicSpots: [
      '八户线种差海岸与芜岛海滨路线',
      '三陆海岸铁道和沿岸观光巴士',
      '青森至函馆青函渡轮',
      '五能线千叠敷、深浦海岸车站',
    ],
    indoorBackupSpots: [
      '八户市美术馆 · 当代艺术与地方文化展',
      '八户门户博物馆 Hacchi · 手工艺、祭典与市民文化展',
      '是川绳文馆 · 绳文时代出土文物与考古展示',
      '八食中心 · 室内市场与当地熟食餐饮',
    ],
    first30Minutes: [
      '停止沿海转场，确认当前位置是否在高潮或海浪危险区。把行李集中到可以随时带走的位置。',
      '检查八户线、青森铁道、东北新干线及青函渡轮。确认八户站与本八户站之间的接驳是否正常。',
      '取消无法衔接的海岸预约，重新计算返回内陆的最晚安全时刻。已错过安全移动窗口时，在当前位置安排过夜。',
    ],
    transitRecoveryAction: '八户与青森之间部分在来线由青森铁道运营。跨海可在安全且有余票时考虑经新青森换乘北海道新干线。若前往渡轮码头的道路受限，不要仅凭船舶仍运行就出发。',
    gearChecklist: ['连帽防风衣', '防水手机袋', '固定式背包', '常用药', '少量现金', '离线车站地图'],
    priorityLinks: ['seikan-ferry', 'jr-east', 'jr-hokkaido'],
    localLinks: [
      { name: '青森铁道 · 运行信息', url: 'https://aoimorirailway.com/' },
    ],
  },
  {
    id: 'kanto-blizzard',
    region: 'kanto',
    hazardType: 'blizzard',
    seasonRelevance: ['winter'],
    city: '东京都区部',
    headline: '把奥秩父与郊外取景日换成东京馆藏日',
    triggerSignal: '东京、埼玉西部、神奈川或山梨方向发布大雪警报，JR 与私铁预告减班，或山区巴士宣布停驶、道路结冰时，取消远郊往返。',
    affectedClassicSpots: [
      '秩父铁道、长瀞岩畳和奥秩父山路',
      '三峰神社及山区巴士接驳',
      '高尾山缆车、山顶步道与观景点',
      '镰仓寺院石阶、江之岛露天扶梯及海岸步道',
    ],
    indoorBackupSpots: [
      '东京国立博物馆 · 上野的日本美术与考古馆藏',
      '国立科学博物馆 · 上野的自然史与科学展',
      '墨田水族馆 · 东京晴空街道内的水母与企鹅展示',
      '银座伊东屋 G.Itoya · 纸品、钢笔与旅行手账',
      '代官山茑屋书店 · 文学、音乐与影像阅读空间',
    ],
    first30Minutes: [
      '取消仍未出发的山地线路，在安全室内核对回程。避免结冰石阶、无除雪步道及自行车出行。',
      '查 JR 东日本与对应私铁，特别确认末班列车是否提前、直通运行是否取消。记录最近可返回住宿区的运营线路。',
      '联系山区预约及旅馆，保留交通公告。确认市内交通正常后，只选择一个可原路返回的室内区域。',
    ],
    transitRecoveryAction: '郊外线路中断后，留在东京既有住宿点通常更容易控制行李与改票。乘坐特急或新干线前，向售票窗口核实停运处理。若改乘私铁，先确认是否获准振替运输及适用票种。',
    gearChecklist: ['防滑鞋', '保暖围巾', '折叠防水鞋套', '备用袜', '交通卡', '充电宝'],
    priorityLinks: ['jr-east', 'jr-central'],
    localLinks: [
      { name: '秩父铁道 · 运行信息', url: 'https://www.chichibu-railway.co.jp/train/operation.html' },
    ],
  },
  {
    id: 'kanto-heavy-rain',
    region: 'kanto',
    hazardType: 'heavy-rain',
    seasonRelevance: ['summer'],
    city: '镰仓市',
    headline: '放弃山谷捷径和沿海巡礼，先确定安全街区',
    triggerSignal: '镰仓市或藤泽市出现三级及以上大雨、滑坡或河川泛滥警报，江之电暂停运行，或山谷小路出现明显积水和落石时切换。',
    affectedClassicSpots: [
      '镰仓高校前道口与七里滨沿岸',
      '长谷寺山坡、钱洗弁财天及大佛徒步路线',
      '江之岛岩屋与海蚀平台',
      '奥秩父溪谷、荒川河滩及河岸露营区',
    ],
    indoorBackupSpots: [
      '镰仓国宝馆 · 镰仓时代佛像与寺社文物',
      '镰仓历史文化交流馆 · 镰仓考古及城市历史',
      '镰仓市川喜多电影纪念馆 · 电影海报、资料与馆内放映',
      '镰仓文华馆鹤冈博物馆 · 确认特展开放后的文化参观',
    ],
    first30Minutes: [
      '撤离山谷、海岸、隧道口及河边低地。已收到避难指示时按当地安排移动，避免穿越积水前往车站。',
      '确认横须贺线、江之电及车站周边风险。查看滑坡图层，尤其留意目的地与车站之间的短距离山路。',
      '告知预约方无法按时抵达。只在警报风险下降且通行条件恢复后选择所在街区的室内场馆。',
    ],
    transitRecoveryAction: '江之电与 JR 分属不同运营方。可安全抵达镰仓站且横须贺线正常时，再考虑返回东京。若两侧路线都存在积水或滑坡风险，联系当地住宿或旅游服务中心安排停留。',
    gearChecklist: ['连帽雨衣', '防滑防水鞋', '行李防水内袋', '干毛巾', '备用电源', '纸质住宿地址'],
    priorityLinks: ['jr-east'],
    localLinks: [
      { name: '江之电 · 铁路运行信息', url: 'https://www.enoden.co.jp/train/' },
    ],
  },
  {
    id: 'kanto-typhoon',
    region: 'kanto',
    hazardType: 'typhoon',
    seasonRelevance: ['summer', 'winter'],
    city: '横滨市',
    headline: '在计划停运前结束港未来与湘南沿岸行程',
    triggerSignal: '东京湾或相模湾预计进入暴风影响时段，沿岸发布暴风、波浪、高潮警报，或 JR、私铁宣布计划停运时，提前终止海岸与夜景安排。',
    highWind: {
      triggerSignal: '横滨临港地区出现强风注意报并伴随设施停运，跨海运输或沿岸铁路宣布限速，或现场阵风已影响正常站立时切换。',
      immediateAction: '停止乘坐港区索道和摩天轮，离开临港栈道、跨海桥梁及露天平台，进入远离玻璃幕墙的安全区域。',
    },
    affectedClassicSpots: [
      '横滨大摩天轮 Cosmo Clock 21',
      'YOKOHAMA AIR CABIN 空中索道',
      '大栈桥、山下公园与港未来临水步道',
      '湘南海岸、江之岛及东京湾游船',
    ],
    indoorBackupSpots: [
      '横滨美术馆 · 港未来的近现代美术展',
      '横滨杯面博物馆 · 方便面历史与预约制制作体验',
      '原铁道模型博物馆 · 精细铁路模型和大型轨道场景',
      '横滨高岛屋 · 横滨站西口的餐饮与甜品楼层',
    ],
    first30Minutes: [
      '确认暴风到达前的安全移动时段，提前退出临港区域。若强风已经开始，优先留在安全建筑内。',
      '核对东海道线、横须贺线、京滨东北线及横滨市营交通，查看直通取消与每条线路最后的实际运行安排。',
      '与酒店确认提前入住或续住。撤销摩天轮、游船及露天夜景预约，向同行者共享集合地点和下一次联系时间。',
    ],
    transitRecoveryAction: '返回东京前确认所有换乘区间均能运行。东海道新干线与在来线运行情况可能不同。航空旅客先联系航空公司确认改签，再核实前往机场的铁路或巴士，避免提前滞留机场。',
    gearChecklist: ['防风雨衣', '背包固定带', '防水证件包', '手机充电器', '备用食品', '住宿订单'],
    priorityLinks: ['jr-east', 'jr-central'],
    localLinks: [
      { name: '横滨市交通局 · 地铁与巴士', url: 'https://status.hamabus.city.yokohama.lg.jp/' },
      { name: '东急电铁 · 东横线等', url: 'https://www.tokyu.co.jp/unten2/unten.html' },
    ],
  },
  {
    id: 'chubu-blizzard',
    region: 'chubu',
    hazardType: 'blizzard',
    seasonRelevance: ['winter'],
    city: '金泽市',
    headline: '白川乡巴士一旦失去返程保障，就留在出发城市',
    triggerSignal: '石川、富山或飞驒地区发布大雪、暴风雪警报，白川乡高速巴士预告停驶，或北陆新干线、敦贺换乘特急出现大范围减班时切换。',
    affectedClassicSpots: [
      '白川乡合掌村、荻町展望台及山间道路',
      '金泽至白川乡、高山高速巴士',
      '北陆新干线及敦贺站雷鸟号、白鹭号换乘',
      '兼六园积雪步道与东茶屋街结冰坡道',
    ],
    indoorBackupSpots: [
      '石川县立美术馆 · 加贺工艺、绘画与瓷器',
      '国立工艺馆 · 近现代日本工艺与设计展',
      '石川县立历史博物馆 · 赤砖建筑内的北陆历史',
      '金泽留声机馆 · 古典唱片与机械留声机展示',
      '金泽百番街 · 金泽站内的和果子及餐饮区域',
    ],
    first30Minutes: [
      '暂停白川乡出发计划，确认原预约去回程巴士是否均有运行保证。已在村内时向巴士站和住宿方获取最新指示。',
      '查浓飞巴士、JR 西日本与 JR 东日本。计划前往大阪或名古屋时，额外确认敦贺站换乘列车和剩余座位。',
      '回程无法落实时取消山间当日往返，联系出发城市的酒店续住。保留巴士订单和停运通知，分别处理退款。',
    ],
    transitRecoveryAction: '山间高速巴士受道路管制影响明显，停运后不要临时租车翻越雪山。金泽南下先核对北陆新干线至敦贺，再确认雷鸟号或白鹭号。若接续中断，向窗口询问全程调整。',
    gearChecklist: ['防滑雪靴', '防水裤套', '保暖手套', '备用袜', '暖贴', '巴士预约凭证'],
    priorityLinks: ['jr-west', 'jr-east', 'jr-central'],
    localLinks: [
      { name: '浓飞巴士 · 白川乡与高山', url: 'https://www.nouhibus.co.jp/status/' },
      WEATHER_EMERGENCY_RESOURCES.centralLocalRail,
    ],
  },
  {
    id: 'chubu-heavy-rain',
    region: 'chubu',
    hazardType: 'heavy-rain',
    seasonRelevance: ['summer'],
    city: '岐阜市',
    headline: '退出长良川与山间铁路，保留市内甜品行程',
    triggerSignal: '长良川、揖斐川或飞驒川流域出现三级及以上大雨、泛滥或滑坡相关警报，樽见铁道及高山本线宣布暂停运行，或河岸设施关闭时切换。',
    affectedClassicSpots: [
      '樽见铁道谷汲口、根尾谷及山间车站',
      '长良川河岸、鹈饲观光船与金华山步道',
      '大垣水门川及《声之形》沿河取景地',
      '下吕温泉河畔、高山本线溪谷区间',
    ],
    indoorBackupSpots: [
      '岐阜县美术馆 · 当地画家与西洋美术收藏',
      '大家的森林 GIFU MEDIA COSMOS · 中央图书馆与建筑空间',
      '岐阜市历史博物馆 · 战国时代与岐阜城下町展',
      '岐阜站 ASTY 岐阜 · 室内餐饮及地方甜品',
    ],
    first30Minutes: [
      '远离长良川堤岸、桥下及地下停车场，停止沿河摄影。已在列车上时等待乘务人员说明安全下车地点。',
      '分别核对樽见铁道、JR 东海在来线及气象厅风险地图。检查返回岐阜、大垣或名古屋所需的每段线路。',
      '联系下吕温泉旅馆确认延迟入住及取消处理。保留原票，不为补拍取景地进入被封闭的河岸。',
    ],
    transitRecoveryAction: '樽见铁道与 JR 东海须独立办理票务。高山本线中断时确认运营方认可的替代路线。若山区公路也受限，留在岐阜或当前安全城镇，等候铁路正式恢复。',
    gearChecklist: ['防水运动鞋', '便携雨衣', '防水相机袋', '干燥袜', '毛巾', '手机电源'],
    priorityLinks: ['jr-central', 'jr-west'],
    localLinks: [
      { name: '樽见铁道 · 当前状态', url: 'https://tarumi-railway.com/status/' },
      WEATHER_EMERGENCY_RESOURCES.centralLocalRail,
    ],
  },
  {
    id: 'chubu-typhoon',
    region: 'chubu',
    hazardType: 'typhoon',
    seasonRelevance: ['summer', 'winter'],
    city: '富士河口湖町',
    headline: '取消富士山视野追逐，先确认湖区返程',
    triggerSignal: '山梨东部及富士五湖地区预计受台风暴风圈影响，发布暴风或大雨警报，或河口湖索道、游船及高速巴士预告停运时切换。',
    highWind: {
      triggerSignal: '河口湖索道因强风、突风或雷电暂停运行，湖面游船停止售票，或湖畔阵风已影响通行安全时，停止高处及湖畔活动。',
      immediateAction: '尚未登山时停止乘索道。已在天上山时向工作人员确认安全下山办法，避免自行进入不熟悉的山路。',
    },
    affectedClassicSpots: [
      '河口湖富士山全景缆车及天上山观景平台',
      '河口湖游览船与大石公园临湖步道',
      '山中湖露营地、富士山五合目及登山巴士',
      '富士回游特急与新宿至河口湖高速巴士',
    ],
    indoorBackupSpots: [
      '山梨宝石博物馆 · 宝石、原石与加工技艺展',
      '久保田一竹美术馆 · 一竹辻花染色与和服艺术',
      '河口湖音乐森林美术馆 · 室内自动演奏乐器与音乐厅',
      '河口湖美术馆 · 富士山主题绘画与摄影展',
    ],
    first30Minutes: [
      '离开湖岸、山顶护栏和露天缆车排队区。确认住宿点是否位于低洼及山坡危险区。',
      '核对富士急行线河口湖至大月区间，再查 JR 中央本线。高速巴士需要独立确认高速公路管制及班次。',
      '撤销山顶、游船和露营计划；尽早联系湖区旅宿。确认能完整返回东京后才办理对应车票变更。',
    ],
    transitRecoveryAction: '富士急行线正常且中央本线可接续时，可在大月换乘返回东京。高速巴士仅在实际运行且道路开放时使用。两条通道都中断便在湖区安全地段加住，避免沿湖徒步转场。',
    gearChecklist: ['防风外套', '防水手机套', '保暖中层', '轻便背包', '充电宝', '住宿联系电话'],
    priorityLinks: ['jr-east', 'jr-central'],
    localLinks: [
      { name: '河口湖富士山缆车 · 当日公告', url: 'https://www.mtfujiropeway.jp/' },
      { name: '富士急行线 · 运行状态', url: 'https://www.fujikyu-railway.jp/' },
    ],
  },
  {
    id: 'kansai-blizzard',
    region: 'kansai',
    hazardType: 'blizzard',
    seasonRelevance: ['winter'],
    city: '京都市',
    headline: '暂停京都北部雪景追拍，守住京都站换乘',
    triggerSignal: '京都北部、滋贺北部或关原一带发布大雪警报，湖西线、琵琶湖线或东海道新干线预告停运和大幅延误时，取消远郊往返。',
    affectedClassicSpots: [
      '贵船神社雪景、鞍马山与叡山电车接驳',
      '大原、三千院及京都北部山路',
      '湖西线、琵琶湖线及关原附近东海道新干线',
      '岚山竹林、清水寺石阶与伏见稻荷山道',
    ],
    indoorBackupSpots: [
      '京都大学综合博物馆 · 学术收藏、自然史与考古展',
      '京都铁道博物馆 · 车辆、铁路技术与模型展',
      '京都市京瓷美术馆 · 本馆建筑与近现代艺术展',
      'JR 京都伊势丹六楼茶寮都路里 · 抹茶芭菲及和式甜品',
      '京都国际漫画博物馆 · 漫画收藏与室内阅读空间',
    ],
    first30Minutes: [
      '撤销尚未出发的京都北部观雪行程，远离结冰坡道和寺院湿滑石阶。确认行李仍可安全取回。',
      '核对 JR 西日本京阪神地区及 JR 东海新干线公告。若前往宇治，另查奈良线和京阪宇治线。',
      '联系下一站酒店保留房间，向京都站窗口询问接续列车调整。市内交通安全后选择一个馆区或车站周边停留。',
    ],
    transitRecoveryAction: '京都至大阪可比较 JR、阪急与京阪的实际运行，但各公司票务独立。东海道新干线因关原降雪晚点时，按照官方预计到达时间重新安排换乘，无法衔接则留宿京都。',
    gearChecklist: ['防滑鞋', '保暖内衣', '手套', '防雪帽', '备用袜', '行李寄存凭证'],
    priorityLinks: ['jr-west', 'jr-central'],
    localLinks: [
      { name: '京阪电车 · 本线与宇治线', url: 'https://www.keihan.co.jp/traffic/information/' },
    ],
  },
  {
    id: 'kansai-heavy-rain',
    region: 'kansai',
    hazardType: 'heavy-rain',
    seasonRelevance: ['summer'],
    city: '大阪市',
    headline: '先离开鸭川、宇治川与地下低地，再安排室内去处',
    triggerSignal: '大阪、京都南部或神户发布三级及以上大雨、滑坡或河川泛滥警报，宇治川及鸭川水位明显上升，或铁路出现雨量管制时切换。',
    affectedClassicSpots: [
      '京都鸭川纳凉床、河滩及三角洲',
      '宇治川塔之岛、朝雾桥和京阿尼沿河取景路线',
      '大阪道顿堀河岸与地下商街入口',
      '神户六甲山、摩耶山及山麓步道',
    ],
    indoorBackupSpots: [
      '大阪海游馆 · 确认港区安全和交通恢复后参观大型水族馆',
      '大阪市立科学馆 · 天象厅与互动科学展',
      '国立国际美术馆 · 当代艺术及专题展',
      '大阪历史博物馆 · 大阪城市历史与复原展览',
      '大丸心斋桥店本馆茶寮都路里 · 抹茶甜品与日本茶',
    ],
    first30Minutes: [
      '立即离开河床、桥下和有进水危险的地下设施。遇见封锁线或积水时停止前进，不穿越地下连通道抄近路。',
      '查大阪地铁、JR 西日本及京阪电车的实际运行。确认目的地与返程车站是否同处高风险区域。',
      '撤销宇治川散步、鸭川餐席及山顶夜景预约。等待风险下降后，选择当前位置附近可安全到达的馆舍。',
    ],
    transitRecoveryAction: '前往宇治须分别确认 JR 奈良线与京阪宇治线。市内地铁恢复运行也要检查出入口是否安全。若两岸通行受限，在当前安全区域加住，避免反复跨河换乘。',
    gearChecklist: ['雨衣', '防滑防水鞋', '备用衣物', '证件密封袋', '移动电源', '饮用水'],
    priorityLinks: ['jr-west', 'maya-ropeway'],
    localLinks: [
      { name: '大阪地铁 · 地下铁运行', url: 'https://subway.osakametro.co.jp/' },
      { name: '京阪电车 · 运行信息', url: 'https://www.keihan.co.jp/traffic/information/' },
    ],
  },
  {
    id: 'kansai-typhoon',
    region: 'kansai',
    hazardType: 'typhoon',
    seasonRelevance: ['summer', 'winter'],
    city: '和歌山市',
    headline: '友之岛与摩耶山任一段失去返程保障就撤销',
    triggerSignal: '纪伊水道、大阪湾或神户沿岸进入台风影响时段，发布暴风、波浪或高潮警报，或友之岛汽船、摩耶索道宣布停运时切换。',
    highWind: {
      triggerSignal: '友之岛汽船发布「強風のため欠航」，摩耶山任一段缆车停止运行，或沿岸强风已影响行走和海况时，取消岛屿及山顶行程。',
      immediateAction: '未登船时不要前往加太港等待。已在友之岛时立刻联系船员、码头管理人员或现场管理方，遵从其指定的避风及返航安排。',
    },
    affectedClassicSpots: [
      '加太港至友之岛汽船与岛内炮台遗迹',
      '摩耶山登山缆车、空中索道及掬星台夜景',
      '六甲有马空中索道及六甲山观景平台',
      '关西国际机场联络桥和大阪湾游船',
    ],
    indoorBackupSpots: [
      '和歌山市民图书馆 · 和歌山市站附近的室内阅读空间',
      '和歌山县立近代美术馆 · 近现代艺术与地方收藏',
      '和歌山市立博物馆 · 纪州历史及港町文化展',
      '近铁百货和歌山店 · JR 和歌山站旁的甜品与餐饮楼层',
    ],
    first30Minutes: [
      '停止登岛与登山。已在岛上或山上时先听从现场工作人员安排，保持手机可接通，不自行寻找海岸或山路出口。',
      '查看友之岛汽船当日公告和摩耶山两段缆车状态；另查 JR 西日本、南海电铁及下一段机场交通。',
      '联系住宿方确认可否续住，撤销不能兑现的夜景预约。同行者分散时约定安全集合点并保持联络。',
    ],
    transitRecoveryAction: '友之岛没有陆路撤离通道，不预约私人小船冒险返回。摩耶山停运时遵从运营方下山引导。关西机场联络受限时，先联系航空公司，再决定是否留在和歌山、大阪或神户。',
    gearChecklist: ['有帽防风衣', '防水袋', '充电宝', '个人常用药', '应急饮食', '旅馆联系电话'],
    priorityLinks: ['tomogashima-ferry', 'maya-ropeway', 'jr-west'],
    localLinks: [
      { name: '大阪地铁 · 接续运行', url: 'https://subway.osakametro.co.jp/' },
    ],
  },
  {
    id: 'chugoku-shikoku-blizzard',
    region: 'chugoku-shikoku',
    hazardType: 'blizzard',
    seasonRelevance: ['winter'],
    city: '松山市',
    headline: '取消四国山地穿越，保留松山市内住宿',
    triggerSignal: '四国山地、爱媛南予或山阴地区发布大雪警报，JR 四国预告予赞线、土赞线部分停运，或山间高速公路实施雪灾管制时切换。',
    affectedClassicSpots: [
      '予赞线伊予大洲至宇和岛山间区间',
      '土赞线琴平至土佐山田及大步危峡谷',
      '松山城登山索道、吊椅与结冰石阶',
      '山阴本线沿岸区间与鸟取砂丘冬季行程',
    ],
    indoorBackupSpots: [
      '松山市立子规纪念博物馆 · 正冈子规与俳句文化展',
      '坂上之云博物馆 · 明治历史与文学专题，先查施工期开放范围',
      '伊予铁高岛屋 · 松山市站上盖的百货餐饮与甜品楼层',
      '爱媛县美术馆 · 确认展厅开放后欣赏地方及近现代艺术',
    ],
    first30Minutes: [
      '停止翻越四国山地和登城计划，在站舍或旅馆内确认当晚饮食、住宿和保暖条件。',
      '查看予赞线特急、松山城索道及跨海方向列车。尤其核实列车是否提前终到、是否提供替代巴士。',
      '联系道后温泉旅馆或下一站住宿方，确认续住及取消条件。取消受积雪影响的山间取景点。',
    ],
    transitRecoveryAction: '山区铁路中断时，跨山高速巴士可能同时停驶。松山市区交通安全后可留在本市。次日经冈山出岛时须再次核查予赞线、濑户大桥线与山阳新干线的完整衔接。',
    gearChecklist: ['防滑鞋', '保暖外层', '手套', '暖贴', '常用药', '备用食品'],
    priorityLinks: ['jr-shikoku', 'jr-west'],
    localLinks: [
      { name: '松山城 · 索道与吊椅公告', url: 'https://www.matsuyamajo.jp/' },
    ],
  },
  {
    id: 'chugoku-shikoku-heavy-rain',
    region: 'chugoku-shikoku',
    hazardType: 'heavy-rain',
    seasonRelevance: ['summer'],
    city: '广岛市',
    headline: '避开山脚与河网低地，暂停宫岛登山',
    triggerSignal: '广岛市、廿日市或吴市发布三级及以上大雨、滑坡或河川泛滥警报，太田川流域风险升高，或山阳本线、吴线出现雨量管制时切换。',
    affectedClassicSpots: [
      '宫岛弥山登山道、红叶谷及山间索道接驳',
      '广岛太田川水系河岸与临水步道',
      '山阳本线与吴线沿海、沿山区间',
      '尾道千光寺山坡道及濑户内骑行路线',
    ],
    indoorBackupSpots: [
      '广岛县立美术馆 · 日本与亚洲艺术收藏',
      '广岛市现代美术馆 · 确认比治山周边通行安全后参观',
      '广岛和平纪念资料馆 · 按入馆安排参观历史展览',
      '广岛站 minamoa · 站区百货、餐饮与室内休息区域',
    ],
    first30Minutes: [
      '离开河堤、桥下及山脚陡坡，确认所在地是否属于避难对象区域。若已在宫岛，按岛内人员指引避险。',
      '同时核对山阳本线、广岛电铁、宫岛渡轮和灾害风险地图。渡轮仍开不代表弥山步道可以进入。',
      '取消登弥山、尾道坡道及骑行安排。联系住宿方说明交通中断，确认是否需要改住当前位置附近。',
    ],
    transitRecoveryAction: '广岛至宫岛口有 JR 与广岛电铁两套运输体系。只在路线安全且完整运行时选择其中一条。新干线运行正常也须确认前往广岛站的市内交通条件。',
    gearChecklist: ['防水鞋', '防水文件袋', '小型手电', '吸水毛巾', '移动电源', '离线避难地图'],
    priorityLinks: ['jr-west', 'miyajima-ferry', 'jr-shikoku'],
    localLinks: [
      { name: '广岛电铁 · 电车与巴士', url: 'https://www.hiroden.co.jp/traffic/info/' },
    ],
  },
  {
    id: 'chugoku-shikoku-typhoon',
    region: 'chugoku-shikoku',
    hazardType: 'typhoon',
    seasonRelevance: ['summer', 'winter'],
    city: '高松市',
    headline: '先核实回岸船班，再决定是否进入濑户内海',
    triggerSignal: '台风靠近濑户内海，沿岸暴风、波浪或高潮警报发布，直岛、小豆岛或宫岛返航班次待定，或濑户大桥线宣布计划停运时切换。',
    highWind: {
      triggerSignal: '运营方因强风暂停高速船、普通渡轮或桥上列车，或最新公告不能确认返程时，立即停止新的跨海移动。',
      immediateAction: '留在当前安全岸线或岛内建筑，避开码头前沿和跨海桥面。先区分普通渡轮与高速船的运行状态，再决定后续安排。',
    },
    affectedClassicSpots: [
      '高松至直岛宫浦港渡轮及高速船',
      '高松至小豆岛土庄港渡轮与高速艇',
      '宫岛口至宫岛渡轮和严岛神社临水区域',
      '濑户大桥线 Marine Liner 与跨海特急',
      '岛波海道骑行桥梁及海岸取景地',
    ],
    indoorBackupSpots: [
      '高松市美术馆 · 日本现代艺术、金属工艺与漆器',
      '香川县立博物馆 · 赞岐历史及美术展',
      '高松三越 · 百货甜品、餐饮和室内购物',
      '高松市儿童未来馆 · 科学体验与天象厅',
    ],
    first30Minutes: [
      '记录当前岛屿、出发港和返程目的港。尚未登岛时撤销当天往返；已在岛上时立即联系住宿及船公司。',
      '逐航线查看普通渡轮、高速船和高速艇。另查濑户大桥线，确认高松至冈山是否仍有实际接续。',
      '核对岛内剩余住宿、餐食和必要药物，通知下一站酒店。退票前保留每一张船票和船公司的停航信息。',
    ],
    transitRecoveryAction: '普通渡轮与高速船可出现不同的停航决定，只按运营方正式公告改班。列车因桥上强风暂停时，跨海巴士也可能受限。无法安全离岛时安排岛内住宿，复航后按实际船位重新订车。',
    gearChecklist: ['防风雨衣', '防水背包', '必要药物', '备用餐食', '现金', '充电宝与数据线'],
    priorityLinks: ['jr-shikoku', 'jr-west', 'miyajima-ferry'],
    localLinks: [
      { name: '四国汽船 · 直岛与丰岛', url: 'https://shikokukisen.com/' },
      { name: '小豆岛渡轮 · 高松至土庄', url: 'https://www.shikokuferry.com/' },
    ],
  },
  {
    id: 'kyushu-blizzard',
    region: 'kyushu',
    hazardType: 'blizzard',
    seasonRelevance: ['winter'],
    city: '福冈市',
    headline: '撤销九州山间温泉转场，先确认博多站接续',
    triggerSignal: '福冈、佐贺、大分山间发布大雪或风雪警报，高速公路因积雪封闭，或久大本线、长崎方向特急与高速巴士出现停运时切换。',
    affectedClassicSpots: [
      '由布院之森、久大本线与由布院山间道路',
      '嬉野温泉外围山路及武雄温泉接驳',
      '阿苏火山草千里、山区观光巴士',
      '长崎稻佐山索道与结冰坡道路面',
    ],
    indoorBackupSpots: [
      '福冈市美术馆 · 大濠公园旁的室内艺术收藏',
      '福冈亚洲美术馆 · 亚洲现当代艺术与专题展',
      '福冈市科学馆 · 六本松的科学展示与天象厅',
      '博多阪急 · 博多站百货甜品、熟食与餐饮楼层',
    ],
    first30Minutes: [
      '停止前往由布院、阿苏及山间温泉的自驾或巴士计划，确认出发地酒店能否续住。',
      '查看 JR 九州福冈、佐贺长崎及大分地区公告。确认博多至武雄温泉接驳列车和西九州新干线是否均在运行。',
      '通知温泉旅馆可能无法抵达，询问天气取消处理。保留预约记录并向售票渠道确认可改乘班次。',
    ],
    transitRecoveryAction: '九州高速公路封闭时不要临时改租汽车。山间铁路取消后，可待道路安全且西铁或其他巴士公司正式确认运行再改乘。长崎方向须同时核实接续列车和新干线。',
    gearChecklist: ['防滑鞋', '轻量羽绒服', '保暖手套', '备用袜', '便携电源', '旅馆预约凭证'],
    priorityLinks: ['jr-kyushu', 'jr-west'],
    localLinks: [
      { name: '西铁集团 · 电车与巴士运行', url: 'https://www.nishitetsu.jp/' },
    ],
  },
  {
    id: 'kyushu-heavy-rain',
    region: 'kyushu',
    hazardType: 'heavy-rain',
    seasonRelevance: ['summer'],
    city: '熊本市',
    headline: '停掉球磨川与阿苏山地行程，先排查洪水和滑坡',
    triggerSignal: '熊本、阿苏或球磨地区发布三级及以上大雨、泛滥或滑坡警报，出现持续强降雨、线状降水带相关防灾信息，或丰肥本线及山间公路停运时切换。',
    affectedClassicSpots: [
      '球磨川、人吉河岸及沿河温泉地区',
      '肥萨线八代至吉松区间及受灾线路接驳',
      '阿苏草千里、火山口道路与山间巴士',
      '熊本城外围坡道、白川河岸及低洼通道',
    ],
    indoorBackupSpots: [
      '熊本市现代美术馆 · 当代艺术展与馆内阅读空间',
      '熊本博物馆 · 熊本自然史、考古与天象厅',
      '熊本县立美术馆本馆 · 确认二之丸周边通行安全后参观',
      '鹤屋百货 · 通町筋的甜品、熟食和室内餐饮',
    ],
    first30Minutes: [
      '离开白川、球磨川河岸和桥下低地。确认是否需要立即避难，避免进入地下停车场取车或涉水穿行。',
      '分别查气象厅大雨和滑坡风险、JR 九州及产交巴士。人吉方向同时核对长期中断区间和当日道路状态。',
      '取消阿苏山路和人吉河边行程，联系温泉旅馆、巴士公司和后续住宿。确认留宿地点处于安全区域。',
    ],
    transitRecoveryAction: '肥萨线八代至吉松区间存在长期灾害中断，不能以普通时刻表推断实际可达性。前往人吉须确认当日有效的公路运输。山区替代巴士也停驶时留在当前安全城市。',
    gearChecklist: ['防水雨衣', '证件密封袋', '轻便手电', '备用衣物', '饮用水', '离线地图'],
    priorityLinks: ['jr-kyushu'],
    localLinks: [
      { name: '九州产交巴士 · 运行信息', url: 'https://www.sankobus.jp/unkojokyo/' },
      { name: 'JR 九州 · 长期中断公告', url: 'https://www.jrkyushu.co.jp/trains/info/inc/info_mid.html' },
    ],
  },
  {
    id: 'kyushu-typhoon',
    region: 'kyushu',
    hazardType: 'typhoon',
    seasonRelevance: ['summer', 'winter'],
    city: '长崎市',
    headline: '取消离岛与稻佐山夜景，先安排安全住宿',
    triggerSignal: '台风预计影响长崎及五岛列岛，暴风、波浪或高潮警报发布，军舰岛游船、九州商船或稻佐山索道宣布停运时，立即关闭海上与山顶行程。',
    highWind: {
      triggerSignal: '港口海况恶化、渡轮返程待定，或稻佐山索道因风速及恶劣天气暂停时切换。即使市中心风力较弱也要遵守山顶及港口决定。',
      immediateAction: '离开长崎港露天等候区和高处平台。已在山顶或岛上时联系现场运营人员，确认避风地点和安全返程安排。',
    },
    affectedClassicSpots: [
      '长崎稻佐山空中索道及山顶夜景平台',
      '军舰岛上陆游船、长崎港湾观光航线',
      '长崎至福江、奈良尾等五岛列岛航线',
      '长崎坡道教堂巡礼、海滨公园及露天路面电车站',
    ],
    indoorBackupSpots: [
      '长崎历史文化博物馆 · 海外交流与近世长崎历史',
      '长崎县美术馆 · 西班牙艺术与地方绘画收藏',
      '长崎原爆资料馆 · 确认展厅开放范围后参观和平历史展',
      'AMU PLAZA 长崎 · 长崎站周边餐饮、书店及室内购物',
    ],
    first30Minutes: [
      '停止登船和登山，确认旅馆所在街区是否有高潮、滑坡或避难风险。风雨增强前完成必要的安全转移。',
      '查九州商船对应航线、稻佐山索道及西九州新干线。军舰岛游船须向本人预订的运营公司核实。',
      '联系酒店续住或调整到店时间，通知船公司和后续旅馆。若已经滞留五岛，先在岛内确定过夜、餐食与药品。',
    ],
    transitRecoveryAction: '长崎至博多须确认西九州新干线至武雄温泉及接续特急两段均可用。高速巴士需核实高速公路通行情况。离岛船舶恢复后再安排陆上联程，保留独立船票退款手续。',
    gearChecklist: ['抗风雨衣', '防水背包内袋', '充电宝', '个人药物', '应急食品', '现金与酒店地址'],
    priorityLinks: ['jr-kyushu'],
    localLinks: [
      { name: '稻佐山 · 长崎索道运行', url: 'https://inasayama.info/ropeway/' },
      { name: '九州商船 · 五岛航线', url: 'https://kyusho.co.jp/status' },
    ],
  },
];

export const ADDITIONAL_WEATHER_INDOOR_CITIES: Readonly<
  Record<RegionId, readonly WeatherIndoorCity[]>
> = {
  hokkaido: [
    {
      city: '函馆市',
      indoorBackupSpots: [
        '函馆市北方民族资料馆 · 北方民族生活与工艺展',
        '函馆市文学馆 · 函馆相关作家及文学资料',
        '函馆茑屋书店 · 书籍、音乐与室内咖啡空间',
        '北海道立函馆美术馆 · 道南美术与专题展',
      ],
    },
    {
      city: '网走市',
      indoorBackupSpots: [
        '鄂霍次克流冰馆 · 室内流冰体验及海洋生物展',
        '北海道立北方民族博物馆 · 极地文化与民族资料',
        'Moyoro 贝冢馆 · 鄂霍次克文化与考古遗迹展示',
      ],
    },
  ],
  tohoku: [
    {
      city: '盛冈市',
      indoorBackupSpots: [
        '盛冈历史文化馆 · 盛冈城下町与祭典文化',
        '岩手县立美术馆 · 岩手相关艺术家及专题展',
        '盛冈市先人纪念馆 · 地方人物、文学与教育历史',
      ],
    },
  ],
  kanto: [
    {
      city: '藤泽市',
      indoorBackupSpots: [
        '湘南茑屋书店 · 湘南 T-SITE 内的阅读和生活文化空间',
        '藤泽市藤泽浮世绘馆 · 东海道宿场与浮世绘收藏',
        'ISUZU PLAZA · 商用汽车技术、车辆历史及模型展示，先查预约要求',
      ],
    },
  ],
  chubu: [
    {
      city: '高山市',
      indoorBackupSpots: [
        '高山祭屋台会馆 · 高山祭花车实物展示',
        '飞驒高山街区博物馆 · 商家建筑与地方历史',
        '日下部民艺馆 · 飞驒木作建筑及传统生活器物',
      ],
    },
    {
      city: '名古屋市',
      indoorBackupSpots: [
        '丰田产业技术纪念馆 · 纺织机械与汽车工业展',
        '名古屋市科学馆 · 科学体验与天象厅',
        '磁浮铁道馆 · 新干线、磁浮列车及铁路模型',
        'JR 名古屋高岛屋 · 车站上盖的百货与餐饮区域',
      ],
    },
  ],
  kansai: [
    {
      city: '神户市',
      indoorBackupSpots: [
        '神户市立博物馆 · 港口历史与东西文化交流',
        '竹中大工道具馆 · 日本木造建筑与传统工具',
        '兵库县立美术馆 · 近现代艺术与专题展',
        '神户阪急 · 三宫站附近的洋果子与餐饮楼层',
      ],
    },
    {
      city: '宇治市',
      indoorBackupSpots: [
        '宇治市源氏物语博物馆 · 宇治十帖、平安贵族文化与影像展',
        '茶之都交流馆 茶づな · 宇治茶历史与预约制体验',
        '平等院博物馆凤翔馆 · 确认寺院及通道安全后参观馆藏',
      ],
    },
  ],
  'chugoku-shikoku': [
    {
      city: '冈山市',
      indoorBackupSpots: [
        '冈山市立东方美术馆 · 古代东方文明与考古展',
        '冈山县立博物馆 · 冈山历史、民俗与考古资料',
        '冈山站一番街周边百货 · 仅在无积水和地下空间风险时使用',
        '永旺梦乐城冈山 · 室内餐饮与书店，先确认安全通道',
      ],
    },
    {
      city: '廿日市市 · 宫岛岛内',
      indoorBackupSpots: [
        '宫岛历史民俗资料馆 · 岛内町屋与地方历史展',
        '宫岛传统产业会馆 · 木杓、工艺与预约制制作体验',
        '严岛神社宝物馆 · 确认高潮风险解除及通道开放后参观',
      ],
    },
  ],
  kyushu: [
    {
      city: '鹿儿岛市',
      indoorBackupSpots: [
        '鹿儿岛市立美术馆 · 萨摩及近现代绘画收藏',
        '鹿儿岛市立科学馆 · 自然科学与天象厅',
        '鹿儿岛水族馆 · 确认港区安全后参观黑潮大水槽',
        'AMU PLAZA 鹿儿岛 · 鹿儿岛中央站附近的室内餐饮与购物区域',
      ],
    },
  ],
};

export function getWeatherPlaybook(
  region: RegionId,
  hazardType: WeatherHazardType,
): RegionalWeatherPlaybook {
  const family: WeatherPlaybookFamily =
    hazardType === 'high-wind' ? 'typhoon' : hazardType;

  const plan = REGIONAL_WEATHER_PLAYBOOKS.find(
    (entry) => entry.region === region && entry.hazardType === family,
  );

  if (!plan) {
    throw new Error(`没有匹配的天气预案 ${region}/${hazardType}`);
  }

  if (hazardType === 'high-wind' && plan.hazardType === 'typhoon') {
    return {
      ...plan,
      hazardType: 'high-wind',
      triggerSignal: plan.highWind.triggerSignal,
      first30Minutes: [
        plan.highWind.immediateAction,
        plan.first30Minutes[1],
        plan.first30Minutes[2],
      ],
    };
  }

  return plan;
}

export function getWeatherIndoorCities(
  region: RegionId,
): readonly WeatherIndoorCity[] {
  return [
    ...REGIONAL_WEATHER_PLAYBOOKS.filter((plan) => plan.region === region).map(
      (plan) => ({
        city: plan.city,
        indoorBackupSpots: plan.indoorBackupSpots,
      }),
    ),
    ...ADDITIONAL_WEATHER_INDOOR_CITIES[region],
  ];
}

export type TicketRefundCase = 'before' | 'during' | 'late';

export interface TicketRefundScenario {
  readonly id: TicketRefundCase;
  readonly label: string;
  readonly summary: string;
  readonly japanese: string;
}

export const TICKET_REFUND_SCENARIOS: readonly TicketRefundScenario[] = [
  {
    id: 'before',
    label: '出发前停运',
    summary: '持有受影响的普通车票，列车停运后完全放弃旅行时，可按规定免手续费退还相关基本车费及特急费。继续出行则先确认可改乘的列车。',
    japanese: '予約した列車が運休になりました。手数料なしで払い戻し、または後続列車への変更はできますか。',
  },
  {
    id: 'during',
    label: '乘车途中停运',
    summary: '中途停止旅行时，可按规定退还未乘区间车费和停运列车的特急费。继续乘坐后续列车或返回出发站，须先请站员确定适用处理。',
    japanese: '途中で列車が運転を取りやめました。旅行を中止する場合と、後続列車に乗る場合の扱いを教えてください。',
  },
  {
    id: 'late',
    label: '到站晚点 ≥ 2 小时',
    summary: '新干线或特急列车到达本人下车站较原定时间晚至少两小时，符合条件时全额退还特急费。通常不退已使用的基本车费、绿色车厢费或 GranClass 费用。',
    japanese: '到着が予定より二時間以上遅れました。特急料金の払い戻しをお願いします。',
  },
];

export interface TicketRefundStep {
  readonly step: 1 | 2 | 3 | 4 | 5;
  readonly title: string;
  readonly description: string;
  readonly caseActions: Readonly<Record<TicketRefundCase, string>>;
  readonly sources: readonly WeatherResource[];
}

export const TICKET_REFUND_FLOW: readonly [
  TicketRefundStep,
  TicketRefundStep,
  TicketRefundStep,
  TicketRefundStep,
  TicketRefundStep,
] = [
  {
    step: 1,
    title: '确认列车状态与适用条件',
    description: '记下乘车日期、车次、原定到达时间、乘车区间及实际停运公告。仅有天气预报时，先核对 JR 是否公布特别退票措施。',
    caseActions: {
      before: '确认本人预约的日期、列车及区间属于停运或官方免手续费范围。看到停运预告后先不要按个人原因取消。',
      during: '记录列车实际终止运行的车站，询问乘务人员后续运输、旅行中止及返回原站的办理方法。',
      late: '比较本人下车站的原定到达时间与实际到达时间。仅出发晚点两小时、但抵达时追回时间，不能据此直接认定符合条件。',
    },
    sources: [
      { name: 'JR 东日本 · 停运与延误规定', url: 'https://www.jreast.co.jp/kippu/24.html' },
      { name: 'SmartEX · 特别退票公告规则', url: 'https://smart-ex.jp/reservation/guide/cancel/' },
    ],
  },
  {
    step: 2,
    title: '保存原票与乘车记录',
    description: '保留乘车券、特急券、指定席票、预约编号及支付记录。纸票准备出站前先联系有人值守的检票口，询问票据返还或退款证明。',
    caseActions: {
      before: '网上购票且尚未取票时先保留原预约与邮件，按购票平台的停运指引办理，避免为了退票专程前往危险车站。',
      during: '保留全部原票和已乘区间凭证，在离开车站前询问工作人员是否需要出具旅行中止或未使用区间证明。',
      late: '纸质特急券不要随手丢弃。向站员说明到站延误，确认可否当场退款或在车票上办理退款证明。延误证明书本身通常不能替代原票。',
    },
    sources: [
      { name: 'JR 西日本 · 车站退款办理', url: 'https://www.jr-odekake.net/ticket/eki/refund/' },
      { name: 'JR 东日本 · えきねっと异常处理', url: 'https://www.eki-net.com/top/jrticket/guide/trouble/' },
    ],
  },
  {
    step: 3,
    title: '选择原购票渠道或绿色窗口',
    description: '普通纸票优先询问车站「みどりの窓口」或有人检票口。网购票按平台和取票状态办理；信用卡购票随身保留原支付卡及购买凭证。',
    caseActions: {
      before: '在 SmartEX、えきねっと或 e5489 中查看特别通知与退款金额。若页面仍显示手续费或不允许操作，先联系平台客服或车站。',
      during: '先由站员确认后续车次、可用席别和原票处理方式。自行购买其他公司的车票、高速巴士或出租车前，确认费用由谁承担。',
      late: 'SmartEX 使用 IC 卡或 QR 票乘车时，符合条件的退款通常由系统按乘车记录处理。已取纸票须按对应车站窗口办法办理。',
    },
    sources: [
      { name: 'SmartEX · 停运及两小时延误', url: 'https://smart-ex.jp/en/faq/category/detail/?id=500' },
      { name: 'JR 西日本 · e5489 特殊处理', url: 'https://www.jr-odekake.net/goyoyaku/e5489/service/21/' },
    ],
  },
  {
    step: 4,
    title: '核对退款项目或后续列车',
    description: '把基本车费「運賃」与特急附加费「特急料金」分开核对。改乘前确认座位、车次、换乘站及可能的差额。',
    caseActions: {
      before: '完全取消符合停运规定的普通票行程时，核对受影响票券的车费及附加费和手续费。继续旅行时由工作人员确认可改乘范围及座位安排。',
      during: '中途结束一般退未乘区间车费及停运列车特急费。符合规定且按站员安排免费返回出发站时，可申请相关全额退款。部分东京周边短区间适用特别规定。',
      late: '到站晚点达到两小时的普通新干线或特急票，核对特急费是否全额退还。已使用的基本车费和绿色车厢附加费通常保留。',
    },
    sources: [
      { name: 'JR 东日本 · 旅客营业规则相关说明', url: 'https://www.jreast.co.jp/kippu/24.html' },
      { name: 'JR 东日本 · 特急费退款问答', url: 'https://jreastfaq.jreast.co.jp/faq/show/1161?category_id=15&site_domain=default' },
    ],
  },
  {
    step: 5,
    title: '保留受理凭证，重排住宿与交通',
    description: '保存退款回执、受理日期、变更后的车票及客服邮件。核对信用卡后续账单，并分别向酒店、渡轮、景点和旅行保险方提交资料。',
    caseActions: {
      before: '确认原预约已取消或变更，没有重复扣款。需要新车票时先确认线路恢复及可用座位，再调整下一站酒店。',
      during: '核对未使用区间、指定席和转乘票是否都已处理。若住宿增加或错过航班，保留费用单据并按保险及各经营者规则申请。',
      late: 'JR 东日本普通票的两小时延误退款，可按其规定自延误发生次日起一年内持票办理。其他渠道以其规定和凭证期限为准，收到自动退款通知后避免重复申请。',
    },
    sources: [
      { name: 'JR 东日本 · 退款期限及适用票种', url: 'https://jreastfaq.jreast.co.jp/faq/show/1161?category_id=15&site_domain=default' },
      { name: 'SmartEX · 退款与凭证处理', url: 'https://smart-ex.jp/en/faq/category/detail/?id=500' },
    ],
  },
];
