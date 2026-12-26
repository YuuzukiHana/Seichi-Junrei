import type { Spot } from '../../types/travel';

/**
 * 日本经典地标与地方名物，2026-12-26 联网核验。
 *
 * ROUND2_CLASSICS_CATALOG 保留八处餐厅的 food 原始分类及扩展字段。
 * 当前 travel.ts 的 SpotCategory 未包含 food，因此 ROUND2_CLASSICS_POIS
 * 将餐厅映射为 pilgrimage，并保留 catalogCategory 和 food 标签。
 *
 * admissionJpy 为成人普通门票或缆车往返票，免费场地及餐厅记为零。
 * estimatedCostJpy 为单人游览或用餐预算，不含前往当地的交通费用。
 * bestSeason 表示优先推荐季节，seasonSuitability 表示通常适游季节。
 * 所有时间均为日本当地时间。季节活动、检修和价格调整按公布日期记录。
 * 印章沿用现有目录中对应地区的设计。
 *
 * ID 已与内联主库索引核对。本次交付遵照运行限制，未执行本地编译，
 * 也未读取其他未提供的扩库文件。
 */

type ClassicCategory = Spot['category'] | 'food';

type ClassicInput = Omit<
  Spot,
  | 'id'
  | 'category'
  | 'googleMapsUrl'
  | 'seasonSuitability'
  | 'specialThemes'
  | 'recommendedDurationMin'
  | 'estimatedCostJpy'
> & {
  id: `poi-r2-${string}`;
  category: ClassicCategory;
  specialThemes: NonNullable<Spot['specialThemes']>;
  recommendedDurationMin: number;
  estimatedCostJpy: number;
  admissionJpy: number;
  bestSeason: NonNullable<Spot['seasonSuitability']>;
  tags: string[];
};

type ClassicRecord = ClassicInput & {
  name: string;
  catalogCategory: ClassicCategory;
  animeQuote: string;
  pilgrimageTip: string;
  bestTimeOfDay: string;
  weatherPlanB: string;
  googleMapsUrl: string;
  seasonSuitability: NonNullable<Spot['seasonSuitability']>;
};

function buildClassicCatalog(rows: ClassicInput[]): ClassicRecord[] {
  const ids = new Set<string>();
  const coordinates = new Set<string>();
  let foodCount = 0;

  const catalog = rows.map((row): ClassicRecord => {
    if (!/^poi-r2-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.id)) {
      throw new Error(`经典地标 ID 格式错误 ${row.id}`);
    }

    if (ids.has(row.id)) {
      throw new Error(`经典地标 ID 重复 ${row.id}`);
    }
    ids.add(row.id);

    if (
      !Number.isFinite(row.lat) ||
      !Number.isFinite(row.lng) ||
      row.lat < 24 ||
      row.lat > 46 ||
      row.lng < 122 ||
      row.lng > 146
    ) {
      throw new RangeError(`经典地标坐标超出范围 ${row.id}`);
    }

    const coordinateKey = `${row.lat},${row.lng}`;
    if (coordinates.has(coordinateKey)) {
      throw new Error(`经典地标坐标重复 ${row.id}`);
    }
    coordinates.add(coordinateKey);

    if (row.id.startsWith('poi-r2-food-') !== (row.category === 'food')) {
      throw new Error(`美食地标分类与 ID 不符 ${row.id}`);
    }

    if (
      !Number.isInteger(row.admissionJpy) ||
      row.admissionJpy < 0 ||
      !Number.isInteger(row.estimatedCostJpy) ||
      row.estimatedCostJpy < row.admissionJpy ||
      !Number.isInteger(row.recommendedDurationMin) ||
      row.recommendedDurationMin <= 0
    ) {
      throw new RangeError(`经典地标费用或停留时间错误 ${row.id}`);
    }

    if (row.category === 'food') {
      foodCount += 1;
    }

    return {
      ...row,
      name: row.nameZh,
      catalogCategory: row.category,
      animeQuote: '',
      pilgrimageTip: row.tips,
      bestTimeOfDay: row.bestTime,
      weatherPlanB: row.planB,
      seasonSuitability: 'all',
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${row.lat}%2C${row.lng}`,
      tags: Array.from(
        new Set(
          row.category === 'food'
            ? ['food', ...row.tags]
            : row.tags,
        ),
      ),
    };
  });

  if (catalog.length !== 22 || foodCount !== 8) {
    throw new Error(
      `第二轮经典地标数量错误，总计 ${catalog.length} 处，美食 ${foodCount} 处`,
    );
  }

  return catalog;
}

export const ROUND2_CLASSICS_CATALOG: ClassicRecord[] = buildClassicCatalog([
  // 北海道

  // [塔址坐标](https://check-rally.com/spots/560) · [营业与票价](https://www.goryokaku-tower.co.jp/price/) · [交通](https://www.goryokaku-tower.co.jp/access/)
  // [冬季点灯与元旦营业](https://www.goryokaku-tower.co.jp/cht/) · [2027年票价调整](https://www.goryokaku-tower.co.jp/cht/eventtopics/20261011-12370/)
  // [公园开放时间](https://www.pref.hokkaido.lg.jp/kn/tkn/hana/place/s003.html) · [展望层](https://www.goryokaku-tower.co.jp/facility/observatory2f/)
  {
    id: 'poi-r2-hakodate-goryokaku-tower',
    nameZh: '函馆五棱郭塔与特别史迹五棱郭公园',
    nameJa: '五稜郭タワー・特別史跡五稜郭跡（五稜郭公園）',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '函馆市',
    lat: 41.794606,
    lng: 140.753941,
    category: 'night-view',
    secondaryCategories: ['nature'],
    specialThemes: ['night-view'],
    works: [],
    animeScene:
      '从离地约90米的展望二层俯瞰完整五角星形城郭。夏季树冠沿护城河铺开，冬季白雪衬着五稜星之梦的灯带，远处还能辨认函馆山与津轻海峡。',
    bestTime:
      '夏季09:00开塔后先登塔，再走公园内郭。冬季建议在日落前30至45分钟登塔，一次看完雪地、暮色与点灯，17:30前到达展望层较稳妥。',
    access:
      'JR函馆站出站至市电「函館駅前」，乘开往湯の川方向的电车约16分钟，在「五稜郭公園前」下车，沿五稜郭公園方向步行约10分钟。乘函馆巴士到「五稜郭」也可步行抵达。地图定位在塔楼，公园入口就在旁边。',
    openingHours:
      '五棱郭塔通常09:00–18:00，17:50停止售票。2027年1月1日特别于06:30开塔，1月2日起恢复正常。公园外周通常全天可步行，内郭4–10月05:00–19:00，11月至翌年3月05:00–18:00。五稜星之梦于2026年12月1日至2027年2月28日日落后点亮至19:00，塔楼仍于18:00关闭。',
    closedDays:
      '塔楼及公园原则全年开放。石垣修复、除雪或设施维护可能限制局部通行。本季点灯因石垣修复移至护城河外侧。',
    tips:
      '公园免费。展望台截至2027年3月31日成人1,200日元、初高中生900日元、小学生600日元，2027年4月1日起分别调整为1,500、1,130、750日元。学龄前儿童免费。日本指定便利店预售票可直接排电梯队，门票限单次使用。箱馆奉行所另收费。冬天从塔内拍摄可用深色衣物遮挡玻璃反光，沿护城河行走时注意结冰。',
    planB:
      '横风、吹雪或路面结冰时取消土垒散步，留在塔楼一层中庭及室内展望层，观看五稜郭历史回廊的立体模型。能见度过低时先参观中庭和商店，再判断是否购买展望票。',
    stampDesignId: 'otaru-canal',
    recommendedDurationMin: 110,
    estimatedCostJpy: 1200,
    admissionJpy: 1200,
    bestSeason: 'winter',
    tags: [
      '函馆',
      '五棱郭',
      '星形城郭',
      '特别史迹',
      '五稜星の夢',
      '冬季点灯',
      '夏季绿意',
      '展望台',
    ],
    nightViewMeta: {
      isJapanTop3: false,
      elevationMeters: 90,
      ropewayOrAccess:
        '塔楼一层购票后乘专用电梯到展望二层，再沿参观路线进入展望一层。',
      bestSeasonNote:
        '冬季雪后晴天最容易分辨五角星轮廓。2026年度五稜星之梦持续至2027年2月28日。',
      windWarning:
        '观景空间位于室内。强风、暴雪可能影响地面接驳和公园步行，塔楼关闭时间早于护城河熄灯时间。',
    },
  },

  // [盖饭横丁坐标](https://mapfan.com/spots/S55IH,J,JPYE80) · [朝市营业](https://www.hakodate-asaichi.com/)
  // [钓乌贼官方介绍](https://asaichi-ekini.com/ikatsuri/) · [体验时间与休业日](https://www.hakobura.jp/spots/329)
  // [跨年营业表](https://www.hakobura.jp/news/1076) · [三色海鲜盖饭](https://donburiyokocho.com/01_02.html)
  {
    id: 'poi-r2-hakodate-morning-market',
    nameZh: '函馆朝市·海鲜盖饭横丁与活钓乌贼',
    nameJa: '函館朝市 どんぶり横丁市場・駅二市場 元祖活いか釣堀',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '函馆市',
    lat: 41.7726926,
    lng: 140.7254721,
    category: 'pilgrimage',
    specialThemes: [],
    works: [],
    animeScene:
      '函馆站旁清晨开张的海港市场。横丁里可以任选海胆、鲑鱼籽、扇贝等海鲜组合盖饭，走进駅二市场则能看见活乌贼在透明水槽中游动。',
    bestTime:
      '建议07:00–09:30到达。先确认当天是否供应活乌贼，再到横丁吃早餐。暑期及周末尽量在08:00前到场，午后许多摊位已经收摊。',
    access:
      'JR函馆站西口出站向右，步行约1分钟进入どんぶり横丁市场。沿朝市街向内步行数分钟可到若松町9-19的駅二市场，钓乌贼体验在室内一层。地图定位在盖饭横丁。',
    openingHours:
      '朝市1–4月通常06:00至14:00过后，5–12月通常05:00至14:00过后，各店独立营业。元祖活いか釣堀公布的体验时段为07:00–14:00，随季节及当日渔获调整，乌贼售完即结束。',
    closedDays:
      '朝市整体全年营业，各店轮休。函馆市公布的2026至2027跨年日历中，12月31日及1月2日至3日为特别营业，1月1日休市。钓乌贼体验另于1–6月、10月及11月的第三个周三，以及12月31日至1月4日休业，恶劣海况导致停渔时也暂停。',
    tips:
      '市场免费进入。活乌贼按当天市价收费，参考600日元起，先看水槽旁价格与供应告示，再排队交费。1–5月常见ヤリイカ，6–12月常见マイカ。钓起后由工作人员处理，按现场指引领取刺身。横丁「鮨処 はこだて」可自选三种海鲜的三色海鲜盖饭标价2,480日元。单独安排早餐预算2,500至3,500日元，另做钓乌贼体验需增加费用。',
    planB:
      '大雪时从函馆站直接进入有屋顶的横丁及駅二市场。遇停渔或活乌贼售罄，改吃烤鱼、扇贝、熟蟹或当日供应的海鲜盖饭，随后回函馆站室内商店休息。',
    stampDesignId: 'otaru-canal',
    recommendedDurationMin: 80,
    estimatedCostJpy: 2480,
    admissionJpy: 0,
    bestSeason: 'all',
    tags: [
      '函馆朝市',
      '海鲜早餐',
      '盖饭横丁',
      '活钓乌贼',
      '駅二市場',
      '清晨',
      '室内市场',
    ],
  },

  // [坐标](https://www.navitime.co.jp/poi?spot=02301-1300127) · [札幌观光局](https://www.sapporo.travel/spot/facility/shiroi_koibito_park/)
  // [营业时间](https://www.shiroikoibitopark.jp/daily-report/) · [票务](https://www.shiroikoibitopark.jp/facility/counter.html)
  // [2026冬季彩灯](https://www.shiroikoibitopark.jp/illumination/) · [白色恋人芭菲](https://www.shiroikoibitopark.jp/menu/post-513.html)
  // [跨年体验预约公告](https://www.shiroikoibitopark.jp/information/uploads/495adb229bca7e12630e4da0e3ce87b1.pdf)
  {
    id: 'poi-r2-sapporo-shiroi-koibito',
    nameZh: '札幌白色恋人公园·红砖庭园与巧克力工厂',
    nameJa: '白い恋人パーク',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '札幌市',
    lat: 43.088694,
    lng: 141.271613,
    category: 'sweets',
    secondaryCategories: ['night-view'],
    specialThemes: ['sweets-parfait', 'night-view'],
    works: [],
    animeScene:
      '红砖厂房、欧式钟楼与庭园小径围成一座巧克力主题公园。透过玻璃能观察白色恋人饼干与巧克力的制作过程，冬夜庭院里的灯光映在积雪上。',
    bestTime:
      '夏季10:00开园后先看生产线，再逛玫瑰庭园。冬季建议14:30左右进入付费区，16:00后返回免费庭院看彩灯。',
    access:
      '札幌地铁东西线乘至终点「宮の沢」，从车站沿白い恋人パーク指示步行约7分钟。大通站乘地铁约16分钟。冬季横穿路口及最后一段人行道容易积雪。',
    openingHours:
      '普通季园区通常10:00–18:00。2026年12月1日至2027年3月31日冬季营业10:00–19:00，庭院彩灯16:00–19:00。付费参观区通常10:00–17:30，最后受理16:30。2026年12月31日及2027年1月3日按跨年短时营业安排预留至17:00，付费区宜在15:30前进入。',
    closedDays:
      '无固定周休。2027年1月1日、2日全园休业。室外游乐设施冬季会分项关闭，生产设备保养时可能无法看到完整生产流程。',
    tips:
      '红砖庭院、玫瑰园及免费购物区无需门票。普通付费参观高中生以上1,200日元，4岁至初中生600日元，3岁以下免费。可通过官方Webket购票后走线上购票优先受理队列。饼干制作、巧克力体验另收费并分时段，2027年1月3日至4日部分制作课程须在2026年12月31日前完成预购。巧克力休息室的白色恋人芭菲参考1,800日元。',
    planB:
      '暴雪或强风时把主要时间放在室内工厂参观、巧克力展览及牛津巧克力休息室，取消庭院长时间拍照。若付费区已停止受理，可使用仍在营业的免费商店。',
    stampDesignId: 'sapporo-noria',
    recommendedDurationMin: 130,
    estimatedCostJpy: 3000,
    admissionJpy: 1200,
    bestSeason: 'winter',
    tags: [
      '白色恋人',
      '巧克力工厂',
      '欧式庭园',
      '冬季彩灯',
      '甜品',
      '亲子体验',
      '雨雪备选',
    ],
    sweetsMeta: {
      signatureDish: '白い恋人パフェ·白色恋人巧克力芭菲',
      avgBudgetJpy: 1800,
      queueWarning:
        '下午茶与点灯前后容易集中候位。巧克力休息室通常17:00停止点单，最后受理时间可能因客流提前，建议先确认候位再安排拍照。',
    },
  },

  // [坐标](https://www.navitime.co.jp/poi?spot=02301-1300010) · [神宫开放时间](https://www.sapporo.travel/spot/facility/hokkaido_shrine/)
  // [2027年初诣时间](https://bracelet-bloom33.com/hokkaido-jingu-hatsumode/) · [六花亭门店](https://www.rokkatei.co.jp/shop/sapporo/)
  // [六花亭跨年营业表](https://www.rokkatei.co.jp/wp-content/uploads/2026/12/2594ee6972b7d5ae481e904eb190953d.pdf)
  // [神宫茶屋夏季实访](https://tabelog.com/hokkaido/A0101/A010105/1009652/dtlrvwlst/B534703670/) · [圆山购物设施](https://maruyama-class.com/facility)
  {
    id: 'poi-r2-sapporo-hokkaido-jingu',
    nameZh: '北海道神宫与圆山公园·六花亭现烤判官样',
    nameJa: '北海道神宮・円山公園・六花亭 神宮茶屋店',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '札幌市',
    lat: 43.054737,
    lng: 141.307357,
    category: 'nature',
    secondaryCategories: ['sweets'],
    specialThemes: [],
    works: [],
    animeScene:
      '从圆山公园的林间步道走向神宫大鸟居，穿过参道抵达神门。冬天树枝落着新雪，夏天高大的树冠替参道遮阳。参拜后能在六花亭吃到刚烤好的荞麦红豆麻糬。',
    bestTime:
      '普通日08:30–10:30，先参拜再于09:00后到六花亭。冬季选择日照充足的上午，夏季可以更早进入公园。元旦至1月7日需额外预留初诣排队时间。',
    access:
      '札幌地铁东西线「円山公園」站下车，沿圆山公园及北海道神宫指示穿过林间步道，约15分钟到神门。地图定位在神宫。回程可经公园返回地铁站，6号出口与MARUYAMA CLASS相连。',
    openingHours:
      '神门通常1–2月07:00–16:00，3月07:00–17:00，4–10月06:00–17:00，11月1日至12月30日07:00–16:00。2026年12月31日07:00–17:00，2027年1月1日00:00–18:00，1月2日至3日06:00–18:00，1月4日至7日06:00–16:00。六花亭神宫茶屋店冬季通常09:00–16:00，夏季可延长至17:00，2027年1月1日至3日为09:00–17:00。',
    closedDays:
      '神宫无固定休拜日，圆山公园公共园路全年开放。六花亭门店按独立营业日历运行，祭典、初诣分流及大雪可能改变参道与茶屋的通行安排。',
    tips:
      '神宫和公园免费。寻找写有「六花亭 神宮茶屋店」的店面，点现烤「判官さま」，参考150日元一个，外皮含荞麦粉，内馅为红豆。趁热在指定位置食用，荞麦过敏者应避开。御朱印通常09:00后受理，初穗料参考500日元。参道中央留给仪式通行，拍照时避开正在祈祷的人。',
    planB:
      '暴雪、大风或树枝积雪严重时只走已清雪的主要参道，不进入圆山林道。参拜受限时从地铁站转入MARUYAMA CLASS室内餐饮及商店区，待风雪缓和后再决定是否返回。',
    stampDesignId: 'sapporo-noria',
    recommendedDurationMin: 90,
    estimatedCostJpy: 150,
    admissionJpy: 0,
    bestSeason: 'all',
    tags: [
      '北海道神宫',
      '圆山公园',
      '六花亭',
      '判官さま',
      '荞麦麻糬',
      '初诣',
      '森林参道',
    ],
  },

  // [中央段坐标](https://mapfan.com/spots/SCC,J,JVN7) · [商店街介绍](https://tanukikoji.or.jp/about-tanukikoji/) · [交通](https://tanukikoji.or.jp/access/)
  // [BOOKOFF札幌南2条店](https://www.bookoff.co.jp/shop/shop20374.html) · [大国药妆狸小路店](https://daikokudrug.com/store/603/)
  {
    id: 'poi-r2-sapporo-tanukikoji',
    nameZh: '札幌狸小路商店街·七段拱廊与古书杂货',
    nameJa: '狸小路商店街 1丁目〜7丁目',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '札幌市',
    lat: 43.0572337,
    lng: 141.3528082,
    category: 'pilgrimage',
    specialThemes: [],
    works: [],
    animeScene:
      '约900米长的商店街横跨七个街区。拱廊下既有招牌密集的药妆店和北海道土产铺，也能找到旧书、二手唱片、小杂货店和藏在楼上的咖啡馆。',
    bestTime:
      '10:30–12:00适合逛书店和杂货店，16:00–19:00适合购物、补给及衔接薄野晚餐。安排雨雪天备用行程时可拆成两段。',
    access:
      '地铁大通站向南步行约5分钟，薄野站向北约3分钟，可经地下街ポールタウン前往狸小路中央段。札幌市电「狸小路」站下车即达。地图定位在3至4丁目附近，从这里可以向东西两端分段逛街。',
    openingHours:
      '公共拱廊通常全天通行。多数零售店约10:00后营业，餐厅各自安排午晚市。东端附近BOOKOFF札幌南2条店通常10:00–21:00，12月31日短时营业至17:00。5丁目大国药妆公布的营业时段为10:05–22:50。',
    closedDays:
      '商店街无统一定休日。独立书店、餐厅、药妆店及商场分别安排周休、盘点与跨年营业，深夜通道开放不代表店铺营业。',
    tips:
      '从1丁目附近的旧书及二手商品店出发，经过3至5丁目购物区，再走向6、7丁目的餐饮与小店。买药妆时提前准备护照原件，确认免税柜台受理时间和包装要求。部分道路交叉口开放于室外，有轨电车经过的路段应按信号灯通行。雪天脱下湿手套再翻阅旧书。',
    planB:
      '雨雪天优先使用拱廊与ポールタウン地下街连接的中央段。横风很强或路口结冰时缩短至3至5丁目，转入沿街商场、书店或地下街，再通过室内通道返回大通或薄野。',
    stampDesignId: 'sapporo-noria',
    recommendedDurationMin: 100,
    estimatedCostJpy: 0,
    admissionJpy: 0,
    bestSeason: 'all',
    tags: [
      '狸小路',
      '全天候拱廊',
      '雨雪备选',
      '药妆',
      '旧书',
      '杂货',
      '地下街',
      '薄野',
    ],
  },

  // [湖畔码头坐标](https://mapfan.com/spots/SC54H,J,WP) · [湖畔雕刻公园](https://www.visit-hokkaido.jp/spot/detail_10434.html)
  // [2026年花火大会](https://www.laketoya.com/event/fireworks/) · [2027年活动预告](https://www.gutabi.jp/event/detail/336)
  // [冬季灯饰隧道](https://www.laketoya.com/event/illumination/) · [2027年冬花火](https://www.visit-hokkaido.jp/event/detail_11036.html)
  // [游览船时刻与票价](https://www.toyakokisen.com/price/) · [各码头位置](https://www.toyakokisen.com/access/) · [游客中心](https://www.toyako-vc.jp/)
  {
    id: 'poi-r2-toya-lake-onsen',
    nameZh: '洞爷湖温泉湖畔与雕刻公园·长跑花火大会',
    nameJa: '洞爺湖温泉・とうや湖ぐるっと彫刻公園・洞爺湖ロングラン花火大会',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '洞爷湖町',
    lat: 42.5665157,
    lng: 140.8229205,
    category: 'nature',
    secondaryCategories: ['night-view'],
    specialThemes: ['night-view'],
    works: [],
    animeScene:
      '洞爷湖温泉街沿着蓝色湖面展开，散步道上的雕塑与中岛、羊蹄山组成不同角度的湖景。夏夜花火船沿温泉街前方移动，冬季则能走进灯光隧道。',
    bestTime:
      '晴天08:30–10:30乘游览船看中岛与羊蹄山。花火季20:15前走到湖畔选位，冬季17:00后看灯饰，冬花火活动日20:15前到本社前栈桥附近。',
    access:
      'JR洞爷站转乘道南巴士至「洞爺湖温泉」，约20分钟。下车后沿温泉街走向湖岸。日间中岛游览船从洞爷湖格兰酒店后方的「駅前桟橋」出发，花火观赏船使用万世阁与乃之风之间的「本社前桟橋」。地图定位在温泉街湖畔码头区域。',
    openingHours:
      '湖畔公共步道免费开放。2026年长跑花火大会为4月28日至10月31日每晚20:45–21:05，2027年第46届活动预告同为4月28日至10月31日。灯饰隧道2026年11月1日至2027年2月28日17:00–22:00，3月1日至4月27日18:00–22:00。2027年2月3日至12日另有冬花火，每晚20:30开始约8分钟。',
    closedDays:
      '公共湖岸无固定周休。大风、雷雨、风向不稳定时花火及游船可能取消，灯饰隧道按季节撤场。冬季部分雕塑步道积雪，游船不提供中岛下船游览。',
    tips:
      '中岛游览船成人1,800日元、小学生900日元。4月下旬至10月底通常08:30–16:30每30分钟一班，不登岛约50分钟，登岛需至少约80分钟。11月至4月初通常09:00–16:00每小时一班，约45分钟，末班可随日落调整。花火观赏船另售成人1,900日元，通常20:35出航至21:20左右。岸上看花火免费，移动燃放时可沿湖岸开阔位置观看。湖景住宿需单独确认房间朝向和无遮挡视野。',
    planB:
      '游船停航时转往洞爷湖游客中心和火山科学馆，在开放时段了解火山地貌。风雪严重时留在温泉旅馆室内浴场或湖景休息区，取消湖岸长距离散步。花火取消后以温泉和室内晚餐收尾。',
    stampDesignId: 'otaru-canal',
    recommendedDurationMin: 150,
    estimatedCostJpy: 1800,
    admissionJpy: 0,
    bestSeason: 'summer',
    tags: [
      '洞爷湖',
      '湖畔雕刻公园',
      '中岛游船',
      '羊蹄山',
      '长跑花火大会',
      '冬花火',
      '灯饰隧道',
      '温泉街',
    ],
  },

  // [山麓站坐标](https://mapfan.com/spots/S3C44,J,9EUT) · [官方运价、日历与2027年检修](https://usuzan.hokkaido.jp/ja/)
  // [火口原展望台](https://usuzan.hokkaido.jp/archives/blog/10216) · [山顶步道](https://usuzan.hokkaido.jp/ja/trekking/)
  // [道南巴士去程](https://www.donanbus.co.jp/map/toyako_syowashinzan/) · [道南巴士回程](https://www.donanbus.co.jp/map/toyako_syowashinzan2/)
  {
    id: 'poi-r2-usuzan-ropeway',
    nameZh: '有珠山缆车·洞爷湖展望台与火口原',
    nameJa: '有珠山ロープウェイ・洞爺湖展望台・有珠火口原展望台',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '壮瞥町',
    lat: 42.5389364,
    lng: 140.8605197,
    category: 'nature',
    secondaryCategories: ['transit'],
    specialThemes: [],
    works: [],
    animeScene:
      '从昭和新山脚下升至有珠山山顶站，转身可见洞爷湖、中岛与远方的羊蹄山。另一侧的火口原保留火山喷发塑造的山体和裸露岩壁。',
    bestTime:
      '09:00–11:30通常更容易避开午后云层与山风。乘公共巴士时建议选09:15或10:13从洞爷湖温泉出发的常规班次，下午尽量在14:30前开始下山。',
    access:
      'JR洞爷站先乘道南巴士到洞爷湖温泉，再换昭和新山线约15分钟至「昭和新山」。常规09:15发车、09:30抵达。步行至缆车山麓站，乘车约6分钟到山顶站。回程常规班次有13:15、15:05、15:45，末班早于部分日期的缆车下行末班。',
    openingHours:
      '按日期分档运行。冬季常见09:00首班上行、16:00末班下行，部分日期末班16:30。夏季首班可提前至08:15，末班下行为16:30、17:15或17:45。通常每小时00、15、30、45分发车，上行末班比下行末班早15分钟。乘车前查看官网当日日历。',
    closedDays:
      '2027年1月12日至3月7日因整备检修全线停运，计划3月8日恢复。山麓餐厅及商店1月12日至18日休业，1月19日起计划恢复。强风、雷电、结冰及设备异常可临时停运。外轮山登山线路冬季封闭。',
    tips:
      '缆车往返成人2,000日元、小学生1,000日元，普通散客可现场购票。抵达山顶先走近站的洞爷湖展望台，再根据路况决定是否走约7分钟、超过100级台阶的火口原展望台。冬季台阶可能封闭，务必服从围栏。公共交通游客建议搭15:05的回程巴士，15:45仅作为常规时刻表的最后余量。2026年12月31日至2027年1月3日须另核跨年巴士时刻。',
    planB:
      '出发前若山顶站报告强风停运，直接留在洞爷湖温泉游览游客中心及火山科学馆。已经到达山麓时，可在开放的火山村信息设施了解昭和新山，在安全区域观察山体，按巴士班次返回。不要尝试从封闭登山道绕行。',
    stampDesignId: 'otaru-canal',
    recommendedDurationMin: 110,
    estimatedCostJpy: 2000,
    admissionJpy: 2000,
    bestSeason: 'summer',
    tags: [
      '有珠山',
      '昭和新山',
      '洞爷湖展望台',
      '火口原',
      '火山地貌',
      '缆车',
      '冬季检修',
      '强风停运',
    ],
  },

  // 富士山与河口湖

  // [忠灵塔坐标](https://mapcarta.com/W242668128) · [下吉田站步行路线](https://www.fujiyoshida.net/course/index.php?p=course-365)
  // [公园资料](https://www.yamanashi-kankou.jp/kankou/spot/p1_4919.html) · [花季管制](https://fujiyoshida.net/feature/index.php?p=sakura)
  // [富士吉田市公园公告](https://www.city.fujiyoshida.yamanashi.jp/page/13101.html) · [下吉田俱乐部](https://fujiyoshida.net/gourmet/index.php?p=579)
  {
    id: 'poi-r2-arakurayama-sengen-pagoda',
    nameZh: '新仓山浅间公园·忠灵塔与富士山',
    nameJa: '新倉山浅間公園・忠霊塔（五重塔）',
    region: 'chubu',
    prefecture: '山梨县',
    city: '富士吉田市',
    lat: 35.50129,
    lng: 138.80136,
    category: 'nature',
    specialThemes: [],
    works: [],
    animeScene:
      '站在忠灵塔后方的展望平台，红白五重塔、富士吉田街区与富士山同时进入画面。春天樱花环绕塔身，冬天雪冠在清冷空气中格外清晰。',
    bestTime:
      '夏季06:00–08:00、冬季07:30–09:00优先。镜头朝西南方向，上午更容易获得顺光或侧顺光。出发前查看富士山实时影像，山顶一旦开始聚云，应优先完成高处观景。',
    access:
      'JR中央本线大月站换富士急行线至「下吉田」站，确认所乘列车停靠下吉田。从河口湖方向也可乘普通列车抵达。出站沿彩色路面指示步行，经铁路旁道路、中央自动车道高架下方及新仓富士浅间神社鸟居，到咲くや姫階段，登398级石阶至忠灵塔和展望平台。车站至高处单程建议预留25至35分钟。',
    openingHours:
      '公园通常全天开放，免费进入。神社授与所另有受理时段。樱花开放期展望平台可实行指定入口、分批进入和限时观看，夜间照明或停车安排另行公布。',
    closedDays:
      '无固定休园日。积雪、结冰、强风、落石及设施维护可能关闭部分石阶和平台。2026年樱花祭取消后，花季仍实行游客引导与人流管理，2027年花季须按当年度市政公告通行。',
    tips:
      '推荐先上展望平台，再下山参拜。人流高峰可能排队1至3小时，花季不要把返程列车安排得过紧。忠灵塔具有追悼性质，应保持安静，不攀爬栏杆，不占用居民出入口、车道或铁路沿线拍照。冬季穿防滑鞋，积雪覆盖石阶时只使用现场允许的通道。',
    planB:
      '浓雾遮山但步道安全时，可看神社、鸟居与市街层次。冰雪严重或高处封闭时返回下吉田站，在营业中的下吉田倶楽部休息，通常09:00–16:00、15:30停止点单，不定休。随后乘富士急行线转往河口湖室内设施。',
    stampDesignId: 'gifu-sweets',
    recommendedDurationMin: 100,
    estimatedCostJpy: 0,
    admissionJpy: 0,
    bestSeason: 'winter',
    tags: [
      '富士山',
      '忠灵塔',
      '五重塔',
      '新仓山浅间公园',
      '398级石阶',
      '富士急行线',
      '清晨摄影',
      '樱花',
    ],
  },

  // [自然生活馆坐标](https://www.navitime.co.jp/poi?spot=02301-4300302) · [大石公园](https://www.yamanashi-kankou.jp/kankou/spot/kawaguchiko_kokia.html)
  // [自然生活馆与花期](https://www.fkchannel.jp/facility-03) · [山梨县营业资料](https://www.pref.yamanashi.jp/documents/81296/r8chokubaijo.pdf#page=4)
  // [富士急巴士](https://bus.fujikyu.co.jp/fujitour/kawaguchiko/) · [红线逐站时刻](https://kawaguchiko.net/redline_bus/)
  // [季节霜淇淋](https://www.porta-y.jp/gourmet/32541)
  {
    id: 'poi-r2-kawaguchiko-oishi-park',
    nameZh: '河口湖大石公园与河口湖自然生活馆',
    nameJa: '大石公園・河口湖自然生活館',
    region: 'chubu',
    prefecture: '山梨县',
    city: '富士河口湖町',
    lat: 35.522963,
    lng: 138.745441,
    category: 'nature',
    secondaryCategories: ['sweets'],
    specialThemes: [],
    works: [],
    animeScene:
      '从河口湖北岸回望富士山，前景是随季节变化的花田与湖畔步道。初夏薰衣草呈紫色花带，冬季无风的清晨有机会遇见雪冠富士的湖面倒影。',
    bestTime:
      '拍倒影建议夏季05:00–07:30、冬季07:00–09:00。北岸面向南方，上午常有侧光，冬季低角度日光可能从东南方形成逆光。先看实时云量和水面风纹，再决定全景或侧向构图。',
    access:
      '大月站换乘富士急行线到河口湖站，从站前1号乘车处乘河口湖周游巴士红线，在常规终点20号「河口湖自然生活館（大石公園）」下车，约27分钟，普通单程参考570日元。常规首班09:00从河口湖站出发，09:27抵达，回程末班参考18:27。日出摄影应住北岸或提前安排出租车。',
    openingHours:
      '公园免费，公共步道通常全天开放。自然生活馆卖店3–9月通常09:00–17:45，10月至翌年2月通常09:00–17:15。咖啡区通常09:15–16:45，11月至翌年2月至16:15。冬季霜淇淋柜台09:15–16:15，二楼餐饮09:00–16:30。',
    closedDays:
      '公园无固定休园日，自然生活馆公布全年营业。积雪、花圃养护及恶劣天气可能限制局部园路，饮食柜台和交通班次会独立调整。',
    tips:
      '薰衣草常见花期为6月下旬至7月中旬，10月可看变红的地肤草。推荐在OISHI PARK CAFE确认当天的蓝莓、薰衣草或其他季节霜淇淋，季节款参考500日元。先沿湖岸观察风向，水面平静时优先拍倒富士，不进入花圃。红线旺季可能满载，回程至少留出一班车余量。',
    planB:
      '低云遮住山顶时进入自然生活馆选购当地蓝莓果酱、饮品和甜品，从室内看湖。强风或大雪时减少湖边停留，搭红线返回河口湖站。若巴士减班，先在馆内向工作人员确认出租车和道路情况。',
    stampDesignId: 'gifu-sweets',
    recommendedDurationMin: 90,
    estimatedCostJpy: 500,
    admissionJpy: 0,
    bestSeason: 'summer',
    tags: [
      '河口湖',
      '大石公园',
      '倒富士',
      '薰衣草',
      '蓝莓霜淇淋',
      '红线周游巴士',
      '北岸',
      '清晨摄影',
    ],
  },

  // [山麓站坐标](https://www.navitime.co.jp/poi?spot=02301-1300801n) · [官方营业公告](https://www.mtfujiropeway.jp/)
  // [运价](https://www.mtfujiropeway.jp/guide/) · [排队与冬季末班](https://www.mtfujiropeway.jp/faq/) · [上午客流建议](https://www.mtfujiropeway.jp/morning/)
  // [周游巴士](https://bus.fujikyu.co.jp/fujitour/kawaguchiko/) · [河口湖香草馆](https://www.fkchannel.jp/facility-04)
  {
    id: 'poi-r2-kawaguchiko-panoramic-ropeway',
    nameZh: '富士山全景缆车·天上山公园与河口湖',
    nameJa: '河口湖 富士山パノラマロープウェイ・天上山公園',
    region: 'chubu',
    prefecture: '山梨县',
    city: '富士河口湖町',
    lat: 35.503983,
    lng: 138.772047,
    category: 'nature',
    secondaryCategories: ['transit'],
    specialThemes: [],
    works: [],
    animeScene:
      '缆车从河口湖东岸爬升至天上山，湖湾与沿岸街区逐渐展开。抵达海拔约1,075米的富士见台一带，可以同时眺望富士山山体与河口湖。',
    bestTime:
      '建议08:15前后抵达山麓站等候首批上山，尽量在10:00前完成富士山方向拍摄。黄金周、7月下旬至8月下旬及11月红叶季的中午排队最容易影响行程。',
    access:
      '大月站换富士急行线至河口湖站，步行约15分钟到河口湖畔站。也可在站前1号乘车处乘周游巴士红线，约11分钟在9号「遊覧船・ロープウェイ入口」下车，再步行约3分钟。想赶早班缆车时优先步行或打车。单程缆车约3分钟。',
    openingHours:
      '常见营业安排为08:30起运行，上行末班17:00、下行末班17:20。冬季部分日期提前至上行16:20、下行16:40。2026年12月28日至31日及2027年1月2日为08:30起、上行17:30、下行17:50，1月1日06:30起、末班相同，1月3日08:30起、上行17:00、下行17:20。当天运行公告优先。',
    closedDays:
      '无固定周休，定期点检可提前收班。强风可能造成暂时或全天停运，降雪及结冰时可能延迟开门，山顶秋千等户外设施有独立停用条件。',
    tips:
      '2026年11月1日起普通成人往返1,200日元、儿童600日元，单程成人800日元、儿童400日元。普通乘车不实行预约，按现场顺序排队。买票前先看山顶能见度和等候时间，返程也需要排队。山顶先拍富士山方向，再看湖面，最迟在下行末班前30至45分钟回站候车。',
    planB:
      '强风停运或山顶被浓雾完全覆盖时，改乘红线前往河口湖香草馆，或选择沿线开放的美术馆。湖面风浪大时游览船也可能停航，先确认运行状态。积雪、结冰或步道封闭期间不要临时改走登山小径。',
    stampDesignId: 'gifu-sweets',
    recommendedDurationMin: 100,
    estimatedCostJpy: 1200,
    admissionJpy: 1200,
    bestSeason: 'winter',
    tags: [
      '富士山全景缆车',
      '天上山',
      '河口湖',
      '富士急行线',
      '红线周游巴士',
      '晨间观景',
      '强风停运',
      '排队',
    ],
  },

  // 广岛与宫岛

  // [坐标](https://www.navitime.co.jp/poi?spot=02301-1300252) · [广岛市原爆圆顶馆资料](https://www.city.hiroshima.lg.jp/atomicbomb-peace/1036658/1021107/1015134.html)
  // [和平观光资料](https://peace-tourism.com/spot/a-bombdome.html) · [广岛电铁乘车指南](https://www.hiroden.co.jp/train/use/index.html)
  // [国立追悼和平祈念馆](https://www.hiro-tsuitokinenkan.go.jp/visit/)
  {
    id: 'poi-r2-hiroshima-atomic-dome',
    nameZh: '广岛原爆圆顶馆·元安川畔世界遗产',
    nameJa: '原爆ドーム（旧広島県産業奨励館）',
    region: 'chugoku-shikoku',
    prefecture: '广岛县',
    city: '广岛市',
    lat: 34.395445,
    lng: 132.45363,
    category: 'pilgrimage',
    specialThemes: [],
    works: [],
    animeScene:
      '元安川东岸保留着旧广岛县产业奖励馆的遗构。1945年8月6日08:15，原子弹在附近上空爆炸。钢架穹顶和残存墙体成为见证核武器破坏的世界遗产。',
    bestTime:
      '08:00–09:30环境相对安静，适合阅读纪念说明并沿河步行。下午从和平纪念资料馆出来后，也可以沿慰灵碑与元安桥方向安静走到河畔。',
    access:
      '从广岛站乘广岛电铁2号线往广电宫岛口或广电西广岛方向，或6号线往江波方向，在「原爆ドーム前」M09下车，约20至25分钟，车站步行约1分钟。市内普通成人车费参考240日元。经元安桥步行可以进入和平纪念公园。',
    openingHours:
      '围栏外的公共纪念区域通常全天可到访，免费参观。建筑内部及围栏以内不对公众开放。周边纪念馆和游客服务设施有独立开放时段。',
    closedDays:
      '室外遗址无固定休息日。保存工程、结构检查、河岸防汛及8月6日相关纪念活动可能临时调整通行范围。',
    tips:
      '原爆圆顶馆位于爆心地西北约160米，1996年列入世界遗产名录。建议从原爆ドーム前站一侧阅读说明，再走到元安川对岸理解建筑与周围城市的关系。这里是追悼场所，保持低声交谈，不做戏谑姿势，不攀爬围栏，不打扰献花、默哀或正在讲述经历的人。',
    planB:
      '下雨或河岸风大时缩短室外停留，转入国立广岛原爆死没者追悼和平祈念馆。该馆免费，冬季通常08:30–17:00，12月30日至31日休馆。遇河水上涨或警戒线时沿正常街道绕行。',
    stampDesignId: 'dogo-onsen',
    recommendedDurationMin: 40,
    estimatedCostJpy: 0,
    admissionJpy: 0,
    bestSeason: 'all',
    tags: [
      '广岛',
      '原爆圆顶馆',
      '世界遗产',
      '元安川',
      '和平纪念',
      '广岛电铁',
      '历史教育',
    ],
  },

  // [资料馆坐标](https://mapfan.com/spots/SC3WI,J,TC) · [广岛市正式开放与预约规则](https://www.city.hiroshima.lg.jp/faq/atomicbomb-peace/1001613/1002380.html)
  // [参观指南](https://peace-tourism.com/spot/entry-40.html) · [电子常设展票](https://www.asoview.com/item/ticket/ticket0000026921/)
  // [2027年换展休馆日](https://artscouncil-hiroshima.jp/event/42675/) · [追悼和平祈念馆](https://www.hiro-tsuitokinenkan.go.jp/visit/)
  {
    id: 'poi-r2-hiroshima-peace-museum',
    nameZh: '广岛和平纪念资料馆与和平纪念公园',
    nameJa: '広島平和記念資料館・平和記念公園',
    region: 'chugoku-shikoku',
    prefecture: '广岛县',
    city: '广岛市',
    lat: 34.391818,
    lng: 132.4521282,
    category: 'pilgrimage',
    specialThemes: [],
    works: [],
    animeScene:
      '资料馆保存被爆者遗物、照片与证言。走出资料馆后，公园中的原爆死没者慰灵碑、和平之灯与河对岸的原爆圆顶馆构成一条纪念轴线。',
    bestTime:
      '优先预约07:30–08:30的早场，给常设展至少90分钟，再留30至60分钟走公园。没有提前购票时，尽量在08:30后较早进入普通受理队列。',
    access:
      '广岛站乘广电1号线往广岛港，在「袋町」下车步行约10分钟。也可乘2号或6号线至原爆ドーム前，经元安桥穿过公园约10分钟。广岛巴士24号吉岛线在「平和記念公園」下车即近资料馆，观光循环巴士めいぷる～ぷ也停靠平和公園前。',
    openingHours:
      '3–7月及9–11月07:30–19:00，8月07:30–20:00，8月5日及6日至21:00，12月至翌年2月07:30–18:00。最后入馆均为闭馆前30分钟。公园公共区域通常全天开放。',
    closedDays:
      '资料馆12月30日、31日休馆，2027年2月15日至20日因更换展示休馆。和平纪念公园不随资料馆整体关闭，8月6日和平纪念仪式期间有分区管制。',
    tips:
      '常设展成人200日元、高中生100日元、初中生及以下免费。每天07:30–08:30为线上预购专用时段。3–7月及9–11月17:30–18:30、8月17:30–19:30、8月5日至6日17:30–20:30、12–2月16:30–17:30也必须提前线上购票。通过官方引导的Asoview页面选择日期和时段。其他时段可现场购票，旺时可能等待一小时。展览含真实伤亡记录，请按个人承受能力安排参观，遵守馆内摄影标识。',
    planB:
      '遇大雨时优先参观资料馆与附近国立追悼和平祈念馆，把公园散步移到雨势减弱后。资料馆换展休馆期间可在追悼馆开放时阅读被爆者证言，再参观公园纪念碑。两馆共同休馆日可改为市内其他开放的文化设施。',
    stampDesignId: 'dogo-onsen',
    recommendedDurationMin: 150,
    estimatedCostJpy: 200,
    admissionJpy: 200,
    bestSeason: 'all',
    tags: [
      '广岛和平纪念资料馆',
      '和平纪念公园',
      '电子预约',
      '被爆者证言',
      '历史教育',
      '慰灵碑',
      '室内展览',
    ],
  },

  // [大鸟居坐标](https://mapcarta.com/W555763409) · [严岛神社参拜时间与票价](https://www.itsukushimajinja.jp/jp/admission.html)
  // [JR渡轮时刻表](https://jr-miyajimaferry.co.jp/timetable/) · [渡轮票价](https://jr-miyajimaferry.co.jp/fare/) · [宫岛访问税](https://www.city.hatsukaichi.hiroshima.jp/soshiki/110/59551.html)
  // [宫岛潮位判读](https://www.miyajima.or.jp/new/blog/lowtide_hightide/) · [2027年1月潮汐表](https://www.miyajima.or.jp/sio/2027/sio01.php)
  // [宫岛日落观赏](https://www.miyajima.or.jp/sightseeing/ss_sunset.html) · [国立天文台广岛日落表](https://eco.mtk.nao.ac.jp/koyomi/dni/2027/s3501.html)
  {
    id: 'poi-r2-miyajima-itsukushima-shrine',
    nameZh: '宫岛严岛神社与海上大鸟居·双潮位及日落海景',
    nameJa: '嚴島神社・大鳥居・御笠浜',
    region: 'chugoku-shikoku',
    prefecture: '广岛县',
    city: '廿日市市',
    lat: 34.2973,
    lng: 132.31814,
    category: 'nature',
    secondaryCategories: ['pilgrimage'],
    specialThemes: [],
    works: [],
    animeScene:
      '满潮时海水漫入朱红回廊下方，神社仿佛浮在濑户内海上。干潮时潮滩露出，能够从岸边走近大鸟居。傍晚从御笠浜看夕光与鸟居倒影，远处是本州海岸。',
    bestTime:
      '先按宫岛观光协会潮汐表选择日期，再安排满潮、干潮和日落。2027年1月23日预报10:34满潮366厘米，16:36干潮76厘米，广岛日落约17:30，适合上午观浮殿、下午走潮滩、傍晚回岸边看海。该日弥山缆车处于检修期。',
    access:
      '广岛站乘JR山阳本线至宫岛口约28分钟，出站步行约5分钟到JR西日本宫岛渡轮码头，乘船约10分钟上岛。也可乘广电2号线到广电宫岛口。宫岛栈桥沿海岸步行约10至15分钟到严岛神社。地图定位在海上大鸟居，实际步行导航应先前往御笠浜或神社入口。',
    openingHours:
      '严岛神社1月1日00:00–18:30，1月2日至3日06:30–18:30，1月4日至2月底及10月15日至11月30日06:30–17:30，3月1日至10月14日06:30–18:00，12月06:30–17:00。宝物馆通常08:00–17:00。岸上公共观景区域通行不受神社售票时间完全限制。',
    closedDays:
      '神社原则全年开放。高潮、台风、大浪、祭典或保存工程可能临时改变参拜路线。潮滩只在潮位及现场安全条件允许时开放接近，渡轮另有天气停航和跨年特别时刻表。',
    tips:
      '神社成人300日元，神社与宝物馆共通票500日元。JR渡轮成人单程200日元，普通游客入岛另付100日元宫岛访问税，使用铁路通票也须确认税款。常规宫岛口09:10–16:10出发的JR大鸟居便会在海况允许时绕近鸟居。查潮位时在宫岛观光协会网站选择年份、月份和日期，读取满干潮时刻及逐小时厘米数。低于约100厘米才有机会步行接近鸟居，高于约250厘米更容易看到水上浮殿。回廊与平舞台适合满潮观景。干潮只走已露出的开放沙地，不触碰柱体、不塞硬币，涨潮前返回岸上。日落可在御笠浜等候，山体可能提前遮住太阳。常规宫岛返程末船为22:14，仍应核对当天班表。',
    planB:
      '海风过强或潮位不合适时留在岸上观景，改走有遮蔽的表参道商店街，并在开放时参观宝物馆。海况恶化时不要涉水接近鸟居。渡轮停航前尚未上岛则改留广岛市区，已经上岛时按船公司和现场工作人员指引等待安全复航。',
    stampDesignId: 'dogo-onsen',
    recommendedDurationMin: 120,
    estimatedCostJpy: 300,
    admissionJpy: 300,
    bestSeason: 'all',
    tags: [
      '宫岛',
      '严岛神社',
      '海上大鸟居',
      '干潮',
      '满潮',
      '御笠浜',
      '濑户内海',
      '日落',
      'JR渡轮',
      '世界遗产',
    ],
  },

  // [红叶谷站坐标](https://mapcarta.com/28795498) · [运行状态与预约](https://miyajima-ropeway.info/)
  // [2027年定期检修](https://miyajima-ropeway.info/857/) · [票价及换乘](https://miyajima-ropeway.info/fare/) · [免费接驳车](https://miyajima-ropeway.info/access/)
  // [宫岛历史民俗资料馆](https://www.city.hatsukaichi.hiroshima.jp/soshiki/143/136488.html) · [宫岛水族馆休馆公告](https://miyajima-aqua.jp/info/oshirase/81219331.html)
  {
    id: 'poi-r2-miyajima-misen-ropeway',
    nameZh: '宫岛弥山缆车与狮子岩展望台·濑户内海群岛',
    nameJa: '宮島ロープウエー・紅葉谷駅・獅子岩展望台',
    region: 'chugoku-shikoku',
    prefecture: '广岛县',
    city: '廿日市市',
    lat: 34.29321,
    lng: 132.32674,
    category: 'nature',
    secondaryCategories: ['transit'],
    specialThemes: [],
    works: [],
    animeScene:
      '缆车越过红叶谷原始森林，在榧谷换车后继续升向狮子岩。展望台前方是层层叠叠的濑户内海岛屿，晴天能看到深浅不同的海湾和穿行其间的船只。',
    bestTime:
      '建议09:00–11:30上山，优先选择空气清晰、风力较小的上午。仅看狮子岩也应在15:45前返回上站候车，想继续步行到弥山山顶则尽量在13:30前抵达狮子岩。',
    access:
      'JR山阳本线到宫岛口，步行换JR渡轮约10分钟上岛。从宫岛栈桥沿海岸走至严岛神社，再沿红叶谷公园方向步行约6分钟到接驳车站。免费巴士约3分钟到红叶谷站，也可沿坡道步行约10分钟。上行接驳巴士12:10–13:10暂停，下行12:05–13:05暂停。',
    openingHours:
      '通常09:00–16:00受理上山，狮子岩下行末班16:30。第一段红叶谷至榧谷约10分钟，循环式车厢约每分钟一班。第二段榧谷至狮子岩约4分钟，往复式车厢约每5至15分钟一班。两段之间必须换乘。',
    closedDays:
      '2027年1月18日至3月1日全线定期检修停运，共43天。强风、雷雨、浓雾或设备异常可临时停运，免费接驳车也可能同时暂停。普通营业日及预约特定日由运营方滚动公布。',
    tips:
      '成人往返2,000日元、单程1,100日元，儿童往返1,000日元。指定繁忙日必须通过官网提前预约，通常可提前3个月登记。2026年12月至2027年2月公布范围内仍需优先避开检修期。狮子岩展望台就在上站附近，弥山山顶另需约1小时往返山路。上站排队、换乘和下山均要留出余量，16:30是末班发车时间。若天气转坏，应提前下山，不把徒步夜间下山当作备用交通。',
    planB:
      '强风停运时留在海拔较低的神社及表参道区域，或前往宫岛历史民俗资料馆，通常09:00–17:00、16:30停止入馆，周一休馆，节假日顺延，12月26日至31日休馆。宫岛水族馆2026年12月1日至2027年3月31日休馆，此期间不安排为室内备选。',
    stampDesignId: 'dogo-onsen',
    recommendedDurationMin: 150,
    estimatedCostJpy: 2000,
    admissionJpy: 2000,
    bestSeason: 'summer',
    tags: [
      '宫岛',
      '弥山',
      '狮子岩',
      '红叶谷',
      '榧谷换乘',
      '濑户内海',
      '多岛海景',
      '缆车',
      '末班下山',
      '冬季检修',
    ],
  },

  // 地方名物美食

  // [本店坐标](https://mapfan.com/spots/S3WYQ,J,W9R44) · [本店官方资料](https://sapporo-jingisukan.info/main)
  // [4.4店营业及午餐](https://sapporo-jingisukan.info/44ten/) · [本店菜单](https://tabelog.com/hokkaido/A0101/A010103/1000007/dtlmenu/)
  // [4.4店储物柜实访](https://tabelog.com/hokkaido/A0101/A010103/1024278/dtlrvwlst/B522820537/)
  {
    id: 'poi-r2-food-sapporo-daruma',
    nameZh: '札幌成吉思汗达摩·炭火生羊肉本店与4.4店',
    nameJa: '成吉思汗だるま 本店・4・4店',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '札幌市',
    lat: 43.0537971,
    lng: 141.3525028,
    category: 'food',
    specialThemes: [],
    works: [],
    animeScene:
      '薄野小巷里的弧形吧台围着炭火七轮。羊肉放在隆起的铁锅中央，洋葱沿锅边吸收肉汁，蘸上店里的酱汁配白饭。',
    bestTime:
      '本店建议16:20–16:40到门口等首轮，19:00–20:00通常较拥挤，21:00以后可再观察队伍。想减少冬夜室外排队，可选择4.4店11:30开门的午市。',
    access:
      '地铁南北线「すすきの」站下车，步行约5至7分钟到南5条西4丁目Crystal Building一层的本店。4.4店位于南4条西4丁目、COCONO SUSUKINO后方，距离薄野站约1至3分钟。地图定位在本店。',
    openingHours:
      '本店17:00至次日05:00，最后点单04:30。4.4店通常11:30–23:30，最后点单23:00，周四、周五及周六延长至次日02:00，最后点单01:30。4.4店午餐限定套餐供应11:30–15:30。',
    closedDays:
      '两店均无固定周休，12月31日至1月2日休业。跨年后的恢复营业及临时调整以各店公告为准。',
    tips:
      '两店均不接受预约，按店员指引现场排队。本店只有约14个吧台席，多人同行要预留分开入座或继续等待的时间。先点成吉思汗羊肉参考1,340日元一份，再加上肉参考1,940日元、小碗白饭290日元，蔬菜和饮料另算，正常晚餐人均约3,500至5,000日元。4.4店午餐套餐2,200日元，含羊肉、蔬菜、泡菜、腌菜和白饭。两店支持主要信用卡。烤肉油烟浓，4.4店有储物柜使用记录，本店大件行李宜先寄存在车站，外套及相机装袋后再入座。',
    planB:
      '本店队伍过长或风雪加剧时，先到COCONO SUSUKINO室内确认4.4店排队情况，也可以调整为次日午餐。两店共同年末休业时改选薄野其他正常营业的室内烤肉店。',
    stampDesignId: 'sapporo-noria',
    recommendedDurationMin: 100,
    estimatedCostJpy: 4000,
    admissionJpy: 0,
    bestSeason: 'all',
    tags: [
      '札幌必吃',
      '成吉思汗',
      'だるま',
      '炭火羊肉',
      '薄野',
      '现场排队',
      '深夜营业',
      '午餐套餐',
    ],
  },

  // [湾区本店坐标](https://mapfan.com/spots/S3W43,60,9V40) · [店铺官方资料](https://luckypierrot.jp/shop/bayarea/)
  // [函馆市旅游资料](https://www.hakobura.jp/spots/71) · [支付方式](https://www.navitime.co.jp/poi?spot=02301-1501370)
  // [订餐规则](https://luckypierrot.jp/largeorder/) · [汉堡价格](https://yoritoku.jp/guides/lucky-pierrot-savings/)
  // [套餐实价](https://tabelog.com/hokkaido/A0105/A010501/1000019/dtlrvwlst/B534760739/)
  {
    id: 'poi-r2-food-hakodate-lucky-pierrot',
    nameZh: '函馆幸运小丑汉堡·湾区本店',
    nameJa: 'ラッキーピエロ ベイエリア本店',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '函馆市',
    lat: 41.7657354,
    lng: 140.7149135,
    category: 'food',
    specialThemes: [],
    works: [],
    animeScene:
      '金森红砖仓库旁的小店保留着绿色装饰、木马与复古秋千席。招牌中华炸鸡汉堡把裹着甜咸酱汁的炸鸡、生菜和面包夹在一起，是函馆湾区很有辨识度的一餐。',
    bestTime:
      '10:00开店后或15:00–16:30较适合堂食。尽量避开12:00–14:00和18:00前后的集中用餐时段，周末与冬季海湾活动日再多留30分钟。',
    access:
      '从函馆站前乘市电5系往函馆船坞前方向，在「末広町」下车，步行约5分钟到末广町23-18。沿金森红砖仓库散步时可直接到店。湾区本店与附近的マリーナ末広店为不同门店。',
    openingHours:
      '通常10:00–21:00，餐食最后点单20:30，软饮料最后点单20:45。节庆活动和跨年营业时间可能调整。',
    closedDays:
      '无固定周休，函馆市旅游资料列12月31日休业。其他临时休业和跨年时间按湾区本店通知执行。',
    tips:
      '1987年开业的湾区本店约32席，不接受普通堂食订座。先在柜台队列点餐付款，再拿号码牌等待安排座位或取餐，秋千席按现场空位分配。首选人气第一的チャイニーズチキンバーガー，普通款堂食参考528日元、外带518日元，搭配薯条及冰乌龙茶的套餐参考1,144日元，单人预算约1,100至1,500日元。准备现金或PayPay、J-Coin Pay，门店支付资料列信用卡不可用。大份量外带订单另按官方电话流程办理。',
    planB:
      '海湾横风或雨雪较大时选择外带，在允许饮食的室内地点用餐，或先逛金森红砖仓库再回店。若本店等待时间超过行程余量，可查看步行范围内マリーナ末広店的营业情况。',
    stampDesignId: 'otaru-canal',
    recommendedDurationMin: 65,
    estimatedCostJpy: 1144,
    admissionJpy: 0,
    bestSeason: 'all',
    tags: [
      '函馆必吃',
      '幸运小丑',
      '中华炸鸡汉堡',
      '湾区本店',
      '秋千席',
      '现金',
      'PayPay',
      '金森红砖仓库',
    ],
  },

  // [神宫店坐标](https://www.navitime.co.jp/poi?spot=02301-2300090) · [神宫店资料](https://www.houraiken.com/jingu/access.html)
  // [本店营业资料](https://www.houraiken.com/honten/access.html) · [官方登记与预约规则](https://www.houraiken.com/contact.html)
  // [鳗鱼饭菜单](https://www.houraiken.com/jingu/index.html) · [店史与吃法](https://www.houraiken.com/history.html)
  {
    id: 'poi-r2-food-nagoya-horaiken',
    nameZh: '名古屋热田蓬莱轩·神宫店与本店鳗鱼饭三吃',
    nameJa: 'あつた蓬莱軒 神宮店・本店（陣屋）',
    region: 'chubu',
    prefecture: '爱知县',
    city: '名古屋市',
    lat: 35.122266,
    lng: 136.908548,
    category: 'food',
    specialThemes: [],
    works: [],
    animeScene:
      '明治六年创业的老店将炭烤鳗鱼切成细条铺满木桶。第一碗尝鳗鱼和酱汁，第二碗加入葱、山葵与海苔，第三碗浇入出汁，最后一份留给最喜欢的吃法。',
    bestTime:
      '神宫店工作日建议10:45–11:00到达，周末建议09:45–10:00到达等候登记。先确认预计回店时间，再安排热田神宫参拜。假期、初诣及赏花时段要给登记队列留出更多时间。',
    access:
      '名古屋地铁名城线「熱田神宮伝馬町」站下车，步行约3分钟到神宫店，地址热田区神宫2丁目10-26。前往本店阵屋约需步行7分钟。地图定位在神宫店，登记必须在准备实际用餐的门店完成。',
    openingHours:
      '神宫店午市11:30–14:30最后点单，晚市16:30–20:30最后点单。本店午市11:30–14:00最后点单，晚市16:30–20:30最后点单。原料售完或候位人数达到当日接待上限时可提前停止登记。',
    closedDays:
      '神宫店每周二及每月第二、第四个周一休息。本店每周三及每月第二、第四个周四休息。遇法定节假日可能营业并调休，年末年初按门店特别日历执行。',
    tips:
      '官方明确不发纸质整理券。店员在门口登记姓名及人数，等待较长时会告知预计返回时间。神宫店通常工作日11:15、周末10:15开始登记，客流及备餐进度会使时间提前或推后。本店受理时间独立安排。普通ひつまぶし不能通过预先点菜锁定座位，正式会席需至少提前3天电话预约，繁忙期可能不受理。招牌ひつまぶし含税4,950日元，一半份量加大的「一半」参考6,600日元。将木桶饭分成四份，依次原味、药味、出汁茶泡饭、自由选择。普通一人预算约5,000至6,000日元。',
    planB:
      '神宫店休业或当日额满时先确认本店是否仍接受登记。大雨或两店均无法用餐时，可乘名城线到矢场町，前往松坂屋名古屋店南馆的蓬莱轩分店另行候位。各店登记与预约不互通。',
    stampDesignId: 'gifu-sweets',
    recommendedDurationMin: 150,
    estimatedCostJpy: 4950,
    admissionJpy: 0,
    bestSeason: 'all',
    tags: [
      '名古屋必吃',
      '热田蓬莱轩',
      'ひつまぶし',
      '鳗鱼饭三吃',
      '明治六年',
      '现场登记',
      '热田神宫',
    ],
  },

  // [顺正书院坐标](https://japanheritage.jp/ja/kyoto/heritage/junsei-nanzenji-main-store-junsei-shoin)
  // [营业与交通](https://to-fu.co.jp/access/) · [花套餐](https://to-fu.co.jp/hana/) · [预约与会席](https://to-fu.co.jp/news/409/)
  // [TableCheck优先入场](https://www.tablecheck.com/ja/shops/yudofu/reserve) · [2026年底休业公告](https://to-fu.co.jp/news/1263/)
  {
    id: 'poi-r2-food-kyoto-nanzenji-junsei',
    nameZh: '京都南禅寺顺正·回游庭园汤豆腐与会席',
    nameJa: '南禅寺 順正・順正書院',
    region: 'kansai',
    prefecture: '京都府',
    city: '京都市',
    lat: 35.01154,
    lng: 135.79012,
    category: 'food',
    specialThemes: [],
    works: [],
    animeScene:
      '顺正书院与池泉回游式庭园藏在南禅寺参道旁。冬日一锅汤豆腐在桌边慢慢升温，盛夏可以改选从豆浆表面亲手挑起的生汤叶。',
    bestTime:
      '午餐建议10:40–10:50到门口等候，或提前登记11:00附近的优先入场时段。晚餐建议17:00–18:00，先在天亮时游览南禅寺水路阁及庭园。',
    access:
      '京都市营地铁东西线「蹴上」站2号出口步行约5分钟到南禅寺参道上的顺正。由餐厅继续步行数分钟可到南禅寺中门一带，再进入水路阁区域。夜间附近出租车较少，返回蹴上站更方便。',
    openingHours:
      '午市11:00–15:30，最后点单14:30。晚市17:00–21:30，最后点单19:00。入口在准备完成后开始登记，庭园参观应配合餐厅当天开放及用餐安排。',
    closedDays:
      '不定休。2026年12月23日至30日休业，12月31日起按官网公告恢复正常营业。其他日期需查看顺正月度休业公告及线上可登记时段。',
    tips:
      '普通汤豆腐套餐允许现场候位，到门口登记姓名和人数。TableCheck的「ゆどうふ優先案内」通常提前两周开放少量名额，只能在线登记，提供优先引导，无法保证立即入座。应在登记时间至其后15分钟内到店，超时可能恢复普通排队。花套餐含税3,850日元，可选汤豆腐或现制汤叶，另配田乐、蔬菜天妇罗等当季料理。月套餐参考4,950日元。需要预约独立房间的正式会席从含税及服务费12,100日元起。普通套餐人均约3,850至5,000日元，庭园临窗席须看现场安排。',
    planB:
      '雨天保留室内用餐，缩短庭园和水路阁散步。餐厅休业或候位过长时，可沿冈崎方向前往开放中的京都市京瓷美术馆等室内设施，之后乘地铁返回市区选择豆腐料理。',
    stampDesignId: 'uji-byodoin',
    recommendedDurationMin: 110,
    estimatedCostJpy: 3850,
    admissionJpy: 0,
    bestSeason: 'winter',
    tags: [
      '京都必吃',
      '南禅寺',
      '顺正书院',
      '汤豆腐',
      '汤叶',
      '回游庭园',
      '会席料理',
      '优先入场',
    ],
  },

  // [千日前本店坐标](https://mapfan.com/spots/SY3WA,00J6,YD6CP0) · [本店营业与支付](https://www.takoyaki-wanaka.com/tenpo-sennichimae.html)
  // [跨年营业公告](https://www.takoyaki-wanaka.com/) · [近期菜单与实价](https://tabelog.com/osaka/A2701/A270202/27002320/dtlrvwlst/)
  // [四味拼盘实访](https://tabelog.com/osaka/A2701/A270202/27002320/dtlrvwlst/B539028777/)
  {
    id: 'poi-r2-food-osaka-wanaka-takoyaki',
    nameZh: '大阪章鱼烧道乐わなか·千日前本店四味拼盘',
    nameJa: 'たこ焼道楽 わなか 千日前本店',
    region: 'kansai',
    prefecture: '大阪府',
    city: '大阪市',
    lat: 34.6652092,
    lng: 135.5034113,
    category: 'food',
    specialThemes: [],
    works: [],
    animeScene:
      '难波花月剧场旁的铜板上，师傅用签子快速翻动一排排章鱼烧。薄壳刚刚烤出焦香，里面还保留着柔软、滚烫的出汁面糊。',
    bestTime:
      '工作日10:30刚开门或14:30–16:00较合适，周末可在09:30开门后到访。午餐时段和难波花月演出散场前后容易形成长队。',
    access:
      '大阪Metro御堂筋线、千日前线或四桥线到「なんば」，步行约5分钟至千日前商店街的难波花月剧场旁。南海难波站及近铁日本桥站也可步行抵达。地图定位在千日前本店。',
    openingHours:
      '周一至周五10:30–21:00，周六、周日及节假日09:30–21:00。2026年12月26日至27日09:30–21:00，12月28日至30日10:30–21:00，12月31日09:30–19:00，2027年1月1日至3日09:30–21:00。',
    closedDays:
      '通常无固定周休。2026年12月28日至2027年1月4日暂停供应的是「わんこだこ」项目，普通章鱼烧仍按门店公告营业。临时设备维护或售完可能提前结束。',
    tips:
      '在店头排队点餐，先确认堂食或外带，再选择口味和数量。普通8颗近期参考750日元，第一次来推荐「おおいり」四味拼盘，8颗约900日元，每款2颗。近期常见酱汁美乃滋、酱油柴鱼、盐葱、明太美乃滋组合，具体口味看当天菜单。支持现金或PayPay。堂食按现场指引使用一、二层座位，先领取餐食再找座位。刚出炉的内馅非常烫，可先戳开一颗散热。',
    planB:
      '雨天优先使用店内座位和千日前有顶商店街，客满时改为外带并前往允许饮食的休息区。队伍过长可先逛难波地下街，再避开剧场散场时间返回。',
    stampDesignId: 'uji-byodoin',
    recommendedDurationMin: 40,
    estimatedCostJpy: 900,
    admissionJpy: 0,
    bestSeason: 'all',
    tags: [
      '大阪必吃',
      '章鱼烧',
      'わなか',
      'おおいり',
      '四味拼盘',
      '千日前',
      '难波',
      '街头小吃',
    ],
  },

  // [总本店坐标](https://www.navitime.co.jp/poi?spot=02301-1900107) · [总本店官方规则](https://www.kushikatu-daruma.com/location/shinsekai)
  // [跨年营业公告](https://www.kushikatu-daruma.com/news/detail/id=1069) · [串炸菜单](https://r.gnavi.co.jp/k471500/menu1/)
  // [蘸酱规则](https://r.gnavi.co.jp/k471500/menu3/)
  {
    id: 'poi-r2-food-osaka-daruma-kushikatsu',
    nameZh: '大阪新世界元祖串炸达摩·总本店',
    nameJa: '元祖串かつだるま 新世界総本店',
    region: 'kansai',
    prefecture: '大阪府',
    city: '大阪市',
    lat: 34.651591,
    lng: 135.506171,
    category: 'food',
    specialThemes: [],
    works: [],
    animeScene:
      '通天阁附近的小小吧台围着炸锅，现炸牛肉串、红姜串与莲藕串依次端上来，再配一碗用味噌慢炖的牛筋土手烧。',
    bestTime:
      '工作日10:40左右、周末10:10左右到场等候第一轮，或选择14:30–16:30。晚间通天阁亮灯及周末午市的人流较集中。',
    access:
      'JR「新今宮」站或大阪Metro「動物園前」站出发，穿过新世界街区步行约5至8分钟，到浪速区惠美须东2丁目3-9。也可由堺筋线惠美须町站步行前往。请认准新世界総本店招牌，周围还有多家分店。',
    openingHours:
      '工作日11:00–22:30，周六、周日及节假日10:30–22:30，最后点单均为22:00。2026年12月26日至2027年1月3日期间集团使用特别营业表，1月4日起恢复通常安排。',
    closedDays:
      '总本店公布全年无休。跨年、设施检修和临时营业调整按新世界总本店当日通知执行。',
    tips:
      '总本店约12个吧台席，不接受预约，只收现金。按门口现场队列等候，小学生及以下以外的顾客须点一杯饮料。先点元祖牛肉串参考154日元一串、牛筋どて焼き参考440日元，再加红姜、莲藕、虾等。店方公布人均预算1,500至2,500日元。通常使用瓶装酱汁淋在串炸上，需要传统酱缸时先问店员及追加费用。使用酱缸必须遵守「二度漬け禁止」，入口后的串炸严禁再次蘸入。',
    planB:
      '雨天沿新世界有顶商店街移动。总本店长队无法接受时，可查看附近ジャンジャン店或动物园前店的线上订座情况，这两家有接受两人以上预约的安排。大件行李留在车站储物柜，避免挤占狭窄吧台。',
    stampDesignId: 'uji-byodoin',
    recommendedDurationMin: 80,
    estimatedCostJpy: 2200,
    admissionJpy: 0,
    bestSeason: 'all',
    tags: [
      '大阪必吃',
      '新世界',
      '串炸达摩',
      '牛筋土手烧',
      '二度漬け禁止',
      '现金支付',
      '通天阁',
      '吧台',
    ],
  },

  // [御好烧村坐标](https://www.navitime.co.jp/poi?spot=00011-100098720) · [广岛县观光资料](https://dive-hiroshima.com/explore/377/)
  // [御好烧村たけのこ营业与菜单](https://takenoko-okonomimura.owst.jp/) · [八丁堀本店](https://www.okonomi.co.jp/hatchobori.html)
  // [みっちゃん菜单](https://www.okonomi.co.jp/menu.html) · [2026至2027跨年公告](https://www.okonomi.co.jp/information.html?id=210)
  {
    id: 'poi-r2-food-hiroshima-okonomimura',
    nameZh: '广岛御好烧村与みっちゃん总本店·铁板广岛烧',
    nameJa: 'お好み村・たけのこ／みっちゃん総本店 八丁堀本店',
    region: 'chugoku-shikoku',
    prefecture: '广岛县',
    city: '广岛市',
    lat: 34.391228,
    lng: 132.461897,
    category: 'food',
    specialThemes: [],
    works: [],
    animeScene:
      '铁板上的薄面糊依次铺上高丽菜、豆芽、猪肉和炒面，再翻到鸡蛋上煎出完整的一层。坐在吧台前可以看到师傅用两把铁铲完成翻面和切分。',
    bestTime:
      '工作日11:00开店前或17:00晚市开始时最合适。周末建议提前15至25分钟到场。和平纪念公园结束后可沿本通商店街步行到新天地吃午餐。',
    access:
      '从广岛站乘广岛电铁2号或6号线至「八丁堀」M05，沿PARCO与新天地公园方向步行约3至5分钟，到中区新天地5-13的御好烧村。地图定位在御好烧村。みっちゃん总本店八丁堀本店位于另一处店址，从八丁堀电停步行约4分钟。',
    openingHours:
      '御好烧村各店独立营业。3楼「たけのこ」通常11:00–15:00、17:00–21:00，餐食最后点单14:30和20:30。みっちゃん八丁堀本店工作日11:30–14:30、17:30–21:00，周末及节假日11:00–14:30、17:00–21:00，闭店前30分钟停止受理。',
    closedDays:
      '御好烧村没有统一定休日。「たけのこ」每周四休息，周四逢法定节假日营业，可能另有临休。みっちゃん八丁堀本店无固定周休，2026年底至2027年初另有门店营业调整公告。',
    tips:
      '御好烧村2至4楼的铁板店各自排队，没有整栋楼共用的取号机。可先看不同楼层的空位，再选一家候位。「たけのこ」提供线上预约入口，招牌そば入り含税1,000日元。みっちゃん八丁堀本店只接受外带预约，堂食现场排队，基础そば肉玉子960日元，加葱款1,190日元，加牡蛎款1,840日元。首次推荐带炒面的猪肉鸡蛋款，坐铁板吧台用小铲分成入口大小，普通一餐人均约1,000至1,800日元。',
    planB:
      '雨天从本通与新天地商店街进入御好烧村，先在室内比较各层营业店铺。指定店临休或排队过长时转到其他楼层，或者前往八丁堀本店。若两处都赶不上最后受理时间，可提前电话确认みっちゃん外带。',
    stampDesignId: 'dogo-onsen',
    recommendedDurationMin: 85,
    estimatedCostJpy: 1190,
    admissionJpy: 0,
    bestSeason: 'all',
    tags: [
      '广岛必吃',
      '御好烧村',
      '广岛烧',
      'みっちゃん',
      '铁板吧台',
      '高丽菜',
      '炒面',
      '八丁堀',
    ],
  },

  // [Suage+本店坐标](https://www.navitime.co.jp/poi?spot=02301-1500104n) · [Suage+营业与菜单](https://suage.info/stores/suage-plus/)
  // [跨年营业公告](https://suage.info/news/1269/) · [2026至2027详细时间](https://curry.link/nenmatsu/2026-2027/)
  // [一层取号及二维码实访](https://tabelog.com/hokkaido/A0101/A010103/1006004/dtlrvwlst/B534346246/)
  // [GARAKU现址与营业](https://www.s-garaku.com/shoplist.php) · [GARAKU菜单](https://s-garaku.com/menu.php) · [迁址后候位情况](https://mogtrip.jp/soupcurry-garaku/)
  {
    id: 'poi-r2-food-sapporo-soupcurry-garaku',
    nameZh: '札幌狸小路汤咖喱·Suage+本店与GARAKU',
    nameJa: 'Soup Curry Suage+ 本店・スープカレーGARAKU 札幌本店',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '札幌市',
    lat: 43.055777,
    lng: 141.351226,
    category: 'food',
    specialThemes: [],
    works: [],
    animeScene:
      '一大碗香料汤咖喱里铺着北海道蔬菜、带骨鸡腿或炭火炙烤角煮，米饭另盛一盘。可以先尝原汤，再用勺子舀饭浸入汤中，比较不同汤底与蔬菜的香气。',
    bestTime:
      'Suage+工作日11:00左右、周末10:30左右到场观察取号情况，错峰可选15:00–16:30。选择GARAKU晚市时建议16:30左右到店确认受理方式，希望吃限定角煮应优先安排午市。',
    access:
      '地图选择Suage+本店，位于札幌中央区南4条西5丁目都志松大楼2层、NORBESA南侧，地铁薄野站步行约3分钟，从狸小路4至5丁目也可步行到达。GARAKU札幌本店现址为南3条东2丁目6-1、プレサント南3東2地下一层，靠近二条市场，前往时使用现址搜索。',
    openingHours:
      'Suage+工作日11:30–21:00，周末及节假日11:00–21:00，最后点单20:30。2026年12月29日11:00–21:00，12月30日11:00–15:00、14:30停止点单，2027年1月2日至3日11:00–17:00、16:30停止点单。GARAKU札幌本店通常11:30–15:30、17:00–21:00，最后点单15:00及20:30。',
    closedDays:
      'Suage+通常无固定周休，2026年12月31日至2027年1月1日休业。GARAKU本店不定休，汤底或食材售罄可能提前结束。两店均可能因候位人数过多而在公布的最后点单时间前停止接待。',
    tips:
      'Suage+不接受提前订座。进入大楼后先找一层左侧楼梯前的登记机，输入人数并领取号码，扫描票面二维码查看叫号进度。接近号码时回店，收到通知后按指引到二层楼梯处等候入座。炭火脆皮樱姬鸡蔬菜咖喱1,650日元，炸鸡腿或炖鸡腿咖喱1,650日元，北海道名寄猪肉炙烤角煮咖喱1,750日元。选择汤底、辣度及饭量后再加配菜。Suage+收现金及PayPay，不收信用卡。偏爱和风出汁可选GARAKU的炙角煮或鸡腿汤咖喱，迁址后先向店员确认现场候位方式。两家晚间均无固定售罄时刻，不宜等到20:30才到店。',
    planB:
      '暴雪时在Suage+完成取号后，可在附近NORBESA或狸小路有顶区域等候，持续查看叫号页面，避免错过号码。Suage+满额时查看相邻Suage2的独立营业情况，或转往二条市场附近的GARAKU。若汤底已售完，改在薄野室内餐饮楼层安排晚餐。',
    stampDesignId: 'sapporo-noria',
    recommendedDurationMin: 100,
    estimatedCostJpy: 1750,
    admissionJpy: 0,
    bestSeason: 'winter',
    tags: [
      '札幌必吃',
      '汤咖喱',
      'Suage+',
      'GARAKU',
      '北海道蔬菜',
      '炙烤角煮',
      '鸡腿',
      '二维码取号',
      '狸小路',
      '薄野',
    ],
  },
]);

/**
 * 主库接入视图。扩展字段通过对象展开保留在运行时记录中。
 * 使用原生 food 分类的消费者可直接读取 ROUND2_CLASSICS_CATALOG。
 */
export const ROUND2_CLASSICS_POIS: Spot[] = [
  ...ROUND2_CLASSICS_CATALOG.map(
    (entry): Spot => ({
      ...entry,
      category: entry.category === 'food' ? 'pilgrimage' : entry.category,
    }),
  ),
];
