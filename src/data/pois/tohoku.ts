import type { Spot, SpotWorkRef } from '../../types/travel';
import { CANONICAL_WORKS } from '../work-ids';

/**
 * Wave 1 D1 · 东北铁道、津轻海峡、文学与动画巡礼
 * 共 15 个独立地图节点，覆盖 6 个作品 ID。
 * 两个区域合计 95 个 POI、45 个作品 ID。
 * 数据核对基准日为 2026-12-26，时间均为日本当地时间。
 *
 * 青森港按《铃兰》锁定的津軽海峡フェリー柜台定位。
 * 青函フェリー株式会社使用另一座客运柜台与独立时刻表。
 * 津轻暖炉列车、五能线观光列车和冬季山路均保留季节限制。
 * 花卷童话村与纪念馆使用不同定休日。
 */
const TOHOKU_WORK_IDS = [
  'suzuran',
  'kumo-no-mukou',
  'flying-witch',
  'dazai-shayokan',
  'miyazawa-ginga',
  'suzume',
  'yorushika',
] as const;

type TohokuWorkId = (typeof TOHOKU_WORK_IDS)[number];

type TohokuEntry = Omit<
  Spot,
  'id' | 'region' | 'works' | 'stampDesignId' | 'googleMapsUrl'
> & {
  id: `poi-tohoku-${string}`;
  works: readonly TohokuWorkId[];
};

function tohokuSpot(entry: TohokuEntry): Spot {
  const { works: workIds, ...data } = entry;
  const works: SpotWorkRef[] = workIds.map((workId) => {
    const work = CANONICAL_WORKS[workId];
    if (!work || work.id !== workId) {
      throw new Error(`东北作品目录缺少 ${workId}`);
    }
    return {
      workId,
      titleZh: work.titleZh,
      titleJa: work.titleJa,
      tier: work.tier,
      tags: [...work.tags],
    };
  });

  return {
    ...data,
    region: 'tohoku',
    works,
    stampDesignId: 'aomori-ferry',
    googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${data.lat},${data.lng}`,
  };
}

export const TOHOKU_POIS: Spot[] = [
  // 01 · 《铃兰》锁定渡轮节点
  // [津轻海峡渡轮青森至函馆时刻表](https://www.tsugarukaikyo.co.jp/service/timetable/hakodate-aomori/)
  // [青森县观光局青森客运码头资料](https://aomori-tourism.com/spot/detail_8119.html)
  // [青森港津轻海峡渡轮码头坐标](https://mapfan.com/spots/SC3IH%2CJ%2C82)
  // [青函渡轮株式会社独立时刻表](https://www.seikan-ferry.co.jp/schedule/)
  tohokuSpot({
    id: 'poi-tohoku-aomori-ferry',
    nameZh: '青森港 · 青函渡轮（青森→函馆）',
    nameJa: '青森港・津軽海峡フェリー',
    prefecture: '青森县',
    city: '青森市',
    lat: 40.8464055,
    lng: 140.7164629,
    category: 'suzuran',
    secondaryCategories: ['transit'],
    specialThemes: ['suzuran'],
    works: ['suzuran', 'kumo-no-mukou'],
    animeScene: '《铃兰》第四章「雪明かり」第一节，10月27日傍晚，花城遥与朝凪诗音登上渡轮。诗音把遥拉到甲板，青森港橙黄岸灯渐渐远去，岸上白色车子的闪灯回应了她的挥手。次年6月22日，遥独自沿北上之路重访。选择开放的船尾甲板，以栏杆和逐渐拉宽的水面为前景，左侧留一人剪影，右边保留诗音习惯的余白。另可结合《云之彼端，约定的地方》中隔海眺望北海道的主题。',
    bestTime: '10月下旬16:00前到港办理手续，优先选择17:15出发的第17班，离港后拍岸灯。6月重访可利用更长的暮光。',
    access: 'JR青森站东口6号乘车处乘市营巴士约15分钟至新田，下车步行约10分钟。青森站或新青森站乘出租车约10分钟。目的地为青森市冲馆2丁目12-1津轻海峡渡轮柜台。',
    openingHours: '客运站24小时开放。通常航班青森发02:30→06:10、06:25→10:05、10:15→13:55、14:20→18:00、17:15→20:50、22:25→次日02:05。第17班约3小时35分钟，其他常规班次约3小时40分钟。',
    closedDays: '无固定休航日，船舶法定检查、年末年初、强风和大浪会减班或停航。2026年12月29日至2027年1月5日有特别运航表，第17班按公布计划每日运行。',
    tips: '通常须在离港40分钟前完成手续，7月20日至8月20日须提前70分钟。预订公司名称确认「津軽海峡フェリー」，另一家青函フェリー柜台位于冲馆2丁目11-1。冬季甲板可能封闭，使用防滑鞋，夜间抵函馆后预订接驳或出租车。',
    planB: '冬季停航先向船公司办理改签或退款，乘出租车约10分钟至新青森站，改乘北海道新干线约1小时至新函馆北斗，再乘函馆Liner约15–22分钟至函馆。当天已无合适车次则回青森站住宿，次晨再北上。',
    suzuranMeta: {
      chapter: '第四章 雪明かり · 一 / 终章 余白 · 四',
      storyDate: '10月27日傍晚（及次年6月22日独自北上重访）',
      excerptQuote: '船刚离岸，诗音就把我拉到了外面的甲板上。天色已经暗透，青森港沿岸亮起一排橙黄的灯，水面在我们和陆地之间一点点拉宽。她忽然朝岸上挥起手来。',
      motif: '白墙高处排列细小方窗的巨轮、傍晚橙黄的青森港岸灯、起雾船窗上勾画的港口地形、甲板海风与岸上闪灯的白色车子',
    },
    recommendedDurationMin: 300,
    seasonSuitability: 'all',
  }),

  // 02–03 · 青森站前港湾
  // [A-FACTORY商店与酿造设施](https://afactory-abc.com/)
  tohokuSpot({
    id: 'poi-tohoku-aomori-a-factory',
    nameZh: '青森站前 A-FACTORY · 苹果派与苹果西打',
    nameJa: 'A-FACTORY エーファクトリー',
    prefecture: '青森县',
    city: '青森市',
    lat: 40.830062,
    lng: 140.734948,
    category: 'sweets',
    specialThemes: ['sweets-parfait'],
    works: ['flying-witch', 'kumo-no-mukou'],
    animeScene: '以《飞翔的魔女》中亲近青森农业与日常饮食的生活感为线索，安排苹果甜品与地方酿造体验。沿港侧公共步道从斜角拍连排三角屋顶和青森湾大桥，再在店内以苹果派切面与窗外海面构图。',
    bestTime: '10:00开门后选苹果派，或14:00–15:30在登船前休息。',
    access: 'JR青森站东口步行约2分钟，从青森站前沿海滨方向经过睡魔之家Wa Rasse即达。前往津轻海峡渡轮码头乘出租车约10分钟。',
    openingHours: '物产及购物区通常10:00–19:00，餐饮营业常见11:00–18:00，各摊位和二层试饮区设独立末次受理时间。',
    closedDays: '不定期休馆，年度维护和年末年初有特别安排，部分餐饮摊位可独立休业。',
    tips: '苹果派可关注一层SKIP EGG当日供应，二层苹果西打试饮按设施公告安排。含酒精产品仅限20岁以上，开车者选择青森苹果汁。2026年12月30日至31日试饮区有特别营业安排。',
    planB: '甜品售罄或设施休业时前往相邻的睡魔之家Wa Rasse参观，或转入青森站大楼LOVINA选购青森苹果制品。',
    sweetsMeta: {
      signatureDish: '青森苹果派、苹果汁与馆内酿造的苹果西打',
      avgBudgetJpy: 1200,
      queueWarning: '周末下午热门苹果派可能提前售罄，试饮区与糕点柜台营业时间不同。',
      pairingWork: 'flying-witch',
    },
    recommendedDurationMin: 65,
    estimatedCostJpy: 1200,
    seasonSuitability: 'all',
  }),
  // [青森市八甲田丸设施日历](https://www.city.aomori.aomori.jp/shisetsu/1005725/1005731.html)
  tohokuSpot({
    id: 'poi-tohoku-aomori-hakkodamaru',
    nameZh: '青函联络船纪念船 · 八甲田丸',
    nameJa: '青函連絡船メモリアルシップ八甲田丸',
    prefecture: '青森县',
    city: '青森市',
    lat: 40.831611,
    lng: 140.73639,
    category: 'transit',
    secondaryCategories: ['pilgrimage'],
    works: ['kumo-no-mukou'],
    animeScene: '《云之彼端，约定的地方》让津轻海峡成为少年理想与现实世界之间的分界。八甲田丸保存曾经连接本州与北海道的铁路联络船空间，可从车両甲板观察铁轨如何延伸进船舱，再从岸边拍黄色船体与港口水面。',
    bestTime: '09:00–11:00，冬季在日照充足的上午完成室内参观。',
    access: 'JR青森站东口步行约5分钟，沿睡魔之家Wa Rasse和A-FACTORY所在港湾步道向北前往。',
    openingHours: '4–10月09:00–19:00，最终入馆18:00。11–3月09:00–17:00，最终入馆16:30。',
    closedDays: '冬季周一休馆，遇节假日通常顺延。12月31日、1月1日及3月第2个周一至周五检修休馆，烟囱展望区域12月至3月关闭。',
    tips: '八甲田丸为永久系泊的纪念船，乘坐现役青函航线需另赴冲馆客运码头。船内金属楼梯较陡，冬季甲板可能封闭。',
    planB: '纪念船休馆时转去睡魔之家Wa Rasse或青森县观光物产馆ASPAM，仍可从允许通行的岸边观看船体。',
    recommendedDurationMin: 90,
    estimatedCostJpy: 600,
    seasonSuitability: 'all',
  }),

  // 04–05 · 津轻铁道与太宰治文学线
  // [津轻铁道暖炉列车官方信息](https://tsutetsu.com/lp)
  tohokuSpot({
    id: 'poi-tohoku-tsugaru-stove-train',
    nameZh: '津轻五所川原站 · 冬季暖炉列车',
    nameJa: '津軽五所川原駅・津軽鉄道ストーブ列車',
    prefecture: '青森县',
    city: '五所川原市',
    lat: 40.80943,
    lng: 140.44787,
    category: 'transit',
    secondaryCategories: ['pilgrimage'],
    works: ['dazai-shayokan'],
    animeScene: '铁道穿过津轻平原的雪田，抵达太宰治故乡金木。铸铁暖炉、木质车厢和烤鱿鱼干的香气把文学旅行拉回真实的津轻冬天。坐在远离炉体的座位，用车窗冰花和外面雪原作前后景。',
    bestTime: '12月至3月冬季限定，首选09:35或12:00从津轻五所川原出发的车次。',
    access: 'JR五能线五所川原站出站后步行约1分钟到津轻铁道独立站房。津轻五所川原至金木约20多分钟，全程至津轻中里约43–44分钟。',
    openingHours: '2026年12月1日至2027年3月31日公布暖炉列车去程09:35→10:18、12:00→12:44、14:40→15:24，津轻中里回程10:46、13:37、15:54。',
    closedDays: '暖炉列车仅在冬季指定期间运行，4月至11月无暖炉服务。暴风雪、设备检查或线路异常时可能调整。',
    tips: '普通个人乘客按照现场售票安排乘车，建议提前30–45分钟到站备现金。全程普通车资约870日元另加暖炉券1000日元，到金木普通车资约560日元另加暖炉券。由工作人员协助烤鱿鱼，勿自行触碰炉具。',
    planB: '暖炉车厢客满时询问同列普通车厢或后续普通列车前往金木。全线停运时留在五所川原市区，参观正常开放的立佞武多之馆。',
    recommendedDurationMin: 125,
    estimatedCostJpy: 1870,
    seasonSuitability: 'winter',
  }),
  // [五所川原市太宰治纪念馆](https://www.city.goshogawara.lg.jp/tourism/view/shayoukan.html)
  tohokuSpot({
    id: 'poi-tohoku-kanagi-shayokan',
    nameZh: '金木町太宰治纪念馆 · 斜阳馆',
    nameJa: '太宰治記念館「斜陽館」',
    prefecture: '青森县',
    city: '五所川原市',
    lat: 40.902626,
    lng: 140.455319,
    category: 'pilgrimage',
    works: ['dazai-shayokan'],
    isEasterEgg: true,
    animeScene: '1907年建成的津岛家宅邸是太宰治的出生地。和洋折衷的房间、沉重木梁和雪国窗景，为理解《津轻》《回忆》及其家庭书写提供空间背景。站在开放走廊端部拍连续门框和庭院，注意区分纪念馆名称与小说《斜阳》的故事舞台。',
    bestTime: '暖炉列车上午班抵达金木后，10:00–12:00参观。',
    access: '津轻铁道金木站步行约7分钟，沿金木町中心公共道路前往。津轻五所川原站至金木站约20多分钟。',
    openingHours: '通常09:00–17:00，最终入馆16:30。',
    closedDays: '通常12月29日休馆，年度维护或天气原因另行公告。',
    tips: '古宅内依规定换鞋，展柜及手稿摄影以各房间标识为准。进馆前先查回程暖炉列车与普通列车的时间。',
    planB: '纪念馆休馆时前往邻近的津轻三味线会馆参观，当地设施均受暴雪影响时乘可运行的普通列车返回五所川原。',
    recommendedDurationMin: 95,
    estimatedCostJpy: 600,
    seasonSuitability: 'all',
  }),

  // 06–07 · 五能线 Resort 白神号
  // [JR东日本Resort白神号乘车指南](https://media.jreast.co.jp/articles/5766)
  tohokuSpot({
    id: 'poi-tohoku-senjojiki-coast',
    nameZh: '五能线千叠敷站 · Resort白神号海岸停靠',
    nameJa: 'JR五能線 千畳敷駅・千畳敷海岸',
    prefecture: '青森县',
    city: '深浦町',
    lat: 40.767797,
    lng: 140.054761,
    category: 'transit',
    secondaryCategories: ['nature'],
    works: ['kumo-no-mukou'],
    animeScene: '将《云之彼端，约定的地方》中铁路、海面与远方天空的主题延伸到五能线。列车短暂停靠时，从站前安全区域让车体、层状岩岸和日本海依次展开。车内则选择临海一侧，在列车转弯时拍远处海岸线。',
    bestTime: '晴朗上午或冬季风力较小的运行日，优先选安排观光停车的班次。',
    access: 'JR青森站乘Resort白神2号，常规时刻08:09出发、10:15抵千叠敷、10:30继续行驶。车站至海岸步行约1–2分钟。',
    openingHours: '海岸开放区白天可游览。Resort白神2、3、4、5号通常安排约15分钟观光停车，1、6号不安排同等停留，按乘车日确认。',
    closedDays: '海岸无固定休止日，冬季观光列车择日运行，强风、大雪及高浪可能导致五能线停运或取消观光停车。',
    tips: 'Resort白神号全车指定席，需乘车券及指定席券，指定席费用通常840日元，可通过えきねっと预约。短停时带好车票和随身物品，听从乘务员召回提示，冬季勿踏湿岩。',
    planB: '列车取消观光停车时留在车内观看海岸。五能线沿海区间停运时取消跨海岸行程，使用奥羽本线经弘前、大馆方向前往秋田，先确认当日可运行区间。',
    recommendedDurationMin: 30,
    seasonSuitability: 'all',
  }),
  // [东北观光推进机构十二湖青池](https://www.tohokukanko.jp/attractions/detail_1375.html)
  tohokuSpot({
    id: 'poi-tohoku-juniko-aoike',
    nameZh: '十二湖青池 · 白神山地山毛榉森林',
    nameJa: '津軽国定公園 十二湖 青池',
    prefecture: '青森县',
    city: '深浦町',
    lat: 40.56012,
    lng: 139.98469,
    category: 'nature',
    secondaryCategories: ['transit'],
    works: ['flying-witch'],
    animeScene: '用《飞翔的魔女》中观察植物、感受自然细微变化的视角走入白神山地。青池的蓝色水体、倒木和山毛榉林适合在观景平台高处俯拍，让枝叶形成画框，记录阳光穿透水面的瞬间。',
    bestTime: '5月新绿至10月红叶季，晴天10:00–14:00更容易看到水色变化。',
    access: 'JR五能线十二湖站换乘弘南巴士十二湖线约15分钟至奥十二湖停车场，再步行约10–15分钟至青池。2026年常规季有11:35发、11:50到的接驳。',
    openingHours: '开放季在日间游览，森林物产馆及停车场另有季节时间。2026年巴士常规运行期为4月16日至11月30日。',
    closedDays: '冬季通常12月至次年3月道路设积雪封闭，春季开通视除雪情况而定。冬季普通步行路线不开放自由进入。',
    tips: '到十二湖站先确认往返巴士与指定席列车衔接，至少留90–120分钟。冬季仅参加获得许可并配备向导的正式雪地项目，不穿越封路设施。',
    planB: '道路积雪封闭或巴士停运时取消青池徒步，按正常列车运行情况留在五能线沿岸观景，或回深浦站、弘前站安排室内行程。',
    recommendedDurationMin: 120,
    seasonSuitability: 'summer',
  }),

  // 08–09 · 弘前飞翔的魔女与苹果派
  tohokuSpot({
    id: 'poi-tohoku-hirosaki-park',
    nameZh: '弘前公园 · 追手门与弘前城外濠',
    nameJa: '弘前公園 追手門・外濠',
    prefecture: '青森县',
    city: '弘前市',
    lat: 40.60385,
    lng: 140.46423,
    category: 'pilgrimage',
    secondaryCategories: ['nature'],
    works: ['flying-witch'],
    isEasterEgg: true,
    animeScene: '《飞翔的魔女》漫画第2卷第8话的赏樱情节与弘前公园的春日景观相呼应。真琴和伙伴们在东北的四季中发现魔法般的日常。站在追手门附近侧拍外濠、石墙与垂樱，花落时以浮在水面的花筏作为前景。',
    bestTime: '4月下旬至5月初赏樱，冬季清晨拍覆雪石墙，秋季下午游园。',
    access: 'JR弘前站前乘前往市役所方向的弘南巴士约11–15分钟，在市役所前公园入口下车步行约2分钟。',
    openingHours: '外濠和主要开放园路通常全天可通行，本丸、植物园和城内收费区域按季节设开放时间。',
    closedDays: '园路全年无固定休园日。弘前城天守自2025年11月24日起因工程暂停内部公开，恢复日期按官方工程公告。',
    tips: '天守修复期间优先安排外濠、追手门与开放庭园。樱花祭期间交通拥堵，夜间路面湿滑，冬季使用防滑鞋。',
    planB: '降雪或城内工程影响游览时，步行到藤田纪念庭园洋馆的大正浪漫喫茶室，或参观弘前市立观光馆。',
    recommendedDurationMin: 105,
    seasonSuitability: 'all',
  }),
  // [弘前观光协会大正浪漫喫茶室及菜单](https://www.hirosaki-kanko.or.jp/edit.html?id=taishoroman_cafe)
  // [大正浪漫喫茶室年末年初营业公告](https://hirosaki-kanko.or.jp/new_details.html?id=CNT00112170911544944)
  tohokuSpot({
    id: 'poi-tohoku-hirosaki-taisho-roman',
    nameZh: '藤田纪念庭园 · 大正浪漫喫茶室',
    nameJa: '藤田記念庭園 洋館 大正浪漫喫茶室',
    prefecture: '青森县',
    city: '弘前市',
    lat: 40.60353,
    lng: 140.46139,
    category: 'sweets',
    secondaryCategories: ['pilgrimage'],
    specialThemes: ['sweets-parfait'],
    works: ['flying-witch'],
    isEasterEgg: true,
    animeScene: '第7话附近的魔女咖啡店情节中，真琴与千夏遇见杏子等人，古老洋馆、庭园和安静茶席交织出奇妙的日常。选择靠窗的合法座席，以木窗、花园与苹果派切面组成三层景深，再从庭园开放区域观察洋馆立面。',
    bestTime: '09:30开门后或工作日13:30前，樱花祭期间尽量首批到店。',
    access: 'JR弘前站前乘土手町循环巴士约15分钟到市役所前，下车步行约3–5分钟。弘前公园追手门步行约5分钟。',
    openingHours: '通常09:30–16:30，最后点单16:00。赏樱祭等特别时期按临时营业公告。日式庭园与洋馆咖啡使用不同开放日历。',
    closedDays: '喫茶室原则无固定周休，2026年12月31日至2027年1月1日休业，其他临时维护日以弘前观光协会公告为准。',
    tips: '提供弘前多家店铺的苹果派，通常约6种可选，并有荞麦粉法式薄饼。根据当天库存点单，外带可向柜台咨询。赏樱繁忙期不依赖座位预约。',
    planB: '满席时询问当日苹果派外带，或到弘前市立观光馆取得苹果派地图，再选择当日营业的市内糕点店。',
    sweetsMeta: {
      signatureDish: '弘前多店苹果派比较、苹果甜品与荞麦粉Galette',
      avgBudgetJpy: 1500,
      queueWarning: '弘前樱花祭、周末和午后排队明显，热门苹果派会先售完，堂食与外带分别确认。',
      pairingWork: 'flying-witch',
    },
    recommendedDurationMin: 75,
    estimatedCostJpy: 1500,
    seasonSuitability: 'all',
  }),

  // 10–11 · 津轻线与海峡展望
  // [外滨町冬季巴士及わんタク时刻表](https://www.town.sotogahama.lg.jp/files/daikoubasuwantaku20261214.pdf)
  tohokuSpot({
    id: 'poi-tohoku-kanita-station',
    nameZh: '蟹田站 · 津轻线与陆奥湾',
    nameJa: 'JR津軽線 蟹田駅',
    prefecture: '青森县',
    city: '外滨町',
    lat: 41.03842,
    lng: 140.64275,
    category: 'transit',
    secondaryCategories: ['pilgrimage', 'nature'],
    works: ['kumo-no-mukou', 'dazai-shayokan'],
    isEasterEgg: true,
    animeScene: '《云之彼端，约定的地方》里浩纪、拓也与佐由理在津轻铁路沿线度过青春，远方海面始终牵引他们对另一侧世界的想象。蟹田站作为津轻线北行的重要节点，适合拍站名、候车室和向北延伸的轨道。作品著名站台阶梯另与蓬田地区车站景观相关。太宰治《津轻》也为蟹田留下文学旅行线索。',
    bestTime: '上午08:00–10:00抵达，接续龙飞方向巴士或在白天前往观澜山。',
    access: 'JR青森站乘津轻线普通列车约35–40分钟至蟹田站。由站前步行约20分钟可前往观澜山附近海岸，继续北行可换乘外滨町巴士或わんタク定时便。',
    openingHours: '车站按列车运行时间开放，站外公共道路全天可通行，观澜山一带适合白天游览。',
    closedDays: '青森至蟹田区间按运行日历运营。蟹田以北原三厩方向铁路区间不能按原有普通列车行程安排，接驳交通执行独立时刻表。',
    tips: '出发前确认蟹田站到龙飞的换乘时间。蟹田海岸主要面对陆奥湾，直接眺望津轻海峡建议继续前往龙飞崎。暴雪时勿沿公路长距离徒步。',
    planB: '北行巴士因风雪停驶时取消龙飞，留在蟹田站附近安全室内区域等候，搭可运行的津轻线返回青森参观八甲田丸。',
    recommendedDurationMin: 75,
    seasonSuitability: 'all',
  }),
  tohokuSpot({
    id: 'poi-tohoku-tappizaki',
    nameZh: '龙飞崎灯台 · 津轻海峡与北海道远望',
    nameJa: '龍飛崎灯台・津軽海峡展望',
    prefecture: '青森县',
    city: '外滨町',
    lat: 41.258004,
    lng: 140.344491,
    category: 'nature',
    secondaryCategories: ['pilgrimage', 'transit'],
    works: ['kumo-no-mukou'],
    isEasterEgg: true,
    animeScene: '《云之彼端，约定的地方》中少年们凝视海峡彼岸的塔，现实中龙飞崎能够隔着津轻海峡远望北海道方向。站在开放展望区域内，用白色灯台作近景、海面作中景，给远方陆地和大片云层留出足够空间。',
    bestTime: '上午抵达至14:00前，春夏晴朗无雾的日子更利于远望。冬季只安排可安全往返的日间班次。',
    access: '2026年12月14日至2027年3月31日冬季时刻表，蟹田站乘わんタク定时便09:00→10:37或12:00→13:42至龙飞崎灯台附近，回程有12:10、14:15、15:35等班次。',
    openingHours: '灯台外观与开放展望道路以白天为宜，内部通常不供普通参观。冬季旅游设施依季节关闭。',
    closedDays: '露天展望区域无固定周休，冬季阶梯国道封闭，强风、积雪与道路警报可能使岬角道路或巴士停运。',
    tips: '冬季14:01从蟹田出发的班次约15:38到达，已晚于常规15:35末班回程，不能用于当日往返。冬季线路可能不经青函隧道纪念馆。海岬风力极强，远离崖边和结冰台阶。',
    planB: '出发前发现岬角道路或巴士停运时留在蟹田或返回青森。途中天气突变时立即前往开放的候车空间，联系运营方确认安全返程。',
    recommendedDurationMin: 110,
    seasonSuitability: 'all',
  }),

  // 12–14 · 宫泽贤治银河铁道文学线
  // [花卷市宫泽贤治童话村参观指南](https://www.city.hanamaki.iwate.jp/miyazawakenji/dowamura/1004001.html)
  tohokuSpot({
    id: 'poi-tohoku-hanamaki-dowamura',
    nameZh: '花卷宫泽贤治童话村 · 银河车站',
    nameJa: '宮沢賢治童話村',
    prefecture: '岩手县',
    city: '花卷市',
    lat: 39.39772,
    lng: 141.16909,
    category: 'pilgrimage',
    works: ['miyazawa-ginga', 'yorushika'],
    isEasterEgg: true,
    animeScene: '从银河车站进入童话村，沿「贤治的学校」体验星空、植物、矿物与自然世界。乔班尼和柯贝内拉乘银河列车旅行的想象，与夜鹿（ヨルシカ）致敬《风之又三郎》的《又三郎》精神圣地在这里合流。用入口门框居中构图，再在允许摄影的星空展区拍人物剪影。',
    bestTime: '09:00开馆后，上午游童话村，下午接续山坡另一侧的纪念馆。',
    access: 'JR东北新干线或釜石线新花卷站乘土泽方向公共巴士约2分钟至贤治纪念馆口，下车步行约5分钟。出租车约3–5分钟。',
    openingHours: '通常09:00–16:30，季节灯光活动采用独立开放日及时间。',
    closedDays: '周一休馆，遇节假日顺延至节后工作日，12月28日至1月3日休馆。',
    tips: '童话村和纪念馆的周休不同，两馆连游优先周三至周日。室内部分展区光线较暗，留意台阶和儿童参观人流。',
    planB: '周一童话村关闭时优先前往正常开放的宫泽贤治纪念馆，或换乘釜石线安排宫守川眼镜桥。',
    recommendedDurationMin: 100,
    seasonSuitability: 'all',
  }),
  // [花卷市宫泽贤治纪念馆参观指南](https://www.city.hanamaki.iwate.jp/miyazawakenji/kinenkan/1003991.html)
  tohokuSpot({
    id: 'poi-tohoku-hanamaki-kenji-museum',
    nameZh: '花卷宫泽贤治纪念馆 · 伊哈托布文学山丘',
    nameJa: '宮沢賢治記念館',
    prefecture: '岩手县',
    city: '花卷市',
    lat: 39.39911,
    lng: 141.16243,
    category: 'pilgrimage',
    works: ['miyazawa-ginga'],
    isEasterEgg: true,
    animeScene: '纪念馆展示贤治在诗歌、童话、农业与科学领域的创作。沿展览理解《银河铁道之夜》中星座、矿石、火车和他人幸福的关联。馆外从高处拍花卷盆地与层叠树林，形成从现实世界望向伊哈托布的画面。',
    bestTime: '10:00–12:00或13:30–15:30，冬季在天黑前完成上下坡。',
    access: '新花卷站乘土泽方向公共巴士约2分钟至贤治纪念馆口，再步行上坡约15分钟。携带行李或积雪时从新花卷站乘出租车约5分钟。',
    openingHours: '通常09:00–16:30。',
    closedDays: '周二休馆，遇节假日顺延至节后工作日，12月28日至1月3日休馆。',
    tips: '纪念馆位于山坡，由童话村步行前往需额外体力。手稿、陈列品和专题展依馆内标识限制摄影，雪天优先乘车至入口。',
    planB: '周二纪念馆关闭时改参观正常开放的宫泽贤治童话村或花卷新渡户纪念馆，最后回新花卷站乘车。',
    recommendedDurationMin: 95,
    seasonSuitability: 'all',
  }),
  // [远野市宫守川桥梁观光资料](https://tonojikan.jp/tourism/megane-bridge/)
  tohokuSpot({
    id: 'poi-tohoku-miyamori-megane-bridge',
    nameZh: 'JR釜石线宫守川眼镜桥 · 银河铁道之夜',
    nameJa: '宮守川橋梁 めがね橋',
    prefecture: '岩手县',
    city: '远野市',
    lat: 39.347147,
    lng: 141.349507,
    category: 'pilgrimage',
    secondaryCategories: ['transit'],
    works: ['miyazawa-ginga'],
    isEasterEgg: true,
    animeScene: '桥下残留旧轻便铁道的桥墩，现存混凝土拱桥建于贤治去世之后。两代铁路景观共同承载《银河铁道之夜》的文学想象。从道之驿宫守附近安全的公共观察位置拍连续拱洞，等待釜石线列车越过桥面，暮色中让车窗亮光成为画面焦点。',
    bestTime: '日落前45分钟至亮灯后，务必先核对当日列车通过和返程时间。',
    access: 'JR釜石线宫守站步行约10分钟至道之驿宫守及眼镜桥展望区域。新花卷站搭釜石线普通列车约30–40分钟。',
    openingHours: '公共观察区域通常全天可通行，桥梁灯光一般从傍晚持续至22:00，2026年12月28日至2027年1月5日有延长至次日01:00的特别安排。',
    closedDays: '桥梁外观无固定休止日，恶劣天气、铁路检修或灯光维护会影响观赏。',
    tips: '釜石线班次疏，先确定回程再等列车。勿进入桥梁铁路用地，也不要在国道车行区域架设脚架。冬季人行道可能有压实积雪。',
    planB: '大雪或照明暂停时在道之驿宫守开放区域休息，搭下一班可运行的釜石线列车回新花卷或远野，改看铁路沿线雪景。',
    recommendedDurationMin: 80,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  }),

  // 15 · 三陆海岸
  // [山田町观光协会铃芽之旅舞台案内](https://www.yamada-kankou.jp/suzume-tojimari/)
  tohokuSpot({
    id: 'poi-tohoku-orikasa-station',
    nameZh: '三陆铁道织笠站 · 铃芽与草太的告别',
    nameJa: '三陸鉄道リアス線 織笠駅',
    prefecture: '岩手县',
    city: '山田町',
    lat: 39.45403,
    lng: 141.95528,
    category: 'pilgrimage',
    secondaryCategories: ['transit'],
    works: ['suzume'],
    isEasterEgg: true,
    animeScene: '《铃芽之旅》终盘，铃芽回到东北故乡，经历与过去的自己相遇后，在铁路沿线与草太暂时告别。现实织笠站是震灾后迁建的车站。从站外公共道路拍站名与单线铁路，再在持有效车票的候车区域记录驶离的列车和海岸山丘。',
    bestTime: '上午抵达，利用相邻两班列车之间约1小时完成安静巡礼，冬季避免天黑后独自在站外等待。',
    access: '三陆铁道Rias线从宫古站乘南行普通列车，常规可选09:55发、10:38抵织笠站，回程11:39发、12:20抵宫古站。车站周边以步行为主。',
    openingHours: '无人站按列车运行时间使用，站外公共区域全天可通行。具体时刻按三陆铁道当日运行表。',
    closedDays: '无固定休站日，强风、积雪、地震及海啸预警可能导致铁路停运或疏散。',
    tips: '提前准备车票或适合车内支付的现金，记录回程班次。织笠大桥部分路段缺乏人行道，不为复刻画面冒险通行。尊重震灾复兴社区，避免拍摄私人住宅与居民。',
    planB: '列车停运时取消织笠往返，留在宫古站附近参观三陆铁道相关展览与地方物产设施。出现海啸警报时立即按当地指示前往指定高地避难。',
    recommendedDurationMin: 55,
    seasonSuitability: 'all',
  }),
];
