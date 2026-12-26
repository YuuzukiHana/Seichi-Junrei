import type { Spot } from '../../types/travel';

/**
 * 二次元纪念馆、动画小镇、港口观景塔与海岬灯塔。
 *
 * 资料核验日期为 2026-12-26，时间均采用日本当地时间。
 * 经纬度采用 WGS84，组合景点定位在条目说明的主要参观地点或公共入口。
 * estimatedCostJpy 采用成人普通参观费用，不含交通、餐饮及自选体验。
 * recommendedDurationMin 包含主要景点之间的现场移动，不含跨城市交通。
 * 作品关联采用统一作品目录，仅在存在明确关联时填写。
 * 灯塔内部参观时间、户外步道开放时间及交通运营时间分别记录。
 */
export const MUSEUMS_AND_LIGHTHOUSES_POIS: Spot[] = [
  // 01 · 京都国际漫画博物馆
  // [馆方日历](https://kyotomm.jp/calendar/) [馆藏与校舍](https://kyotomm.jp/faq/)
  // [交通](https://kyotomm.jp/access/) [票务](https://www.e-tix.jp/kyotomm/)
  // [坐标](https://en.wikipedia.org/wiki/Kyoto_International_Manga_Museum)
  {
    id: 'poi-ml-kyoto-manga-museum',
    nameZh: '京都国际漫画博物馆',
    nameJa: '京都国際マンガミュージアム',
    region: 'kansai',
    prefecture: '京都府',
    city: '京都市',
    lat: 35.011649,
    lng: 135.759243,
    category: 'pilgrimage',
    works: [],
    animeScene:
      '创办于1869年的龙池小学旧址，保留昭和初期校舍、走廊和操场。约30万件漫画资料中，约5万册单行本陈列在总长约200米的漫画之墙上。沿着楼梯逐层寻找熟悉的作者，能直观看到日本漫画从杂志连载走向单行本的历史。',
    bestTime:
      '工作日10:00开馆后入场，先逛常设展，再留一至两小时阅读。梅雨季、盛夏午后和冬季雨雪天尤其适合。',
    access:
      '京都市营地下铁乌丸线或东西线至乌丸御池站，2号出口上楼后折返，在乌丸御池路口左转，沿乌丸通向北步行约2分钟。',
    openingHours:
      '10:00–17:00，16:30停止入馆。可购买官方指定日期电子票，也可在馆内售票机购买当日票。纸芝居和创作体验另有场次。',
    closedDays:
      '通常周三休馆，遇法定节假日原则上顺延。2026年12月26日至2027年1月6日、2027年1月25日至29日、6月28日至7月2日休馆。2027年4月28日、5月5日、7月28日及8月4日、11日、18日周三特别开放。',
    tips:
      '漫画之墙可以自由取阅，馆藏研究资料另有调阅手续。2027年1月7日至3月31日部分资料暂停出纳与阅览。保留首次入馆时取得的纸票，方便当日再次入馆。阅读区按现场规定拍摄。',
    planB:
      '京都户外巡礼遇雨时直接转入馆内。若碰上休馆日，可沿地下铁东西线前往京都市役所前站，逛寺町商店街和新京极有顶棚的街区。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.011649%2C135.759243',
    recommendedDurationMin: 150,
    estimatedCostJpy: 1200,
    seasonSuitability: 'all',
  },

  // 02 · 任天堂博物馆
  // [参观与抽选流程](https://museum.nintendo.com/visit-flow/index.html)
  // [开放时间及票价](https://museum.nintendo.com/guide/index.html)
  // [官方票务日历](https://museum-tickets.nintendo.com/calendar)
  // [交通](https://museum.nintendo.com/access/index.html) [坐标](https://en.wikipedia.org/wiki/Nintendo_Museum)
  {
    id: 'poi-ml-uji-nintendo-museum',
    nameZh: '任天堂博物馆 · 宇治小仓',
    nameJa: 'ニンテンドーミュージアム',
    region: 'kansai',
    prefecture: '京都府',
    city: '宇治市',
    lat: 34.892904,
    lng: 135.784188,
    category: 'pilgrimage',
    works: [],
    animeScene:
      '任天堂宇治小仓工厂旧址改建的游戏文化博物馆。从花札、玩具到历代游戏主机和掌机，展柜按产品世代展开，还可以用巨型控制器重新体验熟悉的游戏。与宇治川沿岸的《吹响！上低音号》巡礼适合同日安排。',
    bestTime:
      '优先申请10:00–11:00的入馆时段，上午参观，午后转往宇治川。若抽到下午票，可先走宇治桥和县神社一带。',
    access:
      '近铁京都线小仓站东口步行5分钟，或JR奈良线JR小仓站北出口步行8分钟。也可从JR宇治站南出口乘64系统宇治小仓线约6分钟。馆方要求使用公共交通，禁止乘出租车、自驾、摩托车或自行车到馆。',
    openingHours:
      '10:00–20:00，按票面指定时段入馆。商店、餐饮及体验区限持入馆票的游客使用，花札制作等工作坊需要入馆后另行预约并付费。',
    closedDays:
      '每周二休馆，周二遇法定节假日开放并于次日周三补休。12月30日至1月3日休馆，另有恶劣天气及设施维护临时休馆。',
    tips:
      '须使用Nintendo Account在参观月份前三个月的自然月内申请抽选，2027年3月场次于2026年12月31日23:59截止申请。次月1日公布结果，普通中选者于当月7日23:59前完成信用卡付款，递补中选者于14日前付款。余票按先到先得方式发售。参观前一天14:00起领取二维码，所有同行者按证件姓名登记并携带有效身份证件，海外游客建议携带护照原件。',
    planB:
      '未中选可继续查看官方票务页的取消余票。没有入馆票时直接转往JR宇治站，安排茶づな、宇治川、平等院表参道和京阪宇治站周边巡礼。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.892904%2C135.784188',
    recommendedDurationMin: 210,
    estimatedCostJpy: 3300,
    seasonSuitability: 'all',
  },

  // 03 · 宝冢市立手冢治虫纪念馆
  // [长期休馆及调价公告](https://www.city.takarazuka.hyogo.jp/tezuka/4000018/4000466.html)
  // [开馆与票价](https://www.city.takarazuka.hyogo.jp/tezuka/4000018/4000015.html)
  // [交通](https://www.city.takarazuka.hyogo.jp/tezuka/4000018/4000038.html)
  // [坐标](https://mapcarta.com/es/W367240680)
  {
    id: 'poi-ml-takarazuka-tezuka-museum',
    nameZh: '宝冢市立手冢治虫纪念馆',
    nameJa: '宝塚市立手塚治虫記念館',
    region: 'kansai',
    prefecture: '兵库县',
    city: '宝冢市',
    lat: 34.80713,
    lng: 135.34834,
    category: 'pilgrimage',
    works: [],
    animeScene:
      '手冢治虫少年时代生活过的宝冢，纪念馆入口的火之鸟、馆内漫画原稿与动画制作资料，把《铁臂阿童木》《森林大帝》和《火之鸟》串成一条创作年表。馆外的武库川与花之道适合继续散步。',
    bestTime:
      '2027年3月5日重新开放后安排上午参观，春季可接花之道樱花，秋季适合沿武库川散步。',
    access:
      '阪急今津线宝冢南口站出站后向北步行，穿过宝冢大桥约7分钟抵达。JR福知山线或阪急宝冢线宝冢站出发，沿花之道步行约10分钟。',
    openingHours:
      '正常开放时为09:30–17:00，16:30停止入馆。个人可现场购票。2027年3月恢复开放后成人票900日元。',
    closedDays:
      '2026年12月1日至2027年3月4日因电梯更新及馆内整修全馆关闭，2027年3月5日恢复开放。平常周一休馆，遇节假日及春假、暑假指定期间开放，12月29日至31日休馆。',
    tips:
      '重新开放后的门票已由700日元调至900日元。入馆后先查看动画放映及制作工房的当日安排，再参观常设展和企划展。馆外火之鸟雕像与河岸步道可分别取景。',
    planB:
      '施工期间前往附近宝冢市立文化艺术中心，馆方在长休期间安排部分手冢商品于该处销售。也可走花之道、宝冢大桥与武库川两岸。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.80713%2C135.34834',
    recommendedDurationMin: 120,
    estimatedCostJpy: 900,
    seasonSuitability: 'all',
  },

  // 04 · 北荣町柯南小镇，地图定位JR由良站
  // [旧馆参观说明](https://www.gamf.jp/42.html) [新馆开馆公告](https://www.e-hokuei.net/soshiki/9/9904.html)
  // [新馆地址及票价](https://prtimes.com/main/html/rd/p/000000003.000190783.html)
  // [柯南通](https://www.e-hokuei.net/site/kankou-event/1712.html)
  // [新旧馆步行路线](https://www.tottori-guide.jp/tourism/tour/view/1052) [坐标](https://mapcarta.com/ja/27469216)
  {
    id: 'poi-ml-tottori-conan-hokuei',
    nameZh: '北荣町柯南小镇 · 青山刚昌故乡馆与柯南大桥',
    nameJa: 'コナン駅・コナン通り・コナン大橋・青山剛昌ふるさと館',
    region: 'chugoku-shikoku',
    prefecture: '鸟取县',
    city: '北荣町',
    lat: 35.49024,
    lng: 133.7545,
    category: 'pilgrimage',
    works: [],
    animeScene:
      '《名侦探柯南》作者青山刚昌的故乡。由良站挂着柯南站的别称，沿街分布人物铜像、彩绘井盖、漫画石碑与角色路灯。柯南大桥的桥柱、灯具和栏杆也藏着人物造型，米花商店街可以继续逛主题店。',
    bestTime:
      '上午抵达由良站，沿柯南通向北慢走。晴天先拍桥上铜像，雨天优先进入已预约的故乡馆。2027年春季须按新馆开放日期安排。',
    access:
      'JR山阴本线由良站出站即为步行起点，普通列车班次有限。从车站沿柯南通步行约8–10分钟可到米花商店街和新馆区域，旧馆位于约1.4公里外，直走约20分钟。沿途逐个拍摄建议预留45–60分钟。',
    openingHours:
      '街道与桥梁全天可通行。旧馆通常09:30–17:30，17:00停止入馆，2027年1月2日提前至16:30闭馆、16:00停止入馆。新馆公布的营业时间为09:30–17:30。',
    closedDays:
      '旧馆营业至2027年1月11日，1月12日至3月27日为搬迁闭馆期。新馆定于2027年3月28日开放，后续维护日按新馆票务日历执行。沿街商店各自安排休息日。',
    tips:
      '地图定位由良站，搬迁前后均可从这里出发。新馆地址为北荣町由良宿1300，2027年3月1日起发售预售票，开馆初期实行完全预约制，不出售当日票。新馆成人普通期1400日元，繁忙期另计，旧馆成人700日元。抵达车站时先保存返程列车时刻。',
    planB:
      '搬迁期间仍可拍摄由良站、柯南大桥和漫画街景。旧馆的柯南探侦社商店另于2027年1月14日至2月28日营业。遇强风雪时缩短户外路段，优先返回车站或转往仓吉。',
    stampDesignId: 'dogo-onsen',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.49024%2C133.7545',
    recommendedDurationMin: 210,
    estimatedCostJpy: 1400,
    seasonSuitability: 'all',
  },

  // 05 · 境港妖怪街
  // [水木茂之路](https://mizuki.sakaiminato.net/road/) [纪念馆](https://mizuki.sakaiminato.net/information/)
  // [JR境线往境港](https://timetable.jr-odekake.net/line-timetable/2412)
  // [JR境线返米子](https://timetable.jr-odekake.net/line-timetable/2413) [坐标](https://mapcarta.com/W415677361)
  {
    id: 'poi-ml-sakaiminato-mizuki-road',
    nameZh: '境港水木茂之路与水木茂纪念馆',
    nameJa: '水木しげるロード・水木しげる記念館',
    region: 'chugoku-shikoku',
    prefecture: '鸟取县',
    city: '境港市',
    lat: 35.54641,
    lng: 133.23127,
    category: 'pilgrimage',
    secondaryCategories: ['night-view', 'transit'],
    works: [],
    animeScene:
      '从境港站延伸至纪念馆的约800米街道上，178座妖怪铜像迎接旅客。鬼太郎、猫娘、鼠男和目玉老爹散落在商店门前，入夜后脚下又会出现移动的妖怪光影。纪念馆以水木茂的人生经历、漫画和民俗研究为主线。',
    bestTime:
      '14:00左右抵达，先参观纪念馆，再从街道东端向车站慢慢折返。冬季日落早，下午就能兼顾馆内展览和夜间投影。',
    access:
      'JR米子站换乘境线前往境港，车程约45–50分钟。境港站出站即进入妖怪街，直达纪念馆步行约10–15分钟。境线有多种鬼太郎主题涂装列车，具体车辆按当日调度。',
    openingHours:
      '纪念馆09:30–17:00，16:30停止入馆，一楼可购买当日票。户外铜像街全天可走，常规妖怪灯光与投影从日落持续至22:00。',
    closedDays:
      '纪念馆原则上全年无休，设备检查及特殊天气可能临时调整。沿街餐馆、纪念品店和体验设施各有营业日。',
    tips:
      '地图定位纪念馆。去程先记录喜欢的妖怪，返程再找夜间投影。JR境线夜间班距较长，按现行时刻表可选择境港19:48、20:50或21:52发往米子的列车，乘车日前复核运行日。',
    planB:
      '雨雪时把时间留给纪念馆和本町有顶棚的商业街。若境线因大雪或强风调整运行，优先乘仍正常运营的班次返回米子。',
    stampDesignId: 'dogo-onsen',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.54641%2C133.23127',
    recommendedDurationMin: 180,
    estimatedCostJpy: 1000,
    seasonSuitability: 'all',
  },

  // 06 · 川崎市藤子·F·不二雄博物馆
  // [馆方参观说明](https://fujiko-museum.com/access.html) [预约规则](https://www.e-tix.jp/fujiko-museum/)
  // [接驳巴士](https://www.city.kawasaki.jp/820/page/0000039191.html)
  // [跨年停运公告](https://www.city.kawasaki.jp/820/page/0000191258.html) [坐标](https://mapcarta.com/W1551428983)
  {
    id: 'poi-ml-kawasaki-fujiko-museum',
    nameZh: '川崎市藤子·F·不二雄博物馆',
    nameJa: '川崎市 藤子・F・不二雄ミュージアム',
    region: 'kanto',
    prefecture: '神奈川县',
    city: '川崎市',
    lat: 35.60977,
    lng: 139.57343,
    category: 'pilgrimage',
    works: [],
    animeScene:
      '漫画原稿、作家工作室陈列、馆内限定短片和屋顶草地上的任意门，把《哆啦A梦》《小超人帕门》等作品中的日常搬到眼前。搭乘绘有角色的市营巴士，参观体验从登户站就开始了。',
    bestTime:
      '提前锁定10:00或11:00入馆，先观看原稿与短片，再根据咖啡厅等位情况安排午餐。傍晚入馆可用时间较短。',
    access:
      '小田急线或JR南武线至登户站，从生田绿地口搭川崎市营博物馆直达巴士，约9分钟，通常每10–15分钟一班，成人单程220日元。也可从JR宿河原站步行约15分钟。',
    openingHours:
      '10:00–18:00，完全日期及时段预约制。10:00至16:00每整点安排一个入馆时段，共七个，须在指定时间后60分钟内入场。入馆后可参观至闭馆。',
    closedDays:
      '通常周二及年末年初休馆，暑假、节假日可能特别开放，另有临时维护日。2026年12月29日至2027年1月3日登户直达巴士停运，1月4日恢复运行。',
    tips:
      '官方e-tix每月5日10:00发售当月16日至月底的票，每月20日10:00发售次月1日至15日的票，均为日本时间。线上按余量购买，馆门口不售票。当日尚有余票时可在指定时段开始后45分钟内购买。已付款的普通门票可在参观日3天前按规定取消。原稿区遵守禁拍标识。',
    planB:
      '没有预约票时可改逛登户站的角色装饰，或到生田绿地内的日本民家园及川崎市冈本太郎美术馆，分别确认其开放日。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.60977%2C139.57343',
    recommendedDurationMin: 180,
    estimatedCostJpy: 1000,
    seasonSuitability: 'all',
  },

  // 07 · 杉并动画博物馆
  // [开放与交通](https://sam.or.jp/access) [体验及费用](https://sam.or.jp/faq)
  // [跨年公告](https://sam.or.jp/news/20261222) [坐标](https://en.wikipedia.org/wiki/Suginami_Animation_Museum)
  {
    id: 'poi-ml-tokyo-suginami-anime',
    nameZh: '东京工艺大学杉并动画博物馆',
    nameJa: '東京工芸大学 杉並アニメーションミュージアム',
    region: 'kanto',
    prefecture: '东京都',
    city: '杉并区',
    lat: 35.710444,
    lng: 139.60778,
    category: 'pilgrimage',
    works: [],
    animeScene:
      '从日本动画编年史、原画与摄影设备，一路看到动画制作现场的工作台。可以尝试把自己画出的连续动作拍成短动画，也能从配音、分镜和放映中理解一部动画如何完成。',
    bestTime:
      '工作日10:00–13:00较适合安静参观。周末想体验制作活动，可先查询当天的工作坊和动画剧场场次。',
    access:
      'JR中央线、总武线或东京Metro丸之内线到荻洼站，从北口0号或1号乘车处搭关东巴士约5分钟，荻洼警察署前下车步行2分钟。也可从荻洼站步行约20分钟，或从西荻洼站北口乘车约7分钟。',
    openingHours:
      '10:00–18:00，17:30停止入馆。常设展及剧场免费，个人普通参观无需预约，部分工作坊按场次受付并可能收取材料费。',
    closedDays:
      '每周一休馆，遇法定节假日开放并于下一工作日补休。官方公布2026年12月28日至2027年1月4日跨年休馆，另有换展闭馆日。年初恢复营业日期以开馆日历为准。',
    tips:
      '馆舍位于杉并会馆内，先到三楼接待处。想体验动画制作时应在到馆后尽早确认名额。官网跨年通知中的恢复营业日期与星期存在不一致，2027年1月5日至6日出行前宜向馆方确认。',
    planB:
      '若临时换展或体验满员，可乘中央线转往中野百老汇，继续寻找动画原画、设定资料和旧漫画。天晴时也可逛西荻洼旧书店。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.710444%2C139.60778',
    recommendedDurationMin: 120,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // 08 · 中野百老汇
  // [Mandarake中野店](https://www.mandarake.co.jp/dir/nkn/)
  // [动画馆](https://www.mandarake.co.jp/shop/nkn/anime-kan.html)
  // [赛璐珞画专门店](https://nakano-broadway.com/2023/10/saco/)
  // [坐标](https://en.japantravel.com/places/tokyo/nakano-broadway/482)
  {
    id: 'poi-ml-tokyo-nakano-broadway',
    nameZh: '东京中野百老汇 · 中古动画收藏街',
    nameJa: '中野ブロードウェイ',
    region: 'kanto',
    prefecture: '东京都',
    city: '中野区',
    lat: 35.7093994,
    lng: 139.6656971,
    category: 'pilgrimage',
    works: [],
    animeScene:
      '传统商业楼里密布中古漫画、赛璐珞画、动画台本、绝版设定集、黑胶唱片和模型店。四楼Mandarake动画馆与收藏专门店适合寻找手绘动画时代留下的实物，老杂志和电影海报也能补齐一部作品的发行历史。',
    bestTime:
      '12:00–17:00，先逛营业时间较短的四楼专门店，再逐层向下。上午可先去杉并动画博物馆，午后接中野。',
    access:
      'JR中央线、总武线或东京Metro东西线至中野站，从北口进入中野Sun Mall有顶棚商店街，直走约5分钟到百老汇入口。',
    openingHours:
      'Mandarake中野店通常12:00–20:00。四楼セルコレ平日12:00–17:00、周末12:00–18:00。各楼层商铺独立营业，公共通道开放时间不能代替店铺营业时间。',
    closedDays:
      'Mandarake中野店原则上全年营业，セルコレ通常周三休息。其余独立店铺、餐饮店及年末年初安排分别确认。',
    tips:
      '先看四楼动画馆的赛璐珞画、摄影用素材和台本，再到老书与玩具区。购买原画时检查褪色、醋酸味、粘连和背景纸状态，询问是否包含原配背景。橱窗、商品及顾客拍摄先取得店方同意。',
    planB:
      '专门店休息时可改逛同楼的中古漫画、模型和黑胶店，或沿Sun Mall寻找咖啡店。整段交通适合雨天，贵重纸制品可用硬质文件夹保护。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.7093994%2C139.6656971',
    recommendedDurationMin: 180,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // 09 · 大洗矶前神社与动画商店街
  // [神社开门及交通](https://www.oarai-isosakijinja.net/annnai/)
  // [神矶禁足规定](https://www.oarai-isosakijinja.net/keidai/kamiiso/)
  // [公交调整](https://www.oarai-info.jp/news/postid_11193/) [元旦专车](https://www.ibako.co.jp/contents/newsrelease/2026/12/32814.html)
  // [动画街区](https://www.oarai-info.jp/essay/postid_4868/) [坐标](https://mapcarta.com/W416524886)
  {
    id: 'poi-ml-oarai-isosaki-shrine',
    nameZh: '大洗矶前神社 · 神矶鸟居与动画商店街',
    nameJa: '大洗磯前神社・神磯の鳥居・曲がり松商店街',
    region: 'kanto',
    prefecture: '茨城县',
    city: '大洗町',
    lat: 36.31574,
    lng: 140.58773,
    category: 'pilgrimage',
    secondaryCategories: ['nature'],
    works: [],
    animeScene:
      '《少女与战车》的海滨小镇。沿永町、曲松商店街寻找角色立牌和店铺陈列，再到矶前神社石阶尽头望向太平洋。神矶鸟居孤立于海边岩礁，东侧海面升起的晨光与浪花构成大洗最具辨识度的取景。',
    bestTime:
      '日出前30–45分钟抵达岸上观景区，上午参拜，10:00后再逛商店街。2027年1月1日当地预报日出约06:47。',
    access:
      'JR水户站换鹿岛临海铁道大洗鹿岛线至大洗站。2026年10月1日起，可乘茨城交通50路或町内うみまちライン相应班次至大洗磯前神社下，约15分钟。车站步行约3公里、40分钟。商店街可利用うみまちライン矶滨路线。',
    openingHours:
      '神社山门5–8月05:30–18:00，9月至次年4月06:00–17:00。海岸观景区与山门分别管理，商店一般在上午至傍晚营业。',
    closedDays:
      '神社通常无固定休息日，祭典和新年实行特别安排。各商店自行休息，海岸遇高浪、海啸警报及安全管制时停止靠近。',
    tips:
      '地图定位神社陆上境内。神矶岩礁为禁足地，即使退潮也禁止踏入，拍照留在护栏内。2027年元旦日出专车由大洗站05:45、06:20出发，分别接水户05:24、06:00发车的列车，日出专车为单向运营。普通日期追日出宜前夜住大洗，切勿在行车道架脚架。',
    planB:
      '高浪或东风过强时放弃海岸，参拜后转往大洗站周边的动画展示、商店街或室内水族馆。海啸警报期间立即向指定高地撤离。',
    stampDesignId: 'chichibu-bridge',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=36.31574%2C140.58773',
    recommendedDurationMin: 210,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // 10 · 沼津港与内浦湾，地图定位港八十三番地深海水族馆
  // [鱼市场](https://www.numaichi.co.jp/map.html) [休市日历](https://www.numaichi.co.jp/calendar.html)
  // [水族馆跨年公告](https://www.numazu-deepsea.com/news/9772-2/)
  // [淡岛船班](https://www.marinepark.jp/enjoy/information/) [淡岛交通](https://marinepark.jp/access/area_shizuoka/)
  // [动画路线](https://numazukanko.jp/course/50030) [坐标](https://mapcarta.com/W404943185)
  {
    id: 'poi-ml-numazu-port-uchiura',
    nameZh: '沼津港深海鱼市场 · 内浦湾与淡岛海岸',
    nameJa: '沼津港・沼津魚市場INO・内浦湾・淡島海岸',
    region: 'chubu',
    prefecture: '静冈县',
    city: '沼津市',
    lat: 35.08402,
    lng: 138.85818,
    category: 'pilgrimage',
    secondaryCategories: ['nature'],
    works: [],
    animeScene:
      '《Love Live! Sunshine!!》的主要舞台之一。沼津港的鱼市场、港八十三番地和深海水族馆适合从早市开始，随后沿骏河湾进入内浦。淡岛轮廓、渔船和海边巴士站构成小镇日常，晴天可向北远望富士山。',
    bestTime:
      '冬季晴朗早晨看富士山的机会较好。要看拍卖需清晨抵港，普通游客可08:00左右吃海鲜早餐，上午参观水族馆，中午前往内浦。',
    access:
      'JR沼津站南口乘巴士约10–15分钟至沼津港一带。转往淡岛时可回沼津站南口3号乘车处，搭东海巴士往江梨、木负或大濑崎方向约30分钟，在マリンパーク下车步行1分钟至售票处。登岛另乘园方接驳船。',
    openingHours:
      'INO见学通道05:00–17:00，开市日拍卖多在05:45–07:00。深海水族馆通常10:00–18:00，17:30停止入馆。淡岛海洋公园3–10月09:30–17:00、售票至15:30，11月至次年2月10:00–16:30、售票至15:00。',
    closedDays:
      '鱼市场按官方休市日历运行。深海水族馆2027年1月12日至15日维护休馆，2026年12月31日09:30–17:00，2027年1月1日11:00–18:00。淡岛海洋公园原则上全年营业，维护和风浪可能导致休园或停航。',
    tips:
      '淡岛夏季去程船运营至15:45、回程末船16:50，冬季去程至15:15、回程末船16:20。上岛前同时确认回船与回沼津站巴士，至少留出一班余量。市场作业区禁止游客进入，海岸取景不要占用私宅门口、码头或学校出入口。',
    planB:
      '海雾遮山或接驳船停航时留在沼津港，参观深海水族馆和港八十三番地，随后返回沼津站周边购物。遇沿岸高浪、台风或海啸警报时撤离海滨。',
    stampDesignId: 'gifu-sweets',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.08402%2C138.85818',
    recommendedDurationMin: 330,
    seasonSuitability: 'all',
  },

  // 11 · 石之森万画馆
  // [石卷市整修公告](https://www.city.ishinomaki.lg.jp/cont/10452000b/-kanko/-kankomap/d0010/1144.html)
  // [馆方时间](https://www.mangattan.jp/manga/open/) [票价](https://www.mangattan.jp/manga/ticket/)
  // [交通](https://www.mangattan.jp/manga/access/) [坐标](https://mapcarta.com/N1217256687)
  {
    id: 'poi-ml-ishinomaki-ishinomori',
    nameZh: '石卷石之森万画馆 · 漫画之路',
    nameJa: '石ノ森萬画館・石巻マンガロード',
    region: 'tohoku',
    prefecture: '宫城县',
    city: '石卷市',
    lat: 38.42958,
    lng: 141.31076,
    category: 'pilgrimage',
    works: [],
    animeScene:
      '旧北上川中濑岛上的银白色宇宙飞船造型建筑，收藏石之森章太郎的漫画与创作资料。由石卷站沿漫画之路前进，《假面骑士》和《人造人009》角色雕像一路相伴，河岸还能看到东日本大地震后的城市重建。',
    bestTime:
      '2027年1月9日起恢复部分开放，建议上午抵达石卷站，沿漫画之路散步入馆。希望使用三楼图书室和咖啡厅的游客宜安排在整修结束后。',
    access:
      '仙台出发可乘JR仙石东北线等列车至石卷站，出站后沿石卷漫画之路步行约1公里、12分钟，经桥梁进入中濑岛。也可乘仙台至石卷的高速巴士。',
    openingHours:
      '正常09:00–17:00，16:30停止入馆，常规12月31日缩短至15:00。2027年1月9日恢复一、二楼展区开放。成人常设展与企划展联票1300日元，换展期间仅常设展为900日元。',
    closedDays:
      '2026年10月19日至2027年1月8日全馆休馆，三楼预计关闭至2027年4月上旬。2027年1月9日至3月中旬增加周三休馆，2月23日开放。其余通常周二休馆，遇节假日顺延，学校长假及黄金周有特别开放安排。',
    tips:
      '2027年1月休馆日为12、13、19、20、26、27日，2月为2、3、9、10、16、17、24日，3月为2、3、9、10、16、23日。河岸风大，冬季桥面可能结冰。参观震灾相关地点时尊重当地居民与追悼空间。',
    planB:
      '整修期间沿石卷漫画之路看雕像，并前往河对岸的いしのまきMANGA lab.ヒトコマ。若遇强风、河川警报或地震后的海啸预警，离开河岸和中洲，按避难标识前往高处。',
    stampDesignId: 'aomori-ferry',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=38.42958%2C141.31076',
    recommendedDurationMin: 150,
    estimatedCostJpy: 1300,
    seasonSuitability: 'all',
  },

  // 12 · 高冈藤子画廊与万叶线
  // [画廊交通](https://fujiko-artgallery.jp/access.html) [跨年公告](https://fujiko-artgallery.jp/information.html)
  // [主题电车检修](https://manyosen.co.jp/season/2026/95185/) [雨晴海岸](https://www.takaoka.or.jp/viewpoint/detail_3129.html)
  // [高冈市公开坐标](https://www.city.takaoka.toyama.jp/material/files/group/4/162027_public_wireless_lan_20260401.pdf)
  {
    id: 'poi-ml-takaoka-doraemon-tram',
    nameZh: '高冈万叶线哆啦A梦电车与藤子·F·不二雄故乡画廊',
    nameJa: '万葉線ドラえもんトラム・高岡市 藤子・F・不二雄ふるさとギャラリー',
    region: 'chubu',
    prefecture: '富山县',
    city: '高冈市',
    lat: 36.75123,
    lng: 137.02652,
    category: 'pilgrimage',
    secondaryCategories: ['transit', 'nature'],
    works: [],
    animeScene:
      '藤子·F·不二雄出生的高冈，有蓝色哆啦A梦涂装路面电车、车站周边角色造型和收藏早期原稿的故乡画廊。从城市里的漫画世界转上冰见线，还能在雨晴海岸看到富山湾与立山连峰。',
    bestTime:
      '晴朗冬晨优先前往雨晴海岸看雪山，再返回画廊。其余季节可上午参观画廊，下午乘冰见线追逐海岸列车与夕照。',
    access:
      '高冈站乘万叶线至志貴野中学校前电停，下车步行约10分钟进入高冈市美术馆二楼。也可直接从高冈站搭JR冰见线至越中中川站，步行2分钟到馆。参观后从越中中川站继续乘冰见线至雨晴站，步行约5分钟到道之站雨晴。',
    openingHours:
      '故乡画廊09:30–17:00，16:30停止入馆，成人500日元。万叶线按各站时刻表运营，哆啦A梦涂装车辆仅承担指定班次。',
    closedDays:
      '画廊周一休馆，遇法定节假日开放并于下一工作日补休。2026年12月28日至2027年1月4日休馆。哆啦A梦电车因定期检修预计于2026年11月9日至2027年1月31日停运。',
    tips:
      '地图定位高冈市美术馆。检修结束后以万叶线公布的主题车辆运行表为准，普通车辆仍可承担接驳。万叶线与JR冰见线是不同线路。雨晴拍车应站在指定观景设施或人行区域，避开轨道、道口和浪高的海岸。',
    planB:
      '主题电车未运行时直接搭普通万叶线或JR到画廊。雪山被云遮住时可在道之站雨晴室内看海，冰见线遇强风雪停运则留在高冈老城和美术馆。',
    stampDesignId: 'gifu-sweets',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=36.75123%2C137.02652',
    recommendedDurationMin: 240,
    estimatedCostJpy: 500,
    seasonSuitability: 'all',
  },

  // 13 · 北九州市漫画博物馆
  // [参观说明](https://www.ktqmm.jp/about/outline) [楼层地图](https://www.ktqmm.jp/about/floormap)
  // [跨年安排](https://www.ktqmm.jp/manga_news/161781) [交通](https://www.ktqmm.jp/about/faq)
  // [坐标](https://mapcarta.com/W153941960)
  {
    id: 'poi-ml-kitakyushu-manga-museum',
    nameZh: '北九州市漫画博物馆 · 小仓Aruaru City',
    nameJa: '北九州市漫画ミュージアム',
    region: 'kyushu',
    prefecture: '福冈县',
    city: '北九州市',
    lat: 33.88755,
    lng: 130.88476,
    category: 'pilgrimage',
    works: [],
    animeScene:
      '小仓站北口的漫画文化据点。松本零士专题展从北九州的街景出发，延伸到《银河铁道999》的宇宙想象。常设展还原漫画制作流程，阅览区陈列约7万册漫画，楼下则是动画周边与收藏店。',
    bestTime:
      '11:00开馆后进入，或在九州巡礼的雨天、换乘新干线前安排两至三小时。周末企划展热门场次宜提前购票。',
    access:
      'JR小仓站新干线口即北口出站，经站前高架步行平台约2分钟到あるあるCity。漫画博物馆位于五楼和六楼，常设展主要在六楼。',
    openingHours:
      '11:00–19:00，18:30停止入馆。成人常设展480日元，企划展按各展览票价及预约方式执行。商业楼其他店铺有独立营业时间。',
    closedDays:
      '每周二休馆，遇节假日通常顺延，另有馆内整理日。2026年12月29日特别开放，12月31日至2027年1月3日休馆，1月4日恢复营业。',
    tips:
      '先确认五楼企划展是否需要单独票，再逛六楼常设展与阅览区。小仓站北口附近还有松本零士作品相关雕像。行李较多时可先用车站寄存柜，离馆后预留取件和进站时间。',
    planB:
      '馆休时仍可按各店营业时间逛Aruaru City，或沿站内通道转到车站商业设施用餐。雨停后可接小仓城和紫川河岸。',
    stampDesignId: 'nagasaki-tram',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=33.88755%2C130.88476',
    recommendedDurationMin: 150,
    estimatedCostJpy: 480,
    seasonSuitability: 'all',
  },

  // 14 · 竹原町并保存地区
  // [动画巡礼](https://www.takeharakankou.jp/beginner/tamayura-animation/)
  // [旧松阪家住宅](https://www.takeharakankou.jp/spot/7675/)
  // [文化设施跨年开放公告](https://www.takeharakankou.jp/news/26666/)
  // [本町通坐标](https://www.cinema-trip.com/locations/takehara-honmachi-dori/)
  {
    id: 'poi-ml-takehara-old-town',
    nameZh: '竹原町并保存地区 · 安艺小京都',
    nameJa: 'たけはら町並み保存地区',
    region: 'chugoku-shikoku',
    prefecture: '广岛县',
    city: '竹原市',
    lat: 34.34695,
    lng: 132.90985,
    category: 'pilgrimage',
    works: [],
    animeScene:
      '《玉响》的主要舞台。沿本町通缓步穿过木格窗、白灰墙和旧盐商住宅，地藏堂与街角石阶都是适合对照动画画面的地点。从高处回望瓦屋顶，能理解作品中用相机记录小城日常的心情。',
    bestTime:
      '08:30–10:00拍摄安静街景，10:00后参观历史建筑。傍晚斜阳落在木格窗上时适合拍摄细节，冬季注意较早的日落时间。',
    access:
      'JR吴线竹原站步行约14–15分钟进入保存地区。广岛站可乘高速巴士かぐや姫号约80分钟至新港桥，下车步行约7分钟到旧松阪家住宅。',
    openingHours:
      '公共街道可自由散步。旧松阪家住宅通常10:00–16:00，15:30停止入馆，成人300日元。其他历史住宅、寺院及咖啡店按各自时间开放。',
    closedDays:
      '旧松阪家住宅通常周三休馆，节假日开放。2026年12月27日开放，12月28日至31日休馆，2027年1月1日至4日开放，1月5日至7日与其他三处文化设施共同临时休馆。',
    tips:
      '地图定位保存地区本町通。这里仍有居民生活，拍摄限公共通道和允许参观的建筑，避开私人门庭及住宅内部。狭窄街道给车辆和居民让路，寺院内遵循参拜与摄影规定。',
    planB:
      '雨天优先进入开放的历史住宅、酒藏展示和道之站竹原。吴线受大雨影响时查看广岛方向高速巴士，并在傍晚前确认最后一班可用交通。',
    stampDesignId: 'dogo-onsen',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.34695%2C132.90985',
    recommendedDurationMin: 180,
    estimatedCostJpy: 300,
    seasonSuitability: 'all',
  },

  // 15 · 木幡与宇治公共巡礼路线，地图定位茶づな
  // [京都动画访客须知](https://www.kyotoanimation.co.jp/contact/)
  // [宇治市纪念设施说明](https://www.city.uji.kyoto.jp/soshiki/57/79518.html)
  // [茶づな](https://uji-chazuna.kyoto/hours/) [交通](https://uji-chazuna.kyoto/access/)
  // [官方巡回展](https://www.kyotoanimation.co.jp/event/kyoani-anime-exhibition/)
  // [坐标](https://mapcarta.com/ja/W923360751)
  {
    id: 'poi-ml-kyoto-uji-kyoanigoods-route',
    nameZh: '京都木幡与宇治 · 京阿尼纪念散步路线',
    nameJa: '木幡・宇治 お茶と宇治のまち歴史公園・志を繋ぐ碑',
    region: 'kansai',
    prefecture: '京都府',
    city: '宇治市',
    lat: 34.89659,
    lng: 135.80557,
    category: 'pilgrimage',
    works: [
      {
        workId: 'hibike-euphonium',
        titleZh: '吹响！上低音号',
        titleJa: '響け！ユーフォニアム',
        tier: 3,
        tags: ['kyoani', 'kyoto', 'music'],
      },
    ],
    animeScene:
      '乘京阪宇治线经过木幡，沿宇治川展开《吹响！上低音号》的公共街景巡礼。茶与宇治历史公园内的「志を繋ぐ碑」承载对京都动画工作人员的记忆、感谢与祝愿，适合在散步途中安静驻足。',
    bestTime:
      '工作日上午09:00–11:00先走公园与宇治桥，随后前往观光中心和平等院表参道。纪念日前后及人群集中时尽量错峰。',
    access:
      '京阪宇治线可经木幡站直达宇治站，出站步行约4分钟到茶づな。JR奈良线宇治站南出口步行约12分钟。地图定位开放的公园交流馆，纪念设施按公园导览步行前往。',
    openingHours:
      '茶づな交流馆09:00–17:00，馆内博物馆16:30停止入场。宇治市观光中心通常09:00–17:00。公园户外区域宜在日间安静参观，商业设施按各自公告营业。',
    closedDays:
      '茶づな原则上全年无休，点检及恶劣天气可能临时关闭。观光中心年末年初有调整。木幡的京アニ＆Doショップ！实体店已于2022年3月14日闭店。',
    tips:
      '仅在公开公园静默致意，不献花、不放置供物、不聚集拍摄。遵守京都动画的请求，不前往原第一工作室旧址及周边住宅区，不进入公司办公场所，不等候或拍摄员工。购买官方商品可使用京阿尼官方网店，或到宇治市观光中心、JR宇治站前观光案内所查看公开展销。京阿尼动画绘画巡展在宇治公布的档期包括2026年12月12日至27日、2027年1月9日至24日和2月6日至23日。',
    planB:
      '雨天在茶づな体验宇治茶文化，再去公开的观光中心和表参道商店。公园活动拥挤或纪念设施附近已有较多人时，沿河散步并把致意留在心里。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.89659%2C135.80557',
    recommendedDurationMin: 150,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // 16 · 新潟漫画双馆
  // [漫画之家](https://house.nmam.jp/guide/) [制作体验](https://house.nmam.jp/ippo/)
  // [漫画动画情报馆](https://museum.nmam.jp/guide/) [跨年日历](https://museum.nmam.jp/2026/12/23/2026_27kyukan/)
  // [漫画之家坐标](https://mapcarta.com/N4198186296) [情报馆坐标](https://mapcarta.com/ja/N4448575180)
  // [青海川海岸](https://niigata-kankou.or.jp/feature/sea_sunset/)
  {
    id: 'poi-ml-niigata-manga-house',
    nameZh: '新潟市漫画之家与万代城漫画动画情报馆',
    nameJa: '新潟市マンガの家・新潟市マンガ・アニメ情報館',
    region: 'chubu',
    prefecture: '新潟县',
    city: '新潟市',
    lat: 37.92061,
    lng: 139.04484,
    category: 'pilgrimage',
    works: [],
    animeScene:
      '古町的漫画之家收藏新潟出身或与当地有渊源的漫画家作品，设有约一万册阅读书架和漫画入门课程。跨过信浓川到万代城，漫画动画情报馆用互动展示和企划展呈现新潟丰富的漫画与动画文化。',
    bestTime:
      '工作日上午先逛万代城，午后参加漫画之家体验。若当日还想去青海川站看日本海，建议上午只选一馆，另留半天给铁路和海岸。',
    access:
      'JR新潟站乘B1万代桥线到古町，步行至古町通六番町的漫画之家。漫画动画情报馆位于万代城BP2一楼，搭同线在万代シテイ下车，或从新潟站万代口步行约15分钟。青海川站需要沿信越本线经长冈、柏崎方向另行乘车。',
    openingHours:
      '漫画之家11:00–19:00，免费入场。漫画动画情报馆平日11:00–19:00，周末及节假日10:00–19:00，18:30停止入馆，成人常设展200日元，企划展另计。',
    closedDays:
      '漫画之家周三休馆，节假日顺延至下一工作日，12月29日至1月3日休馆。情报馆通常1月1日及换展日休馆，2026年12月28日另行全馆关闭，12月31日17:00闭馆，2027年1月2日10:00恢复开放。',
    tips:
      '地图定位古町漫画之家。漫画基础课程マンガのいっぽ通常平日13:00–15:30、15:00截止受付，周末及节假日14:00–16:00、15:30截止受付。青海川位于柏崎市，车站临海，出发前须确认返程普通列车和柏崎站接续。',
    planB:
      '一馆休息时转往另一馆。冬季日本海强风或信越本线运行不稳时取消青海川支线，留在万代城和古町的室内展览、书店及有顶棚商店街。',
    stampDesignId: 'gifu-sweets',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=37.92061%2C139.04484',
    recommendedDurationMin: 210,
    estimatedCostJpy: 200,
    seasonSuitability: 'all',
  },

  // 17 · 神户港塔
  // [官方运营说明](https://www.kobe-port-tower.com/) [票务](https://www.kobe-port-tower.com/ticket/)
  // [旋转咖啡厅](https://www.kobe-port-tower.com/shop/ready-go-round/)
  // [观景高度](https://prtimes.com/main/html/rd/p/000003904.000012759.html)
  // [坐标](https://www.latlong.net/place/kobe-port-tower-kobe-hyogo-prefecture-japan-22756.html)
  {
    id: 'poi-ml-kobe-port-tower',
    nameZh: '神户港塔 · 360°露天甲板与旋转咖啡厅',
    nameJa: '神戸ポートタワー',
    region: 'kansai',
    prefecture: '兵库县',
    city: '神户市',
    lat: 34.682629,
    lng: 135.186707,
    category: 'night-view',
    secondaryCategories: ['nature'],
    specialThemes: ['night-view'],
    works: [],
    animeScene:
      '2024年焕新开放的红色港塔，在约100米高的露天屋顶甲板上向南看港池与大阪湾，向西看Harborland摩天轮，向北看六甲山下层层展开的市区。展望三楼的旋转咖啡厅约30分钟绕行一周，适合看港灯逐渐亮起。',
    bestTime:
      '按当日日落提前45–60分钟预约入场。冬季空气通透，夏季暮色持续更久，建议留足从日照、蓝调到夜景的完整时段。',
    access:
      '神户市营地下铁海岸线港元町站2号出口步行约5分钟。JR或阪神元町站西口步行约15分钟，JR神户站南口步行约15分钟。夜间可经Harborland步行返回神户站。',
    openingHours:
      '展望层及屋顶甲板09:00–23:00，22:30停止入场。展望三楼Ready go round旋转咖啡厅09:00–23:00，22:00停止点单。成人室内展望票1000日元，含屋顶甲板的联票1200日元。',
    closedDays:
      '原则上全年营业，设施维护、包场或活动期间可能调整。屋顶甲板遇雨、强风等情况可临时关闭。',
    tips:
      '门票按入场时段销售，官网可提前购买，现场仅售剩余名额。登屋顶须走楼梯，海风会明显强于街面，收好帽子及随身小物。咖啡厅拥挤时可能限时60分钟。结束后如需换乘JR或阪急，提前确认末班并预留步行时间。',
    planB:
      '露天甲板封闭时改在展望五楼透过玻璃看港湾，或进入旋转咖啡厅。整塔暂停营业时，可在安全天气下从美利坚公园拍红塔与港口倒影，强风雨时转入Harborland商场。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.682629%2C135.186707',
    recommendedDurationMin: 120,
    estimatedCostJpy: 1200,
    seasonSuitability: 'all',
    nightViewMeta: {
      isJapanTop3: false,
      elevationMeters: 100,
      ropewayOrAccess: '港元町站2号出口步行5分钟，塔内电梯至展望层，屋顶甲板另走楼梯。',
      bestSeasonNote: '冬季晴夜适合远眺六甲山与大阪湾，夏季日落后可拍港湾蓝调。',
      windWarning: '露天屋顶受海风、降雨及雷电影响可能关闭，室内展望层另行判断开放状态。',
    },
  },

  // 18 · 横滨海洋塔
  // [票价与营业时间](https://marinetower.yokohama/price-hours/)
  // [交通及天气](https://marinetower.yokohama/faq/) [跨年安排](https://marinetower.yokohama/news/202612013894/)
  // [2027年元旦票务](https://marinetower.yokohama/events/202611053867/)
  // [坐标](https://www.latlong.net/place/yokohama-marine-tower-yokohama-naka-ward-japan-22431.html)
  {
    id: 'poi-ml-yokohama-marine-tower',
    nameZh: '横滨海洋塔 · 山下公园海港夜景',
    nameJa: '横浜マリンタワー',
    region: 'kanto',
    prefecture: '神奈川县',
    city: '横滨市',
    lat: 35.443939,
    lng: 139.65094,
    category: 'night-view',
    secondaryCategories: ['nature'],
    specialThemes: ['night-view'],
    works: [],
    animeScene:
      '曾经承担灯塔功能的横滨地标，约90米高的29、30楼玻璃展望层可以俯瞰山下公园和冰川丸。向西北看港未来的摩天轮与高楼，向东北看横滨海湾大桥和港口航道，入夜后玻璃上的影像与窗外灯火交叠。',
    bestTime:
      '冬季17:00前后在山下公园看暮色，再购买夜间票登塔。夏季夜间场19:00开始，适合先在中华街吃晚餐。',
    access:
      '港未来线元町·中华街站4号出口步行约1分钟。也可沿山下公园步行至大栈桥及红砖仓库，返程搭日本大通站或马车道站的列车。',
    openingHours:
      '普通日间场10:00–17:55，17:30停止入场，夜间场18:00–22:00，21:30停止入场。6–8月日间场延长至18:55、18:30停止入场，夜间场19:00开始。',
    closedDays:
      '无固定每周休馆日，设有设备维护日。强风等天气可能暂停展望层运营。2026年12月31日不举行跨年倒数营业，2027年元旦特别日出场结束后10:00恢复一般营业。',
    tips:
      '日间和夜间使用不同门票。成人夜间窗口票平日1200日元、周末及节假日1400日元，网络预购通常各减100日元。2027年元旦06:00–08:00特别场已售罄。塔顶为室内空间，山下公园沿海步道仍需防侧风，末班列车前留足离塔时间。',
    planB:
      '风力影响登塔时改逛中华街、横滨人偶之家或元町商业街。若仅有低云，可在降雨停止后从山下公园拍摄海洋塔塔身和港灯。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.443939%2C139.65094',
    recommendedDurationMin: 90,
    estimatedCostJpy: 1200,
    seasonSuitability: 'all',
    nightViewMeta: {
      isJapanTop3: false,
      elevationMeters: 90,
      ropewayOrAccess: '元町·中华街站4号出口步行1分钟，由二楼电梯进入29、30楼展望层。',
      bestSeasonNote: '冬季能见度较高，港未来摩天轮和海湾大桥的灯光层次清楚。',
      windWarning: '强风可导致电梯及展望层暂停运营，沿岸遇大浪时离开山下公园水边。',
    },
  },

  // 19 · 本州最北端
  // [大间町](https://www.town.ooma.lg.jp/sightseeing/spot/omazaki.html)
  // [到达证明与设施变动](https://oma-wide.net/news/omazakiinfo/)
  // [佐井线时刻表](https://shimoko.jp/wp-content/uploads/2026/09/sai.pdf)
  // [跨年运营](https://shimoko.jp/?m=202612) [坐标](https://en.wikipedia.org/wiki/Cape_%C5%8Cma)
  {
    id: 'poi-ml-oma-cape',
    nameZh: '大间崎 · 本州最北端与津轻海峡',
    nameJa: '大間崎・本州最北端の地碑',
    region: 'tohoku',
    prefecture: '青森县',
    city: '大间町',
    lat: 41.54639,
    lng: 140.9125,
    category: 'nature',
    works: [],
    animeScene:
      '本州陆地最北端的石碑、跃出海面的金枪鱼纪念雕塑和弁天岛上的黑白灯塔。面向北方是津轻海峡，对岸北海道汐首岬相距约17.5公里，空气清澈时向西北还能辨认函馆山和渡岛半岛的轮廓。',
    bestTime:
      '5–10月晴日上午适合远眺北海道，秋末至冬季是品尝大间金枪鱼的好时节。冬季尽量在中午前后到访，避开日落后的海风和结冰路面。',
    access:
      'JR大凑线下北站转下北交通佐井方向巴士，或先到むつ站点转乘，至大間崎下车。从陆奥市中心约90–100分钟。2026年10月版时刻表中，下北站09:20发车可于10:56到大间崎。',
    openingHours:
      '最北端石碑及海岸公共空间全天可见，建议日间参观。大间崎灯塔位于离岸的弁天岛，通常从本州岸上远眺。海鲜店、纪念品店及证明书销售点各自营业。',
    closedDays:
      '户外地标无固定休息日。部分店铺只在黄金周至10月底营业。2026年12月31日下北交通采用周末节假日时刻，2027年1月1日全线停运。',
    tips:
      '2026年3月原大间崎休息屋已拆除。观光协会发行的本州最北端到达证明可在大间观光土产中心或土门商店询购，每张200日元。普通运行日可优先考虑12:08或16:18返程，17:03为周末节假日班次，17:58为工作日班次，须核实目的地和下北站接续。海峡风急，远离被浪打湿的岸缘。',
    planB:
      '大雾时缩短看海时间，到营业中的店铺品尝大间金枪鱼盖饭。暴雪或海峡强风影响巴士与渡轮时，优先返回陆奥市，已预约函馆航线的游客应分别确认港口接驳和开航状态。',
    stampDesignId: 'aomori-ferry',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=41.54639%2C140.9125',
    recommendedDurationMin: 150,
    estimatedCostJpy: 0,
    seasonSuitability: 'summer',
  },

  // 20 · 尻屋崎
  // [牧场门禁](https://aomori-tourism.com/spot/detail_49.html)
  // [灯塔参观](https://www.tokokai.org/tourlight/tourlight16/)
  // [2027年开放预告](https://www.tokokai.org/info/11672)
  // [预约接驳](https://www.tohokukanko.jp/attractions/detail_1421.html)
  // [陆奥市交通说明](https://www.city.mutsu.lg.jp/kurashi/koutsu/koutsu_jigyosya/mutsu_kotsujigyousya.html)
  // [坐标](https://en.wikipedia.org/wiki/Shiriyazaki_Lighthouse)
  {
    id: 'poi-ml-shiriyazaki-lighthouse',
    nameZh: '尻屋崎灯塔 · 寒立马与下北半岛断岸',
    nameJa: '尻屋埼灯台・尻屋崎・寒立馬',
    region: 'tohoku',
    prefecture: '青森县',
    city: '东通村',
    lat: 41.430389,
    lng: 141.462111,
    category: 'nature',
    works: [],
    animeScene:
      '1876年点灯的白色砖造灯塔立于下北半岛东北角。往北看津轻海峡，往东望太平洋，岸边草甸有机会见到耐寒的寒立马。海雾散开时，灯塔、牧草和两片海域的交界格外清楚。',
    bestTime:
      '5–10月09:00–11:30最适合兼顾牧场与登塔。4月及11月开放窗口较短，冬季观马需要另往越冬牧场。',
    access:
      '从JR下北站乘车至むつ站点，即旧むつ巴士总站，再换东通村预约型合乘出租车尻屋便，到尻屋崎口后按开放路线进入。可联系尻屋观光0175-28-5554确认往返预约和接送点。旧下北交通尻屋崎线已经停驶。自驾从陆奥市方向约一小时。',
    openingHours:
      '牧场大门4月1–30日08:00–15:45，5月1日至11月30日07:00–16:45。2026年登塔季为4月18日至11月8日，上午09:00–12:00，4月下午13:00–15:00，5月起13:00–16:00，各时段结束前15分钟停止入场。',
    closedDays:
      '牧场大门每年12月1日至次年3月31日关闭。2026年度登塔已结束，燈光会预计2027年4月中旬恢复参观，具体首日及当年班表由运营方另行公布。强风、浓雾和维护均可暂停登塔。',
    tips:
      '合乘出租车需事先预约，旅游资料列有旧总站12:00出发、尻屋15:00返程的安排，实际预约时确认尻屋崎口上下车时间与步行距离。进入牧区不得追赶、投喂、触摸马匹或站在马后方，幼马附近保持更大距离。离开时须同时满足车辆接送和牧场关门时间。',
    planB:
      '1–3月可向当地确认寒立马越冬放牧地アタカ的观览条件，只从围栏外观看。12月处于转场期，无法保证见马。大雪、道路封闭或车辆预约失败时留在陆奥市内。',
    stampDesignId: 'aomori-ferry',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=41.430389%2C141.462111',
    recommendedDurationMin: 120,
    estimatedCostJpy: 300,
    seasonSuitability: 'summer',
  },

  // 21 · 宫古净土之滨与本州最东端，地图定位净土之滨
  // [宫古市净土之滨](https://www.city.miyako.iwate.jp/gyosei/kanko_bunka_sports/kankojoho/8/1/7383.html)
  // [魹崎步道](https://www.city.miyako.iwate.jp/gyosei/kanko_bunka_sports/kankojoho/8/1/7376.html)
  // [游客中心](https://jodogahama-vc.jp/acs/)
  // [净土之滨巴士](https://www.iwate-kenpokubus.co.jp/wp/wp-content/uploads/20261201_miyako_jodo.pdf)
  // [姊吉巴士](https://www.iwate-kenpokubus.co.jp/wp/wp-content/uploads/20261201_miyako_omoe.pdf)
  // [坐标](https://arealog.net/657636/)
  {
    id: 'poi-ml-todogasaki-jodogahama',
    nameZh: '宫古净土之滨 · 魹崎灯塔与本州最东端门户',
    nameJa: '浄土ヶ浜・魹ヶ崎・魹ヶ埼灯台',
    region: 'tohoku',
    prefecture: '岩手县',
    city: '宫古市',
    lat: 39.652391,
    lng: 141.978683,
    category: 'nature',
    works: [],
    animeScene:
      '三陆海岸的白色流纹岩、松树和翡翠色海湾从净土之滨的岸边向外展开。重茂半岛另一侧的魹崎才是本州最东端，穿过海岸森林后可以看到白色灯塔、最东端石碑和正东方向无遮蔽的太平洋。',
    bestTime:
      '净土之滨适合晴朗上午乘车前往。魹崎宜在5–10月天气稳定的清晨单独出发，至少留半天，依赖公共交通时安排独立一日。',
    access:
      'JR或三陆铁道宫古站前搭岩手县北巴士至奥浄土ヶ浜约20分钟，或至浄土ヶ浜ビジターセンター约13分钟再步行15分钟。魹崎需要另从宫古站乘重茂方向经姉吉的班次约75分钟，姉吉站点至灯塔步行约80分钟，或从姉吉露营场步行约60分钟。',
    openingHours:
      '净土之滨户外景观可日间自由参观，游客中心09:00–17:00。魹崎自然步道宜在日出后、天黑前往返，灯塔外观及石碑为常规参观点，塔内没有日常登塔服务。',
    closedDays:
      '游客中心12月29日至1月3日休馆。4月1日至10月31日净土之滨园地部分道路限制普通车辆进入。海岸步道会因高浪关闭，姉吉附近山径存在路面崩损，须核查当日通行公告。',
    tips:
      '地图定位净土之滨，两个海岸景点之间需另行乘车。2026年12月版时刻表中，宫古站08:30至姉吉09:43，10:05即有一班回程，下一批返程很晚且部分只到重茂车库，徒步前务必落实接车和转乘。奥浄土ヶ浜常规返站班次可参考14:10、16:10。山区携带离线地图、饮水及防熊用品，高浪时不踏白岩。',
    planB:
      '魹崎接驳无法落实或山路湿滑时，只安排净土之滨、游客中心和宫古市区鱼菜市场。海岸步道封闭时遵守围挡，地震或海啸警报期间立即前往指定高地。',
    stampDesignId: 'aomori-ferry',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=39.652391%2C141.978683',
    recommendedDurationMin: 150,
    estimatedCostJpy: 0,
    seasonSuitability: 'summer',
  },

  // 22 · 犬吠埼
  // [燈光会参观时间](https://www.tokokai.org/tourlight/tourlight03)
  // [铫子市2027年日出与交通管制](https://www.city.choshi.chiba.jp/kanko/page110005.html)
  // [铫子电铁元旦班次](https://www.choshikanko.com/info/0330/)
  // [地质公园](https://www.choshi-geopark.jp/geosite/03/index.html) [坐标](https://www.geonames.org/12041734)
  {
    id: 'poi-ml-inubosaki-lighthouse',
    nameZh: '犬吠埼灯塔 · 铫子太平洋日出',
    nameJa: '犬吠埼灯台',
    region: 'kanto',
    prefecture: '千叶县',
    city: '铫子市',
    lat: 35.7079,
    lng: 140.86852,
    category: 'nature',
    secondaryCategories: ['transit'],
    works: [],
    animeScene:
      '白色砖造灯塔、白色邮筒、铫子电铁的小站与黑色岩礁共同构成关东最东端的海岸景观。向东看太平洋日出，向北可见君滨的沙岸。元旦在排除山顶和离岛的条件下，这里属于日本最早迎来初日的地点。',
    bestTime:
      '2027年元旦预计06:46日出，普通日期按太阳升起时间提前40分钟到达。日出后可在周边吃早餐，08:30再登塔。',
    access:
      'JR铫子站转乘铫子电铁约16分钟至犬吠站，步行约10分钟到灯塔。东京八重洲巴士总站亦有前往犬吠埼方向的高速巴士。平时追日出建议前一晚住在犬吠埼或铫子。',
    openingHours:
      '3–9月08:30–17:00，黄金周及8月10日至19日延长至17:30。10月至次年2月08:30–16:00，均在结束前30分钟停止登塔。岸上观日出与灯塔内部参观分开安排。',
    closedDays:
      '通常全年参观，强风、雷雨、海况恶化及设备维护时临时停止登塔。2027年1月1日至3日铫子电铁实行特别时刻安排。',
    tips:
      '塔内有狭窄螺旋楼梯，登塔前收好松动物品。2027年元旦02:00–09:00犬吠埼周边实施车辆交通管制，优先使用公布的初日列车。海岸岩层湿滑，高浪可越过低处步道，封闭路段不要绕行进入。返程先确认犬吠站发往铫子的班次。',
    planB:
      '无法登塔时可到犬吠テラステラス内的地质公园游客中心，或沿铫子电铁返回市区。风浪持续增强时离开海岸，改看铫子内陆的展览和老街。',
    stampDesignId: 'chichibu-bridge',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.7079%2C140.86852',
    recommendedDurationMin: 120,
    estimatedCostJpy: 300,
    seasonSuitability: 'all',
  },

  // 23 · 本州最南端潮岬
  // [灯塔运营](https://www.tokokai.org/tourlight/tourlight10/)
  // [望楼之芝](https://www.town.kushimoto.wakayama.jp/kanko/shionomisaki/bourounoshiba.html)
  // [串本町社区巴士](https://www.town.kushimoto.wakayama.jp/kurashi/community-bus/)
  // [坐标](https://en.wikipedia.org/wiki/Shionomisaki_Lighthouse)
  {
    id: 'poi-ml-shionomisaki-lighthouse',
    nameZh: '潮岬灯塔与望楼之芝 · 本州最南端',
    nameJa: '潮岬灯台・望楼の芝・本州最南端の碑',
    region: 'kansai',
    prefecture: '和歌山县',
    city: '串本町',
    lat: 33.4375,
    lng: 135.7544,
    category: 'nature',
    works: [],
    animeScene:
      '纪伊半岛伸进黑潮的尖端，白色灯塔守望西南方向的航道。沿海岸转到望楼之芝，南方太平洋在草坪尽头展开成平缓弧线。登灯塔环视海岬，再到最南端石碑前看海，可以体会本州陆地在这里结束的尺度。',
    bestTime:
      '晴日上午09:00–11:30或下午13:00–15:30登塔，日落前到望楼之芝看海。冬季空气清透，元旦有初日观赏人潮。',
    access:
      'JR纪势本线串本站乘串本町社区巴士潮岬・出雲线，约15分钟至潮岬灯台前，下车步行约3分钟。望楼之芝靠近潮岬观光塔站点，两处可分站乘车或沿公共道路步行串联。',
    openingHours:
      '登塔3–9月周末、节假日及指定旺季08:30–12:00、13:00–17:00，平日09:00–12:00、13:00–16:30。10月至次年2月09:00–12:00、13:00–16:30。各时段结束前15分钟停止入场。望楼之芝日间自由散步。',
    closedDays:
      '通常无固定周休日。2026年3月起灯塔12:00–13:00暂停参观、盖章和受付。强风雷雨、设施检修或海岸管制时可能临时关闭。',
    tips:
      '地图定位灯塔，最南端石碑位于望楼之芝一带。邻近潮岬观光塔通常08:30–16:30，12月至次年2月至16:00，可询问本州最南端访问证明。沿岸西风和南风较强，保持在围栏内。返程要核对社区巴士行驶方向，接特急黑潮号至少预留一班余量。',
    planB:
      '灯塔暂停开放时选营业中的潮岬观光塔室内展望区，或返回串本站转往串本海中公园。台风及JR纪势本线预告停运时提前离开半岛沿岸。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=33.4375%2C135.7544',
    recommendedDurationMin: 150,
    estimatedCostJpy: 300,
    seasonSuitability: 'all',
  },

  // 24 · 经岬灯塔
  // [景区与步行距离](https://www.uminokyoto.jp/spot/detail.php?sid=63)
  // [步道恢复公告](https://www.kyotango.gr.jp/kawaraban/55943/)
  // [国道178号管制](https://www.pref.kyoto.jp/tango/tango-doboku/documents/178.pdf)
  // [丹海巴士](https://www.tankai.jp/routebus/) [坐标](https://mapcarta.com/37373674)
  {
    id: 'poi-ml-kyogamisaki-lighthouse',
    nameZh: '经岬灯塔 · 丹后半岛最北端日本海断崖',
    nameJa: '経ケ岬灯台',
    region: 'kansai',
    prefecture: '京都府',
    city: '京丹后市',
    lat: 35.77714,
    lng: 135.22333,
    category: 'nature',
    works: [],
    animeScene:
      '1898年点灯的白色一级灯塔立在海拔约148米的断崖上，使用大型一级菲涅耳透镜。穿过树林与石阶后向北望日本海，脚下是安山岩柱状节理形成的海蚀崖，西侧丹后海岸层层退入海雾。',
    bestTime:
      '5–6月及9–10月的晴朗上午。搭巴士宜在中午前抵达，预留至少90分钟给往返山径、观景和候车。',
    access:
      '京都丹后铁道网野站乘丹海巴士海岸线经间人至経ヶ岬，约65分钟。也可从峰山站搭丹后峰山线。巴士站至停车场步行约15分钟，再沿山径和台阶步行约20分钟到灯塔。自驾停车后仍需走山路。',
    openingHours:
      '外部步道适合日出后至日落前参观，通常可自由看灯塔外观。内部仅在海上保安部门或地方公布的特别开放活动中参观。',
    closedDays:
      '户外无固定周休日。2026年12月22日灯塔步道倒木已清除。国道178号伊根町蒲入至京丹后市袖志段自2026年12月14日17:00起因塌方全面封闭，京都府12月22日公告尚未确定解除日期。',
    tips:
      '优先从网野、峰山方向原路往返。现行海岸线平日自经岬发车可选12:08、13:18、15:14，假日末班提前至12:08。丹后峰山线平日另有14:01、16:21，假日可用14:01班次。经岬与伊根蒲入之间没有贯通的常规巴士。风雪、落石及泥泞时停止登山，禁止进入岬角危险地带。',
    planB:
      '道路或步道受阻时留在丹后半岛西侧，改去间人、道之站丹后王国或网野周边。计划前往伊根时经内陆道路绕行，并重新核实道路与巴士信息。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.77714%2C135.22333',
    recommendedDurationMin: 120,
    estimatedCostJpy: 0,
    seasonSuitability: 'summer',
  },

  // 25 · 室户岬
  // [室户市灯塔资料](https://www.city.muroto.kochi.jp/pages/page2160.php)
  // [高知县交通](https://kochi-tabi.jp/search_spot_inn.html?id=6299)
  // [高知东部交通](https://toubukoutuu.jimdofree.com/) [地质公园中心](https://www.muroto-geo.jp/geopark-center/)
  // [坐标](https://mapcarta.com/34717878)
  {
    id: 'poi-ml-muroto-cape-lighthouse',
    nameZh: '室户岬灯塔 · 黑潮与世界地质公园',
    nameJa: '室戸岬灯台・室戸ユネスコ世界ジオパーク',
    region: 'chugoku-shikoku',
    prefecture: '高知县',
    city: '室户市',
    lat: 33.24723,
    lng: 134.17565,
    category: 'nature',
    works: [],
    animeScene:
      '室户岬山腰的白色灯塔与最御崎寺相邻，站在高处向南看黑潮经过的太平洋，向东可追踪岩岸延伸的方向。海岸步道上倾斜、折叠的岩层，记录着曾经位于海底的地层被抬升到陆地的过程。',
    bestTime:
      '秋冬晴朗日的09:00–15:00。早晨光线适合看东侧岩岸，中午前后登高远眺，夏季避开高温和台风接近时段。',
    access:
      '土佐黑潮铁道后免·奈半利线至奈半利站，换高知东部交通往室户世界地质公园中心方向巴士，约50–60分钟至室戸岬，下车沿遍路道上行约20–30分钟。也可从スカイライン上り口站步行约25分钟至最御崎寺一带。',
    openingHours:
      '灯塔外部观景与开放的遍路道宜在白天使用。塔内平常不开放，通常在11月1日前后举办的灯塔祭公布特别参观安排。室户世界地质公园中心09:00–17:00。',
    closedDays:
      '户外无固定休息日，台风、暴雨、落石及高浪时步道或国道55号沿岸路段可能封闭。灯塔祭开放范围与日期逐年公布。',
    tips:
      '山顶与海岸之间有明显高差，返程至少给下山留30–40分钟。现行西行巴士有室户岬16:39发、奈半利站17:39到的班次，可作为较早返程选择。12月30日至1月3日采用周末节假日时刻。强风时不要站在岩脊边缘，高浪时放弃低处岩岸。',
    planB:
      '山区湿滑时改乘巴士到室户世界地质公园中心看地层模型和影像。沿海道路已有封闭预警时提早返回奈半利，或留宿室户市中心。',
    stampDesignId: 'dogo-onsen',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=33.24723%2C134.17565',
    recommendedDurationMin: 180,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // 26 · 足摺岬，施工期间定位公共观光案内所
  // [展望台关闭及绕行公告](https://www.city.tosashimizu.kochi.jp/kanko/news/24053.html)
  // [景区资料](https://www.city.tosashimizu.kochi.jp/kanko/g01_ashizurimisaki.html)
  // [高知西南交通](https://www.kochi-seinan.co.jp/obj/pdf/local_sukumo-simizu_r0710.pdf)
  // [坐标](https://mapcarta.com/N4983997426)
  {
    id: 'poi-ml-ashizuri-cape-lighthouse',
    nameZh: '足摺岬灯塔 · 四国最南端与天狗之鼻',
    nameJa: '足摺岬灯台・天狗の鼻・足摺岬',
    region: 'chugoku-shikoku',
    prefecture: '高知县',
    city: '土佐清水市',
    lat: 32.72576,
    lng: 133.01958,
    category: 'nature',
    works: [],
    animeScene:
      '四国最南端的高崖上矗立着1914年点灯的白色灯塔。向南是黑潮流经的太平洋，天狗之鼻可以从侧面拍到灯塔与垂直岩壁。这里以超过270°的开阔海景闻名，主展望台整修期间可走官方绕行路线。',
    bestTime:
      '10月至次年春季的晴朗上午，冬末还有山茶花。依赖巴士时尽量午前到达，14:00前后开始准备返程。',
    access:
      '土佐黑潮铁道中村站换高知西南交通中村・清水・足摺线，经清水プラザパル前至足摺岬，约100–120分钟。部分班次只到清水或需要换乘。地图定位岬角公共观光案内所附近，从现场标识进入开放步道。',
    openingHours:
      '开放中的户外观景点及步道适合日间自由参观，灯塔通常只看外观，塔内特别开放另行公布。主展望台施工期间按现场临时导向前往天狗之鼻。',
    closedDays:
      '主展望台自2026年10月2日17:00起禁止进入，整体工程预计至2028年1月底，市方计划在展望台改修完成后提前开放。山茶步道整修预计至2027年1月27日，期间部分路段可能临时封闭。',
    tips:
      '土佐清水市已公布通往天狗之鼻的绕行道。不要穿越施工隔离带。现行正常班表可优先考虑14:40或15:38从足摺岬出发、继续驶向中村站的班次，17:18班次仅到清水方向，17:46晚班到中村较迟。12月31日至1月3日按日祝班表。崖顶阵风很强，靠内侧行走。',
    planB:
      '绕行道或山茶步道遇强风封闭时，改访金刚福寺，或提前乘巴士返回清水市区。天气不适合长途往返时可住宿足摺温泉乡，待次日确认道路和车次。',
    stampDesignId: 'dogo-onsen',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=32.72576%2C133.01958',
    recommendedDurationMin: 150,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // 27 · 爱媛佐田岬
  // [灯塔与步道](https://www.sadamisaki.com/tourism/sadamisaki-lighthouse/)
  // [三崎港往返路线](https://www.sadamisaki.com/model-courses/sadamisaki-light-house/)
  // [公共交通](https://cycling-ehime.com/routes/iyonada-sadamisaki-setokaze-kaido/)
  // [伊予铁特急巴士](https://www.iyotetsu.co.jp/railbus/timetable/time/yawatahama.pdf)
  // [国道九四渡轮](https://www.koku94.jp/operation) [坐标](https://mapcarta.com/N930008912)
  {
    id: 'poi-ml-sadamisaki-lighthouse',
    nameZh: '佐田岬灯塔 · 四国最西端丰予海峡',
    nameJa: '佐田岬灯台',
    region: 'chugoku-shikoku',
    prefecture: '爱媛县',
    city: '伊方町',
    lat: 33.34308,
    lng: 132.01494,
    category: 'nature',
    works: [],
    animeScene:
      '日本最狭长的半岛尽头，1918年点灯的白色灯塔守着丰予海峡。向西隔海可见九州大分县的佐贺关一带，北侧为伊予滩，南侧连接宇和海。林间步道走到尽头时，海峡里的船只从灯塔下方穿过。',
    bestTime:
      '春秋晴天上午至下午14:00最稳妥。夏季日落美丽，但看完夕阳通常需要自驾、预约接车或住在三崎港附近。',
    access:
      'JR八幡滨站乘伊予铁南予巴士或三崎特急方向班次至三崎港口，约65–75分钟。三崎港至灯塔停车场没有常规巴士，需提前预约往返出租车或自驾约25–30分钟。停车场至灯塔单程约1.8公里，步行约20–30分钟。',
    openingHours:
      '停车场至灯塔的开放步道及外围观景点可在白天自由参观。塔内平时不提供常规登塔，特别公开活动需单独确认。',
    closedDays:
      '户外没有固定周休日，台风、崩坡、倒木或强风可造成步道及县道临时管制。南予普通巴士、伊予铁特急巴士与国道九四渡轮分别使用各自的跨年班表。',
    tips:
      '建议从三崎港出发至少预留两小时，再额外留出车辆等候时间。2026年10月版特急巴士有八幡滨13:47至三崎港口14:54、三崎港口15:30返八幡滨的组合，36分钟完全不足以往返灯塔。订车时提前约定接回地点和时间。海峡侧风大，坡道湿滑，勿进入封闭炮台遗迹或临海岩礁。',
    planB:
      '未能落实车辆时在三崎港的佐田岬はなはな休息、吃海鲜并看渡轮靠岸。准备跨海前往大分时先核实佐贺关航班及当地接驳，强风停航时保留返回八幡滨的陆路方案。',
    stampDesignId: 'dogo-onsen',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=33.34308%2C132.01494',
    recommendedDurationMin: 135,
    estimatedCostJpy: 0,
    seasonSuitability: 'summer',
  },

  // 28 · 鹿儿岛佐多岬，地图定位陆上本土最南端纪念碑
  // [鹿儿岛县公园资料](https://www.kagoshima-kankou.com/guide/10387)
  // [展望台开放时间](https://www.pref.kagoshima.jp/ao01/goohsumi-satamisaki-list.html)
  // [周游巴士停运](https://satamisaki.com/bus_trip)
  // [南大隅町观光指南](https://minamiosumi-tourism.com/guide/satamisaki/)
  // [坐标](https://mapcarta.com/ja/N928680928)
  {
    id: 'poi-ml-satamisaki-lighthouse',
    nameZh: '佐多岬灯塔与展望台 · 九州本岛最南端',
    nameJa: '佐多岬公園・佐多岬展望台・佐多岬灯台',
    region: 'kyushu',
    prefecture: '鹿儿岛县',
    city: '南大隅町',
    lat: 30.99687,
    lng: 130.6593,
    category: 'nature',
    works: [],
    animeScene:
      '从北纬31度线附近的入口广场穿过隧道和御崎神社，沿榕树、苏铁与亚热带常绿林走到九州本岛最南端。向南隔海俯瞰大轮岛上的白色灯塔，晴天可远望种子岛、屋久岛方向，向西北还能寻找开闻岳的锥形山影。',
    bestTime:
      '10月至次年4月的晴朗上午，10:00–15:00可兼顾室内展望台和户外步道。盛夏尽量早到，避开午后高温及强对流天气。',
    access:
      '从根占港或鹿屋方向提前安排租车、预约出租车或包车，经大隅半岛南下至佐多岬公园停车场。停车后穿隧道，沿御崎神社方向步行约800米、20分钟到展望台。也可从鹿儿岛市经樱岛或垂水渡轮前往大隅半岛。',
    openingHours:
      '佐多岬公园08:00至日落，观光案内所09:00–17:00，展望台室内10:00–16:00。公园及展望区域免费，海上灯塔从陆地远观。',
    closedDays:
      '公园通常全年开放。台风、暴雨、道路灾害及设施维护时可能关闭。原佐多岬与雄川瀑布观光周游巴士自2025年10月31日起停运，运营方已公告2026年3月以后继续暂停。',
    tips:
      '地图定位陆上最南端纪念碑。登岛灯塔不属于普通参观路线。沿途坡道较陡，随身带水，回程上坡应多留时间。根占港及山川港渡轮可能受海况影响，须先确认返航和接车。不要把当地居民使用的社区巴士当作公园直达旅游专车。',
    planB:
      '公园因风浪关闭时返回根占或鹿屋，安排当地物产馆和室内温泉。渡轮停航时按道路情况走大隅半岛陆路，日落前离开偏远岬角。',
    stampDesignId: 'nagasaki-tram',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=30.99687%2C130.6593',
    recommendedDurationMin: 105,
    estimatedCostJpy: 0,
    seasonSuitability: 'winter',
  },

  // 29 · 长崎平户生月岛大碆鼻灯塔
  // [平户观光协会](https://www.hirado-net.com/area/detail.php?id=193)
  // [生月巴士现行路线](https://ikitsuki-bus.co.jp/index.php/scheduledbus/)
  // [平户市交通](https://hirado-net.com/access/) [御崎站步行距离](https://map.yahoo.co.jp/v3/place/1TfY-HH-1go)
  // [双桥交通管制](https://www.city.hirado.nagasaki.jp/kurashi/life/anzen/bousai/alert/oohashikoutu.html)
  // [坐标](https://mapcarta.com/N1801645273)
  {
    id: 'poi-ml-osezaki-lighthouse',
    nameZh: '平户生月岛大碆鼻灯塔 · 东海绝壁',
    nameJa: '大バエ灯台（大碆鼻灯台）',
    region: 'kyushu',
    prefecture: '长崎县',
    city: '平户市',
    lat: 33.4398,
    lng: 129.43038,
    category: 'nature',
    works: [],
    animeScene:
      '生月岛最北端的白色无人灯塔立在约80米高的断崖上，附设向公众开放的观景空间。向西望东海，向北看玄界滩方向的岛影，向南回望生月岛草坡和层层岩壁，晴朗傍晚海面会铺开一条金色光带。',
    bestTime:
      '4–6月和10–11月的晴朗白天。使用巴士时以午前抵达为目标，想看日落需预订返程出租车或住在生月岛、平户市区。',
    access:
      'JR佐世保站附近巴士中心乘西肥巴士到平户栈桥，约90分钟，也可在松浦铁道たびら平戸口站附近换乘。平户栈桥换生月巴士平户线至一部桟橋，再换御崎线到御崎，步行约12–15分钟到灯塔。也可由一部桟橋预约出租车约20分钟抵达。',
    openingHours:
      '外部观景区通常全天可进入，免费参观，建议仅在光线充足时使用。灯塔附设展望空间按现场安全标识进入，航标机房不向游客开放。',
    closedDays:
      '户外无固定休息日。大风、暴雨、断崖落石或道路施工可限制进入，平户大桥及生月大桥在异常天气下可能实施交通管制。',
    tips:
      '采用平户市生月岛的大碆鼻灯塔作为本条目的实际地点。御崎线班次稀少，须将御崎至一部桟橋、再至平户栈桥的两段回程一起确认，可联系生月自动车0950-53-0516核实班次或预约出租车。草坡边缘没有连续护栏，海风能突然增强，不靠崖边摆拍。',
    planB:
      '御崎线衔接不成立时，改由生月大桥公园前步行去岛之馆，或在一部桟橋附近预约观光出租车。双桥发布强风管制预警时提前返回平户市区。',
    stampDesignId: 'nagasaki-tram',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=33.4398%2C129.43038',
    recommendedDurationMin: 90,
    estimatedCostJpy: 0,
    seasonSuitability: 'summer',
  },

  // 30 · 北海道室兰地球岬
  // [室兰市设施资料](https://www.city.muroran.lg.jp/administration/?content=1559)
  // [停车收费](https://www.city.muroran.lg.jp/culture/?content=10743)
  // [灯塔与海岬](https://muro-kanko.com/see/chikyuumisaki.html)
  // [2027年元旦管制](https://muro-kanko.com/) [坐标](https://mapcarta.com/W360821577)
  {
    id: 'poi-ml-chikyu-misaki-muroran',
    nameZh: '室兰地球岬 · 白色灯塔与圆弧太平洋',
    nameJa: '地球岬展望台・チキウ岬灯台',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '室兰市',
    lat: 42.30276,
    lng: 141.00072,
    category: 'nature',
    works: [],
    animeScene:
      '从约百米高的海崖俯视白色チキウ岬灯塔，向南至东南是大片太平洋，晴天可以清楚看到水平线的弧度。雾散时，白塔、蓝海和陡峭的海岸线会同时从视野下方出现。',
    bestTime:
      '秋季晴朗上午能见度较好，冬季有机会看到雪地与深蓝海面的对比。2027年元旦预计07:02日出，需提前规划交通。',
    access:
      '从登别、洞爷方向乘JR至东室兰站，换普通列车往室兰方向至母恋站。母恋站至观景台约2.6公里，出租车约10分钟。搭道南巴士至地球岬団地终点后仍需步行约1公里、15分钟，末段为上坡。',
    openingHours:
      '公共展望台通常全年全天开放，建议日间参观。灯塔平常从上方展望台俯瞰，海之日等特别公开活动按海上保安部门公告执行。',
    closedDays:
      '展望台无固定周休日，暴风雪、积雪结冰和道路安全管制时可能限制通行。2027年1月1日00:00–08:00实施临时车辆管制，地球岬停车场在该时段不能使用。',
    tips:
      '2026年4月1日起停车场收费，普通汽车500日元、摩托车200日元。大风时远离外侧栏杆和结冰台阶，冬季建议使用防滑鞋。母恋站班次有限，先核对返东室兰的列车以及登别、洞爷方向特急接续；需要出租车时提前约回程。',
    planB:
      '海雾遮挡或步道结冰时返回室兰市区，改去室兰科学馆或道之站みたら室蘭。时间不足时直接返回东室兰，保留登别温泉或洞爷湖住宿安排。',
    stampDesignId: 'otaru-canal',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=42.30276%2C141.00072',
    recommendedDurationMin: 75,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // 31 · 根室纳沙布岬
  // [根室观光协会](https://nemuro-kankou.com/spot/spot4547/)
  // [常规巴士时刻](https://www.nemurokotsu.com/manage/wp-content/uploads/2026/03/b89fa631ac14e1911f3a83e1ad37b057.pdf)
  // [跨年班表](https://www.nemurokotsu.com/manage/wp-content/uploads/2026/11/221ffc45556bd1f59c72a58a03739f7c.pdf)
  // [2027年元旦专车](https://www.nemurokotsu.com/topics/5868/)
  // [坐标](https://en.wikipedia.org/wiki/Nosappumisaki_Lighthouse)
  {
    id: 'poi-ml-nosappu-cape-nemuro',
    nameZh: '根室纳沙布岬 · 日本本土最东端灯塔',
    nameJa: '納沙布岬・納沙布岬灯台',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '根室市',
    lat: 43.385194,
    lng: 145.816472,
    category: 'nature',
    works: [],
    animeScene:
      '根室半岛向东伸出的尽头，北海道最早于1872年点灯的灯塔守望海面，现塔建于1930年。向东看太平洋晨光，向东北可辨认近海岛屿。夏季极早的天亮和冬季苍白的海面，让这里成为追逐清晨的旅行终点。',
    bestTime:
      '5–7月适合体验日本本土极早的日出，秋季晴日能见度较好。2027年元旦预计06:49日出，需住在根室市区并搭特别班次。',
    access:
      'JR花咲线至根室站，站前巴士总站乘根室交通纳沙布线约44分钟到納沙布岬。正常班表可选08:20、11:05或13:35出发，分别约09:04、11:49、14:19抵达。普通清晨班次无法覆盖多数季节的日出。',
    openingHours:
      '海岬公共区域全天可见，灯塔通常从外围参观。附近北方馆、望乡之家通常09:00–17:00。2027年元旦特别日出巴士05:30由根室站前出发，06:05到岬，07:20从岬返程。',
    closedDays:
      '海岬无固定休息日。北方馆11月至次年4月通常周一休馆，节假日另行安排。2027年1月2日纳沙布线普通巴士全天停运，12月31日、1月1日及1月3日采用减班时刻。',
    tips:
      '正常日返程可选09:55、12:40、15:10、17:20，工作日另有07:29。普通往返票2460日元。2027年元旦日出专车无需预约，成人3000日元，仅收现金，当天普通返程只有09:55、12:40。最东端与元旦最早日出是不同概念。冬季横风、冻雾和吹雪会迅速降低能见度，严禁踏上近海浮冰。',
    planB:
      '风雪较轻时进入开放的北方馆了解当地地理及历史，按计划提前回站。巴士停运或能见度过低时留在根室市区，勿临时沿无照明的海岸公路步行返程。',
    stampDesignId: 'otaru-canal',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=43.385194%2C145.816472',
    recommendedDurationMin: 90,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // 32 · 襟裳岬，地图定位风之馆
  // [风之馆时间与票价](https://www.town.erimo.lg.jp/kaze/lisjss00000000bi.html)
  // [风之馆交通](https://www.town.erimo.lg.jp/kaze/lisjss00000000hq.html)
  // [JR北海道巴士日胜线](https://www.jrhokkaido.co.jp/hidakasen/pdf/20261204_jhb_bustimetable.pdf)
  // [自然景观与海豹](https://www.town.erimo.lg.jp/kankou/pages/k9mfea0000000bnv.html)
  // [坐标](https://mapcarta.com/ja/W1156262460)
  {
    id: 'poi-ml-erimo-cape',
    nameZh: '襟裳岬灯塔与风之馆 · 太平洋斑海豹',
    nameJa: '襟裳岬・襟裳岬灯台・風の館',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '襟裳町',
    lat: 41.92601,
    lng: 143.24462,
    category: 'nature',
    works: [],
    animeScene:
      '日高山脉在襟裳岬沉入太平洋，向东南伸出的岩礁像一条逐渐没入海面的脊线。白灯塔和草坡之间常年有强风，风之馆的室内望远镜可以寻找趴在礁石上休息的野生斑海豹。',
    bestTime:
      '5–9月上午至午后较适合安排巴士往返和室内观测。天气晴朗、海雾较少时看得更远，野生海豹的出现随潮汐和海况变化。',
    access:
      '从浦河或样似方向搭JR北海道巴士日胜线，选择明确标注经えりも岬的班次，在えりも岬下车。从样似约1小时，从襟裳町中心约20分钟。札幌方向可提前预约高速えりも号至町中心，通常需要当地住宿衔接次日巴士。',
    openingHours:
      '风之馆5–8月09:00–18:00，17:30停止入馆。3、4、9、10、11月09:00–17:00，16:30停止入馆。元旦特别开放05:00–08:00。灯塔外观和开放的海岬步道在日间观赏。',
    closedDays:
      '风之馆12月至次年2月冬季休馆，元旦特别开放除外。正常开放季无固定周休日，恶劣天气可能临时闭馆或限制户外活动。',
    tips:
      '襟裳岬一年有超过260天出现每秒10米以上的风。先在风之馆观察海况，再决定是否走外侧步道。日胜线2026年10月版平日往襟裳町、样似方向的岬站班次可参考10:09、11:58、15:02、18:04，周末节假日另查。部分车绕过岬角，不能只看终点站。携带防风外套，勿靠近海豹、追拍或投食。',
    planB:
      '外面阵风过强时只在开放的风之馆观景并体验室内风速装置。冬季闭馆期间若没有可靠车辆与安全天气，应留在襟裳町或浦河，避免在无避风设施的站点长时间候车。',
    stampDesignId: 'otaru-canal',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=41.92601%2C143.24462',
    recommendedDurationMin: 120,
    estimatedCostJpy: 300,
    seasonSuitability: 'summer',
  },

  // 33 · 角岛大桥与角岛灯塔，另列本州最西端毘沙之鼻支线
  // [灯塔参观](https://www.tokokai.org/tourlight/tourlight11/)
  // [蓝线交通2026年10月时刻表](https://www.blueline-bus.com/wp-content/uploads/2026/10/BLT00_20261001new.pdf#page=43)
  // [环线乘车说明](https://www.blueline-bus.com/faq/)
  // [JR特牛站](https://timetable.jr-odekake.net/station-timetable/3923024001?date=20261219)
  // [本州最西端交通](https://www.city.shimonoseki.lg.jp/site/honshu-yontan/1026.html)
  // [本州四端开放时间](https://www.honshuyontan.com/shimonoseki) [坐标](https://en.wikipedia.org/wiki/Tsunoshima_Lighthouse)
  {
    id: 'poi-ml-tsunoshima-lighthouse',
    nameZh: '角岛大桥与角岛灯塔 · 翡翠蓝日本海',
    nameJa: '角島大橋・角島灯台・角島灯台公園',
    region: 'chugoku-shikoku',
    prefecture: '山口县',
    city: '下关市',
    lat: 34.352472,
    lng: 130.841028,
    category: 'nature',
    secondaryCategories: ['transit'],
    works: [],
    animeScene:
      '角岛大桥横穿翡翠蓝色的浅海，西端灯塔保留明治时代未经外墙涂装的花岗岩质感。沿105级螺旋楼梯登高，向西北看日本海，回头向东看岛上草地、渔村和大桥方向。蓝天与浅色海床让这里的海水呈现层层绿色。',
    bestTime:
      '4–6月和9–10月晴天10:00–15:00，正午阳光适合拍海水颜色。搭公共交通建议优先选择上午入岛，避免最后一班返程。',
    access:
      'JR山阴本线特牛站读作こっとい，出站换蓝线交通滝部・特牛～角島线至灯台公園前，步行约5分钟。2026年10月1日起常规班表中，特牛站08:17、10:50、12:08、14:26出发，分别08:53、11:31、12:49、15:07到灯塔公园前。也可从滝部站上车。大桥本州侧取景可在ホテル西長門リゾート入口附近另行安排。',
    openingHours:
      '灯塔3–9月09:00–17:00，10月至次年2月09:00–16:30，结束前20分钟停止入场。成人参观捐款300日元。大桥及开放的海岸公园可自由通行，景观拍摄宜在日间进行。',
    closedDays:
      '灯塔通常无固定周休日，强风、雷雨及维修时停登。角岛灯塔不执行其他多数登塔灯塔的中午休业。巴士8月13日至16日及12月29日至1月3日采用周末节假日时刻。',
    tips:
      '从灯台公園前乘环线经尾山憩の家返回，12:49、15:07、17:09发车的班次分别约13:32、15:55、17:47到特牛站，成人单程470日元。18:46及部分工作日19:32到达灯塔公园的班次终到岛内，不能作为返站车。预留JR接续余量。强风可能封桥，严禁在桥面停车拍照。真正的本州最西端为下关市毘沙之鼻，开放约08:00至日落，从JR吉见站另约车辆单程25分钟，建议另排半日。',
    planB:
      '登塔关闭而桥梁仍正常通行时，在开放的灯塔公园外侧短暂看海并提前返站。大桥发布强风管制时留在本州侧的道之站北浦街道ほうほく，或直接返回下关，不等到天黑再找回程车辆。',
    stampDesignId: 'dogo-onsen',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.352472%2C130.841028',
    recommendedDurationMin: 150,
    estimatedCostJpy: 300,
    seasonSuitability: 'summer',
  },

  // 34 · 出云日御碕灯塔
  // [燈光会](https://www.tokokai.org/tourlight/tourlight12/)
  // [出云观光协会](https://www.izumo-kankou.gr.jp/special/677)
  // [一畑巴士日御碕线](https://bus.ichibata.co.jp/rosen/hinomisaki/)
  // [2027年元旦至3日班表](https://bus.ichibata.co.jp/media/6ed89e4aaeeffcfeb1ab0d050c000a4d.pdf)
  // [岛根县道路复旧](https://www.pref.shimane.lg.jp/press_release/2026/yuvqwefnv34a.html)
  // [坐标](https://mapcarta.com/37373680)
  {
    id: 'poi-ml-hinomisaki-lighthouse',
    nameZh: '出云日御碕灯塔 · 日本最高石造灯塔与断崖夕阳',
    nameJa: '出雲日御碕灯台',
    region: 'chugoku-shikoku',
    prefecture: '岛根县',
    city: '出云市',
    lat: 35.43375,
    lng: 132.62927,
    category: 'nature',
    works: [],
    animeScene:
      '岛根半岛西端的白色灯塔，1903年点灯，塔高43.65米，是日本最高的石造灯塔。登上灯塔可向西看日本海，向北看岩礁与海鸟，沿开放的断崖步道还能拍到白塔、黑色岩层与日落染红的海面。',
    bestTime:
      '春秋晴天14:00左右从出云大社方向前往，先登塔再在外部观景区等候夕阳。冬季日落较早，夏季日落往往晚于灯塔站的常规末班车。',
    access:
      'JR出云市站乘一畑巴士日御碕线约1小时至日御碕灯台站，步行约5分钟。也可从出云大社巴士总站换乘。若乘到日御碕或日御碕神社附近下车，至灯塔需多走约15分钟，注意回程站点差异。',
    openingHours:
      '全年上午09:00–12:00。3–9月周末、节假日、黄金周及8月10日至19日下午13:00–17:00，普通平日13:00–16:30。10月至次年2月下午13:00–16:30。上午及下午均提前20分钟停止入场。',
    closedDays:
      '通常全年参观，自2026年3月起12:00–13:00暂停登塔、盖章和受付。强风、雷雨及设备维护时临时停登。县道大社日御碕线灾后复旧工程仍在进行，出发前检查道路限制及巴士改道公告。',
    tips:
      '灯塔内部为石砌外壁与砖砌内壁的双层结构，楼梯较陡。日御碕灯台站现行返程班次为09:07、12:31、14:17、16:17、18:07，部分班次需在大社地区继续换车。2027年1月1日至3日约09:00–16:00大社地区改用道之站大社ご縁広場内的临时吉兆馆站。看夕阳前先核对当天日落和返程，崖边阵风大，不跨护栏。',
    planB:
      '强风无法登塔时可看开放中的灯塔资料展示室，或前往日御碕神社。若沿海道路出现临时管制，留在出云大社和岛根县立古代出云历史博物馆周边，按各设施实际开放日期安排。',
    stampDesignId: 'dogo-onsen',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.43375%2C132.62927',
    recommendedDurationMin: 150,
    estimatedCostJpy: 300,
    seasonSuitability: 'all',
  },
];
