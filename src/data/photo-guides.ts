import type { RegionId, Season } from '../types/travel';

export interface PhotoGuideEntry {
  id: string;
  poiId: string;
  titleZh: string;
  titleJa: string;
  region: RegionId;
  workLabel: string;
  season: Season;
  focalLengthMm: string;
  cameraRecipe: {
    aperture: string;
    shutter: string;
    iso: string;
    whiteBalance: string;
  };
  standingSpot: string;
  lightingWindow: string;
  etiquette: string;
  paletteHex: [string, string, string];
  /** 从画面左上角起算的水平、垂直黄金分割坐标。 */
  goldenPoint: [0.382 | 0.618, 0.382 | 0.618];
  svgSceneType:
    | 'coastal-rail'
    | 'mountain-lake'
    | 'shrine-stairs'
    | 'canal-snow'
    | 'ferris-night'
    | 'island-cape'
    | 'river-bridge'
    | 'historic-slope';
}

/**
 * season 表示这组分镜的创作季节。
 * 焦段采用全画幅等效值，曝光参数是对应光线条件下的测光起点。
 * 色票依次记录暗部、环境主色与高光。
 */
export const PHOTO_GUIDES: PhotoGuideEntry[] = [
  {
    id: 'soya',
    poiId: 'poi-hokkaido-soya-cape',
    titleZh: '宗谷岬 · 北纬四十五度的风',
    titleJa: '稚内・宗谷岬「日本最北端の地の碑」',
    region: 'hokkaido',
    workLabel: '《铃兰》',
    season: 'summer',
    focalLengthMm: '35mm',
    cameraRecipe: {
      aperture: 'f/8',
      shutter: '1/500s',
      iso: '200',
      whiteBalance: '5600K',
    },
    standingSpot:
      '从最北端之地碑陆侧的铺装广场朝海取景，站在合影队伍外侧。让碑上的星落在左上黄金点，海平线穿过碑身中段，右侧留给宗谷海峡和风吹过的云。',
    lightingWindow:
      '夏季日落前 45 至 25 分钟。让西北方的低角度阳光擦过碑的侧面，微调机位避开正对镜头的太阳。海面高光过亮时减 0.3 EV。',
    etiquette:
      '轮候合影，拍完即让出碑前空间。不要跨越护栏或踩入封闭草地，阵风中收起三脚架和松散的相机背带。',
    paletteHex: ['#244B60', '#63B5CE', '#FFE2A1'],
    goldenPoint: [0.382, 0.382],
    svgSceneType: 'island-cape',
  },
  {
    id: 'shikotsu',
    poiId: 'poi-hokkaido-shikotsu',
    titleZh: '支笏湖 · 白桦与不冻湖',
    titleJa: '支笏湖温泉・冬の湖畔',
    region: 'hokkaido',
    workLabel: '《铃兰》',
    season: 'winter',
    focalLengthMm: '50mm',
    cameraRecipe: {
      aperture: 'f/8',
      shutter: '1/320s',
      iso: '100',
      whiteBalance: '6100K',
    },
    standingSpot:
      '从支笏湖温泉湖畔园地走到山线铁桥附近开放的临湖步道，面向风不死岳一带。借左侧白桦树干收边，把远山主峰放在右上黄金点，下方保留深蓝湖水。',
    lightingWindow:
      '冬季晴天上午 9 至 11 时。侧光能分开雪坡的明暗层次，评价测光可从加 0.7 EV 试拍，检查雪面纹理和直方图右端。',
    etiquette:
      '沿开放步道拍摄，不踏入结冰浅滩，不翻越积雪封锁线。温泉设施及浴场范围内收起相机。',
    paletteHex: ['#214862', '#81B8D4', '#F3F8FF'],
    goldenPoint: [0.618, 0.382],
    svgSceneType: 'mountain-lake',
  },
  {
    id: 'otaru',
    poiId: 'poi-hokkaido-otaru-canal',
    titleZh: '小樽运河 · 雪中的煤气灯',
    titleJa: '小樽運河・浅草橋から中央橋へ',
    region: 'hokkaido',
    workLabel: '《铃兰》',
    season: 'winter',
    focalLengthMm: '35mm',
    cameraRecipe: {
      aperture: 'f/2.8',
      shutter: '1/60s',
      iso: '1250',
      whiteBalance: '4200K',
    },
    standingSpot:
      '站在浅草桥街园临运河一侧的观景空间，朝中央桥方向取景。使左岸第一盏完整煤气灯的灯罩落在左上黄金点，右岸石仓与水中灯影沿弯道向远处收拢。',
    lightingWindow:
      '日落后 10 至 25 分钟，天空尚有蓝色时开拍。对亮灯附近的石墙测光，保留灯罩细节。想凝住雪花可将快门提高至 1/250 秒并同步提高 ISO。',
    etiquette:
      '桥头和狭窄步道以手持拍摄为宜，不展开三脚架占用通道。遵守除雪围挡，勿站上积雪覆盖的石沿。',
    paletteHex: ['#172D4B', '#536F9E', '#FFD08B'],
    goldenPoint: [0.382, 0.382],
    svgSceneType: 'canal-snow',
  },
  {
    id: 'hakodate',
    poiId: 'poi-hokkaido-hakodate-motomachi',
    titleZh: '函馆八幡坂 · 坡底的白船',
    titleJa: '函館元町・八幡坂',
    region: 'hokkaido',
    workLabel: '《铃兰》 · 《白色相簿2》',
    season: 'winter',
    focalLengthMm: '50mm',
    cameraRecipe: {
      aperture: 'f/4',
      shutter: '1/100s',
      iso: '800',
      whiteBalance: '4400K',
    },
    standingSpot:
      '在八幡坂上端、元町学校街区一侧的人行道停步，沿坡向函馆港俯拍。利用两排行道树和路缘形成透视线，把港内白船安排在左上黄金点。',
    lightingWindow:
      '冬季日落前后 15 分钟。等待路灯亮起、海湾仍有层次的时刻，避开车灯直射镜头的瞬间。雪面发灰时适度增加曝光。',
    etiquette:
      '全程留在人行道内，禁止走进车道追求正中构图。学校及住宅附近保持安静，不拍摄可辨认的学生面孔。',
    paletteHex: ['#203553', '#607FA8', '#FFCB83'],
    goldenPoint: [0.382, 0.382],
    svgSceneType: 'historic-slope',
  },
  {
    id: 'noria',
    poiId: 'poi-hokkaido-sapporo-noria',
    titleZh: '札幌薄野 · 屋顶摩天轮',
    titleJa: 'ノルベサ屋上観覧車 nORIA',
    region: 'hokkaido',
    workLabel: '《铃兰》',
    season: 'winter',
    focalLengthMm: '50mm',
    cameraRecipe: {
      aperture: 'f/2.8',
      shutter: '1/100s',
      iso: '1600',
      whiteBalance: '3650K',
    },
    standingSpot:
      '沿南三条西五丁目周边开放人行道寻找能看见 NORBESA 屋顶轮缘的位置，退至相邻街口的宽处。把轮轴放在右上黄金点，左下角收进一块有颜色的店招。',
    lightingWindow:
      '日落后 25 至 50 分钟。等轮缘灯光与深蓝天空形成反差，优先保护红色霓虹。拍摄移动座舱时以 1/100 秒起步，出现灯光条纹时调整快门。',
    etiquette:
      '不在斑马线、出租车停靠处或店铺门口停留。屋顶乘车区域遵从工作人员安排，未经允许不架设三脚架，不对座舱乘客使用闪光灯。',
    paletteHex: ['#181B3B', '#5957A0', '#FF839F'],
    goldenPoint: [0.618, 0.382],
    svgSceneType: 'ferris-night',
  },
  {
    id: 'rebun',
    poiId: 'poi-hokkaido-rebun-momoiwa',
    titleZh: '礼文岛桃岩 · 花之浮岛',
    titleJa: '礼文島・桃岩展望台コース',
    region: 'hokkaido',
    workLabel: '礼文岛自然风景',
    season: 'summer',
    focalLengthMm: '35mm',
    cameraRecipe: {
      aperture: 'f/8',
      shutter: '1/800s',
      iso: '200',
      whiteBalance: '5500K',
    },
    standingSpot:
      '在桃岩展望台开放围栏内面向桃岩，选择步道较宽的一侧。将桃岩最高处放在右上黄金点，让近处花草从左下角进入画面，保留岩壁与海面之间的高度感。',
    lightingWindow:
      '夏季上午 8 至 10 时，云层打开后等待斜光落到草坡。海风较大时保持高速快门，先对岩体合焦，再观察近处花朵摆动的节奏。',
    etiquette:
      '不跨越自然保护绳，不为取景踩入高山植物群落。浓雾、强风或步道封闭时折返，把窄道优先留给通行者。',
    paletteHex: ['#235754', '#65B6BD', '#F4E4A4'],
    goldenPoint: [0.618, 0.382],
    svgSceneType: 'island-cape',
  },
  {
    id: 'tsugaru',
    poiId: 'poi-tohoku-tsugaru-stove-train',
    titleZh: '津轻暖炉列车 · 雪原车窗',
    titleJa: '津軽五所川原駅・ストーブ列車',
    region: 'tohoku',
    workLabel: '太宰治 · 斜阳馆之旅',
    season: 'winter',
    focalLengthMm: '50mm',
    cameraRecipe: {
      aperture: 'f/4',
      shutter: '1/500s',
      iso: '400',
      whiteBalance: '5900K',
    },
    standingSpot:
      '确认当日暖炉列车班次后，在津轻五所川原站允许进入的乘车区域内、站台安全线后方侧拍。把一扇透出暖色的车窗放在左下黄金点，让相邻车窗排向画面深处。',
    lightingWindow:
      '冬季白天列车停靠或缓慢进站时。阴天雪光能柔化车厢反差，快门保持在 1/500 秒附近。车窗过暗时对车身测光并检查雪地是否溢出。',
    etiquette:
      '按车站规定购票或取得入站许可，不越过安全线，不向驾驶室打闪光灯。车内拍摄炉火先询问乘务员，避开其他乘客的面孔。',
    paletteHex: ['#4E4140', '#91AFC6', '#F4BF76'],
    goldenPoint: [0.382, 0.618],
    svgSceneType: 'coastal-rail',
  },
  {
    id: 'aoike',
    poiId: 'poi-tohoku-juniko-aoike',
    titleZh: '十二湖青池 · 水底的树枝',
    titleJa: '白神山地・十二湖 青池',
    region: 'tohoku',
    workLabel: '《飞翔的魔女》',
    season: 'summer',
    focalLengthMm: '35mm',
    cameraRecipe: {
      aperture: 'f/5.6',
      shutter: '1/80s',
      iso: '800',
      whiteBalance: '5000K',
    },
    standingSpot:
      '在青池开放木栈道的观景平台上向下取景，身体留在栏杆内侧。让一段水下倒木与蓝色亮区交会于左下黄金点，上方留出一层山毛榉林的倒影。',
    lightingWindow:
      '夏季上午 10 时至中午，等待树冠间的光束进入池面。缓慢旋转偏振镜，在水下枝条与树影都清晰的位置停下，避免把反光全部消除。',
    etiquette:
      '不下到池边、不投掷物品，不用树枝拨动水面。平台狭窄时手持快拍，遵守道路积雪封闭及步道开放公告。',
    paletteHex: ['#123F45', '#258EAC', '#A8E1AF'],
    goldenPoint: [0.382, 0.618],
    svgSceneType: 'mountain-lake',
  },
  {
    id: 'shimokita',
    poiId: 'poi-kanto-shimokitazawa-station',
    titleZh: '下北泽 · 一番街入口',
    titleJa: '下北沢駅東口・下北沢一番街',
    region: 'kanto',
    workLabel: '《孤独摇滚！》',
    season: 'winter',
    focalLengthMm: '35mm',
    cameraRecipe: {
      aperture: 'f/2.8',
      shutter: '1/125s',
      iso: '1250',
      whiteBalance: '3900K',
    },
    standingSpot:
      '从下北泽站东口步行至一番街入口，在路口外侧不妨碍通行的公共空间朝商店街取景。将入口标识的左段放在左上黄金点，让两侧招牌沿电线与街道收向远处。',
    lightingWindow:
      '冬季日落后 10 至 30 分钟，店铺亮灯而天空仍有蓝色。面对高亮广告牌减 0.3 至 0.7 EV，雨后可压低机位收进路面反光。',
    etiquette:
      '住宅和小型演出场地附近保持安静，不在店门、地下入口或排队区摆拍。进入店内以及拍摄演出前先确认许可。',
    paletteHex: ['#262440', '#5C689D', '#FFAD85'],
    goldenPoint: [0.382, 0.382],
    svgSceneType: 'historic-slope',
  },
  {
    id: 'suga',
    poiId: 'poi-kanto-suga-stairs',
    titleZh: '新宿须贺神社 · 男坂红扶手',
    titleJa: '四谷・須賀神社 男坂',
    region: 'kanto',
    workLabel: '《你的名字。》',
    season: 'winter',
    focalLengthMm: '35mm',
    cameraRecipe: {
      aperture: 'f/5.6',
      shutter: '1/250s',
      iso: '200',
      whiteBalance: '5350K',
    },
    standingSpot:
      '从男坂上端的平台边侧向下拍摄，给上下台阶的人留出完整通道。让左侧红扶手远端的转折落在左上黄金点，借两条扶手和街区屋顶引导视线。',
    lightingWindow:
      '冬季晴天上午 8 至 10 时。等阳光越过邻近屋顶，红漆出现一条细亮边后再按快门。用遮光罩挡住斜射杂光，保留石阶阴影。',
    etiquette:
      '这里是神社参道和居民日常通道。不要占据阶梯中央、架三脚架或高声重演对白。遇到参拜者立即让行，祭事期间听从现场引导。',
    paletteHex: ['#3D5361', '#8FC6DD', '#ED705B'],
    goldenPoint: [0.382, 0.382],
    svgSceneType: 'shrine-stairs',
  },
  {
    id: 'chichibu',
    poiId: 'poi-kanto-old-chichibu-bridge',
    titleZh: '旧秩父桥 · 荒川上的夏天',
    titleJa: '旧秩父橋・荒川',
    region: 'kanto',
    workLabel: '《未闻花名》 · 《知晓天空之蓝的人啊》',
    season: 'summer',
    focalLengthMm: '50mm',
    cameraRecipe: {
      aperture: 'f/8',
      shutter: '1/400s',
      iso: '200',
      whiteBalance: '5500K',
    },
    standingSpot:
      '从大野原一侧接近旧桥桥头，在能斜见桥腹的开放人行区域内停下。把近处混凝土拱券的最高处放在左下黄金点，让荒川与远山从拱洞中露出。',
    lightingWindow:
      '夏季下午 15 至 17 时，等待斜光照亮桥拱外沿。云层遮住太阳时拍一张柔光版本，水面的亮斑可用偏振镜适度压低。',
    etiquette:
      '桥面留给行人和自行车通行，不倚坐栏杆，不进入河道施工区。遇台风、涨水或桥梁维护封闭时留在管制区外。',
    paletteHex: ['#285B59', '#79B9B1', '#F1E3B7'],
    goldenPoint: [0.382, 0.618],
    svgSceneType: 'river-bridge',
  },
  {
    id: 'kamakura',
    poiId: 'poi-kanto-kamakurakokomae',
    titleZh: '镰仓高校前 · 江之电与海',
    titleJa: '江ノ島電鉄・鎌倉高校前駅',
    region: 'kanto',
    workLabel: '《青春猪头少年不会梦到兔女郎学姐》',
    season: 'summer',
    focalLengthMm: '50mm',
    cameraRecipe: {
      aperture: 'f/5.6',
      shutter: '1/1250s',
      iso: '125',
      whiteBalance: '5500K',
    },
    standingSpot:
      '在镰仓高校前站附近平交道山侧、现场允许停留且能完全离开车流的公共人行区域取景。提前构好海平线，等绿色车头进入右下黄金点，保持镜头水平。',
    lightingWindow:
      '夏季上午 8 至 10 时，海面仍呈清亮蓝色。预先锁定曝光，使用连续自动对焦和高速快门。逆光强烈时以车身亮部为准，保留海面波纹。',
    etiquette:
      '绝不进入平交道、轨道或机动车道停留拍摄，不挡住学生、车辆和居民出入口。服从警员及引导人员安排，无安全站位时离开。',
    paletteHex: ['#205F58', '#56B9D4', '#FFF0B9'],
    goldenPoint: [0.618, 0.618],
    svgSceneType: 'coastal-rail',
  },
  {
    id: 'yokohama',
    poiId: 'poi-kanto-yokohama-cosmo-clock',
    titleZh: '横滨港未来 · Cosmo Clock 21',
    titleJa: 'みなとみらい・大観覧車コスモクロック21',
    region: 'kanto',
    workLabel: '《恋语轻唱》',
    season: 'winter',
    focalLengthMm: '35mm',
    cameraRecipe: {
      aperture: 'f/3.5',
      shutter: '1/50s',
      iso: '1250',
      whiteBalance: '4000K',
    },
    standingSpot:
      '从汽道临水步行区朝游乐园方向取景，在不妨碍人流的宽处停步。把摩天轮中央时钟放在左上黄金点，帆形建筑留在右侧，画面下缘收进轮缘的彩色倒影。',
    lightingWindow:
      '冬季日落后 15 至 35 分钟。等轮缘亮起完整的色环再拍，检查电子时钟有无断笔。微风下的短曝光会把倒影分成细碎光带。',
    etiquette:
      '汽道是公共步行通道，避开桥头瓶颈和自行车动线。游乐园内遵守设施摄影规则，不把器材伸出临水栏杆。',
    paletteHex: ['#162C50', '#4766A1', '#F9A2BA'],
    goldenPoint: [0.382, 0.382],
    svgSceneType: 'ferris-night',
  },
  {
    id: 'kawaramachi',
    poiId: 'poi-chubu-gifu-kawaramachi',
    titleZh: '岐阜川原町 · 格子窗与暖帘',
    titleJa: '岐阜・川原町の古いまちなみ',
    region: 'chubu',
    workLabel: '《小市民系列》',
    season: 'summer',
    focalLengthMm: '50mm',
    cameraRecipe: {
      aperture: 'f/4',
      shutter: '1/320s',
      iso: '200',
      whiteBalance: '5400K',
    },
    standingSpot:
      '从长良桥南侧进入川原町老街，在公共道路边缘的宽处沿町屋檐线取景。选择一幅暖帘或纸灯笼放到左上黄金点，木格窗按远近顺序铺到街角。',
    lightingWindow:
      '夏季上午 9 至 10 时或傍晚日落前一小时。等斜光落在木格窗上，利用屋檐遮住大块亮天。对中等亮度的木墙测光，保留暖帘颜色。',
    etiquette:
      '沿街町屋中有私人住宅。不要进入门廊、移动店家摆设或隔窗拍摄室内，拍店面近景前先征得同意，注意车辆通行。',
    paletteHex: ['#554139', '#92B7A2', '#E7B078'],
    goldenPoint: [0.382, 0.382],
    svgSceneType: 'historic-slope',
  },
  {
    id: 'tarumi',
    poiId: 'poi-chubu-tarumi-station',
    titleZh: '樽见铁道 · 根尾谷终点站',
    titleJa: '樽見鉄道・樽見駅',
    region: 'chubu',
    workLabel: '《安达与岛村》',
    season: 'winter',
    focalLengthMm: '85mm',
    cameraRecipe: {
      aperture: 'f/5.6',
      shutter: '1/640s',
      iso: '400',
      whiteBalance: '5900K',
    },
    standingSpot:
      '在樽见站允许候车的位置退到站台安全线后方，用中长焦压缩列车与根尾谷山坡的距离。车头停在右下黄金点时按下快门，画面左侧保留站名牌或候车棚。',
    lightingWindow:
      '冬季上午 9 至 11 时，山间阴影逐渐退出站场。先按雪地与浅色车身试拍，保留一档快门余量，等列车接近停车位置时连续拍摄。',
    etiquette:
      '查询当天班次，按规定进入站台。禁止走入轨道、道岔和车辆作业区，不站在站台边缘追拍，不向司机使用闪光灯。',
    paletteHex: ['#334C59', '#93BBD0', '#E7EEF0'],
    goldenPoint: [0.618, 0.618],
    svgSceneType: 'coastal-rail',
  },
  {
    id: 'shirakawa',
    poiId: 'poi-chubu-shirakawago-shiroyama',
    titleZh: '白川乡 · 城山天守阁展望台',
    titleJa: '白川郷・城山天守閣展望台',
    region: 'chubu',
    workLabel: '《寒蝉鸣泣之时》',
    season: 'winter',
    focalLengthMm: '50mm',
    cameraRecipe: {
      aperture: 'f/8',
      shutter: '1/320s',
      iso: '200',
      whiteBalance: '6200K',
    },
    standingSpot:
      '在城山天守阁展望台营业开放时，站在获准使用的观景位置朝荻町聚落俯拍。把辨识度最高的一组合掌屋脊放在右下黄金点，让河湾和雪田从左侧绕入村落。',
    lightingWindow:
      '新雪后的上午 9 至 11 时，等云层变薄、屋顶出现轻微明暗差。雪地测光可从加 0.7 EV 试起，检查最亮屋顶仍有细部。',
    etiquette:
      '店方展望台与村营荻町城迹展望台分别管理。不得在休业或营业时间外进入店方用地，点灯活动按当年预约规则入场，勿跨越雪墙。',
    paletteHex: ['#344A5F', '#9DBBD3', '#FFF4DB'],
    goldenPoint: [0.618, 0.618],
    svgSceneType: 'canal-snow',
  },
  {
    id: 'asagiri',
    poiId: 'poi-kansai-uji-asagiri',
    titleZh: '宇治川朝雾桥 · 朱栏映水',
    titleJa: '宇治川・朝霧橋',
    region: 'kansai',
    workLabel: '《吹响！上低音号》 · 《利兹与青鸟》',
    season: 'summer',
    focalLengthMm: '35mm',
    cameraRecipe: {
      aperture: 'f/8',
      shutter: '1/320s',
      iso: '200',
      whiteBalance: '5250K',
    },
    standingSpot:
      '从宇治神社一侧的桥头转入开放河岸步道，斜对橘岛方向拍摄。让一根清晰的朱色桥柱落在右下黄金点，桥栏由左向右伸向绿树，前景保留流动的宇治川。',
    lightingWindow:
      '夏季清晨 7 至 9 时，顺着河岸寻找照亮朱栏的侧光。太阳接近画面边缘时用树叶挡住光源，水面保留几处银色高光。',
    etiquette:
      '不在桥面中央长时间摆拍，不把包和脚架放在通行线上。遇泄洪、涨水、桥梁养护或河道施工时遵守封闭指示。',
    paletteHex: ['#245F55', '#63B2A1', '#E96852'],
    goldenPoint: [0.618, 0.618],
    svgSceneType: 'river-bridge',
  },
  {
    id: 'daikichi',
    poiId: 'poi-kansai-uji-daikichiyama',
    titleZh: '宇治大吉山 · 河弯初灯',
    titleJa: '大吉山展望台・仏徳山',
    region: 'kansai',
    workLabel: '《吹响！上低音号》',
    season: 'summer',
    focalLengthMm: '35mm',
    cameraRecipe: {
      aperture: 'f/2.8',
      shutter: '1/60s',
      iso: '800',
      whiteBalance: '4800K',
    },
    standingSpot:
      '从展望台栏杆内侧朝宇治市街取景，在树冠之间寻找完整的宇治川河弯。把桥与河流相接的位置落在右下黄金点，天空保留约三分之一，近处枝叶形成暗框。',
    lightingWindow:
      '夏季日落前 15 分钟至日落后 10 分钟。先拍河面反射的晚霞，再等第一批住宅灯亮起。逆光时以天空亮部为准，提前准备下山照明。',
    etiquette:
      '不翻越栏杆，不在林间播放音乐或大声呼喊。结伴登山，留足返程时间，遇倒木、暴雨或野生动物警示时遵守封路安排。',
    paletteHex: ['#233A46', '#627DA0', '#FFB786'],
    goldenPoint: [0.618, 0.618],
    svgSceneType: 'mountain-lake',
  },
  {
    id: 'maya',
    poiId: 'poi-kansai-kobe-maya',
    titleZh: '神户摩耶山 · 掬星台灯海',
    titleJa: '神戸・摩耶山 掬星台',
    region: 'kansai',
    workLabel: '日本三大夜景 · 神户',
    season: 'winter',
    focalLengthMm: '24mm',
    cameraRecipe: {
      aperture: 'f/2.8',
      shutter: '1/30s',
      iso: '1600',
      whiteBalance: '4000K',
    },
    standingSpot:
      '在掬星台面向大阪湾的开放观景边缘内侧站稳，把港湾伸向海中的亮色岸线放在左下黄金点。沿海岸线向右展开画面，上方留出深蓝天际和远处山影。',
    lightingWindow:
      '冬季冷空气过境后的日落后 20 至 40 分钟。趁海天尚能分辨时拍摄，开启机身防抖，双肘贴身缓慢按快门。高亮路网溢出时减 0.7 EV。',
    etiquette:
      '不把相机搁在栏杆外缘，不挤占观景最前排。脚架使用遵从现场标识，关闭辅助对焦灯，提前核对缆车末班与强风停运信息。',
    paletteHex: ['#101F36', '#375888', '#FFD28D'],
    goldenPoint: [0.382, 0.618],
    svgSceneType: 'mountain-lake',
  },
  {
    id: 'baishinji',
    poiId: 'poi-cs-matsuyama-baishinji-coast',
    titleZh: '梅津寺海岸 · 橙色列车的夕照',
    titleJa: '梅津寺海岸・伊予鉄道高浜線',
    region: 'chugoku-shikoku',
    workLabel: '《对我垂涎欲滴的非人少女》',
    season: 'summer',
    focalLengthMm: '50mm',
    cameraRecipe: {
      aperture: 'f/5.6',
      shutter: '1/1000s',
      iso: '400',
      whiteBalance: '6100K',
    },
    standingSpot:
      '在梅津寺海岸与铁路分隔开的公共海堤步行区域，沿岸线斜拍伊予铁道。等橙色车头进入左下黄金点，海面与远岛留在列车前方，让夕阳描出车顶边缘。',
    lightingWindow:
      '夏季日落前 40 至 15 分钟，寻找金色反光与列车同时出现的时刻。预先对车身亮度测光，保持高速快门，避免太阳正好与车窗重叠。',
    etiquette:
      '不进入铁路用地、不攀爬隔离设施，不在平交道停步。避开海水浴者的私密画面，高潮、强风或海岸封闭时及时撤离。',
    paletteHex: ['#365666', '#74B5C5', '#FFB269'],
    goldenPoint: [0.382, 0.618],
    svgSceneType: 'coastal-rail',
  },
  {
    id: 'naoshima',
    poiId: 'poi-cs-naoshima-yellow-pumpkin',
    titleZh: '直岛南瓜 · 琴弹地的明黄',
    titleJa: '直島・琴弾地海岸「南瓜」',
    region: 'chugoku-shikoku',
    workLabel: '《Summer Pockets》 · 濑户内海',
    season: 'summer',
    focalLengthMm: '50mm',
    cameraRecipe: {
      aperture: 'f/8',
      shutter: '1/640s',
      iso: '100',
      whiteBalance: '5400K',
    },
    standingSpot:
      '从琴弹地海岸开放的岸侧观景位置沿栈桥方向取景，保持与作品和海缘的安全距离。让黄南瓜的主体落在右下黄金点，栈桥从左下角引向作品，海平线避开瓜柄。',
    lightingWindow:
      '夏季上午 8 至 10 时。侧顺光能分开黄色曲面与黑色圆点，检查黄色通道有无过曝。风平时等一艘远船进入左侧空白。',
    etiquette:
      '依现场艺术设施规定拍摄，不触摸、倚靠或攀爬作品，轮候时让出通道。遇强风撤展或栈桥封闭时留在开放区域，公开商业使用前确认授权。',
    paletteHex: ['#24556B', '#55B9D2', '#F8CC39'],
    goldenPoint: [0.618, 0.618],
    svgSceneType: 'island-cape',
  },
  {
    id: 'toyotama',
    poiId: 'poi-cs-ogijima-toyotamahime',
    titleZh: '男木岛丰玉姬神社 · 石阶尽头的海',
    titleJa: '男木島・豊玉姫神社',
    region: 'chugoku-shikoku',
    workLabel: '《Summer Pockets》',
    season: 'summer',
    focalLengthMm: '24mm',
    cameraRecipe: {
      aperture: 'f/8',
      shutter: '1/320s',
      iso: '125',
      whiteBalance: '5450K',
    },
    standingSpot:
      '沿村内公开参道登上神社石阶，在上方平台靠边回望男木港。将石鸟居横梁与远岛相遇的位置放在右上黄金点，石阶从画面下缘向港湾收窄。',
    lightingWindow:
      '夏季上午 8 至 10 时，海面受光而参道仍有树荫。以港湾亮部为基准测光，树影过深可拍摄不同曝光的两张静景，保留石材纹理。',
    etiquette:
      '神社和沿途民宅保持安静，先礼让参拜者，不占用石阶摆拍。避开私人巷道与晾晒区域，祭事期间按神社指示行动。',
    paletteHex: ['#345E57', '#76BED0', '#F4E6BD'],
    goldenPoint: [0.618, 0.382],
    svgSceneType: 'shrine-stairs',
  },
  {
    id: 'inasa',
    poiId: 'poi-kyushu-nagasaki-inasa',
    titleZh: '长崎稻佐山 · 港湾的万盏灯',
    titleJa: '長崎・稲佐山山頂展望台',
    region: 'kyushu',
    workLabel: '《来自多彩世界的明天》 · 《你的颜色》',
    season: 'winter',
    focalLengthMm: '24mm',
    cameraRecipe: {
      aperture: 'f/2.8',
      shutter: '1/40s',
      iso: '1250',
      whiteBalance: '3950K',
    },
    standingSpot:
      '在稻佐山山顶展望台面向长崎港的观景区域内，选择能看见两岸山坡的位置。把港湾收窄的弯折放在左下黄金点，利用坡地灯火围出海水的深色轮廓。',
    lightingWindow:
      '冬季日落后 15 至 35 分钟，远山尚有蓝紫层次。对港区最亮的建筑测光，手持时打开防抖。隔玻璃拍摄可用深色衣物遮住身后的室内反光。',
    etiquette:
      '遵守展望台脚架与通行动线规定，不抢占玻璃前排，不把背包放到疏散通道。遇雷电、强风或交通停运时听从工作人员引导。',
    paletteHex: ['#171F3F', '#475D94', '#FFBC82'],
    goldenPoint: [0.382, 0.618],
    svgSceneType: 'mountain-lake',
  },
  {
    id: 'kinenzaka',
    poiId: 'poi-kyushu-nagasaki-kinenzaka',
    titleZh: '长崎祈念坂 · 天主堂的侧影',
    titleJa: '南山手・祈念坂',
    region: 'kyushu',
    workLabel: '《来自多彩世界的明天》',
    season: 'summer',
    focalLengthMm: '35mm',
    cameraRecipe: {
      aperture: 'f/4',
      shutter: '1/200s',
      iso: '200',
      whiteBalance: '5700K',
    },
    standingSpot:
      '沿祈念坂上行至能从石墙之间望见大浦天主堂侧面与港湾的公开路段，在较宽的转折处回身俯拍。把教堂尖顶放在左上黄金点，石阶和墙边植物引向远海。',
    lightingWindow:
      '夏季日落前 60 至 30 分钟，等暖光擦过白色墙面。把太阳藏在屋檐或树冠之后，对教堂受光面测光，保留青石阶上细碎的树影。',
    etiquette:
      '坡道狭窄，住宅和宗教设施密集。不要架设三脚架堵路，不对着住户门窗拍摄。教堂内部和礼拜活动遵守禁摄标识。',
    paletteHex: ['#39575D', '#8BC2C9', '#F3C694'],
    goldenPoint: [0.382, 0.382],
    svgSceneType: 'historic-slope',
  },
];
