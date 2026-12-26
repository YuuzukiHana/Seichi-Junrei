import type { Spot } from '../../types/travel';

/**
 * 日本经典地标与海岸旅行专题，共46处。
 * 资料核对日期为2026年12月26日，时间均为日本当地时间。
 * 坐标使用WGS84十进制度，选取景观主体、公共入口或可停留的观景点。
 * estimatedCostJpy按单人常规成人参观预算计算，不重复计入到达交通费。
 * 免费户外景点的附加收费项目、车票和特别展览费用列在参观提示中。
 *
 * 海岸出行应同时核对潮位、风浪、降雪及当地通行公告。
 * [日本气象厅潮位预报](https://www.data.jma.go.jp/kaiyou/db/tide/suisan/)
 * [日本气象厅海浪与涌浪说明](https://www.data.jma.go.jp/kaiyou/db/wave/comment/elmknwl.html)
 */
export const OCEAN_AND_KYODAI_POIS: Spot[] = [
  // ─────────────── 京都大学与吉田山 ───────────────

  // [京大历史展示室](https://www.kyoto-u.ac.jp/ja/about/facilities/campus/clocktower/visitor/detail/exhibition)
  // [钟楼修缮公告](https://www.kyoto-u.ac.jp/ja/about/facilities/campus/clocktower)
  // [校园参观规则](https://www.kyoto-u.ac.jp/ja/access/map1r-2)
  // [建筑坐标](https://tatemono-base.jp/en/kyoto-university-clock-tower/)
  {
    id: 'poi-classic-kyoto-university-clocktower',
    nameZh: '京都大学吉田校区 · 百周年时计台纪念馆与大樟树广场',
    nameJa: '京都大学吉田キャンパス・百周年時計台記念館とクスノキ',
    region: 'kansai',
    prefecture: '京都府',
    city: '京都市',
    lat: 35.026135,
    lng: 135.780839,
    category: 'pilgrimage',
    works: [
      {
        workId: 'tatami-galaxy',
        titleZh: '四叠半神话大系',
        titleJa: '四畳半神話大系',
        tier: 2,
        tags: ['kyoto', 'literature'],
      },
    ],
    animeScene: '从正门望进去，巨大的樟树冠遮住钟楼下半部，自行车沿广场两侧穿行。这里适合作为《四叠半神话大系》京都大学生活巡礼的起点，再去历史展示室看旧时学生宿舍和校园模型。',
    bestTime: '周三至周五09:30–11:00，上午看钟楼和树影，随后可接综合博物馆与Camphora午餐。',
    access: '京阪出町柳站步行约20分钟，或乘京都市巴士至「京大正門前」，经东一条通进入本部构内正门。',
    openingHours: '纪念馆通常09:00–18:00，一楼历史展示室09:30–17:00。校园散步安排在白天。',
    closedDays: '历史展示室每月第1个周一休室，逢节假日改为第2个周一，12月28日至1月3日休室。入学考试期间可能限制进入校园。',
    tips: '历史展示室免费，个人参观无需事前申请。20人以上团体及学校组织的参观须提前联系。2026年9月下旬至2027年3月中旬预计进行外墙修缮，脚手架可能遮挡钟楼。勿进入未公开教学楼、研究室和宿舍，拍照避开师生面部与自行车通道。',
    planB: '钟楼被围挡时先看开放中的历史展示室，再沿东大路前往综合博物馆。考试封校时转去百万遍知恩寺与出町柳。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.026135,135.780839',
    recommendedDurationMin: 50,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [京都大学综合博物馆参观指南](https://www.museum.kyoto-u.ac.jp/guide/)
  // [常设展与馆藏](https://www.museum.kyoto-u.ac.jp/exhibit/)
  // [博物馆建筑位置](https://mapcarta.com/ja/W165921958)
  {
    id: 'poi-classic-kyoto-university-museum',
    nameZh: '京都大学综合博物馆 · 自然史、人文与科学收藏',
    nameJa: '京都大学総合博物館',
    region: 'kansai',
    prefecture: '京都府',
    city: '京都市',
    lat: 35.02733,
    lng: 135.77932,
    category: 'pilgrimage',
    works: [],
    animeScene: '从校园的自行车和社团公告走进标本柜，能看到京都大学百余年间积累的学术收藏。自然史展区的化石、生物多样性与森林研究，和文化史展区的古文书、古地图、考古出土品形成鲜明对照。',
    bestTime: '周三至周五09:30开馆时入场。对生物和自然科学感兴趣可单独留两个小时。',
    access: '京阪出町柳站4号出口向东步行约15分钟，百万遍路口向南转。市巴士「百万遍」下车约2分钟，入口面向东大路通。',
    openingHours: '周三至周日09:30–16:30，最后入馆16:00。',
    closedDays: '每周一、周二休馆，节假日也休。另休6月18日、8月第3周的周三以及12月28日至1月4日，临时休馆依馆方日历。',
    tips: '成人400日元，大学生300日元。京都府内高校在籍大学生等符合条件者可持证明免费入馆，小学至高中学生免费。个人常规参观无需预约，团队另行联系。注意展柜的摄影标识，勿触摸未标明可体验的标本。',
    planB: '周一或周二改看钟楼历史展示室和吉田神社。遇全校入构限制，可转去京都市京瓷美术馆或京都府立植物园。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.02733,135.77932',
    recommendedDurationMin: 100,
    estimatedCostJpy: 400,
    seasonSuitability: 'all',
  },

  // [京大生协吉田校区营业表](https://www.s-coop.net/shop_guide/yoshida_shop/index.html)
  // [京大访客设施与最后点餐时间](https://www.kyoto-u.ac.jp/ja/access/map1r-2)
  // [京大总长咖喱介绍](https://www.kyoto-u.ac.jp/kurenai/202603/shisetsu/index.html)
  // [餐厅位置](https://www.navitime.co.jp/poi?spot=02022-1071538)
  {
    id: 'poi-classic-kyoto-university-camphora',
    nameZh: '京都大学正门餐厅 Camphora · 总长咖喱',
    nameJa: '京都大学カフェレストラン カンフォーラ',
    region: 'kansai',
    prefecture: '京都府',
    city: '京都市',
    lat: 35.025421,
    lng: 135.780663,
    category: 'pilgrimage',
    works: [],
    animeScene: '餐厅的名字取自京大大樟树的学名。看完钟楼在正门旁坐下来，点一份由京大第24任总长尾池和夫监修的总长咖喱，听听午休时校园里的日常谈话。',
    bestTime: '工作日11:30刚开始供应午餐时，或13:00左右错开课间集中用餐的人流。',
    access: '市巴士「京大正門前」下车，进入京都大学本部构内正门后左手即到，距离钟楼广场约1分钟。',
    openingHours: '周一至周五午餐11:30–14:00接受点餐，京大访客指南列用餐营业至14:30。2026年11月30日改装重开后增加现烤面包。',
    closedDays: '周六、周日及日本法定节假日休业。年末年初、大学长假、考试及校内活动期间执行京大生协特别营业表。',
    tips: '向一般访客开放，个人午餐可现场排队。总长咖喱用餐预算约1500日元，售价和供应以当日菜单为准。尽量在13:30前抵达，避免赶在最后点餐时间。临时营业安排可致电075-753-7628确认。',
    planB: '休业或咖喱售完时，可在营业中的钟楼商店寻找总长咖喱常温包装，或沿东大路步行去百万遍附近的学生餐馆。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.025421,135.780663',
    recommendedDurationMin: 45,
    estimatedCostJpy: 1500,
    seasonSuitability: 'all',
  },

  // [知恩寺参观信息](https://www.keihan.co.jp/visiting/spot/detail/030.html)
  // [京都市百万遍手作市日历](https://ja.kyoto.travel/event/single.php?event_id=9248)
  // [井上书店营业信息](https://www.kosho.or.jp/abouts/?id=32020050&mode=from_top)
  // [知恩寺位置](https://mapcarta.com/ja/W414496953)
  {
    id: 'poi-classic-kyoto-hyakumanben',
    nameZh: '百万遍知恩寺 · 京大旧书店街与吉田寮周边',
    nameJa: '百萬遍知恩寺・百万遍の古書店街と吉田寮周辺',
    region: 'kansai',
    prefecture: '京都府',
    city: '京都市',
    lat: 35.02997,
    lng: 135.78108,
    category: 'pilgrimage',
    works: [
      {
        workId: 'tatami-galaxy',
        titleZh: '四叠半神话大系',
        titleJa: '四畳半神話大系',
        tier: 2,
        tags: ['kyoto', 'literature'],
      },
    ],
    animeScene: '从百万遍路口的旧书店、知恩寺院墙和成排自行车出发，沿京大外围慢慢走向吉田寮一带。很容易在这些街角想起《四叠半神话大系》里不断重选社团和大学生活的主人公。',
    bestTime: '普通日13:00–15:30适合逛旧书店，每月15日08:00–11:00适合赶手作市。',
    access: '京阪出町柳站向东步行约10分钟，或乘市巴士至「百万遍」。地图定位知恩寺，吉田寮在校区南侧，沿公共道路串联。',
    openingHours: '知恩寺常规参观09:00–16:30。百万遍手作市通常每月15日08:00–16:00。井上书店常规13:00–17:00。',
    closedDays: '寺院境内通常无固定周休，法会可能调整参观区域。手作市有临时取消安排，井上书店通常周三、周日休息，其他旧书店各自定休。',
    tips: '境内普通参观免费，无需预约。注意这里是百万遍知恩寺，和东山的知恩院是不同寺院。吉田寮属于学生实际居住空间，仅从公共道路了解街区，不进入院内、不拍摄窗户和住民。',
    planB: '手作市取消时可继续逛百万遍旧书店，沿今出川通西行至出町桝形商店街，再接鸭川三角洲的文学散步线。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.02997,135.78108',
    recommendedDurationMin: 80,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [吉田神社官方参拜信息](https://www.yoshidajinja.com/)
  // [京都府观光联盟](https://www.kyoto-kankou.or.jp/info_search/185)
  // [神社坐标](https://visual.information.jp/geography/pg500157/)
  {
    id: 'poi-classic-kyoto-yoshidayama',
    nameZh: '吉田山与吉田神社 · 京大背后的林间石阶',
    nameJa: '吉田山・吉田神社',
    region: 'kansai',
    prefecture: '京都府',
    city: '京都市',
    lat: 35.0254,
    lng: 135.7847,
    category: 'nature',
    secondaryCategories: ['pilgrimage'],
    works: [
      {
        workId: 'tatami-galaxy',
        titleZh: '四叠半神话大系',
        titleJa: '四畳半神話大系',
        tier: 2,
        tags: ['kyoto', 'literature'],
      },
    ],
    animeScene: '东一条通穿过京大正门继续向东，校园的喧闹逐渐让位给树木、石灯笼和神社台阶。作为《四叠半神话大系》的京都文学氛围延伸，特别适合接在百万遍散步之后。',
    bestTime: '上午08:00–10:00看林间光束，或下午15:00前从京大正门上山，冬季提早返程。',
    access: '市巴士「京大正門前」或「京大農学部前」下车步行约5–10分钟，沿鸟居和正参道石阶上行。',
    openingHours: '普通境内自由参拜，社务所通常09:00–17:00，祈祷受理至16:30。大元宫内部依特别开放日安排。',
    closedDays: '通常全年可参拜，正月、节分祭及祭典期间另设参拜路线。山林步道遇倒木、暴雨或积雪时可能封闭。',
    tips: '普通参拜免费，无需预约。参拜后可沿开放林道走向山上，遇到围栏及时折返。2月节分祭前后人流显著增加，想看安静的校园后山可避开祭典日。',
    planB: '林道湿滑时只参拜本宫，沿原路下山看京大正门与钟楼。下雨可转去综合博物馆。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.0254,135.7847',
    recommendedDurationMin: 55,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // ─────────────── 东京经典地标 ───────────────

  // [东京晴空塔官方票价](https://www.tokyo-skytree.jp/ticket/)
  // [营业日历](https://www.tokyo-skytree.jp/open-hours/)
  // [预约与强风停运规则](https://global-official-ticket.tokyo-skytree.jp/ja/faq)
  // [墨田区作品取景介绍](https://sumida.keizai.biz/headline/946/)
  {
    id: 'poi-classic-tokyo-skytree',
    nameZh: '东京晴空塔 Tokyo Skytree · 350米天望甲板与450米天望回廊',
    nameJa: '東京スカイツリー・天望デッキと天望回廊',
    region: 'kanto',
    prefecture: '东京都',
    city: '墨田区',
    lat: 35.710069,
    lng: 139.810705,
    category: 'night-view',
    secondaryCategories: ['pilgrimage'],
    specialThemes: ['night-view'],
    works: [
      {
        workId: 'lycoris-recoil',
        titleZh: '莉可丽丝',
        titleJa: 'リコリス・リコイル',
        tier: 3,
        tags: ['sweets', 'yuri'],
      },
    ],
    animeScene: '从押上站和墨田水族馆接续《莉可丽丝》的墨田区巡礼。抬头看现实中的晴空塔，再从天望回廊俯瞰隅田川与密集街区，可以对照动画中经过虚构处理的电波塔和城市天际线。',
    bestTime: '计划在日落前60–90分钟进入天望甲板。冬季晴日约15:30–16:00入场，夏季约17:30–18:00，依当天日落调整。',
    access: '东武晴空塔线「とうきょうスカイツリー」站直达，或从押上站经东京晴空街道前往4楼入口。350米层换乘电梯至450米回廊。',
    openingHours: '通常平日10:00–22:00，周末、节假日及部分旺季09:00–22:00，常规最后入场21:00。2027年1月1日和2日普通营业08:00–22:00，元旦日出场另售票。',
    closedDays: '通常全年营业。强风、雷暴、设备点检及特别活动可能导致电梯暂缓运行、部分展望层关闭或入场时段变更。',
    tips: '成人线上天望甲板1800日元起，甲板与回廊联票3000日元起，依日期与时段浮动。4楼现场柜台及售票机购买常规入场券每张另加500日元。普通展望台电子票通常于入场月份前两个月的1日开售，日落场建议提前锁定。已购甲板票可在350米层另购回廊票。',
    planB: '高空风速过大暂停登塔时，改逛晴空街道、墨田水族馆和邮政博物馆。地面天气允许可从十间桥或隅田公园拍塔身。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.710069,139.810705',
    recommendedDurationMin: 120,
    estimatedCostJpy: 3000,
    seasonSuitability: 'all',
    nightViewMeta: {
      isJapanTop3: false,
      elevationMeters: 450,
      ropewayOrAccess: '东京晴空塔4楼乘天望穿梭电梯至350米天望甲板，持联票继续乘专用电梯至450米天望回廊。',
      bestSeasonNote: '11月至次年2月空气干冷透明，日落前有机会看见富士山，入夜后隅田川桥梁与东京街灯轮廓清楚。',
      windWarning: '地面微风时高空仍可能达到停运标准。出发前和入场前分别查看官网运行状态，预留电梯排队及恢复运行的时间。',
    },
  },

  // [浅草寺本堂开放时间](https://www.senso-ji.jp/guide/)
  // [2027年初诣通行安排](https://www.senso-ji.jp/hatsumoude2027.html)
  // [本堂位置](https://mapcarta.com/ja/34279092)
  {
    id: 'poi-classic-tokyo-sensoji',
    nameZh: '浅草寺本堂 · 雷门、仲见世通与宝藏门',
    nameJa: '浅草寺本堂・雷門・仲見世通り・宝蔵門',
    region: 'kanto',
    prefecture: '东京都',
    city: '台东区',
    lat: 35.71475,
    lng: 139.7968,
    category: 'pilgrimage',
    works: [],
    animeScene: '穿过雷门的红色大灯笼，沿仲见世向北走，宝藏门、五重塔和本堂依次进入视野。清晨商铺卷帘上的绘画与白天热闹的参道是两种不同的浅草风景。',
    bestTime: '清晨06:30–08:00拍安静的参道和本堂，09:30以后再回仲见世买人形烧与仙贝。',
    access: '东京Metro银座线浅草站1号出口步行至雷门，沿仲见世穿过宝藏门，约8–12分钟到本堂。地图定位本堂。',
    openingHours: '本堂4月至9月06:00–17:00，10月至次年3月06:30–17:00。外围境内通常可自由通行，仲见世商店分别营业。',
    closedDays: '普通参拜全年无固定休息日。正月、法会和三社祭期间可能限流或改变通行方向，仲见世各店独立定休。',
    tips: '本堂普通参拜免费，无需预约。御守、御朱印和抽签另付费用。2026年12月31日至2027年1月3日周边有交通管制，初诣请按警备人员引导排队。参道饮食尽量在店铺指定区域完成。',
    planB: '正面参道拥挤时，可在允许通行的外围街道逛浅草文化观光中心、传法院通和新仲见世商店街，晚些再回本堂。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.71475,139.7968',
    recommendedDurationMin: 75,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [明治神宫逐月开闭门时间](https://www.meijijingu.or.jp/sanpai/2.php)
  // [正月参拜安排](https://www.meijijingu.or.jp/hatsumoude/)
  {
    id: 'poi-classic-tokyo-meiji-jingu',
    nameZh: '明治神宫 · 原宿森林大鸟居与参道',
    nameJa: '明治神宮・南参道・大鳥居',
    region: 'kanto',
    prefecture: '东京都',
    city: '涩谷区',
    lat: 35.6764,
    lng: 139.6993,
    category: 'nature',
    secondaryCategories: ['pilgrimage'],
    works: [],
    animeScene: '原宿站外的街声在砂石参道里渐渐消失。酒樽、木制大鸟居和层层树冠一路通向御社殿，想体会东京闹市里的清晨森林，这段路值得慢慢走。',
    bestTime: '开门后约一小时，尤其适合早晨薄雾和夏季高温到来之前。冬季建议15:00前进入参道。',
    access: 'JR原宿站西口或明治神宫前〈原宿〉站下车，南参道入口步行约1分钟，穿林至御社殿还需约15分钟。',
    openingHours: '1月06:40–16:20，2月06:20–16:50，3月05:40–17:20，4月05:10–17:50，5月05:00–18:10，6月05:00–18:30，7月05:00–18:20，8月05:00–18:00，9月05:20–17:20，10月05:40–16:40，11月06:10–16:10，12月06:40–16:00。',
    closedDays: '普通参拜全年无休。除夕通常通宵开放，正月前几日延长开放并实施参道分流。御苑和博物馆另有开放日历。',
    tips: '神宫普通参拜免费，无需预约。御苑、博物馆及特别活动另计。为回到车站预留至少20分钟，留意御社殿附近禁止摄影的标志，不追拍婚礼队伍。',
    planB: '抵达时已经闭门可走原宿站外的表参道和神宫桥，次日清晨再来。骤雨时去附近的室内展馆。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.6764,139.6993',
    recommendedDurationMin: 75,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [SHIBUYA SKY购票及屋顶规则](https://www.shibuya-scramble-square.com/sky/ticket/)
  // [官方营业与休馆公告](https://www.shibuya-scramble-square.com/sky/index.html)
  // [售票起始时间](https://www.shibuya-scramble-square.com/assets/pdf/about/20250325scsq.pdf#page=2)
  // [屋顶位置](https://mapcarta.com/39706476)
  {
    id: 'poi-classic-tokyo-shibuya-sky',
    nameZh: 'SHIBUYA SKY · 涩谷229米屋顶展望台',
    nameJa: '渋谷スカイ・SHIBUYA SKY',
    region: 'kanto',
    prefecture: '东京都',
    city: '涩谷区',
    lat: 35.65829,
    lng: 139.70226,
    category: 'night-view',
    specialThemes: ['night-view'],
    works: [],
    animeScene: '从露天屋顶向下看，涩谷站前十字路口缩成一小块不断变化的光斑。沿玻璃围栏转一圈，可以依次找到新宿高楼群、东京塔和远处的晴空塔。',
    bestTime: '日落前60–80分钟购票入场，冬季首选15:00–15:40附近，夏季首选17:00–17:40附近，预留寄存和上楼时间。',
    access: 'JR、东急、东京Metro涩谷站与涩谷Scramble Square东栋直连，乘专用电梯至14楼检票，再前往45楼和46楼。',
    openingHours: '通常10:00–22:30，最后入场21:20。2026年12月31日及2027年1月2日、3日缩短营业，按当日分时票入场。',
    closedDays: '2027年1月1日常规营业休业，日出特别场须持专票。2027年1月19日公布休馆。其他设备检修及屋顶天气关闭依官网通知。',
    tips: '普通票通常在入场日提前14天的日本时间00:00开售，即北京时间前一天23:00。成人线上15:00前时段2700日元，15:00起3400日元，现场相应为3000及3700日元。屋顶须无包入场，背包、手提袋、帽子、雨伞和自拍杆等存入46楼专用柜。相机需符合颈带或可放入口袋等规定，行李箱提前寄存在车站。',
    planB: '屋顶因天气关闭时可继续参观46楼室内SKY GALLERY。日落票售罄可改订较早时段，或另选东京都厅展望室。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.65829,139.70226',
    recommendedDurationMin: 110,
    estimatedCostJpy: 3400,
    seasonSuitability: 'all',
    nightViewMeta: {
      isJapanTop3: false,
      elevationMeters: 229,
      ropewayOrAccess: '涩谷Scramble Square东栋14楼凭指定时段票入场，乘高速电梯到45楼，经46楼寄存区进入SKY STAGE。',
      bestSeasonNote: '冬季晴朗傍晚可同时看西方富士山剪影和东方东京塔亮灯。夏季晚霞持续较久，日落票尤其紧张。',
      windWarning: '强风、雨雪、雷云、高温等均可能使屋顶独立关闭。屋顶禁止携带易被吹走的物品，购票前阅读天气关闭及退改条款。',
    },
  },

  // [银座伊东屋本店营业信息](https://www.ito-ya.co.jp/store/ginza/ginza/index.html)
  // [本店坐标](https://www.navitime.co.jp/poi?spot=02301-1300575)
  {
    id: 'poi-classic-tokyo-ginza-itoya',
    nameZh: '银座伊东屋 G.Itoya · 十二层文具与旅行手账',
    nameJa: '銀座 伊東屋 本店 G.Itoya',
    region: 'kanto',
    prefecture: '东京都',
    city: '中央区',
    lat: 35.673101,
    lng: 139.767233,
    category: 'pilgrimage',
    works: [],
    animeScene: '在红色回形针招牌下走进文具楼，慢慢挑选纸张、钢笔、明信片和旅行手账。可以在这里选一本笔记本，专门收录这趟旅途中遇到的车站印章和海边日落。',
    bestTime: '工作日10:00–11:30货架前比较从容，也适合在歌舞伎座日场前安排短暂停留。',
    access: '东京Metro银座站A13出口沿中央通向京桥方向步行约3分钟，或银座一丁目站8号出口步行约1分钟。',
    openingHours: '通常周一至周六10:00–20:00，周日及节假日10:00–19:00。2026年12月31日10:00–18:00，2027年1月2日、3日11:00–18:00。餐厅独立营业。',
    closedDays: '2027年1月1日休业。其他临时店休、盘点或楼层调整依本店通知。',
    tips: '进店免费，普通购物无需预约。G.Itoya和附近的K.Itoya为不同店面，先看楼层指南。刻字、装订等服务需要额外费用和制作时间，试笔使用指定纸张。',
    planB: '本店拥挤时可先看附近营业中的K.Itoya或银座松屋，再步行去东银座歌舞伎座地下木挽町广场。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.673101,139.767233',
    recommendedDurationMin: 65,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [歌舞伎座当月公演](https://www.kabuki-bito.jp/theaters/kabukiza/)
  // [木挽町广场营业信息](https://www.kabuki-za.co.jp/guide/kobikihiroba_list.html)
  // [一幕见席新规则](https://www.kabuki-bito.jp/news/10274)
  // [剧场位置](https://mapcarta.com/ja/25735294)
  {
    id: 'poi-classic-tokyo-ginza-kabukiza',
    nameZh: '东银座歌舞伎座 · 唐破风剧场与木挽町广场',
    nameJa: '歌舞伎座・木挽町広場',
    region: 'kanto',
    prefecture: '东京都',
    city: '中央区',
    lat: 35.66946,
    lng: 139.76798,
    category: 'pilgrimage',
    works: [],
    animeScene: '晴海通旁的传统剧场屋檐与后方高楼叠在一起。地下木挽町广场可以近看演目海报、舞台照片和隈取图案的小物，时间充足再买一幕见席听现场三味线。',
    bestTime: '10:00左右看剧场外观和地下广场，想体验一幕见席可围绕当月演目开演时间安排行程。',
    access: '东京Metro日比谷线、都营浅草线东银座站3号出口直通地下2楼木挽町广场，出地面即为剧场正面。',
    openingHours: '木挽町广场演出期间通常09:30–18:30，休演及休馆日通常09:30–18:00。2027年1月2日至26日初春公演日场11:00、夜场16:30开始。',
    closedDays: '广场2026年最后营业日为12月27日。剧场按月安排换场和休演，2027年1月公演休演日为8日及18日。',
    tips: '剧场外观和地下广场免费，进入观众席须购票。四楼一幕见席自2026年10月起全部指定座位，通常前一日日本时间12:00开放线上预售，当日窗口10:00开始售票，窗口每人限购一张。票价随演目变化，预算另计。',
    planB: '一幕见席售罄时在木挽町广场浏览公演资料和纪念品，沿晴海通步行至银座四丁目，或去伊东屋挑选和纸与贺卡。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.66946,139.76798',
    recommendedDurationMin: 45,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [国立西洋美术馆参观与长期闭展日历](https://www.nmwa.go.jp/jp/visit/)
  // [馆方特别展公告](https://www.nmwa.go.jp/jp/exhibitions/2026turner.html)
  // [建筑位置](https://www.navitime.co.jp/poi?spot=02301-1400265)
  {
    id: 'poi-classic-tokyo-ueno-western-art',
    nameZh: '上野国立西洋美术馆 · 莫奈、罗丹与柯布西耶建筑',
    nameJa: '国立西洋美術館',
    region: 'kanto',
    prefecture: '东京都',
    city: '台东区',
    lat: 35.715432,
    lng: 139.775966,
    category: 'pilgrimage',
    works: [],
    animeScene: '先在前庭看罗丹雕塑与混凝土立面，再沿馆内坡道进入绘画展厅。馆藏横跨欧洲多个时代，莫奈的作品尤其适合在观赏日本庭园和池塘之后细看。',
    bestTime: '周二至周四09:30开馆后，或周五、周六17:30以后的延长开放时段。',
    access: 'JR上野站公园口步行约1分钟，京成上野站步行约7分钟，东京Metro上野站步行约8分钟。',
    openingHours: '常规09:30–17:30，周五、周六延长至20:00，最后入馆为闭馆前30分钟。特别展按独立日历。',
    closedDays: '通常周一休馆，逢节假日开放并顺延至下一工作日，12月28日至1月1日休馆。2027年1月12日至3月19日预计因设备整备长期关闭常设展。',
    tips: '常设展成人500日元，大学生250日元，符合年龄等免票条件者需携带证明。热门特别展独立收费并可能要求指定时段。免费开放日也可能采取预约制，提前确认。指定作品的摄影限制优先。',
    planB: '常设展整备期间先查当日特别展是否仍开放，也可步行去东京国立博物馆和国立科学博物馆。两馆各自核对休馆日。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.715432,139.775966',
    recommendedDurationMin: 110,
    estimatedCostJpy: 500,
    seasonSuitability: 'all',
  },

  // [东京国立博物馆参观问答](https://www.tnm.jp/modules/r_free_page/index.php?id=156&lang=ja)
  // [开放日期及展室维护](https://www.tnm.jp/modules/r_free_page/index.php?id=113-0)
  {
    id: 'poi-classic-tokyo-ueno-national-museum',
    nameZh: '东京国立博物馆 · 日本美术与东洋文物',
    nameJa: '東京国立博物館・本館',
    region: 'kanto',
    prefecture: '东京都',
    city: '台东区',
    lat: 35.718835,
    lng: 139.776522,
    category: 'pilgrimage',
    works: [],
    animeScene: '上野公园尽头的帝冠式屋顶下，刀剑、佛像、绘卷、浮世绘与漆器依时代展开。第一次参观可沿本馆日本美术史路线行走，再选东洋馆或法隆寺宝物馆深入。',
    bestTime: '周二至周四09:30入馆，或周五、周六傍晚安排两小时。春秋庭园开放期可增加半小时。',
    access: 'JR上野站公园口或莺谷站南口步行约10分钟，经上野公园喷水池前往正门。',
    openingHours: '通常09:30–17:00，周五、周六及次日为节假日的周日通常延长至20:00，闭馆前30分钟停止入馆。2027年1月1日12:00–20:00特别开放。',
    closedDays: '通常周一休馆，逢节假日顺延至下一工作日。2026年12月26日至31日休馆。本馆部分展室因环境整备分阶段关闭至2027年4月25日。',
    tips: '综合文化展成人1000日元、大学生500日元。特别展另行售票，热门档期提前预约。馆藏轮换频繁，指定文物需先查展出清单。多数个人摄影须关闭闪光灯并遵守每件作品标识。',
    planB: '目标展室关闭时转看法隆寺宝物馆、东洋馆或庭园。全馆休息日可走上野公园、不忍池与谷中一带。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.718835,139.776522',
    recommendedDurationMin: 150,
    estimatedCostJpy: 1000,
    seasonSuitability: 'all',
  },

  // ─────────────── 京都经典地标 ───────────────

  // [清水寺2026至2027年开放日历](https://www.kiyomizudera.or.jp/news/open-hour.php)
  // [西国三十三所清水寺参拜费用](https://www.saikoku33.gr.jp/place/16)
  // [本堂坐标](https://mapcarta.com/ja/W102164590)
  {
    id: 'poi-classic-kyoto-kiyomizudera',
    nameZh: '清水寺 · 清水舞台与二年坂三年坂清晨',
    nameJa: '音羽山清水寺・二寧坂・産寧坂',
    region: 'kansai',
    prefecture: '京都府',
    city: '京都市',
    lat: 34.99483,
    lng: 135.78498,
    category: 'pilgrimage',
    secondaryCategories: ['nature'],
    works: [],
    animeScene: '清晨从还未开店的东山石坂往上走，在奥之院一带回望架在山坡上的清水舞台。京都市街从木柱与树冠之间展开，春樱、夏绿、秋枫和冬日薄雪各有不同。',
    bestTime: '06:00–07:30先参观本堂与清水舞台，离寺后顺坡走三年坂、二年坂。红叶季建议开门即到。',
    access: '市巴士「五条坂」或「清水道」下车步行约10–15分钟上坡。京阪清水五条站步行约25分钟。地图定位清水寺本堂。',
    openingHours: '通常06:00–18:00，7月及8月通常延长至18:30。春夏秋夜间特别参拜依寺方公布日期延长。',
    closedDays: '通常全年可参拜，法会、堂宇修缮与特别参拜可能调整路线。二年坂、三年坂各店分别营业。',
    tips: '普通本堂参拜成人500日元，小学生及初中生200日元，通常现场购票。清晨商铺尚未营业，先备饮水。石坂雨雪后很滑，避免在狭窄台阶中间停留或架设三脚架，维护沿街住户隐私。',
    planB: '舞台附近拥挤时先走开放的境内路线，再去八坂塔外围和高台寺。暴雨或积雪严重时转入京都国立博物馆。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.99483,135.78498',
    recommendedDurationMin: 120,
    estimatedCostJpy: 500,
    seasonSuitability: 'all',
  },

  // [伏见稻荷大社官方信息](https://inari.jp/)
  // [京都市参拜资料](https://ja.kyoto.travel/tourism/single01.php?category_id=7&tourism_id=448)
  // [奥社奉拜所位置](https://mapcarta.com/W1385045206)
  {
    id: 'poi-classic-kyoto-fushimi-inari',
    nameZh: '伏见稻荷大社 · 千本鸟居与奥社奉拜所',
    nameJa: '伏見稲荷大社・千本鳥居・奥社奉拝所',
    region: 'kansai',
    prefecture: '京都府',
    city: '京都市',
    lat: 34.96662,
    lng: 135.77558,
    category: 'pilgrimage',
    secondaryCategories: ['nature'],
    works: [],
    animeScene: '朱红鸟居在山林里连成弯曲的隧道，正面是层层重复的红色立柱，回望则能看到奉纳者的黑色题字。走到奥社奉拜所，林间光线会重新亮起来。',
    bestTime: '清晨06:00–07:30最适合慢走。黄昏可在日落前约90分钟抵达，只走本殿至奥社一段。',
    access: 'JR奈良线普通列车至稻荷站，出站即见表参道。京阪伏见稻荷站步行约5分钟。经本殿后方的千本鸟居抵达地图所示奥社。',
    openingHours: '境内和主要参道通常全天开放，授与所常规08:00–18:00。祈祷、御朱印及山上各社务所另有受理时段。',
    closedDays: '全年无固定休拜日。初诣、初午祭和神事可能设置单向路线。暴雨、倒木、山路维修时部分参道会封闭。',
    tips: '境内参拜免费，无需预约。遵循鸟居通道的方向标志，勿为了空镜挡住参拜队伍。完整稻荷山巡拜约4公里，需另留2–3小时，携水并穿防滑鞋。JR快速列车通常不停稻荷站。',
    planB: '千本鸟居入口拥挤时先参拜楼门和本殿。天色转暗或山路湿滑时在奥社折返，改去伏见酒藏街区。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.96662,135.77558',
    recommendedDurationMin: 80,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [金阁寺官方参拜时间及费用](https://www.shokoku-ji.jp/kinkakuji/access/)
  // [积雪情况与实时画面说明](https://www.shokoku-ji.jp/kinkakuji/faq/)
  // [鹿苑寺位置](https://authority.dila.edu.tw/place/search.php?code=PL000000060260)
  {
    id: 'poi-classic-kyoto-kinkakuji',
    nameZh: '金阁寺 · 镜湖池倒影与冬雪金阁',
    nameJa: '鹿苑寺（金閣寺）・鏡湖池',
    region: 'kansai',
    prefecture: '京都府',
    city: '京都市',
    lat: 35.039427,
    lng: 135.729254,
    category: 'nature',
    secondaryCategories: ['pilgrimage'],
    works: [],
    animeScene: '隔着镜湖池看金箔外墙和池中倒影，松枝从画面边缘伸进来。下雪后的清晨，白色屋顶与金色楼阁同时映进水里，是京都冬日最值得临时改变行程去看的景色之一。',
    bestTime: '09:00开门即入。冬季降雪次日先查寺院实时画面，积雪往往上午就会融化。无风晴日适合拍水面倒影。',
    access: '京都市巴士「金閣寺道」下车步行约5分钟。可从地铁北大路站换乘巴士，避开京都站出发的长距离拥堵。',
    openingHours: '通常每日09:00–17:00，特别参拜及宗教活动可能调整。',
    closedDays: '全年无固定休息日，暴雪、结冰或庭园养护时按寺方引导通行。',
    tips: '成人及高中生500日元，小学生和初中生300日元，普通参拜无需预约。沿规定路线观赏外观，舍利殿内部通常不对一般游客开放。雪天穿防滑鞋，避免在镜湖池正面长时间占位。',
    planB: '没有积雪时仍可看金阁与松岛倒影，再接龙安寺石庭。道路严重结冰时留在市区，改看室内展馆。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.039427,135.729254',
    recommendedDurationMin: 60,
    estimatedCostJpy: 500,
    seasonSuitability: 'winter',
  },

  // [银阁寺官方参拜费用与季节时间](https://www.shokoku-ji.jp/ginkakuji/access/)
  // [最终入场及离场规则](https://www.shokoku-ji.jp/ginkakuji/faq/)
  // [银阁位置](https://visual.information.jp/geography/pg500154/)
  {
    id: 'poi-classic-kyoto-ginkakuji',
    nameZh: '银阁寺 · 银沙滩、向月台与哲学之道北端',
    nameJa: '慈照寺（銀閣寺）・銀沙灘・向月台',
    region: 'kansai',
    prefecture: '京都府',
    city: '京都市',
    lat: 35.0268,
    lng: 135.7982,
    category: 'nature',
    secondaryCategories: ['pilgrimage'],
    works: [],
    animeScene: '白砂的纹路、向月台的圆锥和深色木构倒映在锦镜池边。沿山坡绕到高处能看到银阁屋顶与东山树海，出寺后顺着疏水走进哲学之道。',
    bestTime: '3月至11月08:30开门后，冬季09:00入寺。雨后苔庭颜色尤其饱满，上午可顺接哲学之道向南走。',
    access: '市巴士「銀閣寺道」下车步行约10分钟，沿银阁寺参道上坡。也可从出町柳站经今出川通往东换乘巴士。',
    openingHours: '3月至11月08:30–17:00，最迟17:20离场。12月至次年2月09:00–16:30，最迟16:50离场。',
    closedDays: '通常全年开放，特别参拜、法事及庭园维护可能短时调整路线。',
    tips: '2026年4月1日起普通参拜成人及高中生1000日元，小学生和初中生500日元。一般庭园参观无需预约，特别公开另行安排。山坡石阶容易湿滑，哲学之道为寺外独立公共散步路线。',
    planB: '遇山坡步道关闭可只走庭园开放区，再沿哲学之道去法然院。时间紧时从银阁寺道乘车返回百万遍。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.0268,135.7982',
    recommendedDurationMin: 75,
    estimatedCostJpy: 1000,
    seasonSuitability: 'all',
  },

  // [南禅寺参拜时间与费用](https://www.nanzenji.or.jp/about_rinzaishu/visit)
  // [2026年末水路阁开放说明](https://www.nanzenji.or.jp/information/20261220)
  // [水路阁位置](https://visual.information.jp/geography/200805-article_86/)
  {
    id: 'poi-classic-kyoto-nanzenji-suirokaku',
    nameZh: '南禅寺水路阁 · 红砖拱桥与琵琶湖疏水',
    nameJa: '南禅寺・水路閣',
    region: 'kansai',
    prefecture: '京都府',
    city: '京都市',
    lat: 35.0105,
    lng: 135.7938,
    category: 'nature',
    secondaryCategories: ['pilgrimage'],
    works: [],
    animeScene: '一列红砖拱门穿过禅寺林地，站在桥墩外沿可以看见重复的拱形逐层缩小。初夏的绿叶和深秋的枫叶都能衬出砖面经过雨水冲刷后的颜色。',
    bestTime: '08:00–09:30看安静的拱桥，或阴天下午在柔和光线里拍砖墙纹理。红叶季尽量上午抵达。',
    access: '京都地铁东西线蹴上站步行约10分钟，经「ねじりまんぽ」隧道或开放步道进入南禅寺境内，向法堂南侧前行。',
    openingHours: '水路阁外围通常白天自由散步。三门及方丈庭园3月至11月08:40–17:00，12月至次年2月08:40–16:30，提前20分钟停止受理。',
    closedDays: '水路阁外围无固定周休。12月28日至31日寺院收费参拜及御朱印暂停，2026年末公告确认仍可在水路阁附近散步。工事及安全管制优先。',
    tips: '水路阁外观免费，无需预约。三门、方丈庭园成人通常各600日元。尊重寺院摄影规则，不爬砖墙、不进入水道或封闭设施，拍纵深构图时给行人留路。',
    planB: '拱桥区域临时封闭时改看三门外围、蹴上倾斜铁道和琵琶湖疏水纪念馆，雨大时优先选择开放中的室内展馆。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.0105,135.7938',
    recommendedDurationMin: 55,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // ─────────────── 大阪经典地标 ───────────────

  // [大阪城天守阁官方参观指南](https://www.osakacastle.net/guide/)
  // [2026至2027年末年初休馆公告](https://www.osakacastle.net/news/detail.html?id=338)
  // [天守阁位置](https://mapcarta.com/ja/N4074519701)
  {
    id: 'poi-classic-osaka-castle',
    nameZh: '大阪城天守阁 · 丰臣时代史料与城市展望',
    nameJa: '大阪城天守閣',
    region: 'kansai',
    prefecture: '大阪府',
    city: '大阪市',
    lat: 34.68729,
    lng: 135.52581,
    category: 'pilgrimage',
    works: [],
    animeScene: '穿过护城河、石垣和多重城门来到天守阁脚下。登上最高展望层，可以看见城郭的几何轮廓与大阪商务区的玻璃高楼并列。',
    bestTime: '09:00开馆时先登天守阁，再沿内濠走向西之丸庭园。赏樱季及黄金周尽量提前到入口。',
    access: 'JR大阪城公园站、森之宫站或地铁谷町四丁目站下车，步行约15–25分钟。大手门方向便于继续去西之丸庭园。',
    openingHours: '通常09:00–18:00，最后入馆17:30，节庆及特别开放日依官网。',
    closedDays: '通常12月28日至1月1日休馆。已公布2026年12月28日至2027年1月1日天守阁及丰臣石垣馆休馆。',
    tips: '成人1200日元，符合条件的高中生和大学生600日元，学生票需证明。可提前购买官方电子票，安检及电梯仍可能排队。内部为历史博物馆，部分展层禁止摄影。',
    planB: '天守阁闭馆时可沿外濠、大手门和开放中的公园步道看建筑外观，再去大阪历史博物馆核对当日展览。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.68729,135.52581',
    recommendedDurationMin: 100,
    estimatedCostJpy: 1200,
    seasonSuitability: 'all',
  },

  // [西之丸庭园官方时间及票价](https://www.osakacastlepark.jp/articles/detail.html?id=72&lang=ja)
  // [庭园位置](https://mapcarta.com/ja/W159278501)
  {
    id: 'poi-classic-osaka-nishinomaru-garden',
    nameZh: '大阪城西之丸庭园 · 草坪、樱树与天守阁全景',
    nameJa: '大阪城公園・西の丸庭園',
    region: 'kansai',
    prefecture: '大阪府',
    city: '大阪市',
    lat: 34.6871,
    lng: 135.52304,
    category: 'nature',
    works: [],
    animeScene: '从天守阁西侧的草地回望城楼，可以把城墙、树冠与天空一起收入画面。园内约三百株樱树，春日花枝伸向城楼，冬季落叶后则更容易看完整的石垣。',
    bestTime: '上午开园后散步，或下午西侧光线照亮天守阁时拍正面轮廓。赏樱期另查夜间开放日。',
    access: '地铁谷町四丁目站经大手门步行约15分钟，或从天守阁经樱门方向步行前往庭园入口。',
    openingHours: '3月至10月09:00–17:00，11月至次年2月09:00–16:30，闭园前30分钟停止入园。',
    closedDays: '周一休园，周一逢节假日改休次日。12月28日至1月4日休园，观樱特别期和活动包场另行安排。',
    tips: '2026年4月起普通成人票300日元，初中生及以下免费。与天守阁分开售票，普通散客可现场购票。观樱期营业时间和价格可能变化，草坪活动区域按现场标志进入。',
    planB: '休园日从大阪城公园免费开放的外濠步道看天守阁，或换到极乐桥附近取景。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.6871,135.52304',
    recommendedDurationMin: 55,
    estimatedCostJpy: 300,
    seasonSuitability: 'all',
  },

  // [江崎格力高官方点灯说明](https://www.glico.com/jp/newscenter/pressrelease/8077/)
  // [大阪市道顿堀河岸介绍](https://www.city.osaka.lg.jp/kensetsu/page/0000010856.html)
  // [道顿堀一丁目海拔资料](https://www.hyoukou-ichiran.com/271280042001-2/)
  {
    id: 'poi-classic-osaka-dotonbori-glico',
    nameZh: '道顿堀固力果跑者 · 戎桥与河畔霓虹夜景',
    nameJa: '道頓堀グリコサイン・戎橋・とんぼりリバーウォーク',
    region: 'kansai',
    prefecture: '大阪府',
    city: '大阪市',
    lat: 34.668988,
    lng: 135.501232,
    category: 'night-view',
    specialThemes: ['night-view'],
    works: [],
    animeScene: '从戎桥往下看，巨大的跑者招牌和两岸彩色灯箱倒映在道顿堀川。游船驶过时，水面会把整条街的颜色拉成一串碎光。',
    bestTime: '日落后30–60分钟，天空还留有蓝色时拍招牌与河面。想减少人流可在工作日21:00以后再来。',
    access: '大阪Metro难波站14号出口或大阪难波站步行约5分钟，经戎桥筋进入戎桥，沿两侧楼梯下到河畔步道。',
    openingHours: '公共桥面与步道通常全天通行。固力果招牌通常在日落30分钟后点灯，24:00熄灯，特别展示可能调整。',
    closedDays: '公共街区无固定休息日，跨年、大型活动、河道维护及恶劣天气期间可能实施单向通行或局部封闭。',
    tips: '步行看夜景免费，无需预约，河道游船另购票。桥上人流密集，拍完合影及时让路。河岸较低，雨后留意湿滑台阶，勿攀爬栏杆或进入水中。',
    planB: '戎桥拥挤时沿河向西走到道顿堀桥方向，从开放的下层步道拍两岸灯光。大雨时转入难波地下街。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.668988,135.501232',
    recommendedDurationMin: 55,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
    nightViewMeta: {
      isJapanTop3: false,
      elevationMeters: 5,
      ropewayOrAccess: '难波站步行至戎桥，选择桥面或道顿堀川沿岸开放的步行平台，属于地面河景。',
      bestSeasonNote: '冬季天黑较早，适合在晚饭前看亮灯。雨停后地面和水面的反射会让霓虹更加丰富。',
      windWarning: '河道有穿堂风，雨天石阶和金属踏板易滑。台风、防汛或警察管制期间离开低处河岸。',
    },
  },

  // [通天阁分时预约、票价和特别营业日](https://www.tsutenkaku.co.jp/annai/index.html)
  // [塔体与展望层资料](https://www.tsutenkaku.co.jp/other/shiryo.html)
  // [通天阁位置](https://nightview.useless-landscape.com/details/tsutenkaku/map/)
  {
    id: 'poi-classic-osaka-tsutenkaku',
    nameZh: '通天阁与新世界 · 昭和商店街夜景',
    nameJa: '通天閣・新世界',
    region: 'kansai',
    prefecture: '大阪府',
    city: '大阪市',
    lat: 34.652578,
    lng: 135.506326,
    category: 'night-view',
    specialThemes: ['night-view'],
    works: [],
    animeScene: '沿新世界商店街走向通天阁，串炸店的巨大招牌和老式灯箱在头顶一层层展开。登上黄金展望台向外看，能找到天王寺、阿倍野和大阪南部的灯火。',
    bestTime: '日落前约45分钟登塔，下塔后沿新世界商店街看亮灯和夜间街景。',
    access: '大阪Metro堺筋线惠美须町站3号出口步行约3分钟，或动物园前站、JR新今宫站步行约10分钟。',
    openingHours: '一般展望台常规09:00–21:45，最后入场21:15。2026年12月31日09:00–19:00，2027年1月1日10:00–20:00，2月1日09:30开门。',
    closedDays: '通常全年营业，设备检查及临时休业另行公告。特别户外展望台和高空项目可因天气单独停开。',
    tips: '一般展望台成人常规1500日元，2026年12月30日至2027年1月3日1800日元，2027年4月1日起1600日元。入场实行时间预约制，建议线上购票。使用部分观光通票须当天到现场领取入场时段，户外展望台另收费。',
    planB: '预约时段售罄时，在新世界本通和将将横丁拍通天阁外观，再步行去天王寺公园或阿倍野商业设施。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.652578,135.506326',
    recommendedDurationMin: 90,
    estimatedCostJpy: 1500,
    seasonSuitability: 'all',
    nightViewMeta: {
      isJapanTop3: false,
      elevationMeters: 87.5,
      ropewayOrAccess: '通天阁入口按预约时段检票，乘电梯至一般展望层，额外购票可进入开放中的户外展望区域。',
      bestSeasonNote: '秋冬适合在日落前登塔，蓝调时刻回到地面拍新世界招牌与塔身照明。',
      windWarning: '户外平台及高空体验项目受风雨、雷电和设备检查影响，不能开放时留在室内一般展望层。',
    },
  },

  // [大阪海游馆官方营业日历](https://www.kaiyukan.com/info/hours/)
  // [分时票与浮动票价](https://www.kaiyukan.com/info/ticket/kaiyukan/)
  // [2026至2027年末年初时间表](https://www.kaiyukan.com/press/261223_newyear.pdf#page=1)
  // [建筑坐标](https://arch.hilo-ba.com/buildings/osaka-aquarium-kaiyukan)
  {
    id: 'poi-classic-osaka-kaiyukan',
    nameZh: '大阪海游馆 · 鲸鲨、太平洋大水槽与天保山港湾',
    nameJa: '海遊館・天保山ハーバービレッジ',
    region: 'kansai',
    prefecture: '大阪府',
    city: '大阪市',
    lat: 34.65452,
    lng: 135.42896,
    category: 'nature',
    works: [],
    animeScene: '沿环绕巨型水槽的坡道逐层往下，先看接近海面的亮光，再看鲸鲨从深蓝色水体中游过。出馆后就是大阪港和天保山摩天轮，可从室内海洋世界直接走到真实港湾。',
    bestTime: '工作日开馆后第一批入场，或下午15:00前后入馆，结束后接港湾日落与天保山摩天轮。',
    access: '大阪Metro中央线大阪港站1号出口步行约5–10分钟，沿天保山摩天轮方向进入海游馆广场。',
    openingHours: '按日期浮动，常见09:00–20:00，闭馆前1小时停止入馆。2026年12月26–28日09:00–20:00，29–31日08:30–20:30，2027年1月1日09:00–20:00，2–3日08:30–20:00。',
    closedDays: '2027年1月13日、14日休馆。其他维护日及营业时间调整以海游馆日期日历为准。',
    tips: '成人实行日期浮动票价，近期常见2700–3500日元，预算按3200日元计。建议提前购买指定日期和入馆时间的官方电子票，现场可能只能选择较晚时段。摩天轮另购票，拍摄水槽请关闭闪光灯。',
    planB: '当日入馆时段已满时，先逛天保山市场街与港湾广场，乘开放中的大摩天轮，或改走船舶与港口主题行程。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.65452,135.42896',
    recommendedDurationMin: 150,
    estimatedCostJpy: 3200,
    seasonSuitability: 'all',
  },

  // ─────────────── 奈良经典地标 ───────────────

  // [东大寺参拜时间和票价](https://www.todaiji.or.jp/information/haikan/)
  // [2027年新年特别参拜](https://www.todaiji.or.jp/ritual-261204/)
  // [大佛殿位置](https://mapcarta.com/ja/W43558119)
  {
    id: 'poi-classic-nara-todaiji',
    nameZh: '奈良东大寺 · 大佛殿与南大门',
    nameJa: '東大寺・大仏殿・南大門',
    region: 'kansai',
    prefecture: '奈良县',
    city: '奈良市',
    lat: 34.68899,
    lng: 135.83987,
    category: 'pilgrimage',
    works: [],
    animeScene: '从南大门两尊金刚力士像之间走过，中门之后的大佛殿几乎占满整个视野。进入木构大厅，抬头看卢舍那佛与头顶的梁架，再沿院墙走到二月堂方向。',
    bestTime: '夏半年07:30、冬半年08:00开门时到，避开上午稍晚的团队。傍晚可把二月堂外围和若草山另排一段。',
    access: '近铁奈良站步行约20分钟，或从JR奈良站、近铁奈良站乘巴士至「東大寺大仏殿・春日大社前」，步行约5–10分钟。',
    openingHours: '大佛殿4月至10月07:30–17:30，11月至次年3月08:00–17:00。2027年1月1日00:00–08:00安排免费初诣。',
    closedDays: '大佛殿通常全年开放。宗教仪式、修缮及初诣期间可能调整通行路线，其他堂宇和博物馆独立管理。',
    tips: '大佛殿成人及初高中生800日元，小学生400日元，寺方常规入堂收费采用现金。法华堂、戒坛堂及博物馆分别收费。游客多时将随身纸张和食物收好，不给鹿喂普通零食。',
    planB: '大佛殿排队过长时先走南大门、镜池和二月堂开放区域，再视人流折返，雨大可改看东大寺博物馆。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.68899,135.83987',
    recommendedDurationMin: 90,
    estimatedCostJpy: 800,
    seasonSuitability: 'all',
  },

  // [奈良县若草山开放及入山费](https://www.pref.nara.jp/site/park/2585.html)
  // [奈良市观光协会山顶交通](https://narashikanko.or.jp/spot/detail_10108.html)
  // [新若草山收费公路](https://shinwaka.com/access/)
  // [山顶坐标](https://mapcarta.com/31613638)
  {
    id: 'poi-classic-nara-wakakusayama',
    nameZh: '若草山山顶 · 奈良盆地日落与新日本三大夜景',
    nameJa: '若草山山頂・鶯塚古墳周辺',
    region: 'kansai',
    prefecture: '奈良县',
    city: '奈良市',
    lat: 34.69117,
    lng: 135.85427,
    category: 'nature',
    secondaryCategories: ['night-view'],
    specialThemes: ['night-view'],
    works: [],
    animeScene: '从山顶草坡往西看，东大寺屋顶和奈良街区铺满盆地。落日越过生驹山地之后，山脚的路灯和远处住宅逐渐亮起，草地上偶尔能看见鹿的剪影。',
    bestTime: '开山季白天步行上山，或日落前45–60分钟乘车抵达山顶。冬季选择道路开放且没有积雪的傍晚。',
    access: '开山季从东大寺二月堂或春日大社方向步行至山麓收费入口。日落及夜景可乘出租车经奈良奥山Driveway新若草山路线至山顶停车场，再步行至展望区域。',
    openingHours: '山麓收费草地通常3月第3个周六至12月第2个周日09:00–17:00开放。新若草山汽车路线通常05:00–23:00，山顶道路与草地采用不同出入规则。',
    closedDays: '冬季山麓收费登山区域闭山。2026年常规开山季于12月13日结束。山烧仪式、暴雪、结冰和防火管理可另行限制山顶道路。',
    tips: '山麓入山成人150日元，儿童80日元。新若草山路线普通小汽车通行费700日元，出租车车费另计。夏季日落通常晚于山麓入场结束时间，预约往返车辆更稳妥。不要靠近鹿群或进入古坟保护区域。',
    planB: '山顶道路关闭时留在奈良市区，去二月堂开放平台看夕照。遇强风或暴雪时改去近铁奈良站周边的室内设施。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.69117,135.85427',
    recommendedDurationMin: 100,
    estimatedCostJpy: 150,
    seasonSuitability: 'all',
    nightViewMeta: {
      isJapanTop3: false,
      elevationMeters: 342,
      ropewayOrAccess: '经奈良奥山Driveway新若草山路线乘车至山顶停车场。入选新日本三大夜景，传统日本三大夜景采用另一名单。',
      bestSeasonNote: '秋冬空气透明时能看清奈良盆地与生驹山脊。春夏草地青绿，日落较晚，提前安排车辆下山。',
      windWarning: '山顶无遮挡，入夜温度下降快。预备防风外套与小型照明，冬季结冰或道路封闭时取消登顶。',
    },
  },

  // ─────────────── 北海道 · 日本海、津轻海峡与鄂霍次克海 ───────────────

  // [小樽观光协会朝里站](https://otaru.gr.jp/barrierfree/jrasarieki/)
  // [JR北海道朝里站时刻与运行信息](https://www3.jrhokkaido.co.jp/webunkou/timetable.html?id=079)
  // [JR北海道铁路摄影规则](https://www.jrhokkaido.co.jp/faq/qa0214.html)
  // [小樽至朝里票价](https://www.jorudan.co.jp/norikae/route/小樽_朝里.html?Ddd=01&Dym=202612)
  {
    id: 'poi-ocean-otaru-asari-station',
    nameZh: 'JR朝里站 · 雪岸铁轨与深蓝日本海',
    nameJa: 'JR函館本線 朝里駅・朝里海岸',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '小樽市',
    lat: 43.176861,
    lng: 141.064389,
    category: 'transit',
    secondaryCategories: ['nature'],
    works: [],
    animeScene: '列车贴着石狩湾行进，白雪盖住岸边石块，蓝色海面几乎与车窗齐平。小小的无人站、跨线桥和冬季列车组成一幅北海道海边铁路风景。',
    bestTime: '冬季09:00–11:30有日照时，白雪和深蓝色海水反差最明显。夏季上午适合看清透海面和缓慢经过的列车。',
    access: 'JR函馆本线小樽站乘停靠朝里的普通列车约10分钟，单程参考310日元。从札幌方向前往小樽时，行进方向右侧是看海一侧。',
    openingHours: '按JR北海道朝里站当日停靠时刻进出，站外公共道路白天可步行。无人站无常设人工售票窗口。',
    closedDays: '无固定休站日。大雪、吹雪、海岸强风及除雪作业可能造成函馆本线减班、延误或区间停运。',
    tips: '站外公共区域看海免费，乘车须持有效车票。冬季穿防滑鞋和防风外层，潮位高或涌浪增强时留在正规通道内。绝不踏入轨道、道岔、海侧铁路用地或封闭海岸，勿在平交道内停留，候车时站在安全线以内。',
    planB: '海岸风雪过强时取消下车，在运行正常的列车内看小樽筑港至钱函之间的海景，回到小樽市区参观玻璃工坊。',
    stampDesignId: 'otaru-canal',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=43.176861,141.064389',
    recommendedDurationMin: 45,
    estimatedCostJpy: 0,
    seasonSuitability: 'winter',
  },

  // [小樽市祝津全景展望台资料](https://www.city.otaru.lg.jp/docs/2020100900664/)
  // [祝津地区冬季通行管理](https://tanage.jp/all/2168/)
  {
    id: 'poi-ocean-otaru-shukutsu-panorama',
    nameZh: '小樽祝津全景展望台 · 石狩湾与赤岩海崖',
    nameJa: '小樽祝津パノラマ展望台',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '小樽市',
    lat: 43.238068,
    lng: 141.009215,
    category: 'nature',
    works: [],
    animeScene: '站在海拔约71米的高处，日和山灯塔、海岬和日本海连成一道弧线。向另一侧望去，赤岩方向的断崖一直延伸进海雾，渔船从脚下的湾口驶出。',
    bestTime: '晴天上午看石狩湾层次和灯塔，夏季日落前一小时看西边海崖染成金色。冬季优先选择午前道路已清雪的时段。',
    access: '小樽站前乘北海道中央巴士至「おたる水族館」，下车后沿允许通行的上坡道路步行约10分钟。',
    openingHours: '露天展望区域通常自由开放，建议白天前往。停车数量有限，展望台本身没有公共厕所。',
    closedDays: '无固定周休，冬季积雪、道路除雪及当地交通管制可能限制步行和自驾。临时接驳活动期间按公告进场。',
    tips: '平时观景免费，无需预约。高潮时海崖脚下白浪更明显，在展望台远看即可。迎海一侧风力很大，帽子和相机系牢，雪天避开被积雪遮盖的坡缘。下车时先记好返程巴士。',
    planB: '上坡路结冰或受管制时，在开放中的小樽水族馆参观海洋生物，或回到祝津港正规公共观景位置。',
    stampDesignId: 'otaru-canal',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=43.238068,141.009215',
    recommendedDurationMin: 45,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [积丹观光协会神威岬开放时间](https://www.kanko-shakotan.jp/spot/神威岬/)
  // [岬尖步道施工封闭公告](https://www.kanko-shakotan.jp/神威岬遊歩道「工事に伴う-一部通行止め」のお知/)
  // [当日开门与天气信息](https://www.kanko-shakotan.jp/information/)
  // [岬尖观景位置](https://mapcarta.com/N2750268820)
  {
    id: 'poi-ocean-shakotan-cape-kamui',
    nameZh: '积丹半岛神威岬 · 积丹蓝与海上神威岩',
    nameJa: '神威岬自然公園・チャレンカの小道',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '积丹町',
    lat: 43.3335,
    lng: 140.34676,
    category: 'nature',
    works: [],
    animeScene: '细长的岬角像一条通向海中央的山脊，两侧海水从近岸的浅青渐变成深蓝。走到开放中的展望位置，神威岩独立在海面上，晴朗盛夏最容易看到清澈的积丹蓝。',
    bestTime: '6月至8月10:00–14:00，太阳较高且海面平静时颜色最通透。计划在最后入园前至少90分钟抵达。',
    access: '小樽或余市方向沿国道229号前往。公共交通先到美国地区，再按积丹町生活交通巴士的季节时刻换乘神威岬方向班次。停车场至岬尖步道正常开放时单程约20分钟。',
    openingHours: '4月及8–10月08:00–17:30，5月及7月08:00–18:00，6月08:00–18:30，11月08:00–16:30，12月至次年3月10:00–15:00。国道侧入口均提前1小时停止入园。',
    closedDays: '2026年10月5日至2027年4月上旬预计因护栏改修关闭管理闸门B至岬尖的步道，停车场附近步道及展望广场仍可按现场安排使用。强风、暴雨、积雪可随时提前关闸。',
    tips: '公园普通散步免费，无需预约。地图定位岬尖，实际必须从官方入口进入。涨潮和涌浪会改变近岸岩石轮廓，全程留在步道。山脊横风很强，带防风外套，勿撑伞或跨栏。国道入口开放也须单独确认岬尖闸门状态。',
    planB: '岬尖关闭但公园开放时，在停车场旁展望广场看神威岩。整园关闭时留在美国地区，海况允许再去岛武意海岸的开放观景区。',
    stampDesignId: 'otaru-canal',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=43.3335,140.34676',
    recommendedDurationMin: 95,
    estimatedCostJpy: 0,
    seasonSuitability: 'summer',
  },

  // [函馆市2026年冬季车辆封路公告](https://www.city.hakodate.hokkaido.jp/docs/2023102300012/)
  // [函馆官方观光交通资料](https://www.hakobura.jp/spots/587)
  // [车辆与步行规定](https://www.hakobura.jp/news/1058/)
  // [岬角坐标](https://hakodate-kankou.com/spot/882/)
  {
    id: 'poi-ocean-hakodate-tachimachi',
    nameZh: '函馆立待岬 · 悬崖上的津轻海峡',
    nameJa: '立待岬',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '函馆市',
    lat: 41.745778,
    lng: 140.72096,
    category: 'nature',
    works: [],
    animeScene: '从谷地头的坡道走到函馆山南端，视线忽然越过约30米高的岩壁，正面就是津轻海峡。天气清澈时能在远方辨认本州的海岸线，回头则能看到大森滨一带的弧形海岸。',
    bestTime: '6月至9月晴天上午08:00–11:00，海面颜色鲜明，夏季崖顶野花开放。冬季只安排天气稳定的白天。',
    access: '函馆市电至终点「谷地頭」，沿正规道路步行约20分钟，途中经过坡道及墓地区域。开车时遵守岬角道路方向和季节管制。',
    openingHours: '露天展望地普通步行参观无售票时段，建议日出后至日落前往返。车辆可通行时间受市道管理安排限制。',
    closedDays: '2026年11月9日16:00起至2027年3月底前后，通往立待岬的两段市道实施冬季车辆禁行，解禁日由函馆市另行公布。冬季允许步行通过，临时危险管制除外。',
    tips: '免费，无需预约。涨潮和涌浪时从崖顶护栏后看白浪，不下岩岸。海峡风比市区明显，准备防风帽和外套。冬季路面冻硬且坡度较大，结冰严重时直接放弃步行。',
    planB: '岬角风雪过大时回谷地头温泉，或改去元町坡道与金森红砖仓库。想看海峡可选择当天开放的室内海景设施。',
    stampDesignId: 'otaru-canal',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=41.745778,140.72096',
    recommendedDurationMin: 65,
    estimatedCostJpy: 0,
    seasonSuitability: 'summer',
  },

  // [网走市官方能取岬资料](https://visit-abashiri.jp/scenery/b1b92ba8835b04de0cdaf87843cb6d0769a68f3d.html)
  // [能取岬灯塔坐标](https://geoshape.ex.nii.ac.jp/nrct-poi/resource/01/010000436300.html)
  {
    id: 'poi-ocean-abashiri-cape-notoro',
    nameZh: '网走能取岬 · 鄂霍次克海流冰与黑白灯塔',
    nameJa: '能取岬・能取岬灯台',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '网走市',
    lat: 44.112108,
    lng: 144.243294,
    category: 'nature',
    works: [],
    animeScene: '灯塔立在开阔的草坡尽头，正北方是没有遮挡的鄂霍次克海。流冰靠岸时，白色冰带在蓝色海面上不断变化，向东还能寻找知床连山的轮廓。',
    bestTime: '1月下旬至3月上旬关注网走流冰情报，晴天09:00–14:00看冰海层次。没有流冰的夏季也适合上午看灯塔与草坡。',
    access: '网走市中心乘出租车或自驾约20分钟。公共交通班次有限，安排观光出租车或预约接送时同时确认返程。',
    openingHours: '岬角公共观景地通常全年自由参观，灯塔主体平日不设常规登塔。公共厕所4月至10月08:00–17:00，11月至次年3月09:00–16:00。',
    closedDays: '露天景观无固定周休。暴风雪、道路封闭、能见度不足以及临时安全管理可能中断进入。',
    tips: '普通观景免费，无需预约。流冰是否靠岸受风向、潮流与海况共同影响，出发前查冰况。始终停留在陆地安全范围内，绝不踏上海冰。崖边积雪可能掩盖实际边界，远离雪檐，穿防风保暖外层和防滑靴。',
    planB: '无流冰时看黑白灯塔、能取湖和知床方向海景。吹雪或道路不安全时改去网走天都山鄂霍次克流冰馆。',
    stampDesignId: 'suzuran-soya',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=44.112108,144.243294',
    recommendedDurationMin: 55,
    estimatedCostJpy: 0,
    seasonSuitability: 'winter',
  },

  // [北海道北部官方观光资料](https://www.north-hokkaido.com/spot/detail_1082.html)
  // [稚内野寒布岬交通及景观](https://www.visit-hokkaido.jp/spot/detail_10277.html)
  // [稚内市周边交通指南](https://www.city.wakkanai.hokkaido.jp/files/00008500/00008586/20260428113041.pdf#page=5)
  {
    id: 'poi-ocean-wakkanai-noshappu',
    nameZh: '稚内野寒布岬 · 夕阳与利尻富士剪影',
    nameJa: 'ノシャップ岬・恵山泊漁港公園',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '稚内市',
    lat: 45.449535,
    lng: 141.645022,
    category: 'nature',
    works: [],
    animeScene: '稚内西侧的海角面向辽阔水域，海豚雕像和钟表旁可以远望利尻岛与礼文岛。傍晚的天空从浅蓝变成橘红，利尻富士的山形慢慢从海面上显出来。',
    bestTime: '5月至9月日落前60分钟到达，留到日落后约15分钟看余霞。利尻岛能见度比日落时间更值得提前确认。',
    access: 'JR稚内站前乘宗谷巴士市内线至「ノシャップ」，车程约10–15分钟，下车步行约5分钟至惠山泊渔港公园。',
    openingHours: '公共海角与公园通常自由开放。附近寒流水族馆、科学馆及餐饮设施有独立营业时间。',
    closedDays: '海角无固定休息日，冬季吹雪、结冰、海浪和港区管理可能限制局部步行范围。',
    tips: '看海免费，无需预约。先确认末班巴士，尤其夏季日落很晚。高潮时远离低处护岸和渔港作业区，海风强时使用防风外套并系好帽绳。野寒布岬位于稚内，别和根室的纳沙布岬混淆。',
    planB: '云层挡住利尻富士时，可拍海豚雕像、红白灯塔和港口晚霞。风浪太强时返回稚内站或参观营业中的寒流水族馆。',
    stampDesignId: 'suzuran-soya',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=45.449535,141.645022',
    recommendedDurationMin: 60,
    estimatedCostJpy: 0,
    seasonSuitability: 'summer',
  },

  // ─────────────── 东北 · 日本海与津轻海峡 ───────────────

  // [青森县官方驫木站介绍](https://aomori-tourism.com/spot/detail_9727.html)
  // [JR东日本驫木站2026年12月时刻](https://timetables.jreast.co.jp/2612/timetable/tt1058/1058020.html)
  // [深浦至驫木票价](https://www.jorudan.co.jp/norikae/route/深浦_驫木.html?Ddd=01&Dym=202612)
  // [车站坐标](https://www.cinema-trip.com/locations/todoroki-station/)
  {
    id: 'poi-ocean-gono-todoroki-station',
    nameZh: 'JR五能线骉木站（驫木）· 日本海夕阳木造无人站',
    nameJa: 'JR五能線 驫木駅（とどろきえき）',
    region: 'tohoku',
    prefecture: '青森县',
    city: '深浦町',
    lat: 40.707139,
    lng: 139.982972,
    category: 'transit',
    secondaryCategories: ['nature'],
    works: [],
    animeScene: '一间低矮的木造候车室独自面对日本海，站名牌后面就是海平线。傍晚斜阳穿过窗框，木墙、空长椅和远处的浪花会同时染上暖色。',
    bestTime: '5月至9月日落前一小时最适合看日本海夕照。冬季更适合在有日照的午后短停，避免天黑后长时间等车。',
    access: 'JR五能线深浦站乘停靠驫木的普通列车约14分钟，单程参考220日元。部分观光列车直接通过，购票时确认停靠站名「驫木」。',
    openingHours: '无人站按五能线实际班次使用。2026年12月常规时刻中，开往深浦方向有18:32和20:43班次，出行前重新核对当月运行日历。',
    closedDays: '无固定休站日。日本海沿岸强风、暴雪、暴雨及线路维护可造成区间停运，部分午间列车仅在指定日期运行。',
    tips: '站外看海免费，乘车另购有效车票。先选好返程再下车，候车室附近补给有限。涨潮与冬季大浪时从正规月台或站舍远看，穿防风衣并避免在站台边缘架设备。不得进入轨道和铁路防护设施。',
    planB: '返程间隔过长时留在普通列车内看海，选择深浦站作为休息和补给点。全线停运时取消无人站行程。',
    stampDesignId: 'aomori-ferry',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=40.707139,139.982972',
    recommendedDurationMin: 60,
    estimatedCostJpy: 0,
    seasonSuitability: 'summer',
  },

  // [青森县阶梯国道339号](https://aomori-tourism.com/spot/detail_413.html)
  // [龙飞崎冬季开放说明](https://aomori-tourism.com/spot/detail_66.html)
  // [外滨町冬季替代接驳表](https://www.town.sotogahama.lg.jp/files/daikoubasuwantaku20261214.pdf#page=2)
  // [青森县2026年度冬季封路](https://www.pref.aomori.lg.jp/soshiki/kendo/doro/files/20261119heisa.pdf#page=1)
  {
    id: 'poi-ocean-tappi-stair-national-route',
    nameZh: '龙飞崎阶梯国道339号 · 从津轻海峡下到渔港',
    nameJa: '龍飛崎・階段国道339号 上端',
    region: 'tohoku',
    prefecture: '青森县',
    city: '外滨町',
    lat: 41.257667,
    lng: 140.343861,
    category: 'nature',
    secondaryCategories: ['transit'],
    works: [
      {
        workId: 'kumo-no-mukou',
        titleZh: '云之彼端，约定的地方',
        titleJa: '雲のむこう、約束の場所',
        tier: 3,
        tags: ['cinema', 'scenic'],
      },
    ],
    animeScene: '沿着只有行人能通过的362级国道石阶，从津轻半岛北端下望渔港和海峡。遥望北海道的方向，可以把这里接入《云之彼端，约定的地方》的青森海峡主题旅程。',
    bestTime: '5月至10月晴朗上午，能见度高时隔海寻找北海道山脊。避开强风日和傍晚最后一班接驳前的紧张时间。',
    access: '从JR蟹田站或北海道新干线奥津轻今别站换乘「わんタク」等当地替代交通，至龙飞崎灯塔、歌谣碑附近步行到阶梯上口。下端接龙飞渔港。',
    openingHours: '无积雪且道路开放时可步行通行，建议白天完成。全长约388米、高差约70米，单程需留15–25分钟。',
    closedDays: '阶梯国道冬季关闭，复开时间随积雪和管理公告变化。邻近龙泊线2026年11月起冬季封路，预计2027年4月23日中午解除。冬季接驳部分站点停靠取消。',
    tips: '阶梯免费，无需门票。蟹田至三厩不能按普通铁路直达规划，提前确认接驳定时班次或预约车辆。台阶迎海侧横风强，抓稳扶手；涨潮或高浪时不要下到渔港边缘。想了解青函隧道本州端，可另查青函隧道纪念馆的季节开放安排。',
    planB: '阶梯封闭时只在允许进入的高处观景区远眺海峡，确认返程接驳。风雪导致岬角道路关闭时留在蟹田或青森市区。',
    stampDesignId: 'aomori-ferry',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=41.257667,140.343861',
    recommendedDurationMin: 70,
    estimatedCostJpy: 0,
    seasonSuitability: 'summer',
  },

  // ─────────────── 新潟、北陆与丹后 · 日本海 ───────────────

  // [柏崎市青海川站介绍](https://www.city.kashiwazaki.lg.jp/soshikiichiran/sangyoshinkobu/shogyokankoka/kankosinko/shisekijinjabukkaku/meishokyuseki/3631.html)
  // [JR东日本青海川站时刻](https://timetables.jreast.co.jp/2612/timetable/tt0302/0302010.html)
  // [柏崎至青海川票价](https://www.jorudan.co.jp/norikae/route/柏崎_青海川.html?Ddd=26&Dym=202612)
  // [月台位置](https://mapcarta.com/ja/27451944)
  {
    id: 'poi-ocean-niigata-omigawa-station',
    nameZh: 'JR青海川站 · 日本海近岸月台与夏日夕照',
    nameJa: 'JR信越本線 青海川駅（おうみがわえき）',
    region: 'chubu',
    prefecture: '新潟县',
    city: '柏崎市',
    lat: 37.346186,
    lng: 138.486056,
    category: 'transit',
    secondaryCategories: ['nature'],
    works: [],
    animeScene: '月台外是一条很窄的海岸，列车驶离之后，能直接看见日本海的浪花和远处的米山大桥。这里常被列为日本最靠近大海的车站之一，夏季夕照与冬季白浪呈现两种完全不同的风景。',
    bestTime: '6月至8月日落前一小时，适合看海面反光和列车剪影。冬季选风浪较弱、列车正常运行的明亮午后。',
    access: 'JR信越本线柏崎站乘直江津方向普通列车约7–8分钟，单程参考210日元。先确认回柏崎或继续前往直江津的停靠时间。',
    openingHours: '无人站依JR东日本信越本线当日实际班次开放使用。海侧月台为铁路乘车设施，站外道路可在白天停留。',
    closedDays: '无固定休站日。冬季高浪、强风、塌方风险及线路点检可能导致信越本线沿海区间停驶。',
    tips: '站外观景免费，乘车须购票。海岸和轨道距离很近，高潮与涌浪时切勿越过围栏。冬季风携带盐雾，准备防风手套与镜头布。只走指定站内通道，在安全线以内候车。',
    planB: '海风过强时改乘列车沿海看景。柏崎方向交通正常时可返回柏崎站，在市区等候天气转好。',
    stampDesignId: 'gifu-sweets',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=37.346186,138.486056',
    recommendedDurationMin: 50,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [富山县雨晴海岸资料](https://www.info-toyama.com/attractions/21011)
  // [海上雪山观景季节](https://www.info-toyama.com/stories/amaharashi)
  // [道之驿雨晴开放时间](https://michinoeki-amaharashi.jp/contact/)
  // [展望设施位置](https://zekkei.info/detail/michinoeki_amaharashi/)
  {
    id: 'poi-ocean-toyama-amaharashi',
    nameZh: '富山雨晴海岸 · 女岩与海上立山连峰',
    nameJa: '雨晴海岸・女岩・道の駅 雨晴',
    region: 'chubu',
    prefecture: '富山县',
    city: '高冈市',
    lat: 36.814663,
    lng: 137.042036,
    category: 'nature',
    secondaryCategories: ['transit', 'pilgrimage'],
    works: [
      {
        workId: 'yorushika',
        titleZh: '夜鹿（Yorushika）',
        titleJa: 'ヨルシカ',
        tier: 2,
        tags: ['music', 'literature', 'scenic'],
      },
    ],
    animeScene: '夜鹿（ヨルシカ）代表作《ただ君に晴れ》MV 的第一圣地：一块长着松树的女岩浮在富山湾近岸，海边平交道与防波堤紧贴冰见线铁轨，空气通透时三千米级立山连峰仿佛从海面长出来。',
    bestTime: '11月至次年3月晴朗清晨至上午，看雪山、女岩和海面。日出前后适合剪影，上午山体细节更容易辨认，出发前查立山眺望预报。',
    access: 'JR冰见线雨晴站下车步行约5分钟，沿国道415号到道之驿雨晴。地图定位展望设施，过铁路必须使用正规平交道。',
    openingHours: '道之驿一楼信息区、厕所及二三楼展望平台通常24小时开放。商店和咖啡厅常规09:00–17:00，季节延长时最晚至19:00。',
    closedDays: '道之驿通常无固定定休。暴雪、强风及设备维护可影响平台使用，沿海铁路另有运行调整。',
    tips: '展望平台免费，无需预约。低潮更容易看清近岸岩石，高水位时女岩与倒影构图更简洁。冬季海岸风寒明显，准备防风外套与防滑鞋。不要进入轨道、湿滑礁石或有越浪风险的岸边。',
    planB: '立山被云遮住时，在道之驿看女岩和海边列车。继续乘冰见线去冰见渔港，或回高冈参观古城公园。',
    stampDesignId: 'gifu-sweets',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=36.814663,137.042036',
    recommendedDurationMin: 75,
    estimatedCostJpy: 0,
    seasonSuitability: 'winter',
  },

  // [天桥立观光协会回旋桥资料](https://www.amanohashidate.jp/spot/kaisenkyou/)
  // [京都府天桥立公园与沙洲资料](https://www.pref.kyoto.jp/tango/tango-doboku/documents/hashidatehikitugu.pdf#page=8)
  // [回旋桥位置](https://mapcarta.com/ja/N6409665598)
  {
    id: 'poi-ocean-kyoto-amanohashidate',
    nameZh: '丹后天桥立 · 日本三景松林沙洲与回旋桥',
    nameJa: '天橋立・廻旋橋・天橋立公園',
    region: 'kansai',
    prefecture: '京都府',
    city: '宫津市',
    lat: 35.55786,
    lng: 135.185226,
    category: 'nature',
    works: [],
    animeScene: '从红色的回旋桥进入松林，两边分别是宫津湾与阿苏海。站在沙洲上能听见海浪穿过松枝的声音，登上两岸山坡则能看见整条天桥立在水面蜿蜒。',
    bestTime: '09:00–11:30走沙洲，下午在天气晴朗时上观景台。夏季上午海面清亮，冬季偶遇松枝积雪。',
    access: '京都丹后铁道天桥立站下车，步行约5分钟经智恩寺旁到回旋桥。全程步行穿越约3.6公里沙洲需约50–70分钟，回程可选择观光船。',
    openingHours: '公园沙洲与回旋桥通常可自由通行。大型船通过时桥梁临时旋转，观光船通行常见09:55前后及11:00–15:00间的整点附近。',
    closedDays: '公园无固定休园日，台风、积雪、桥梁检修和船只通过时可能限制部分通行。两岸观景设施及船班另有日历。',
    tips: '沙洲与回旋桥免费，无需预约。低潮可观察浅滩，高水位时沿松林主路走，勿踏入狭窄浪线上。强风会影响观光船及缆车，预留步行折返时间。想拍俯瞰全景可另购天桥立View Land或伞松公园交通票。',
    planB: '风大或观光船停航时只走南端回旋桥与松林前段，回站前商店街休息，再参观智恩寺。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.55786,135.185226',
    recommendedDurationMin: 120,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // ─────────────── 关东 · 相模湾、东京湾口与太平洋 ───────────────

  // [镰仓市海滨公园资料](https://www.city.kamakura.kanagawa.jp/koen/p_kaihin.html)
  // [公园管理方开放说明](https://www.kamakura-park.com/go/beach_park/index.html)
  // [稻村崎位置](https://mapfan.com/spots/SC54H%2CJ%2C0Y)
  {
    id: 'poi-ocean-kamakura-inamuragasaki',
    nameZh: '镰仓稻村崎海滨公园 · 江之岛与富士山夕阳',
    nameJa: '鎌倉海浜公園 稲村ガ崎地区',
    region: 'kanto',
    prefecture: '神奈川县',
    city: '镰仓市',
    lat: 35.301913,
    lng: 139.525509,
    category: 'nature',
    works: [],
    animeScene: '从稻村崎向西看，七里滨的海岸线逐渐收进江之岛，天气透明时富士山出现在它的后面。太平洋的浪一道道推向岸边，晚霞把山和岛压成一幅深色剪影。',
    bestTime: '11月至次年2月空气清透的日落前60分钟，或清晨看有阳光的富士山雪顶。日落方位随季节变化。',
    access: '江之电稻村崎站出站向海边步行约5分钟，沿国道134号正规人行道和过街设施进入公园。',
    openingHours: '公园常时开放，推荐日出后至日落后不久使用开放的草坪和展望区域。',
    closedDays: '无固定休园日。海岸侵蚀、道路护壁工程、台风、高浪及海啸警报可能限制部分步道和海岸进入。',
    tips: '公园免费，无需预约。退潮时礁石纹理更明显，涨潮时从高处看浪线和江之岛。绝不绕过护栏进入海蚀地段。冬季海风很冷，带防风外层，拍摄后沿有照明的线路返回车站。',
    planB: '富士山被云遮住时看江之岛剪影、冲浪者和海面反光。强风大浪时乘江之电去长谷或镰仓市区。',
    stampDesignId: 'chichibu-bridge',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.301913,139.525509',
    recommendedDurationMin: 65,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [灯光会观音埼灯塔参观时间与坐标](https://www.tokokai.org/tourlight/tourlight05)
  // [2026年起灯塔午休规则](https://www.tokokai.org/info/10763/)
  // [横须贺官方交通资料](https://travel.cocoyoko.net/sightseeing/C06.html)
  {
    id: 'poi-ocean-yokosuka-kannonzaki-lighthouse',
    nameZh: '横须贺观音崎灯塔 · 浦贺水道与东京湾口',
    nameJa: '観音埼灯台・県立観音崎公園',
    region: 'kanto',
    prefecture: '神奈川县',
    city: '横须贺市',
    lat: 35.256111,
    lng: 139.745278,
    category: 'nature',
    works: [],
    animeScene: '从白色灯塔高处望出去，东京湾向太平洋打开，货轮和客船沿浦贺水道先后经过。天气好时对面的房总半岛清晰得像隔着一条河。',
    bestTime: '09:00–11:00登塔看船舶和海面反光，或13:00重新开放后入场。冬季午后适合拍受光的白色塔身。',
    access: '京急浦贺站乘京急巴士至「観音崎」，车程约20分钟，下车后沿公园指示步行约10分钟上坡至灯塔。',
    openingHours: '全年上午工作日09:00–12:00，周末及指定假期08:30–12:00。3–9月下午工作日13:00–16:30，周末及指定假期13:00–17:00。10月至次年2月下午13:00–16:00。各段结束前20分钟停止入场。',
    closedDays: '通常无固定周休，自2026年3月1日起每日12:00–13:00暂停参观。强风、雷雨、灯塔维护或海上业务需要时可临时关闭。',
    tips: '初中生以上参观捐款300日元，小学生及以下免费，普通散客现场办理。海面风大时收好帽子和手机，狭窄楼梯靠边礼让。低潮时可从正规岸上步道观察岩滩，高水位和涌浪时留在高处。',
    planB: '错过登塔时段时先逛观音崎公园开放步道或横须贺美术馆。塔顶因风封闭时在陆侧远看航道。',
    stampDesignId: 'chichibu-bridge',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.256111,139.745278',
    recommendedDurationMin: 90,
    estimatedCostJpy: 300,
    seasonSuitability: 'all',
  },

  // [铫子市观光协会屏风浦步道与安全要求](https://www.choshikanko.com/kankoDB/屏風ケ浦/)
  // [铫子地质公园地层资料](https://www.choshi-geopark.jp/geosite/22/index.html)
  // [铫子游艇码头海水浴场](https://www.choshikanko.com/kankoDB/銚子マリーナ海水浴場/)
  {
    id: 'poi-ocean-choshi-byobugaura',
    nameZh: '铫子屏风浦 · 太平洋地层断崖与海滨步道',
    nameJa: '屏風ケ浦・銚子マリーナ海水浴場側遊歩道',
    region: 'kanto',
    prefecture: '千叶县',
    city: '铫子市',
    lat: 35.707374,
    lng: 140.839826,
    category: 'nature',
    works: [],
    animeScene: '从铫子游艇码头海水浴场一侧沿海步行，数十米高的断崖像摊开的地质图册。不同颜色的地层向远处延伸，太平洋白浪沿崖脚反复展开。',
    bestTime: '天气稳定的午后至日落前，斜光更容易表现地层纹理。优先选择退潮且没有涌浪预报的时段。',
    access: 'JR铫子站前5号乘车处搭乘名洗、千叶科学大学方向巴士，约11分钟至「千葉科学大学・マリーナ前」，步行约3分钟到海水浴场侧步道。',
    openingHours: '公共观景步道无固定售票时段，建议仅在白天通行。海水浴场的游泳服务有独立季节与时间。',
    closedDays: '普通步道无固定周休。崩落风险、高潮、台风、高浪、海啸警报和维护工程可能导致局部或全部封闭。',
    tips: '普通散步免费，无需预约。地图定位海水浴场一侧的公共入口。断崖顶部存在私有土地和坠落危险，严禁擅自进入。低潮也不要走到崖脚下方，遇越浪立即折返。防风外套、闭口防滑鞋和镜头布很实用。',
    planB: '步道封闭时从允许进入的码头公园高处远看海岸线，或转去铫子地质展示设施。海岸警报期间直接离开低地。',
    stampDesignId: 'chichibu-bridge',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.707374,140.839826',
    recommendedDurationMin: 70,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [灯光会犬吠埼灯塔时间、费用与坐标](https://www.tokokai.org/tourlight/tourlight03)
  // [铫子市2027年元旦日出及交通限制](https://www.city.choshi.chiba.jp/kanko/page110005.html)
  // [铫子市观光协会](https://www.choshikanko.com/kankoDB/犬吠埼灯台/)
  {
    id: 'poi-ocean-choshi-inubosaki-lighthouse',
    nameZh: '犬吠埼灯塔 · 本州东岸太平洋日出',
    nameJa: '犬吠埼灯台・犬吠埼',
    region: 'kanto',
    prefecture: '千叶县',
    city: '铫子市',
    lat: 35.707778,
    lng: 140.868611,
    category: 'nature',
    works: [],
    animeScene: '天亮前的白色灯塔带着一点蓝色，海平线先亮起一条橙色细线，随后太阳从太平洋升起。元旦前后这里以排除高山和离岛后的日本最早日出景观闻名。',
    bestTime: '日出前30–45分钟抵达陆侧观景区域，2027年元旦预计约06:46日出。想登塔另等08:30开门。',
    access: 'JR铫子站换乘铫子电铁至犬吠站，步行约10分钟。也可由铫子站乘巴士至「犬吠」再步行约8分钟。清晨先核对首班车或住在犬吠埼附近。',
    openingHours: '灯塔3–9月08:30–17:00，黄金周及8月10–19日通常至17:30，10月至次年2月08:30–16:00。提前30分钟停止入塔。外围日出观景与登塔分别管理。',
    closedDays: '通常全年参观，不执行其他部分灯塔的午休制度。恶劣天气、海上业务或设施检修可暂停。2027年元旦02:00–09:00犬吠埼周边实施车辆管制。',
    tips: '灯塔初中生以上参观捐款300日元，小学生及以下免费。普通外围看日出免费。元旦提前确认特别交通和开放区域。高潮及涌浪时远离礁石和低处步道，海岬清晨风寒明显，备手套和防风衣。',
    planB: '灯塔暂停登临时在安全的公共高处看海，转去犬吠Terrace Terrace或乘铫子电铁逛外川。海啸警报期间立即按指示去高地。',
    stampDesignId: 'chichibu-bridge',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.707778,140.868611',
    recommendedDurationMin: 85,
    estimatedCostJpy: 300,
    seasonSuitability: 'all',
  },

  // ─────────────── 关西 · 濑户内海与纪伊半岛太平洋 ───────────────

  // [舞子海上步道官方票价与开放时间](https://hyogo-maikopark.jp/facility/f01/)
  // [2026至2027年末年初特别营业](https://hyogo-maikopark.jp/news_archive/舞子公園各施設の年末年始の営業について-3/)
  // [海上步道入口坐标](https://mapfan.com/spots/SCYQI%2CJ%2CT4)
  {
    id: 'poi-ocean-kobe-maiko-bridge',
    nameZh: '神户舞子公园 · 明石海峡大桥海上步道',
    nameJa: '兵庫県立舞子公園・舞子海上プロムナード',
    region: 'kansai',
    prefecture: '兵库县',
    city: '神户市',
    lat: 34.631017,
    lng: 135.033613,
    category: 'nature',
    secondaryCategories: ['transit'],
    works: [],
    animeScene: '从舞子公园走到大桥桥身下方，再乘电梯进入离海面约47米的回游步道。巨型钢梁一路指向淡路岛，透过玻璃地板可以看见明石海峡的潮水与过往船只。',
    bestTime: '上午看桥梁结构与蓝色海面，下午16:00前登上海上步道，冬季日落后回公园草坪看大桥灯光。',
    access: 'JR神户线舞子站或山阳电铁舞子公园站步行约5分钟，沿明石海峡大桥桥脚指示前往海上步道入口。',
    openingHours: '海上步道通常09:00–18:00，最后入馆17:30。2027年1月1日特别开放06:30–12:00，11:30停止入馆。外围公园另行管理。',
    closedDays: '4月至9月通常无休，10月至次年3月每月第2个周一休馆，逢节假日改次日。12月29–31日休馆，2027年1月2日、3日及12日另休。',
    tips: '海上步道成人工作日250日元，周末及节假日300日元，高中生及以下免费，普通个人现场购票。公园外围免费。潮流强弱随潮汐变化，隔着护栏或玻璃观察水纹即可。桥下阵风强，收好帽子和相机。',
    planB: '海上步道关闭时从公园陆侧看桥塔和淡路岛，或选择开放中的孙文纪念馆。遇高浪警报远离滨水低地。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.631017,135.033613',
    recommendedDurationMin: 85,
    estimatedCostJpy: 250,
    seasonSuitability: 'all',
  },

  // [南纪白滨观光协会千叠敷](https://www.nankishirahama.jp/spot/531/)
  // [白滨町千叠敷地质资料](https://www.town.shirahama.wakayama.jp/soshiki/kanko/koen/gyomu/midokoro/1454456648503.html)
  // [岩岸位置](https://mapfan.com/spots/SC54H%2CJ%2CR7)
  {
    id: 'poi-ocean-shirahama-senjojiki',
    nameZh: '南纪白滨千叠敷 · 太平洋白色层岩与落日',
    nameJa: '南紀白浜 千畳敷',
    region: 'kansai',
    prefecture: '和歌山县',
    city: '白滨町',
    lat: 33.670744,
    lng: 135.3304,
    category: 'nature',
    works: [],
    animeScene: '浅色砂岩像层层铺开的巨大榻榻米，一直向太平洋倾斜。海浪冲进岩层间隙，日落前岩面的凹凸和裂纹会被侧光照得格外清楚。',
    bestTime: '晴朗且风浪较弱的日落前60–90分钟，配合较低潮位看岩层纹理。夏季正午岩面反光强烈。',
    access: 'JR白滨站乘明光巴士至「千畳口」，再沿通往千叠敷的道路步行约5–10分钟。自驾可使用现场停车区。',
    openingHours: '露天岩岸通常自由参观，无常规售票时间。建议在自然光充足时进入开放区域，并在天黑前回到陆侧。',
    closedDays: '无固定休息日，台风、高浪、海啸预警、崩落风险或现场安全管制时停止进入危险区域。',
    tips: '普通参观免费，无需预约。提前查潮位和涌浪，低潮仍可能出现突然的大浪。只走干燥且允许通行的高处岩面，远离有湿痕、海藻和浪花的边缘。穿抓地力好的鞋，海风强时避免撑伞，勿在柔软砂岩上刻字。',
    planB: '风浪大时从停车场附近安全高处短暂看海，或直接改去白滨温泉和开放中的室内展馆。三段壁洞窟需另查当天海况。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=33.670744,135.3304',
    recommendedDurationMin: 60,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [南纪白滨三段壁官方景观介绍](https://www.nankishirahama.jp/spot/529/)
  // [三段壁洞窟参观费用](https://sandanbeki.com/cave/)
  // [高浪时洞窟开放规则](https://sandanbeki.com/faq/)
  // [断崖位置](https://mapcarta.com/N8742801341)
  {
    id: 'poi-ocean-shirahama-sandanbeki',
    nameZh: '白滨三段壁 · 太平洋海蚀断崖与地下洞窟',
    nameJa: '三段壁展望台・三段壁洞窟',
    region: 'kansai',
    prefecture: '和歌山县',
    city: '白滨町',
    lat: 33.66544,
    lng: 135.33522,
    category: 'nature',
    works: [],
    animeScene: '崖顶向海伸出一道陡峭岩壁，白色浪花在底部散开。开放时可以乘电梯进入地下海蚀洞窟，听海水在岩腔中来回撞击的声音。',
    bestTime: '上午09:00–11:00看断崖与海面，午后可接千叠敷日落。想看洞窟浪花时优先挑海况稳定的开放时段。',
    access: 'JR白滨站或白良滨乘明光巴士至「三段壁」，下车后步行至展望区域和洞窟入口。由千叠敷经正规道路步行约20分钟。',
    openingHours: '地面公共展望区域通常白天自由参观。三段壁洞窟08:00–17:00，最后入场16:50。',
    closedDays: '洞窟原则全年营业，12月中旬可能安排年度检查。台风、高浪时可关闭洞内临海展望区域，严重天气可能暂停营业。',
    tips: '崖顶普通观景免费，洞窟成人1500日元、小学生750日元，个人一般可现场购票。潮位升高时洞内浪声更大，必须服从工作人员的分区管理。崖顶侧风强，站在围栏内，勿进入防护设施外和未经开放的岩地。',
    planB: '洞窟海侧区域关闭时仅参观获准开放的展示区域。崖顶风浪危险时返回白良滨商业区或温泉旅馆。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=33.66544,135.33522',
    recommendedDurationMin: 75,
    estimatedCostJpy: 1500,
    seasonSuitability: 'all',
  },

  // ─────────────── 四国 · 伊予滩 ───────────────

  // [JR四国串站时刻表](https://www.jr-shikoku.co.jp/01_trainbus/jikoku/pdf/kushi.pdf#page=1)
  // [本村川桥梁与串站观景位置](https://niihama.mypl.net/article/shikoku-kanko_niihama-saijo/80272)
  // [伊予市国道378号夕阳海岸](https://iyokankou.jp/pickup/pickup-2008/)
  // [下滩至伊予长滨票价](https://www.jorudan.co.jp/norikae/route/下灘_伊予長浜.html?Ddd=14&Dym=202612)
  {
    id: 'poi-ocean-iyo-kushi-railway-bridge',
    nameZh: '伊予滩海滨国道与串铁桥 · 下滩之后的濑户内海',
    nameJa: 'JR串駅・本村川橋梁（串の鉄橋）・夕やけこやけライン',
    region: 'chugoku-shikoku',
    prefecture: '爱媛县',
    city: '伊予市',
    lat: 33.647108,
    lng: 132.562967,
    category: 'transit',
    secondaryCategories: ['nature'],
    works: [],
    animeScene: '离开下滩继续向西，列车经过串站后驶上本村川桥梁。车窗下方是贴着伊予滩延伸的国道378号，桥面与海面之间仿佛只剩一层空气，傍晚能看到整片濑户内海泛起金光。',
    bestTime: '晴朗午后至日落前，搭配实际列车时刻看海面反光。冬季夕阳较早，夏季可利用傍晚长时间的柔光。',
    access: 'JR予赞线爱ある伊予灘线下滩站至串站约3–4分钟，参考190日元。想从车窗体验串铁桥，应继续往喜多滩、伊予长滨方向乘车，下滩至伊予长滨约15–17分钟、330日元。',
    openingHours: '串站依JR四国当日班次使用，国道378号按道路通行情况开放。地图定位串站，桥梁位于车站西侧的铁路区间。',
    closedDays: '无固定休站日。台风、沿岸高浪、豪雨及铁路检修可能中断海线列车，国道也可能实施独立交通管制。',
    tips: '乘普通列车无需座位预约，观光列车伊予滩物语需另购相应车票和指定席。向伊予长滨方向乘车选右侧看海。高潮越浪时避开海堤，海风强时留在车内。严禁步行上铁路桥、闯入田地和私人果园，也不要在国道狭窄路肩停车。',
    planB: '串站返程间隔过长时直接坐到伊予长滨再换车。海线停运时留在伊予市或松山市，交通恢复后再走这段海岸。',
    stampDesignId: 'dogo-onsen',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=33.647108,132.562967',
    recommendedDurationMin: 60,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // ─────────────── 九州 · 长崎外海与港湾 ───────────────

  // [长崎市伊王岛灯塔纪念馆官方资料](https://www.city.nagasaki.lg.jp/page/1360.html)
  // [长崎市官方作品巡礼路线](https://www.at-nagasaki.jp/course/iroduku)
  // [伊王岛灯塔坐标](https://www.navitime.co.jp/poi?spot=02301-t9940)
  {
    id: 'poi-ocean-nagasaki-iojima-lighthouse',
    nameZh: '长崎伊王岛灯塔公园 · 东海岛屿与白色灯塔',
    nameJa: '伊王島灯台・伊王島灯台公園・灯台記念館',
    region: 'kyushu',
    prefecture: '长崎县',
    city: '长崎市',
    lat: 32.714484,
    lng: 129.760822,
    category: 'nature',
    secondaryCategories: ['pilgrimage'],
    works: [
      {
        workId: 'iroduku',
        titleZh: '来自多彩世界的明天',
        titleJa: '色づく世界の明日から',
        tier: 3,
        tags: ['scenic', 'romance'],
      },
    ],
    animeScene: '《来自多彩世界的明天》中唯翔奔跑的画面里，白色伊王岛灯塔立在身后。沿岛北端的坡道上行，长崎港入口和外海岛屿逐渐展开，夏日草色与蓝色海面特别接近作品的明亮色调。',
    bestTime: '上午09:00–11:30看白色塔身与港口航船，晴朗午后至日落前看外海逆光。计划参观纪念馆时在16:30前抵达。',
    access: '长崎港大波止码头乘野母商船高速船约19分钟至伊王岛港，在伊王岛Terminal换乘社区巴士约5分钟至「伊王島灯台」，再步行约3分钟。也可经伊王岛大桥从陆路抵达。',
    openingHours: '公共灯塔公园建议白天参观，伊王岛灯塔纪念馆09:00–17:00。现役灯塔内部平日不作常规登临开放。',
    closedDays: '纪念馆每周一休馆，周一逢节假日则顺延至其后的第一个非节假日，另休12月31日和1月1日。公园及交通可能因台风和强风受限。',
    tips: '公园和纪念馆普通参观均免费，无需预约，船票和社区巴士另计。先查返航与接驳时间。潮位改变近岸礁石露出程度，在高处看海即可。岛北端迎风，带轻便防风衣，严禁翻越灯塔管理围栏。',
    planB: '灯塔公园风过大时参观开放中的旧灯塔职员住宅纪念馆，再回伊王岛港。船班取消时先确认陆路巴士和大桥通行情况。',
    stampDesignId: 'nagasaki-tram',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=32.714484,129.760822',
    recommendedDurationMin: 70,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [长崎市女神大桥官方参观说明](https://www.at-nagasaki.jp/spot/60756)
  // [女神大桥道路公园交通](https://www.at-nagasaki.jp/barrierfree/64073)
  // [长崎市官方作品巡礼路线](https://www.at-nagasaki.jp/course/iroduku)
  // [女神大桥位置](https://www.navitime.co.jp/poi?spot=02301-13600206)
  {
    id: 'poi-ocean-nagasaki-megami-bridge',
    nameZh: '长崎女神大桥 · 海湾步道、邮轮与港口暮色',
    nameJa: '女神大橋（ヴィーナスウィング）・女神大橋道路公園',
    region: 'kyushu',
    prefecture: '长崎县',
    city: '长崎市',
    lat: 32.721479,
    lng: 129.849149,
    category: 'nature',
    secondaryCategories: ['pilgrimage', 'night-view'],
    specialThemes: ['night-view'],
    works: [
      {
        workId: 'iroduku',
        titleZh: '来自多彩世界的明天',
        titleJa: '色づく世界の明日から',
        tier: 3,
        tags: ['scenic', 'romance'],
      },
    ],
    animeScene: '《来自多彩世界的明天》中的角色曾来到女神大桥。面向港内可以看到稻佐山、坡地住宅和进出长崎港的大船，面向外海则是伊王岛方向散落的岛屿。黄昏时两侧天空和海水会呈现不同颜色。',
    bestTime: '日落前约50分钟从户町侧抵达，先看外海与斜阳，再在天色转蓝时看港口亮灯。风力小的晴天最舒适。',
    access: '长崎巴士「女神」站下车步行约10分钟至道路公园，或从户町侧公共停车区经正规步道上桥。全桥单程约1.3公里，地图定位桥面观景区。',
    openingHours: '步道通常随道路开放通行，无固定观景售票时段。建议白天至傍晚使用，夜间提前确认照明、公交及天气情况。',
    closedDays: '无固定休息日。强风、台风、浓雾、结冰、事故及桥梁检修期间可实施步道或整桥通行限制。',
    tips: '步行过桥免费，无需预约，机动车走收费道路。桥上不能横穿车道，出发前选好港内或外海一侧。潮汐影响桥下水流和船舶景观，始终留在步行通道。桥面离海约65米，横风很强，收好帽子、手机和相机，禁止在机动车道停车拍照。',
    planB: '风大时不走桥面，改在允许开放的道路公园陆侧看斜拉桥。若遇整桥管制，返回水边森林公园周边或在市区室内观景设施看长崎港。',
    stampDesignId: 'nagasaki-tram',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=32.721479,129.849149',
    recommendedDurationMin: 75,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
    nightViewMeta: {
      isJapanTop3: false,
      elevationMeters: 65,
      ropewayOrAccess: '从户町侧道路公园步行进入女神大桥专用人行道，选择面向长崎港的一侧欣赏港湾灯火。',
      bestSeasonNote: '秋冬晴朗傍晚空气通透，港内灯光与稻佐山轮廓清晰。夏季可在较长的蓝调时段观察大型船舶进出。',
      windWarning: '桥面横风明显强于岸边，冬季额外注意风寒。风速上升、雷雨接近或管理方发出限制时立即从原侧步道返回陆地。',
    },
  },
];
