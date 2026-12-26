/**
 * 日本 2027 冬夏双季音乐巡礼歌单。
 *
 * 共 4 章、33 条曲目记录、27 个不同地点。
 * 每章的地点清单同时限定该章曲目可以引用的 POI。
 * 演出场馆、期间限定活动、影像对照和沿途选听分别标记。
 * 歌单记录曲名与旅行关联，不包含音频或歌词。
 */

export type MusicArtistGroupId =
  | 'kamitsubaki'
  | 'sinsekai'
  | 'yorushika'
  | 'atarayo';

const CHAPTER_POIS = {
  kamitsubaki: [
    'poi-music-ebisu-gallery-al',
    'poi-kanto-shibuya-scramble',
    'poi-music-shibuya-modi-animate',
    'poi-music-shibuya-parco-35d',
    'poi-gem-shibuya-tower-vinyl',
    'poi-music-miyashita-park-north',
    'poi-music-shibuya-studio-sola',
    'poi-music-yoyogi-national-gym',
    'poi-deep-shinjuku-south',
    'poi-music-shinjuku-hs-crossing',
    'poi-music-zepp-shinjuku',
    'poi-deep-budokan-tayasumon',
    'poi-kanto-kaihin-makuhari',
  ],
  sinsekai: [
    'poi-gem-shibuya-tower-vinyl',
    'poi-music-zepp-shinjuku',
  ],
  yorushika: [
    'poi-music-toyama-etchu-kokubu',
    'poi-ocean-toyama-amaharashi',
    'poi-music-tachikawa-showa-kinen',
    'poi-music-mitaka-yumeno-gallery',
    'poi-music-nerima-sekimachi',
    'poi-music-higashifushimi-viaduct',
    'poi-music-yokosuka-sarushima',
    'poi-chubu-tokoname-yakimono',
    'poi-cs-iyo-shimonada',
    'poi-tohoku-hanamaki-dowamura',
    'poi-gem-shibuya-tower-vinyl',
  ],
  atarayo: [
    'poi-music-senzokuike-bokuyaba',
    'poi-kanto-shimokitazawa-shelter',
    'poi-kanto-odaiba-seaside',
    'poi-music-odaiba-decks',
  ],
} as const;

type ChapterPoiId<G extends MusicArtistGroupId> =
  (typeof CHAPTER_POIS)[G][number];

type MusicSpotRelation =
  | 'mv-comparison'
  | 'photo'
  | 'exhibition'
  | 'live'
  | 'campaign'
  | 'anime'
  | 'literature'
  | 'listening';

interface MusicReferenceLink {
  readonly label: string;
  readonly url: string;
}

export interface MusicTrackSpotLink<
  G extends MusicArtistGroupId = MusicArtistGroupId,
> {
  /** 曲目日文名称。 */
  readonly titleJa: string;

  /** 指定演唱版本时记录艺人名，仅按曲名选听时不推断署名。 */
  readonly artist?: string;

  /** 依照该曲目的建议探访顺序排列，至少关联一个真实地点。 */
  readonly poiIds: readonly [ChapterPoiId<G>, ...ChapterPoiId<G>[]];

  /**
   * mv-comparison 对应音乐影像的实景比对线索。
   * photo 对应艺人公开照片与社交平台作品。
   * exhibition 对应历史展览空间。
   * live 对应艺人的线下演出场馆。
   * campaign 对应期间限定的官方企划。
   * anime 对应动画、电影与主题曲之间的关联。
   * literature 对应作品的文学来源。
   * listening 对应旅行途中按氛围选择的听歌位置。
   */
  readonly relation: MusicSpotRelation;

  /** 曲目与旅行地点的关联说明。 */
  readonly note: string;

  /** 可公开抵达的观察位置、取景方向或构图建议。 */
  readonly viewpoint: string;
}

export type MusicArtistChapter = {
  [G in MusicArtistGroupId]: {
    readonly id: G;
    readonly titleZh: string;
    readonly titleJa: string;
    readonly summary: string;
    readonly poiIds: (typeof CHAPTER_POIS)[G];
    readonly routeNotes: readonly string[];
    readonly tracks: readonly MusicTrackSpotLink<G>[];
    readonly tips: readonly string[];
    readonly links: readonly MusicReferenceLink[];
  };
}[MusicArtistGroupId];

export const MUSIC_PILGRIMAGE_CHAPTERS: readonly MusicArtistChapter[] = [
  {
    id: 'kamitsubaki',
    titleZh: '神椿 · 花谱、理芽、ヰ世界情緒、V.W.P 与神椿市建设中。',
    titleJa: 'KAMITSUBAKI STUDIO・神椿市建設中。',
    summary:
      '从惠比寿的展览空间走到涩谷街头，再回看花谱与 V.W.P 登台的几座场馆。沿途选曲串起早期街拍、个人展览、神椿市企划和大型演出。场馆关联记录的是演出经历，不据此推定当天的完整曲单。',
    poiIds: CHAPTER_POIS.kamitsubaki,
    routeNotes: [
      '惠比寿与涩谷留半天。先到 AL，再从代官山乘东横线到涩谷。走过全向十字路口，依次到 MODI、Animate 和西班牙坂顶的 PARCO。',
      '从 PARCO 到 TOWER RECORDS 涩谷店，顺着铁路走到 MIYASHITA PARK 北侧，转入神南看 Studio Sola，最后从原宿侧看代代木第一体育馆。画廊有预约时按入场时段调整顺序。',
      '新宿留到另一个傍晚。从新宿站南口绕至东南口阶梯，走到都立新宿高校周边路口。回到车站东侧后向北穿过靖国通，到歌舞伎町塔看 Zepp。',
      '九段下和海滨幕张分开安排。前者从田安门走到日本武道馆，后者从海滨幕张站走到幕张展览馆的活动大厅。',
      '冬季将室外照片安排在下午较早时段，入夜后再去唱片店和歌舞伎町。夏季把代代木体育馆的屋顶留给傍晚，避开正午长距离步行。',
    ],
    tracks: [
      {
        titleJa: '食虫植物',
        artist: '理芽',
        poiIds: ['poi-music-ebisu-gallery-al'],
        relation: 'exhibition',
        note:
          '从首个《理芽展》走起，回看平面视觉如何进入展厅。离开画廊后可以在代官山继续找插画集和音乐杂志。',
        viewpoint:
          '在 AL 门前公共道路一侧，把入口题签与整面外墙一起收入画面。馆内拍摄遵守当期展览规定。',
      },
      {
        titleJa: '糸',
        artist: '花譜',
        poiIds: ['poi-kanto-shibuya-scramble'],
        relation: 'listening',
        note:
          '把花谱早期的涩谷街景放回真实人流里听。从车站走到十字路口，再沿公园通往神南。',
        viewpoint:
          '留在八公广场一侧，隔着斑马线看对面楼顶的屏幕，等人群散开再拍。',
      },
      {
        titleJa: '歌姫',
        artist: 'V.W.P',
        poiIds: ['poi-music-shibuya-modi-animate'],
        relation: 'campaign',
        note:
          '串起《神椿市建设中。》「聖地たび」的两处历史联动点，回顾「魔女の娘」角色视觉。',
        viewpoint:
          '在 MODI 外看公园通转角，再步行去涩谷 BEAM。对照当年等身立牌照片时先认建筑和楼层。',
      },
      {
        titleJa: '魔女',
        artist: '花譜',
        poiIds: ['poi-music-shibuya-parco-35d'],
        relation: 'exhibition',
        note:
          '从第 1 回花谱展回望 3.5D by KAMITSUBAKI STUDIO×PARCO 旧址，重走花谱早期的涩谷散步线。',
        viewpoint:
          '站在西班牙坂顶端朝下拍台阶与两侧招牌，再回身看 PARCO 外墙。',
      },
      {
        titleJa: 'ヰ世界の宝石譚',
        artist: 'ヰ世界情緒',
        poiIds: ['poi-gem-shibuya-tower-vinyl'],
        relation: 'listening',
        note:
          '在唱片店给这段展览回访留一点时间，寻找ヰ世界情緒的实体盘，留意封面插画和装帧。',
        viewpoint:
          '从店外人行道看红黄招牌，进店后按艺人名找唱片，拍摄遵守店规。',
      },
      {
        titleJa: 'ピルグリム',
        artist: '理芽',
        poiIds: [
          'poi-music-shibuya-parco-35d',
          'poi-music-miyashita-park-north',
        ],
        relation: 'photo',
        note:
          '用理芽 Instagram 诗作的两类照片串起商场扶梯和铁路高架，走一段她笔下的涩谷。',
        viewpoint:
          '在扶梯旁平层拍斜线，到了北侧高架下再沿桥柱纵向回望涩谷，比较两张照片的消失点。',
      },
      {
        titleJa: 'シリウスの心臓',
        artist: 'ヰ世界情緒',
        poiIds: [
          'poi-music-ebisu-gallery-al',
          'poi-music-shibuya-studio-sola',
        ],
        relation: 'exhibition',
        note:
          '把惠比寿 AL 的第一回个展和神南的 5 周年《ヰ世界情緒展Ⅱ》放在一起看。两次展览均为期间限定。',
        viewpoint:
          '两处都从街道一侧平视入口，用相近的画幅记录两次展览所在的街区。没有公开活动时留在外街。',
      },
      {
        titleJa: '輪廻',
        artist: 'V.W.P',
        poiIds: ['poi-music-yoyogi-national-gym'],
        relation: 'live',
        note:
          '2024 年 1 月连续两晚，V.W.P《現象Ⅱ -魔女拡成-》和花谱《怪歌》先后在第一体育馆举行。',
        viewpoint:
          '在原宿侧公共步道向场馆斜看，留出两座主柱之间完整的悬索曲线。冬季午后适合观察屋顶的阴影。',
      },
      {
        titleJa: '過去を喰らう',
        artist: '花譜',
        poiIds: [
          'poi-deep-shinjuku-south',
          'poi-music-shinjuku-hs-crossing',
        ],
        relation: 'mv-comparison',
        note:
          '从新宿站南口联动点转到东南口阶梯，接上 MV 的校外路口线索。两处之间可以沿甲州街道步行。',
        viewpoint:
          '先从阶梯下方侧拍扶手，再在学校对面人行道朝车站方向拍信号灯与楼群，避开校门和学生。',
      },
      {
        titleJa: '幽ノ楽園',
        artist: 'Albemuth',
        poiIds: ['poi-music-zepp-shinjuku'],
        relation: 'live',
        note:
          '从神椿的新宿路线转入明透与存流的《罪と楽園》演出记忆，继续探访深脊界的线下演出空间。',
        viewpoint:
          '从广场边缘看歌舞伎町塔的屏幕，再到 Zepp 导视旁辨认地下入口。联动影像随活动档期更换。',
      },
      {
        titleJa: '不可解',
        artist: '花譜',
        poiIds: ['poi-deep-budokan-tayasumon'],
        relation: 'live',
        note:
          '沿 2022 年 8 月 24 日《不可解参（狂）》的入场方向走向日本武道馆，回望花谱首次武道馆专场。',
        viewpoint:
          '从九段下上九段坂，在田安门外取石垣与门洞，进门后再找武道馆屋顶。演出日避开整列队伍。',
      },
      {
        titleJa: 'アンサー',
        artist: '花譜',
        poiIds: ['poi-kanto-kaihin-makuhari'],
        relation: 'live',
        note:
          '从代代木《怪歌》接到幕张的《怪歌（再）》，把两次场馆回访合成一页。',
        viewpoint:
          '从海滨幕张站南口按「幕張メッセ」指示走，在通往イベントホール的步行连廊取建筑全景。',
      },
    ],
    tips: [
      '神椿没有可固定排入本线的常设咖啡厅或门店。出行前必查官网和官方 X 的 POP-UP、个展及预约公告，先核对城市、会期、入场抽选和时段，再锁定交通。',
      '官方线上周边店为 FINDME STORE by THINKR。按艺人或企划名检索，区分现货和受注生产，结账前核对日本时间截止日、发货批次与可配送地区。',
      '预售周边可能在旅行结束数月后发货。使用酒店收件前确认酒店政策及实际到货日期，长期预售优先选择能够稳定收件的地址。',
      '3.5D、理芽展、ヰ世界情緒展和神椿市联动均按历史活动记录。新一轮展览须重新确认会场，旧址探访以公开道路和现有营业空间为限。',
      '大型演出购票时核对电子票应用、手机号要求、同行者登记、本人确认和海外购票渠道。场馆外观探访与正式观演分别安排时间和预算。',
    ],
    links: [
      {
        label: 'KAMITSUBAKI STUDIO 官网',
        url: 'https://kamitsubaki.jp/',
      },
      {
        label: '神椿官方 X',
        url: 'https://x.com/kamitsubaki_jp',
      },
      {
        label: 'FINDME STORE by THINKR',
        url: 'https://findmestore.thinkr.jp/',
      },
      {
        label: '涩谷 PARCO 展览与活动',
        url: 'https://shibuya.parco.jp/',
      },
      {
        label: '国立代代木竞技场活动信息',
        url: 'https://www.jpnsport.go.jp/yoyogi/',
      },
      {
        label: '幕张展览馆活动日历',
        url: 'https://www.m-messe.co.jp/',
      },
    ],
  },

  {
    id: 'sinsekai',
    titleZh: '明透・存流 · 从唱片店走进深脊界',
    titleJa: 'Albemuth（明透・存流）／SINSEKAI',
    summary:
      '米山舞等创作者为明透、存流与 Albemuth 构建了架空的深脊界都市。涩谷这一站看封面和角色视觉，新宿这一站看真实演出空间与街头屏幕。',
    poiIds: CHAPTER_POIS.sinsekai,
    routeNotes: [
      '午后到 TOWER RECORDS 涩谷店，按明透、存流、Albemuth 三个名字分开找唱片，先听两人的独唱，再听组合曲。',
      '出店后乘 JR 山手线到新宿，从东口步行到东急歌舞伎町塔。把车窗里不断变换的楼群留给这一段歌单。',
      '入夜后在塔外看屏幕亮起，再循 Zepp 标志走到会场入口。演出日按票面整列，无票时留在公共区域。',
      '冬季可以在十七时前后进入夜景段，夏季按照实际日落时间推迟出发。若有演出票，全程以开场时间为先。',
    ],
    tracks: [
      {
        titleJa: 'スロウリー',
        artist: '明透',
        poiIds: ['poi-gem-shibuya-tower-vinyl'],
        relation: 'listening',
        note:
          '从明透的独唱开始。把独唱封面与组合封面并排看，留意角色在画面中的视线与色彩变化。',
        viewpoint:
          '从唱片店外的人行道斜看整块红黄招牌，等玻璃映出街对面的颜色。',
      },
      {
        titleJa: 'さよなら',
        artist: '存流',
        poiIds: ['poi-gem-shibuya-tower-vinyl'],
        relation: 'listening',
        note:
          '换到存流的独唱，记住两个人声各自的音色，再回听 Albemuth 的二重唱。',
        viewpoint:
          '离店后从街角回看橱窗，取一张店内暖光和街道反光叠在一起的照片。',
      },
      {
        titleJa: 'インソムニア',
        artist: 'Eve',
        poiIds: [
          'poi-gem-shibuya-tower-vinyl',
          'poi-music-zepp-shinjuku',
        ],
        relation: 'listening',
        note:
          '这一段选听 Eve 的版本，留给涩谷到新宿的短程列车。城市逐渐亮灯，车窗也慢慢变成一面镜子。',
        viewpoint:
          '从车窗看原宿、代代木一带楼房和灯光交替掠过，到站前收好耳机。',
      },
      {
        titleJa: 'アンダーキッズ',
        artist: 'ツユ',
        poiIds: ['poi-music-zepp-shinjuku'],
        relation: 'listening',
        note:
          '以ツユ的作品接入歌舞伎町夜景，在地面广场与地下会场之间感受空间和声音的变化。',
        viewpoint:
          '在塔前公共步道边缘把巨屏和路面倒影上下排列，避免拍到候场观众的正脸。',
      },
      {
        titleJa: '幽ノ楽園',
        artist: 'Albemuth',
        poiIds: ['poi-music-zepp-shinjuku'],
        relation: 'live',
        note:
          '回到明透与存流的二重唱，在《罪と楽園》演出场馆外听两条声线相遇。',
        viewpoint:
          '在不影响排队的位置记录 Zepp 门标和当日场次屏，馆内按演出规则收起设备。',
      },
      {
        titleJa: '新世界へ',
        poiIds: ['poi-music-zepp-shinjuku'],
        relation: 'listening',
        note:
          '把这首留给从会场回到街面的几分钟。走出灯光最亮的地方，再转身看整座塔。',
        viewpoint:
          '从西武新宿站一带的公共步道回望塔楼，取完整天际线收尾。',
      },
    ],
    tips: [
      '深脊界的高楼与街区多来自插画和动画创作。实际巡礼以演出足迹、视觉联动和唱片收藏为主。',
      '《インソムニア》《アンダーキッズ》《新世界へ》按路上选听收录，前两首分别选择 Eve 和ツユ的版本。《新世界へ》仅按指定曲名记录，演唱版本未获独立确认。',
      'Albemuth 的历史演出与明透、存流个人活动需要分别查询。2027 年出发前，以艺人和主办方发布的有效公告确认可参加的活动。',
      'Zepp Shinjuku 位于东急歌舞伎町塔地下。购买其他场次时留意东京各 Zepp 场馆之间的区别，另查入场饮料费、储物柜及再入场规则。',
    ],
    links: [
      {
        label: 'Zepp Shinjuku（TOKYO）场次',
        url: 'https://www.zepp.co.jp/hall/shinjuku/',
      },
      {
        label: '东急歌舞伎町塔',
        url: 'https://www.tokyu-kabukicho-tower.jp/',
      },
      {
        label: 'FINDME STORE by THINKR 实体唱片与周边',
        url: 'https://findmestore.thinkr.jp/',
      },
      {
        label: 'TOWER RECORDS 日本',
        url: 'https://tower.jp/',
      },
    ],
  },

  {
    id: 'yorushika',
    titleZh: '夜鹿 · 从富山湾的车窗到东京湾的砖拱',
    titleJa: 'ヨルシカ',
    summary:
      '沿冰见线看海，在东京西郊找树与高架，再乘船去猿岛。常滑从电影进入，花卷从宫泽贤治的小说进入，下滩则留给一首歌的时间。',
    poiIds: CHAPTER_POIS.yorushika,
    routeNotes: [
      '富山单独留半天。高冈搭冰见线到越中国分，往冰见方向再坐一站到雨晴。先看回程时刻，再决定下车拍月台还是连乘拍车窗。',
      '立川和三鹰走中央线。上午由西立川口入昭和纪念公园，出园后转往根川绿道，回立川乘中央线去三鹰。三鹰有预约时先锁定入馆时间。',
      '练马与西东京另排一个傍晚。从上石神井沿关町街区走到武藏关，再搭一站西武新宿线普通列车到东伏见看桥灯。',
      '横须贺独立留半天，从三笠栈桥往返猿岛。先确认当天首末航班，再决定从东京出发的时间。',
      '常滑、下滩和花卷分别随爱知、爱媛、岩手行程探访，回东京后可在涩谷唱片店重听整张专辑。',
      '冬天优先捕捉立山连峰、榉树枝条和下滩低斜的夕阳。夏天把草坪、海边和桥下的散步安排在清晨或傍晚。',
    ],
    tracks: [
      {
        titleJa: 'ただ君に晴れ',
        artist: 'ヨルシカ',
        poiIds: [
          'poi-music-toyama-etchu-kokubu',
          'poi-ocean-toyama-amaharashi',
        ],
        relation: 'mv-comparison',
        note:
          '把无人站、移动的车窗和静止的海岸分三次拍。越中国分到雨晴只有一站，适合用一段连续的车窗景色连接两处。',
        viewpoint:
          '越中国分站在安全线内侧以站名牌作前景。往冰见坐右窗，过站后向海拍。雨晴下车后从道之驿海侧观景台把女岩与海平线放进同一幅。',
      },
      {
        titleJa: '春泥棒',
        artist: 'ヨルシカ',
        poiIds: ['poi-music-tachikawa-showa-kinen'],
        relation: 'mv-comparison',
        note:
          '公园的大榉树和根川的樱花水岸分属两个地点。冬夏旅行照着树形与河道找构图，春季花开时再看画面里的粉白色。',
        viewpoint:
          '在「みんなの原っぱ」外缘正对大榉树，给树冠两侧留白。换到柴崎体育馆站附近的根川绿道，从小桥桥头顺水道取两岸交叠的枝条。',
      },
      {
        titleJa: '靴の花火',
        artist: 'ヨルシカ',
        poiIds: ['poi-music-mitaka-yumeno-gallery'],
        relation: 'mv-comparison',
        note:
          '三鹰的ユメノギャラリー是画廊空间的比对线索，先查当期公开展览，再安排室内探访。',
        viewpoint:
          '允许拍摄时，从室内窗侧斜向空墙，保留地面与墙角的交线。休展就到「風の散歩道」拍树影落在路面上的形状。',
      },
      {
        titleJa: '詩書きとコーヒー',
        artist: 'ヨルシカ',
        poiIds: ['poi-music-nerima-sekimachi'],
        relation: 'listening',
        note:
          '《诗书与咖啡》适合放在上石神井往武藏关的商店街一段。沿街找一家有临窗座位的咖啡店，给手账留出十几分钟。',
        viewpoint:
          '从商店街转角回看站前街道，用一排檐篷把视线引向远处的铁道。',
      },
      {
        titleJa: '斜陽',
        artist: 'ヨルシカ',
        poiIds: ['poi-music-nerima-sekimachi'],
        relation: 'listening',
        note:
          '沿西武新宿线追落日。作为《我心里危险的东西》第 1 季 OP，这首也能接到可惜夜的《僕は…》。',
        viewpoint:
          '在武藏关站附近的公共步道侧对铁路，画面下方留一道栏杆，等车窗反射夕阳。',
      },
      {
        titleJa: '八月、某、月明かり',
        artist: 'ヨルシカ',
        poiIds: ['poi-music-higashifushimi-viaduct'],
        relation: 'mv-comparison',
        note:
          '以东伏见高架桥为影像对照点，等天空还留着亮度、桥下已经暗下来的几分钟。',
        viewpoint:
          '从桥侧人行道拓宽处顺着桥缘远望，让护栏和路灯朝画面远端聚拢，镜头保持在护栏内侧。',
      },
      {
        titleJa: 'パレード',
        artist: 'ヨルシカ',
        poiIds: ['poi-music-yokosuka-sarushima'],
        relation: 'mv-comparison',
        note:
          '沿猿岛遗迹游径从露天的「切通し」走到砖砌隧道。拱门、苔墙和出口亮光是这一段最容易辨认的视觉元素。',
        viewpoint:
          '在红砖隧道入口前的木栈道宽处朝洞内取景，让出口亮斑落在拱圈中央，再转身拍两侧的苔墙。',
      },
      {
        titleJa: '花に亡霊',
        artist: 'ヨルシカ',
        poiIds: ['poi-chubu-tokoname-yakimono'],
        relation: 'anime',
        note:
          '动画电影《想哭的我戴上了猫的面具》的主题曲。沿常滑烧物散步道找电影里的陶器街景，听过坡道转角后传来的脚步声。',
        viewpoint:
          '从「土管坂」坡脚向上拍，一侧是层叠的陶管，另一侧是嵌入挡墙的烧酒瓶，保留石路转弯处。',
      },
      {
        titleJa: 'だから僕は音楽を辞めた',
        artist: 'ヨルシカ',
        poiIds: ['poi-cs-iyo-shimonada'],
        relation: 'listening',
        note:
          '在爱媛下滩站听完这首歌，给海边候车的时间留一页。此处按听歌氛围选点。',
        viewpoint:
          '从候车棚靠站房的一侧朝伊予滩看，把长椅与海平线分成两层。留在安全线内侧，列车进站时先让出乘降通道。',
      },
      {
        titleJa: '又三郎',
        artist: 'ヨルシカ',
        poiIds: ['poi-tohoku-hanamaki-dowamura'],
        relation: 'literature',
        note:
          '沿宫泽贤治《風の又三郎》的文学关联走进花卷的宫泽贤治童话村。读过小说再来听风，会更容易留意树叶和草地的动静。',
        viewpoint:
          '穿过入口「銀河ステーション」，在「賢治の学校」前的草地边缘等风吹动树梢，用建筑作静止的参照。',
      },
      {
        titleJa: 'エルマ',
        artist: 'ヨルシカ',
        poiIds: [
          'poi-music-nerima-sekimachi',
          'poi-gem-shibuya-tower-vinyl',
        ],
        relation: 'listening',
        note:
          '把关町的街景带回涩谷唱片店。歌曲《エルマ》收在专辑《だから僕は音楽を辞めた》中，还可以接着听同名专辑《エルマ》。',
        viewpoint:
          '先记下武藏关商店街入夜的颜色，再到店里对照两张专辑的封面和书信设计。',
      },
    ],
    tips: [
      '画面对照给出可抵达的观察位置与镜头方向，未获主创确认的机位按线索使用。动画、文学和听歌点另行标记。',
      '冰见线和猿岛渡轮先查运行情况。拍轨道沿线请留在开放区域，跨越铁路只走合法通道。',
      '富山湾能否看清立山连峰受云量、能见度和海雾影响。冬季风雪较大时，把列车运行与返程安全放在首位。',
      '《春泥棒》的樱花季与冬夏两次出行存在季节差异。冬季可记录树冠骨架，夏季可记录绿荫、水面和草地。',
      '猿岛游览时穿防滑鞋，岛内只走开放游径。冬季离岛末班较早，出发前给返程预留至少一个航班的余量。',
      '练马一带的巡礼限定在公共街区、商店街和车站周边，尊重当地居民的生活和私人空间。',
    ],
    links: [
      {
        label: 'ヨルシカ官网',
        url: 'https://yorushika.com/',
      },
      {
        label: 'JR 西日本列车与时刻',
        url: 'https://www.jr-odekake.net/',
      },
      {
        label: '国营昭和纪念公园开放日历',
        url: 'https://www.showakinen-koen.jp/',
      },
      {
        label: '西武铁道线路与运行信息',
        url: 'https://www.seiburailway.jp/',
      },
      {
        label: '猿岛航班与入园信息',
        url: 'https://sarushima.jp/',
      },
      {
        label: '常滑市官方观光信息',
        url: 'https://www.tokoname-kankou.net/',
      },
      {
        label: 'JR 四国列车与运行信息',
        url: 'https://www.jr-shikoku.co.jp/',
      },
    ],
  },

  {
    id: 'atarayo',
    titleZh: '可惜夜 · 洗足池、下北泽与东京湾黄昏',
    titleJa: 'あたらよ・僕の心のヤバイやつ',
    summary:
      '《僕は…》把洗足池接进动画巡礼，发行纪念 Mini Live 把路线带到台场。《10月無口な君を忘れる》和《夏霞》的 MV 外景未公开，下北泽与海滩两段按听歌氛围安排。',
    poiIds: CHAPTER_POIS.atarayo,
    routeNotes: [
      '上午从东急池上线洗足池站过街到船屋，沿池畔走到池月桥。去下北泽可经五反田乘山手线到涩谷，再换京王井之头线。',
      '下午从下北泽站东口走到 SHELTER 外，沿小剧场、唱片店和咖啡店散步。在这里听《10月無口な君を忘れる》。',
      '日落前约两小时离开下北泽，经涩谷乘埼京线到大崎，转临海线到东京电讯港。直通新木场方向的列车可留在车上。',
      '先走台场海滨公园沙滩，在海边听《夏霞》。太阳落下后上 DECKS 海侧露台，最后从台场海滨公园站乘百合海鸥号离开。',
      '只留半天时可将洗足池独立安排在城南行程，保留下北泽到台场的下午与黄昏路线。',
    ],
    tracks: [
      {
        titleJa: '僕は…',
        artist: 'あたらよ',
        poiIds: ['poi-music-senzokuike-bokuyaba'],
        relation: 'anime',
        note:
          '《我心里危险的东西》第 2 季 OP。先听夜鹿为第 1 季唱的《斜陽》，走到池边再换歌，让两季动画的音乐在洗足池接起来。',
        viewpoint:
          '从洗足池站对面的船屋侧边拍开阔水面，走到池月桥桥头再回望岸线。留意午后阳光在水面上的移动。',
      },
      {
        titleJa: '10月無口な君を忘れる',
        artist: 'あたらよ',
        poiIds: ['poi-kanto-shimokitazawa-shelter'],
        relation: 'listening',
        note:
          '把下北泽这段留给歌里的十月。沿小剧场和 Live House 走一圈，听街道从下午转入傍晚。MV 的具体外景未公开。',
        viewpoint:
          '在 SHELTER 楼梯口侧面的公共路段向街口取景，留出观众排队和通行的位置。',
      },
      {
        titleJa: '夏霞',
        artist: 'あたらよ',
        poiIds: [
          'poi-kanto-odaiba-seaside',
          'poi-music-odaiba-decks',
        ],
        relation: 'listening',
        note:
          '从东京湾的日落听到蓝调时刻。冬天海面清亮，夏季远处的楼群会自然淡入水汽。MV 的具体外景未公开，海湾路线按歌曲氛围选择。',
        viewpoint:
          '先在海滨公园沙滩边低角度拍水线与彩虹大桥，沿步道走到 DECKS 后升到三层再拍同一座桥。',
      },
      {
        titleJa: '晴るる',
        artist: 'あたらよ',
        poiIds: ['poi-music-odaiba-decks'],
        relation: 'live',
        note:
          '在发行纪念 Mini Live 的举办地收尾，沿露台走到能同时看到桥和海湾的位置。当天的舞台属于历史活动。',
        viewpoint:
          '从海侧露台栏杆内侧平视彩虹大桥，等一艘亮灯的船驶过画面。',
      },
    ],
    tips: [
      '洗足池公园通过动画和《僕は…》建立关联，DECKS 通过历史演出建立关联。下北泽与台场海滨公园分别承担街区和海湾听歌路线。',
      '下北泽 SHELTER 是本线的听歌停靠点。想入场时单独核对当天的出演名单、票务和开演时间。',
      '冬季按较早的日落时间倒排换乘，夏季给海滨多留半小时。遇强风先查 DECKS 露台开放情况。',
      '东京湾一段尽量在日落前抵达。站在海边先看远处桥梁和船只的轮廓，再到露台观察灯光和水面的变化。',
      '发行纪念活动通常有独立的参加方式。出行前查あたらよ官网和 DECKS 活动公告，确认当天是否有公开演出或购碟参加要求。',
    ],
    links: [
      {
        label: 'あたらよ官网与演出信息',
        url: 'https://atarayo-band.jp/',
      },
      {
        label: '《僕の心のヤバイやつ》动画官网',
        url: 'https://bokuyaba-anime.com/',
      },
      {
        label: 'DECKS Tokyo Beach 活动与营业时间',
        url: 'https://www.odaiba-decks.com/',
      },
      {
        label: '东急电铁线路与时刻',
        url: 'https://www.tokyu.co.jp/railway/',
      },
      {
        label: '东京临海高速铁道',
        url: 'https://www.twr.co.jp/',
      },
      {
        label: '百合海鸥号线路与运行信息',
        url: 'https://www.yurikamome.co.jp/',
      },
    ],
  },
];
