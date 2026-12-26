import type { Spot, SpotWorkRef } from '../../types/travel';

/**
 * 日本 2027 冬夏双季音乐巡礼扩展。
 *
 * 经纬度采用项目指定值，复合地点以 access 描述各自入口。
 * 已在内存中核对本批 16 个 ID、坐标、地图链接及 20 条作品引用。
 * 内联资料未包含既有 484 处坐标，跨表检查由 assertMusicPilgrimageDisjoint 提供。
 * 本次环境没有可用的内置 web_search，未独立联网复核，也未运行 tsc。
 * 历史活动与取景关联依据随附资料编排，画面对照位置不代表主创公布的精确机位。
 */

type MusicWorkId =
  | 'kamitsubaki-studio'
  | 'kamitsubaki-city'
  | 'albemuth-sinsekai'
  | 'yorushika'
  | 'atarayo'
  | 'bokuyaba';

const MUSIC_WORK_REFS: {
  [K in MusicWorkId]: SpotWorkRef & { workId: K };
} = {
  'kamitsubaki-studio': {
    workId: 'kamitsubaki-studio',
    titleZh: '神椿工作室（花谱・理芽・ヰ世界情緒・V.W.P）',
    titleJa: 'KAMITSUBAKI STUDIO',
    tier: 2,
    tags: ['music', 'scenic'],
  },
  'kamitsubaki-city': {
    workId: 'kamitsubaki-city',
    titleZh: '神椿市建设中。',
    titleJa: '神椿市建設中。',
    tier: 2,
    tags: ['music', 'mystery', 'scenic'],
  },
  'albemuth-sinsekai': {
    workId: 'albemuth-sinsekai',
    titleZh: '明透・存流（Albemuth / SINSEKAI）',
    titleJa: 'Albemuth（明透・存流）',
    tier: 3,
    tags: ['music'],
  },
  yorushika: {
    workId: 'yorushika',
    titleZh: '夜鹿（Yorushika）',
    titleJa: 'ヨルシカ',
    tier: 2,
    tags: ['music', 'literature', 'scenic'],
  },
  atarayo: {
    workId: 'atarayo',
    titleZh: '可惜夜（Atarayo）',
    titleJa: 'あたらよ',
    tier: 3,
    tags: ['music', 'romance'],
  },
  bokuyaba: {
    workId: 'bokuyaba',
    titleZh: '我心里危险的东西（《僕は…》联动）',
    titleJa: '僕の心のヤバイやつ',
    tier: 3,
    tags: ['romance', 'music'],
  },
};

/** 为每个地点创建独立的作品引用及标签数组。 */
function work(id: MusicWorkId): SpotWorkRef {
  const source = MUSIC_WORK_REFS[id];

  return {
    ...source,
    tags: [...source.tags],
  };
}

export const MUSIC_PILGRIMAGE_POIS: Spot[] = [
  // 神椿 KAMITSUBAKI STUDIO

  {
    id: 'poi-music-shibuya-parco-35d',
    nameZh: '涩谷 PARCO 与西班牙坂 · 3.5D 旧址',
    nameJa: '渋谷PARCO・スペイン坂（3.5D 跡地）',
    region: 'kanto',
    prefecture: '东京都',
    city: '涩谷区',
    lat: 35.6620,
    lng: 139.6987,
    category: 'pilgrimage',
    works: [work('kamitsubaki-studio'), work('kamitsubaki-city')],
    animeScene:
      '3.5D by KAMITSUBAKI STUDIO×PARCO 原旗舰空间与第 1 回花谱展的回访点。沿西班牙坂寻找花谱早期涩谷 Instagram 街景，再按理芽 Ins 诗作的照片比对扶梯斜线。',
    bestTime:
      '平日开馆后先看扶梯，午前从坡顶回看西班牙坂，店招和台阶还没有被人潮遮住。',
    access:
      '从涩谷站八公口过全向十字路口，沿中心街转入西班牙坂，上到坡顶后按 PARCO 标识走。',
    openingHours:
      '西班牙坂可全天步行。PARCO 室内按当日楼层营业时间开放。',
    closedDays: '街道无固定休息日，馆内随 PARCO 休馆。',
    tips:
      '在扶梯旁的平层取景，避开上下客区。旧展已经结束，出发前查看 PARCO 当期展讯和神椿官方活动公告。',
    planB:
      '馆内限制拍照时，在坡顶公共步道收一张台阶与招牌，再沿公园通往 MODI。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=35.6620,139.6987',
    recommendedDurationMin: 40,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  {
    id: 'poi-music-shibuya-modi-animate',
    nameZh: '涩谷 MODI 与 Animate 涩谷 · 神椿市联动线',
    nameJa: '渋谷モディ・アニメイト渋谷',
    region: 'kanto',
    prefecture: '东京都',
    city: '涩谷区',
    lat: 35.6612,
    lng: 139.7008,
    category: 'pilgrimage',
    works: [work('kamitsubaki-city'), work('kamitsubaki-studio')],
    animeScene:
      '《神椿市建设中。》「圣地たび」官方联动的涩谷两站。活动期间的「魔女の娘」等身立牌是回看当年活动照片时的重要识别点。',
    bestTime:
      '两店都开门后的平日上午。有预约场次时先去指定报到处。',
    access:
      '从涩谷站八公口沿公园通到 MODI，再步行到涩谷 BEAM 内的 Animate 涩谷店。两店分属不同建筑。',
    openingHours:
      'MODI 和 Animate 各按本店公布的时间营业，联动活动另有入场时段。',
    closedDays:
      '两馆各有休馆日，出行当天分别核对店铺公告。',
    tips:
      '地图点标在 MODI 一侧。立牌、集章和赠品仅限对应活动期，拍照范围以现场标牌为准。',
    planB:
      '错过活动期就逛 Animate 的音乐区，再走到 TOWER RECORDS 涩谷店找原声盘。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=35.6612,139.7008',
    recommendedDurationMin: 45,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  {
    id: 'poi-music-miyashita-park-north',
    nameZh: 'MIYASHITA PARK 北侧高架下',
    nameJa: 'MIYASHITA PARK 北街区・高架下',
    region: 'kanto',
    prefecture: '东京都',
    city: '涩谷区',
    lat: 35.6654,
    lng: 139.7016,
    category: 'pilgrimage',
    works: [work('kamitsubaki-studio')],
    animeScene:
      '理芽 Instagram 诗作与街拍的画面对照点。高架桥柱间一明一暗的空隙，将神南和原宿两段散步接在一起。',
    bestTime:
      '冬日下午侧光能拉长柱影，夏季日落前一小时等桥下和街面亮度接近。',
    access:
      '从涩谷站沿明治通往原宿，走到 MIYASHITA PARK 的 North 栋后，绕到铁路一侧的地面人行道。',
    openingHours:
      '公共人行道全天可走，商场和屋顶公园另有开放时间。',
    closedDays: '公共路段无固定休息日，遇施工按现场导行。',
    tips:
      '在北端人行道拓宽处朝涩谷方向回望，用最近的桥柱作画框。保留通行空间，避开车辆出入口。',
    planB:
      '桥下围挡时，从 North 栋外的公共步道拍列车掠过楼体的倒影，雨大就转去唱片店。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=35.6654,139.7016',
    recommendedDurationMin: 20,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  {
    id: 'poi-music-ebisu-gallery-al',
    nameZh: '惠比寿・代官山画廊 AL',
    nameJa: 'AL（恵比寿南・代官山）',
    region: 'kanto',
    prefecture: '东京都',
    city: '涩谷区',
    lat: 35.6472,
    lng: 139.7061,
    category: 'pilgrimage',
    works: [work('kamitsubaki-studio')],
    animeScene:
      '首个《理芽展》和第 1 回《ヰ世界情緒展》的举办空间。两场均为期间限定，今天走到门前，最先看到的会是当期展览的题签。',
    bestTime:
      '有展时选开放后的首个时段，离馆后留出午后步行到代官山的时间。',
    access:
      '从东急东横线代官山站或 JR 惠比寿站西口步行至惠比寿南的 AL。离馆后可续走至附近的代官山茑屋书店。',
    openingHours:
      '日常仅按当期画廊展公布的日期、时段和预约方式开放。',
    closedDays:
      '换展、布展及非公开活动期间不接待散客。',
    tips:
      '把两场旧展的主视觉存在手机里，在公共道路一侧对照建筑外观。现展拍摄须看当期规则。',
    planB:
      '休展时直接走到代官山 T-SITE，在茑屋书店找插画集和音乐杂志，再沿街散步。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=35.6472,139.7061',
    recommendedDurationMin: 45,
    seasonSuitability: 'all',
  },

  {
    id: 'poi-music-shibuya-studio-sola',
    nameZh: '涩谷神南 Studio Sola · ヰ世界情緒展Ⅱ 东京旧会场',
    nameJa: '神南 Studio Sola（ヰ世界情緒展Ⅱ 東京会場跡）',
    region: 'kanto',
    prefecture: '东京都',
    city: '涩谷区',
    lat: 35.6648,
    lng: 139.6996,
    category: 'pilgrimage',
    works: [work('kamitsubaki-studio')],
    animeScene:
      'ヰ世界情緒出道 5 周年《ヰ世界情緒展Ⅱ》的东京会场旧址。展览为期间限定，适合和惠比寿 AL 的首展记忆串成一条线。',
    bestTime:
      '白天看神南街景。有公开展览时按预约时间抵达。',
    access:
      '从涩谷 PARCO 沿公园通向代代木公园方向上坡，转入神南街区，再按当期活动地址找入口。',
    openingHours:
      '外街全天可步行。室内仅在主办方公告的公开场次开放。',
    closedDays: '没有公开活动时，工作室不开放参观。',
    tips:
      '在街角对照当年的展览海报和建筑轮廓，避开工作室入口及进出器材的通道。',
    planB:
      '没有场次就沿神南走到代代木第一体育馆外，换听 V.W.P 的现场作品。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=35.6648,139.6996',
    recommendedDurationMin: 15,
    seasonSuitability: 'all',
  },

  {
    id: 'poi-music-shinjuku-hs-crossing',
    nameZh: '都立新宿高校周边路口 ·《過去を喰らう》',
    nameJa: '東京都立新宿高等学校付近の交差点',
    region: 'kanto',
    prefecture: '东京都',
    city: '新宿区',
    lat: 35.6879,
    lng: 139.7042,
    category: 'pilgrimage',
    works: [work('kamitsubaki-studio')],
    animeScene:
      '花谱《過去を喰らう》MV 的实景比对路段。把新宿站东南口的阶梯和学校附近路口放在前后两张照片里，看高楼间的天光如何变窄。',
    bestTime:
      '周末白天或工作日午间，错开学生上学和放学时间。',
    access:
      '从 JR 新宿站东南口下阶梯，沿甲州街道往新宿四丁目方向走，到学校附近的公共路口。',
    openingHours: '公共人行道全天通行，巡礼仅限校外。',
    closedDays: '公共道路无固定休息日。',
    tips:
      '站在远离校门的人行道内侧，朝车站方向取斑马线、信号灯和楼群。避开学生与校内画面，过街时收起手机。',
    planB:
      '路口有学生集散时，回东南口阶梯旁的宽阔处拍扶手与楼群。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=35.6879,139.7042',
    recommendedDurationMin: 20,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  {
    id: 'poi-music-zepp-shinjuku',
    nameZh: 'Zepp Shinjuku · 东急歌舞伎町 Tower',
    nameJa: 'Zepp Shinjuku（TOKYO）・東急歌舞伎町タワー',
    region: 'kanto',
    prefecture: '东京都',
    city: '新宿区',
    lat: 35.6957,
    lng: 139.7006,
    category: 'pilgrimage',
    secondaryCategories: ['night-view'],
    works: [work('albemuth-sinsekai'), work('kamitsubaki-studio')],
    animeScene:
      '明透、存流组成的 Albemuth 在这里留下《罪と楽園》的演出记忆。SINSEKAI 的 MV 多在米山舞等创作者构建的架空深脊界都市展开，这一站看线下演出与视觉联动。',
    bestTime:
      '日落后看塔楼屏幕，演出日按票面的整列、开场时间抵达。',
    access:
      '从西武新宿站沿歌舞伎町一侧步行，或从 JR 新宿站东口前往东急歌舞伎町塔，循 Zepp Shinjuku 标志到地下会场。',
    openingHours:
      '广场可从公共步道观赏。演出厅按当日场次检票入场。',
    closedDays:
      '无演出的日期不设日常参观，联动影像随档期更换。',
    tips:
      '在广场边缘把塔楼屏幕和 Zepp 标识收入画面。购票前核对场馆全名、整理番号与饮料费规定。',
    planB:
      '没有演出票就在塔外看夜景，搭 JR 山手线到涩谷翻找 Albemuth 的实体唱片。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=35.6957,139.7006',
    recommendedDurationMin: 30,
    seasonSuitability: 'all',
  },

  {
    id: 'poi-music-yoyogi-national-gym',
    nameZh: '国立代代木竞技场第一体育馆',
    nameJa: '国立代々木競技場 第一体育館',
    region: 'kanto',
    prefecture: '东京都',
    city: '涩谷区',
    lat: 35.6674,
    lng: 139.7001,
    category: 'pilgrimage',
    works: [work('kamitsubaki-studio')],
    animeScene:
      '2024 年 1 月 13 日 V.W.P《現象Ⅱ -魔女拡成-》和 14 日花谱《怪歌》先后登台。两场大型专场把同一座悬索屋顶写进了神椿的演出史。',
    bestTime:
      '冬季午后从原宿侧看屋顶侧光，夏季傍晚从神南方向步行抵达。',
    access:
      '从 JR 原宿站或地铁明治神宫前〈原宿〉站往代代木公园方向走，认准第一体育馆的活动入口。',
    openingHours:
      '外围公共步道可看建筑，馆内按比赛和演出日程开放。',
    closedDays:
      '无活动时不设常规内场参观，布撤场可能临时封路。',
    tips:
      '从原宿侧公共步道斜看两根主柱和屋面弧线。演出日先确认票面入口，散场时不要停在通道中拍照。',
    planB:
      '围栏挡住近景时就退到原宿侧看屋顶全景，再从车站转往新宿。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=35.6674,139.7001',
    recommendedDurationMin: 30,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // 夜鹿 ヨルシカ

  {
    id: 'poi-music-toyama-etchu-kokubu',
    nameZh: 'JR 冰见线越中国分站 · 海边无人站',
    nameJa: 'JR氷見線 越中国分駅',
    region: 'chubu',
    prefecture: '富山县',
    city: '高冈市',
    lat: 36.8091,
    lng: 137.0439,
    category: 'pilgrimage',
    secondaryCategories: ['transit', 'nature'],
    works: [work('yorushika')],
    animeScene:
      '《ただ君に晴れ》MV 的无人站月台与海景车窗比对点。从越中国分搭往冰见方向的下一班车，沿海一站就是雨晴。',
    bestTime:
      '夏季晴天上午看海天分界，冬季空气通透时留意富山湾对岸的立山连峰。',
    access:
      '从 JR 高冈站乘冰见线往冰见，在越中国分下车。若要下车拍月台，先查清下一班往雨晴的时间。',
    openingHours:
      '按列车时刻安排乘降和候车，站内拍摄须遵守铁路规定。',
    closedDays:
      '通常每日行车，冬季强风、降雪可能导致停运。',
    tips:
      '候车时在安全线内侧把站名牌放在画面边缘。往冰见坐前进方向右侧，回高冈坐左侧，车开后再拍海。',
    planB:
      '班距过长就留在车上，拍完沿海段直接在雨晴下车。停运时留在高冈等待铁路公告。',
    stampDesignId: 'gifu-sweets',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=36.8091,137.0439',
    recommendedDurationMin: 25,
    seasonSuitability: 'all',
  },

  {
    id: 'poi-music-tachikawa-showa-kinen',
    nameZh: '立川国营昭和纪念公园与根川绿道',
    nameJa: '国営昭和記念公園・根川緑道',
    region: 'kanto',
    prefecture: '东京都',
    city: '立川市',
    lat: 35.7109,
    lng: 139.3945,
    category: 'pilgrimage',
    secondaryCategories: ['nature'],
    works: [work('yorushika')],
    animeScene:
      '《春泥棒》MV 的两处原型比对点。公园「みんなの原っぱ」看大榉树独立在草地上的轮廓，根川绿道看樱树从两岸伸向水面的角度。',
    bestTime:
      '冬天午后看树枝的层次，夏天上午拍满树浓绿。樱花镜头要等当地春季花期。',
    access:
      '从 JR 西立川站经西立川口入园。根川绿道另在立川南侧，可经立川南站换多摩单轨至柴崎体育馆站。',
    openingHours:
      '公园通常 9:30 开园，冬季常规闭园时间为 16:30，夏季按当日园历。根川绿道为开放步道。',
    closedDays:
      '公园年末年初及部分检修日休园，具体日期查园历。绿道无固定休息日。',
    tips:
      '地图点对应公园一侧。站在大草坪边缘拍下完整树冠，再去根川小桥桥头沿水流方向拍倒影。两处之间要留转车时间。',
    planB:
      '休园时从柴崎体育馆站直接走根川绿道，取小桥、树影和水面三层构图。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=35.7109,139.3945',
    recommendedDurationMin: 150,
    estimatedCostJpy: 450,
    seasonSuitability: 'all',
  },

  {
    id: 'poi-music-nerima-sekimachi',
    nameZh: '练马关町 · 武藏关与上石神井街区',
    nameJa: '練馬区関町・武蔵関駅〜上石神井駅',
    region: 'kanto',
    prefecture: '东京都',
    city: '练马区',
    lat: 35.7267,
    lng: 139.5836,
    category: 'pilgrimage',
    works: [work('yorushika')],
    animeScene:
      '从 n-buna 在练马一带生活的创作线索出发，用《诗书与咖啡》《斜阳》和《エルマ》串起商店街、铁道口和回家路。这里按街区氛围选景。',
    bestTime:
      '冬季在落日前一小时进街，夏季等商店灯亮起、天空还带着蓝色时再走。',
    access:
      '乘西武新宿线至上石神井站，从南口往关町方向走到武藏关站。下一段去东伏见可搭一站普通列车。',
    openingHours:
      '公共街巷全天可走，咖啡店按各店营业时间开放。',
    closedDays: '街道无固定休息日，商店各自定休。',
    tips:
      '从远离道口的公共步道取栏杆和沿街招牌，列车通过时留在安全区域。只走公共街区，不寻找私人住址。',
    planB:
      '下雨时搭普通列车到武藏关，从车窗观察沿线屋顶，再去站前咖啡店听完整张专辑。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=35.7267,139.5836',
    recommendedDurationMin: 55,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  {
    id: 'poi-music-higashifushimi-viaduct',
    nameZh: '西东京・东伏见高架桥',
    nameJa: '東伏見の高架橋周辺',
    region: 'kanto',
    prefecture: '东京都',
    city: '西东京市',
    lat: 35.7294,
    lng: 139.5646,
    category: 'pilgrimage',
    works: [work('yorushika')],
    animeScene:
      '《八月、某、月明かり》相关 MV 影像中的高架桥实景比对线索。傍晚从桥侧看过去，桥面、护栏与街灯会在远处汇到一起。',
    bestTime:
      '夏季日落前二十分钟抵达，等第一批路灯亮起。冬季提早到场看桥下光线。',
    access:
      '乘西武新宿线普通列车到东伏见站，从南口出站，沿公共步道走到高架桥一带。',
    openingHours:
      '公共步道全天可通行，建议天黑前确认回站路线。',
    closedDays:
      '无固定休息日，施工封闭时遵从绕行标志。',
    tips:
      '从桥侧人行道宽处沿桥面纵向取景，把一盏路灯留在近处。夜景可用手机夜拍模式，避开车道和检修区域。',
    planB:
      '桥侧受限时退到车站前公共空间，用路灯和电车窗光记录傍晚。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=35.7294,139.5646',
    recommendedDurationMin: 25,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  {
    id: 'poi-music-yokosuka-sarushima',
    nameZh: '横须贺・猿岛红砖要塞',
    nameJa: '猿島公園・猿島砲台跡',
    region: 'kanto',
    prefecture: '神奈川县',
    city: '横须贺市',
    lat: 35.2862,
    lng: 139.6941,
    category: 'pilgrimage',
    secondaryCategories: ['nature'],
    works: [work('yorushika')],
    animeScene:
      '《パレード》MV 的东京湾无人岛实景线索。沿要塞遗迹两侧石壁间的木栈道上行，覆着青苔的石墙逐渐让出红砖拱洞，隧道另一端只剩一小块亮光。',
    bestTime:
      '优先选上午的船，趁步道人少看砖拱。冬季末班返航较早，夏季林下湿热。',
    access:
      '从京急横须贺中央站步行约 15 分钟至三笠栈桥，在三笠总站办好乘船手续，渡轮约 10 分钟抵岛。',
    openingHours:
      '只在当日航班允许的白天时段游览。上岛时先确认返航末班，尽量搭前一班回程。',
    closedDays:
      '强风、高浪或设施检修可能导致停航或局部封闭，出发前查运营方公告。',
    tips:
      '在木栈道靠近砖隧道入口的宽处，隔着拱门对准出口。石面湿滑，留在开放游径内，船费和入园费分别核算。',
    planB:
      '停航时从三笠公园岸边望向猿岛，沿港边散步或参观当天开放的纪念舰三笠。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=35.2862,139.6941',
    recommendedDurationMin: 150,
    seasonSuitability: 'all',
  },

  {
    id: 'poi-music-mitaka-yumeno-gallery',
    nameZh: '三鹰・ユメノギャラリー',
    nameJa: 'ユメノギャラリー（三鷹）',
    region: 'kanto',
    prefecture: '东京都',
    city: '三鹰市',
    lat: 35.7026,
    lng: 139.5637,
    category: 'pilgrimage',
    works: [work('yorushika')],
    animeScene:
      '《靴の花火》MV 关联的画廊空间线索。带着画面里的窗光和墙面构图走到三鹰，室内探访以当期公开展讯为准。',
    bestTime:
      '有公开展览时选午后场，离开后沿玉川上水散步。',
    access:
      '在 JR 三鹰站南口下车，以站东侧为步行起点。进馆前用主办方当期展讯确认名称、门牌和入口。',
    openingHours:
      '按具体展览公布的开放时间和预约场次入场。',
    closedDays:
      '无公开展讯时只安排三鹰站周边散步，换展日不安排入馆。',
    tips:
      '地图点用于街区定位。馆内先确认能否拍摄，拍空墙上光线的边界，避开展品和访客。',
    planB:
      '没有可参观的展览时，从三鹰站南口沿「風の散歩道」往井之头公园方向走，记录水面和树影。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=35.7026,139.5637',
    recommendedDurationMin: 35,
    seasonSuitability: 'all',
  },

  // 可惜夜 あたらよ

  {
    id: 'poi-music-odaiba-decks',
    nameZh: '台场 DECKS Tokyo Beach · 海湾舞台',
    nameJa: 'デックス東京ビーチ・シーサイドデッキ',
    region: 'kanto',
    prefecture: '东京都',
    city: '港区',
    lat: 35.6290,
    lng: 139.7757,
    category: 'pilgrimage',
    secondaryCategories: ['night-view'],
    works: [work('atarayo')],
    animeScene:
      '可惜夜（あたらよ）发行纪念 Mini Live 举办地。沿面海露台走一段，回想临时舞台散场后，彩虹大桥和对岸灯火仍留在身后的景象。',
    bestTime:
      '日落前三十分钟到海滨，天色转蓝时上露台看桥灯与船影。',
    access:
      '百合海鸥号台场海滨公园站步行约 2 分钟，或从临海线东京电讯港站步行约 5 分钟到 DECKS。',
    openingHours:
      '商场、海侧露台和活动区分别按当天公告开放，演出按主办方时刻入场。',
    closedDays:
      '随商场休馆，强风或包场时露台可能局部关闭。',
    tips:
      '从海侧三层步道找正对彩虹大桥的位置，用栏杆压住画面下缘。Mini Live 是过往活动，当天有无演出另查档期。',
    planB:
      '露台关闭时改到室内临海餐厅看夜景。天气允许也可沿台场海滨公园散步。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=35.6290,139.7757',
    recommendedDurationMin: 50,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  {
    id: 'poi-music-senzokuike-bokuyaba',
    nameZh: '大田区・洗足池公园 ·《僕は…》联动',
    nameJa: '洗足池公園（僕の心のヤバイやつ）',
    region: 'kanto',
    prefecture: '东京都',
    city: '大田区',
    lat: 35.6015,
    lng: 139.6914,
    category: 'pilgrimage',
    secondaryCategories: ['nature'],
    works: [work('atarayo'), work('bokuyaba')],
    animeScene:
      '可惜夜为《我心里危险的东西》第 2 季献唱片头曲《僕は…》。这里沿动画关联的洗足池畔散步，听歌时可从第 1 季夜鹿的《斜陽》接过来。',
    bestTime:
      '冬日下午看水鸟和低斜的阳光，夏季清晨沿树荫走到池月桥。',
    access:
      '东急池上线洗足池站出站即见中原街道，经信号灯过街即达池畔，从船屋旁接入环池步道。',
    openingHours:
      '公园通常全天开放，游船、图书馆等设施各有开放时间。',
    closedDays:
      '公园无固定休园日，步道维护及附属设施休息日另计。',
    tips:
      '从船屋旁的公共步道朝池心看，再从池月桥桥头沿岸取景。这是动画与主题曲的联动线路，不把公园标成乐队 MV 拍摄地。',
    planB:
      '雨天缩短环湖路程，先查洗足池图书馆开放情况，或回站乘池上线去五反田。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=35.6015,139.6914',
    recommendedDurationMin: 50,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },
];

/**
 * 对既有地点与本批音乐巡礼地点进行交叉查重。
 * existing 接收尚未追加 MUSIC_PILGRIMAGE_POIS 的基础地点表。
 * 经纬度按数值生成键，消除小数末尾零造成的字符串差异。
 * 出现重复 ID 或重复坐标时，错误信息包含涉及的地点标识。
 */
export function assertMusicPilgrimageDisjoint(
  existing: readonly Pick<Spot, 'id' | 'lat' | 'lng'>[],
): void {
  const ids = new Set<string>();
  const owners = new Map<string, string>();

  for (const { id, lat, lng } of existing) {
    ids.add(id);
    owners.set(`${lat},${lng}`, id);
  }

  for (const { id, lat, lng } of MUSIC_PILGRIMAGE_POIS) {
    if (ids.has(id)) {
      throw new Error(`音乐巡礼点位 ID 重复 ${id}`);
    }

    const key = `${lat},${lng}`;
    const other = owners.get(key);

    if (other !== undefined) {
      throw new Error(`音乐巡礼点位 ${id} 与 ${other} 共用坐标 ${key}`);
    }

    ids.add(id);
    owners.set(key, id);
  }
}
