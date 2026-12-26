import type { RegionId, Spot, WorkCatalogEntry } from '../types/travel';
import { CANONICAL_WORK_LIST, CANONICAL_WORKS } from './work-ids';
import { CHUGOKU_SHIKOKU_POIS } from './pois/chugoku-shikoku';
import { KYUSHU_POIS } from './pois/kyushu';
import { HOKKAIDO_POIS, SOYA_TRANSIT_POIS } from './pois/hokkaido';

// 内联 work-ids.ts 的实际键集共有 83 部，五档分别为 15、12、23、20、13 部。
// 本模块依照真实 canonical 键集逐项编目，保留其原始标题、档位和全部标签。
// 除原有地域节点，稚内与宗谷岬的交通节点同样进入作品索引。
// 其他地域的 spotIds 由全库合并层按 workId 继续聚合。
// 《超时空辉夜姬》已由作品官方网站确认东京都立川市为现实舞台。
// [官方活动报道](https://www.news.cho-kaguyahime.com/1591/)
// [官方巡礼访问须知](https://www.news.cho-kaguyahime.com/846/)

const regionalSpots: Spot[] = [
  ...CHUGOKU_SHIKOKU_POIS,
  ...KYUSHU_POIS,
  ...HOKKAIDO_POIS,
  ...SOYA_TRANSIT_POIS,
];

const regionalSpotIds = new Map<string, Set<string>>();

for (const spot of regionalSpots) {
  for (const ref of spot.works) {
    if (!CANONICAL_WORKS[ref.workId]) {
      throw new Error(`Unknown work ${ref.workId} at ${spot.id}`);
    }

    let ids = regionalSpotIds.get(ref.workId);
    if (!ids) {
      ids = new Set<string>();
      regionalSpotIds.set(ref.workId, ids);
    }
    ids.add(spot.id);
  }
}

interface CatalogDetail {
  regions: RegionId[];
  primaryCities: string[];
  synopsisNote: string;
  hasVerifiedRealLocations: boolean;
  thematicEasterEggNote?: string;
}

function entry(id: string, detail: CatalogDetail): WorkCatalogEntry {
  const canonical = CANONICAL_WORKS[id];
  if (!canonical) {
    throw new Error(`Missing canonical work definition: ${id}`);
  }

  const ids = regionalSpotIds.get(id);

  return {
    id: canonical.id,
    titleZh: canonical.titleZh,
    titleJa: canonical.titleJa,
    tier: canonical.tier,
    tags: [...canonical.tags],
    regions: [...detail.regions],
    primaryCities: [...detail.primaryCities],
    spotIds: ids ? Array.from(ids) : [],
    synopsisNote: detail.synopsisNote,
    hasVerifiedRealLocations: detail.hasVerifiedRealLocations,
    ...(detail.thematicEasterEggNote
      ? { thematicEasterEggNote: detail.thematicEasterEggNote }
      : {}),
  };
}

export const WORKS_CATALOG: WorkCatalogEntry[] = [
  // 第一档 · 15 部
  entry('mygo', {
    regions: ['kanto'],
    primaryCities: ['东京'],
    synopsisNote: '高松灯、千早爱音与伙伴们在一次次争执和重新合奏中找到自己的乐队。池袋的街角、立交桥、车站出口与排练空间构成她们相遇又走散的城市。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '以池袋东口、阳光城与东京艺术剧场周边公共空间串联步行线。演出场馆按真实演出和开放安排进入。',
  }),
  entry('adachi-shimamura', {
    regions: ['chubu', 'kanto'],
    primaryCities: ['岐阜市', '本巢市', '西东京市'],
    synopsisNote: '从体育馆二楼的乒乓球桌开始，安达与岛村的距离在自行车后座、购物中心和回家路上慢慢改变。岐阜与本巢是原作的重要现实背景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '原作与动画背景有所调整。可走岐阜站、樽见铁道与MALERA岐阜，动画部分站前画面另可对照东京田无站。',
  }),
  entry('bocchi-the-rock', {
    regions: ['kanto'],
    primaryCities: ['东京', '藤泽市', '横滨市'],
    synopsisNote: '后藤一里带着吉他进入下北泽的地下音乐世界。站前街道、LIVE HOUSE与江之岛夏日出游，把结束乐队的舞台和日常连接起来。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '下北泽SHELTER可从公共道路看外观，进入场馆应购买当日演出票。与江之岛海岸安排为两个半日。',
  }),
  entry('liz-bluebird', {
    regions: ['kansai'],
    primaryCities: ['宇治市', '京都市'],
    synopsisNote: '铠塚霙与伞木希美在长笛和双簧管的合奏之间，逐渐意识到两个人对毕业与离别的理解并不相同。宇治的校园周边与铁路构成故事的现实底色。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '以公开的宇治川岸、车站及通学道路为主。校舍内部的脚步声和音乐教室保留在电影体验中。',
  }),
  entry('kamiina-botan', {
    regions: ['kanto'],
    primaryCities: ['秩父市', '川越市'],
    synopsisNote: '上伊那牡丹在大学宿舍遇见砺波伊吹，借一次赏花与初次饮酒靠近新的生活。秩父羊山公园的芝樱和埼玉街道让这段关系有了鲜明的季节感。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '春季可将秩父芝樱与秩父三部曲同日安排。餐饮巡礼保留当地茶、甜品和无酒精饮品的选择。',
  }),
  entry('suzuran', {
    regions: ['tohoku', 'hokkaido'],
    primaryCities: ['青森市', '函馆市', '登别市', '苫小牧市', '札幌市', '小樽市', '千岁市', '稚内市'],
    synopsisNote: '花城遥与朝凪诗音从一份七朵野生铃兰的标本出发，带着深蓝旅行册和磨砂玻璃香水北上。函馆的明信片、登别的木珠、支笏湖的月影与宗谷岬的留白照片，替两人保存共同生活的时间。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '按原始提取表连接青森港与北海道八个地点。香崎大学、压叶馆、旧温室和香崎港属于虚构母港。标本上的宗谷郡无法直接等同于宗谷岬，地图只定位公开纪念碑与公共观景区域。',
  }),
  entry('yagakimi', {
    regions: ['kanto'],
    primaryCities: ['东京'],
    synopsisNote: '小糸侑与七海灯子从学生会的事务走到舞台剧与水族馆，在相处中重新理解喜欢一个人的含义。品川水族馆约会段落有明确的现实模型。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '以Maxell Aqua Park品川和公共车站空间为主，水母与海豚展区适合留出完整参观时间。',
  }),
  entry('kimi-no-na-wa', {
    regions: ['kanto', 'chubu'],
    primaryCities: ['东京', '飞驒市', '高山市', '诹访市'],
    synopsisNote: '宫水三叶与立花泷跨越城市和时间交换生活。东京四谷的阶梯、飞驒古川站与山间湖泊，让寻找另一个人的旅程有了可以抵达的路标。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '须贺神社阶梯和飞驒古川站属于明确背景。糸守町是虚构地名，诹访湖等地适合对照湖景意象。',
  }),
  entry('tsuki-ga-kirei', {
    regions: ['kanto'],
    primaryCities: ['川越市'],
    synopsisNote: '安昙小太郎与水野茜在川越的日常中第一次认真地喜欢一个人。冰川神社、新河岸川和藏造街道保留了动画里走路、等待与发消息的节奏。',
    hasVerifiedRealLocations: true,
  }),
  entry('wata-tabe', {
    regions: ['chugoku-shikoku'],
    primaryCities: ['伊予市', '松前町', '松山市', '砥部町'],
    synopsisNote: '八百岁比名子遇见想要吞食她的人鱼近江汐莉，在海风、夏祭与妖怪的注视中重新面对自己的过去。伊予市及周边海岸是巡礼主线。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '正式巡礼优先五色姬海滨公园、伊予上滩与双海海滨公园，再接第13话道后温泉街。梅津寺站及海堤作为松山沿海氛围彩蛋，和已对应的动画镜头分别标注。',
  }),
  entry('cho-kaguyahime', {
    regions: ['kanto'],
    primaryCities: ['立川市', '三乡市', '藤泽市'],
    synopsisNote: '酒寄彩叶从发出七彩光芒的电线杆附近带回辉夜，两人在现实生活与虚拟空间「月读」之间相遇，通过制作、演出和音乐逐渐建立属于自己的关系。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '作品官网2026年11月4日教学交流上映会报道明确称东京都立川市为本作舞台。立川站北口、Sansan Road与GREEN SPRINGS一带有公开街景对照；江户川河川敷花火、湘南海岸属于影迷实景比较。虚拟空间「月读」没有现实坐标。住宅、学校和未开放的私人空间不设巡礼点，现实节点由关东数据层聚合。',
  }),
  entry('kokosake', {
    regions: ['kanto'],
    primaryCities: ['秩父市', '横濑町'],
    synopsisNote: '成濑顺为了重新说出自己的心意，和同学们一起筹备音乐剧。秩父盆地、横濑站、寺坂梯田与札所街道构成安静的乡间舞台。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '可与《未闻花名》《知晓天空之蓝的人啊》合并为两日秩父线路，留一天给横濑方向。',
  }),
  entry('koe-no-katachi', {
    regions: ['chubu'],
    primaryCities: ['大垣市', '岐阜市', '养老町'],
    synopsisNote: '石田将也再次遇见西宫硝子，在桥上、河边与花火大会之间尝试修复过去的关系。大垣水门川与美登鲤桥是最重要的实景坐标。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '春季沿水门川赏樱，平日清晨适合看桥面与河中倒影。养老天命反转地可作为另一段场景线路。',
  }),
  entry('kimi-no-iro', {
    regions: ['kyushu'],
    primaryCities: ['长崎市', '佐世保市', '五岛市', '新上五岛町'],
    synopsisNote: '能看见他人颜色的日暮窦子与作永君、影平路易组成乐队。不同的声音和港口的光线在长崎、佐世保及五岛列岛之间交织。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '长崎县公布的实景包括咚咚坂、小曾根乾堂通、赤迫停留场、旧五轮教会堂、佐世保市民文化厅和有川港。大浦天主堂与东山手洋馆适合延伸建筑与色彩主题，不能代替五岛教堂的具体取景关系。',
  }),
  entry('iroduku', {
    regions: ['kyushu'],
    primaryCities: ['长崎市'],
    synopsisNote: '失去色彩感知的月白瞳美回到六十年前的长崎，与年轻时的外祖母和摄影美术部相遇。魔法、绘画和城市的坡道让颜色慢慢回到她的生活。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '按长崎市巡礼线路串联石桥电停、哥拉巴园、祈念坂与出云近邻公园。眼镜桥可以接入中岛川步行线，稻佐山适合看完整的港湾朝向。',
  }),

  // 第二档 · 12 部
  entry('shoshimin', {
    regions: ['chubu'],
    primaryCities: ['岐阜市'],
    synopsisNote: '小鸠常悟朗与小佐内由纪试图过上平稳的小市民生活，甜点店、放学路与不合常理的小事却总把两人拉回推理。两季共同构成岐阜甜品巡礼的核心。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '沿岐阜站、柳濑商店街、长良川与川原町分段安排。甜品按季节和实店菜单选择，草莓挞与栗子甜品可以分开品尝。',
  }),
  entry('hibimeshi', {
    regions: ['kanto'],
    primaryCities: ['八王子市', '多摩市'],
    synopsisNote: '河合真子和大学同伴们通过食文化研究社一起做饭、找店和出门旅行。八王子南大泽一带的街道与校园周边，构成她们学习独立生活的背景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '公开商业设施和餐厅优先，大学校园按校方访客规定参观。其他城市的地方料理适合作为食文化延伸。',
  }),
  entry('hachimoku-seasons', {
    regions: ['kanto'],
    primaryCities: ['富津市', '锯南町'],
    synopsisNote: '八目迷的四季故事借隧道、等待与时间错位讨论少年少女想要挽回的生活。《通往夏天的隧道，再见的出口》电影可沿千叶内房线寻找车站与海边街道。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '以保田一带及影片公开可辨认的房总半岛背景为现实线路。系列不同作品的时间装置分别阅读，不把虚构隧道设为可进入的探险目的地。',
  }),
  entry('yuru-camp', {
    regions: ['chubu', 'kanto'],
    primaryCities: ['身延町', '富士河口湖町', '富士宫市', '伊东市', '伊豆市', '滨松市', '饭田市', '山北町'],
    synopsisNote: '志摩凛与各务原抚子从各自喜欢的露营方式出发，在本栖湖、富士山麓、伊豆与乡间铁路沿线分享热汤和冬日风景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '露营场、公共展望点与温泉分别核对开放季节和预约规则。淡季可以只做白天湖岸散步与当地料理巡礼。',
  }),
  entry('kimi-tsuzuru', {
    regions: ['kanto'],
    primaryCities: ['横滨市', '藤泽市', '八王子市'],
    synopsisNote: '星川雫写下尚未给人看过的小说，朝香夏织提出一段夏日恋人游戏。文字与海岸把两人不敢说出口的愿望一点点交给对方。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '已有读者实地对照横滨、藤泽与高尾山等公开场景。沿具体漫画分镜寻找景物，保留作品中学校与私人生活空间的虚构边界。',
  }),
  entry('girls-band-cry', {
    regions: ['kanto', 'kyushu'],
    primaryCities: ['川崎市', '东京', '熊本市'],
    synopsisNote: '井芹仁菜从熊本来到川崎，与河原木桃香等人组成TOGENASHI TOGEARI。车站广场、商店街和演出场地记录了她们怎样把挫折写进歌里。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '川崎站东西两侧、银柳街及现代商业设施是主要步行线，熊本属于仁菜的故乡段落。',
  }),
  entry('tamako-market', {
    regions: ['kansai'],
    primaryCities: ['京都市'],
    synopsisNote: '北白川玉子在兔山商店街的年糕店长大。出町桝形商店街的店铺、拱廊与鸭川三角洲，把邻里生活和青春恋爱放在同一条散步路上。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '可安排出町柳站、商店街、豆大福与鸭川跳石。采购点心时预留排队时间。',
  }),
  entry('tatami-galaxy', {
    regions: ['kansai'],
    primaryCities: ['京都市'],
    synopsisNote: '一名大学生反复想象另一种社团选择会带来怎样的青春。京都大学周边、下鸭神社、鸭川与木屋町为不断分岔的大学生活提供现实街景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '从出町柳步行至下鸭神社糺之森，再接百万遍和吉田一带。校园只走允许公众到访的区域。',
  }),
  entry('sasakoi', {
    regions: ['chugoku-shikoku'],
    primaryCities: ['冈山市', '仓敷市'],
    synopsisNote: '木野日鞠被新生欢迎会上朝凪依的歌声吸引，两个人对一见钟情的理解却并不相同。冈山站周边和备前地区的背景可以连接乐队与放学后的日常。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '冈山站是适合与《加濑同学》合访的公共节点。其他场景按漫画与动画各自的取景对照安排。',
  }),
  entry('summer-pockets', {
    regions: ['chugoku-shikoku'],
    primaryCities: ['高松市', '直岛町'],
    synopsisNote: '鹰原羽依里在暑假来到鸟白岛，和岛上的少女们相遇，记忆与时间在一段看似漫长的夏天里重叠。现实背景分布在濑户内海的多座岛屿。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '动画官方明确关联男木岛与女木岛，游戏背景还可对照直岛宫浦港与琴弾地海岸。鸟白岛是合成舞台。黄南瓜、赤南瓜属于同路艺术观赏节点，航线与取景关系分别标注。',
  }),
  entry('kase-san', {
    regions: ['chugoku-shikoku', 'kanto'],
    primaryCities: ['冈山市', '东京'],
    synopsisNote: '负责绿化的山田与田径部的加濑同学因牵牛花相识，随后经历升学和相隔两地的日子。冈山站能与学生时期的铁路背景对照，东京承接后续生活。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '冈山的高中阶段与东京的大学阶段分开安排。把站台告别和花坛留在公共空间内完成取景。',
  }),
  entry('mono-girls', {
    regions: ['chubu'],
    primaryCities: ['甲府市', '甲斐市', '笛吹市', '富士河口湖町'],
    synopsisNote: '摄影与电影社团合并后，雨宫五月等人用相机重新观察身边的山梨。甲府街景、山间公路与富士山周边组成适合慢走的摄影路线。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '可与《摇曳露营》交叉安排甲府盆地、展望台和当地料理。全景摄影请避开私人院落及可辨认的路人。',
  }),

  // 第三档 · 23 部
  entry('sankarea', {
    regions: ['kanto'],
    primaryCities: ['松田町', '开成町'],
    synopsisNote: '降谷千纮与散华礼弥在紫阳花开放的季节相遇，一场与复生有关的意外改变了两人的生活。足柄大桥和松田町的山坡属于现实背景对照。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '梅雨季可走西平畑公园及酒匂川沿岸。废弃建筑与封闭场地只作为作品叙事理解。',
  }),
  entry('akebi-sailor', {
    regions: ['kanto', 'hokkaido'],
    primaryCities: ['大子町', '函馆市'],
    synopsisNote: '明日小路穿着母亲缝制的水手服进入憧憬的学校，逐渐认识同学与各自的生活。茨城县旧上冈小学和函馆遗爱女子校舍分别提供了不同阶段的建筑背景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '遗爱女子中学高等学校公开说明本馆曾作为动画合作模型。现实学校遵守公开参观日与门禁要求，旧校舍则按文化设施开放日安排。',
  }),
  entry('tenki-no-ko', {
    regions: ['kanto'],
    primaryCities: ['东京'],
    synopsisNote: '森岛帆高在持续降雨的东京遇见天野阳菜。新宿、代代木、田端与高层建筑之间的晴空，连起两个人对天气与生活的选择。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '田端坂道与新宿街区适合公共道路取景。废楼屋顶等场面属于电影叙事，路线选择合法开放的展望设施。',
  }),
  entry('suzume', {
    regions: ['kyushu', 'chugoku-shikoku', 'kansai', 'kanto', 'tohoku'],
    primaryCities: ['宫崎市', '臼杵市', '八幡滨市', '大洲市', '神户市', '东京', '山田町'],
    synopsisNote: '岩户铃芽从九州出发，沿着曾经有人生活的地方一路向东北关门。渡轮、高速公路、新干线与沿海小镇，使电影的旅途能够按现实交通重新组织。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '臼杵至八幡滨的九四橙色渡轮有具体船舶取材依据。各地废墟和门的造型具有合成与虚构成分，东北灾害相关场所遵守当地纪念设施的参观要求。',
  }),
  entry('chuunibyou', {
    regions: ['kansai'],
    primaryCities: ['大津市', '近江八幡市', '丰乡町'],
    synopsisNote: '富樫勇太与小鸟游六花把日常街区变成想象中的战场。琵琶湖畔、京阪石山坂本线与滋贺的公共街道让现实和幻想不断交错。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '以大津市石山、滨大津及湖岸铁路为主，旧校舍类场景按公开参观条件安排。',
  }),
  entry('summer-ghost', {
    regions: ['kansai'],
    primaryCities: ['神户市'],
    synopsisNote: '三个在网络上认识的高中生相约寻找只在夏夜出现的幽灵，在短暂相遇中重新面对各自的人生。兵库县立美术馆有可以确认的电影建筑背景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '可沿神户滨水公共空间与美术馆外部步道取景。废弃机场及点燃烟花的情节不转换成现实探险路线。',
  }),
  entry('horimiya', {
    regions: ['kanto'],
    primaryCities: ['东京', '町田市'],
    synopsisNote: '堀京子与宫村伊澄在校外认识了彼此不常示人的样子。动画中的荻洼、西荻洼及町田街道，适合串成一段放学后的商店街散步。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '多个城市的街景共同组成作品生活圈，优先寻找车站、商店街和道路交叉口。',
  }),
  entry('k-on', {
    regions: ['kansai'],
    primaryCities: ['丰乡町', '京都市'],
    synopsisNote: '轻音部的放学时间在喝茶、练习、写歌和毕业之间流过。丰乡小学旧校舍群的木楼梯和音乐室，以及京都的铁路与商店街，保留着动画里的校园气息。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '旧校舍按公开范围参观，社团房间与咖啡活动有独立日历。可与京都修学院、出町柳方向连线。',
  }),
  entry('lycoris-recoil', {
    regions: ['kanto'],
    primaryCities: ['东京'],
    synopsisNote: '锦木千束与井之上泷奈在喫茶店和秘密任务之间建立默契。墨田区、东京晴空塔、浅草及隅田川沿岸构成她们熟悉的城市。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '锦糸町、押上和浅草可通过河岸步行串联。作品喫茶店与现实甜品店分别看待，避免把私人空间当成营业店铺。',
  }),
  entry('awajima-hyakkei', {
    regions: ['kansai'],
    primaryCities: ['宝冢市'],
    synopsisNote: '淡岛歌剧学校的寄宿舍里，不同年代的少女带着对舞台的憧憬与失落彼此擦肩而过。作品以歌剧教育、剧团生活和代际记忆为中心。',
    hasVerifiedRealLocations: false,
    thematicEasterEggNote: '宝冢市的花之道、歌剧文化设施与剧场周边适合做歌剧主题延伸。淡岛歌剧学校及寄宿舍是虚构舞台，现实歌剧学校不作为可进入的取景点，也不因名称相近就定位到淡路岛。',
  }),
  entry('hibike-euphonium', {
    regions: ['kansai'],
    primaryCities: ['宇治市', '京都市'],
    synopsisNote: '黄前久美子加入北宇治高中吹奏乐部，在练习、选拔与比赛中寻找自己的声音。京阪宇治线、宇治桥、县祭街区和大吉山是反复出现的实景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '宇治川和抹茶甜点可穿插在铁路与步行线路中。大吉山展望台安排在具备返程天光的时段。',
  }),
  entry('anohana', {
    regions: ['kanto'],
    primaryCities: ['秩父市', '横濑町'],
    synopsisNote: '面麻再次出现在仁太面前，曾经的超和平Busters重新聚到一起。旧秩父桥、定林寺和武甲山下的街道，承载着童年未能说完的话。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '旧秩父桥日间步行线可接秩父神社与商店街，秘密基地属于作品空间。',
  }),
  entry('sora-no-aosa', {
    regions: ['kanto'],
    primaryCities: ['秩父市', '横濑町'],
    synopsisNote: '相生茜与葵姐妹在秩父生活，年轻时的慎之介突然出现在她们面前。音乐、山谷和多年未变的愿望，让同一座小城映出两个时间。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '与秩父另外两部原创动画共用交通基础，重点保留街道、河川、山坡和音乐活动相关公共场景。',
  }),
  entry('aobuta', {
    regions: ['kanto'],
    primaryCities: ['藤泽市', '镰仓市', '横滨市'],
    synopsisNote: '梓川咲太与樱岛麻衣等人一次次面对青春期综合征。藤泽站、江之岛、七里滨和镰仓海岸把超现实事件安放在真实的通学路上。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '建议把江之电沿线与藤泽市内分开游览，避开铁路道口聚集，海边场景选择公共步道。',
  }),
  entry('byousoku-5cm', {
    regions: ['kanto', 'kyushu'],
    primaryCities: ['东京', '栃木市', '岩舟地区', '西之表市', '中种子町'],
    synopsisNote: '远野贵树与篠原明里的通信、雪夜火车和种子岛的夏天，描绘距离与时间怎样改变两个人的关系。东京代代木与JR岩舟站是重要铁路坐标。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '岩舟现属栃木市。种子岛宇宙中心及周边海岸需另排岛上交通，不能把本州铁路段与离岛段压在同一天。',
  }),
  entry('hanasaku-iroha', {
    regions: ['chubu'],
    primaryCities: ['金泽市', '七尾市', '穴水町'],
    synopsisNote: '松前绪花来到祖母经营的温泉旅馆工作。汤涌温泉、能登铁道西岸站和北陆海岸，为喜翠庄的生活提供了真实景物。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '汤涌温泉的雪洞祭源自作品与当地的合作。能登线路应先确认灾后设施、列车与当地道路的开放状态。',
  }),
  entry('hasunosora', {
    regions: ['chubu'],
    primaryCities: ['金泽市'],
    synopsisNote: '莲之空女学院的成员在金泽经营自己的学园偶像活动。兼六园、金泽站、浅野川与传统街区，让线上活动和现实季节彼此呼应。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '不同年度与角色活动有各自场景，公共观光地点可延伸为金泽和菓子与茶屋线路。',
  }),
  entry('flying-witch', {
    regions: ['tohoku'],
    primaryCities: ['弘前市', '青森市'],
    synopsisNote: '木幡真琴来到青森学习成为魔女，在苹果园、乡间小路和咖啡馆里遇见寻常生活之外的小事。弘前公园与旧西洋建筑提供明确背景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '春天赏樱、秋天吃苹果派，旧藤田家别邸与藤田纪念庭园等历史建筑按实际开放范围安排。',
  }),
  entry('kumo-no-mukou', {
    regions: ['tohoku', 'hokkaido'],
    primaryCities: ['青森市', '蓬田村', '今别町', '函馆市'],
    synopsisNote: '少年们望着海峡另一边的高塔，约定亲自飞向它。津轻线、津轻半岛的乡间车站与隔海远望北海道的景色，组成新海诚早期长篇的空间记忆。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '青森与津轻半岛可按现实铁路背景安排，北海道一侧用于海峡意象延伸。故事中的分裂国境与高塔不设现实坐标，津轻线北段行程依据实际运营方式规划。',
  }),
  entry('shigatsu', {
    regions: ['kanto'],
    primaryCities: ['东京'],
    synopsisNote: '有马公生在宫园薰的影响下重新走近钢琴。练马区的公园、河川、樱花道和演奏会场，把音乐与四月的光线留在了一起。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '以练马区石神井公园和周边街道为主，樱花季安排早晨步行，会场内部按演出或开放计划参观。',
  }),
  entry('nakitai-watashi', {
    regions: ['chubu'],
    primaryCities: ['常滑市'],
    synopsisNote: '笹木美代借猫面具靠近喜欢的人，在人类和猫的身份之间徘徊。常滑陶器散步道、土管坂与招财猫街景，构成影片中的现实小城。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '名铁常滑站出发循陶器散步道行走，尊重仍在使用的作坊、窑场和民宅。',
  }),
  entry('kimisui', {
    regions: ['chubu', 'kansai', 'kyushu'],
    primaryCities: ['高冈市', '富山市', '彦根市', '京都市', '福冈市'],
    synopsisNote: '一本共病文库让安静的少年知道了山内樱良的秘密。两个人一起旅行、吃饭和读书，在有限的时间里逐渐改变彼此。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '动画电影的富山、高冈背景与真人电影的滋贺、京都取景分别辨认；福冈是旅行段落的主要城市。',
  }),
  entry('haruhi', {
    regions: ['kansai'],
    primaryCities: ['西宫市', '尼崎市'],
    synopsisNote: '阿虚被凉宫春日拉进SOS团，从车站前的集合地点走向一系列异常事件。阪急西宫北口、夙川与山坡通学路，是现实巡礼中最容易串联的部分。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '学校及住宅区保持安静，春日的集合地点、商场和公共河岸适合徒步，旧店与旧站布局可能已更新。',
  }),

  // 第四档 · 20 部
  entry('oregairu', {
    regions: ['kanto'],
    primaryCities: ['千叶市', '东京'],
    synopsisNote: '比企谷八幡、雪之下雪乃与由比滨结衣在奉仕部接下一个个委托，也逐渐面对三个人自己的关系。稻毛海岸、海滨幕张与千叶市街提供了主要背景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '京叶线沿海区域的商场、步行桥与公园可以分为日间和夕照两段。',
  }),
  entry('saekano', {
    regions: ['kanto'],
    primaryCities: ['东京', '和光市'],
    synopsisNote: '安艺伦也在樱花坡道上遇见加藤惠，并组织同伴制作游戏。丰岛区的坡道、池袋与创作团队常去的商业街保留着故事里的城市尺度。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '丰岛区目白台地附近的侦探坂一带为经典赏樱构图，沿居民通行方向短停取景。',
  }),
  entry('hyouka', {
    regions: ['chubu'],
    primaryCities: ['高山市', '飞驒市', '挂川市'],
    synopsisNote: '折木奉太郎在千反田爱瑠的好奇心推动下，重新阅读校园与小城的细节。高山老街、宫川、咖啡馆及历史建筑构成神山市的主要现实原型。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '高山市中心可步行串联，静冈挂川的花鸟园属于另一段场景对照。真实学校不安排擅自入内。',
  }),
  entry('kotonoha-no-niwa', {
    regions: ['kanto'],
    primaryCities: ['东京'],
    synopsisNote: '雨天的早晨，秋月孝雄在新宿御苑遇见雪野百香里。池边亭子、木桥与湿润的绿叶，让两个人暂时离开城市的匆忙。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '新宿御苑须在开放日购票入园，拍摄避开行人。雨季尤其适合观察水纹与叶面反光。',
  }),
  entry('yuru-yuri', {
    regions: ['chubu'],
    primaryCities: ['高冈市', '富山市'],
    synopsisNote: '赤座灯里和朋友们把旧茶道部室变成娱乐部，在放学后的玩笑和学生会日常中度过中学生活。富山县高冈一带有可对照的城市背景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '可沿高冈古城公园、街道与公共铁路空间走访，避开在校学生的日常活动范围。',
  }),
  entry('mikkakan-no-koufuku', {
    regions: ['kanto'],
    primaryCities: ['川越市', '寄居町'],
    synopsisNote: '楠木把未来的寿命换成了金钱，监视员宫城陪他走过剩余的日子。便利店、旧街道和河边让时间的价值变成可以亲身感受的生活。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '现实对照依据漫画改编《寿命を買い取ってもらった。一年につき、一万円で。》中埼玉县西部的车站和街道，包括波久礼方向。原著中的交易场所属于虚构设定。',
  }),
  entry('kimi-no-hanashi', {
    regions: ['kansai'],
    primaryCities: ['神户市'],
    synopsisNote: '千寻拥有一段本不属于自己的青春记忆，随后却遇见了记忆中的灯花。故事围绕义忆、相遇与一个人能否真正拥有另一段过去展开。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '真人电影已有神户外景协助与场地记录，包括须磨海洋世界、神户电铁长田站、水道筋商店街及旧居留地。小说中的义忆技术保持虚构身份。',
  }),
  entry('citrus', {
    regions: ['kanto'],
    primaryCities: ['东京'],
    synopsisNote: '蓝原柚子转学后遇见学生会长蓝原芽衣，两人成为继姐妹，在家庭与校园关系中寻找彼此的位置。动画中的西武线中村桥站等城市背景可以实地辨认。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '以中村桥站、公开商店街与东京站相关场景为主，学校及住宅内部不设访问路线。',
  }),
  entry('hoshikuzu-telepath', {
    regions: ['chubu', 'kanto'],
    primaryCities: ['静冈市', '三浦市'],
    synopsisNote: '小之星海果和自称外星人的明内幽相遇，决定与伙伴们制作火箭。静冈的海岸、灯塔与学校周边风景，为仰望宇宙的故事提供了现实背景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '漫画与动画可对照静冈清水及三保一带，真人剧另在神奈川县剑埼灯塔等地拍摄。灯塔内部只在正式开放时参观。',
  }),
  entry('koisuru-asteroid', {
    regions: ['kanto', 'chubu'],
    primaryCities: ['川越市', '筑波市', '下田市'],
    synopsisNote: '木之幡米拉与真中苍为了寻找小行星加入地学部，从校外观察走向天文台和地质调查。川越街景、筑波科研设施与伊豆海岸均有现实对照。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '石垣岛天文台与观测局另有作品官方合作，位于本七区地图覆盖范围外。主线路保留川越、筑波与伊豆的公开参观地点。',
  }),
  entry('saki', {
    regions: ['chubu', 'kansai', 'kanto'],
    primaryCities: ['长野市', '诹访市', '盐尻市', '吉野町', '东京'],
    synopsisNote: '宫永咲和清澄高中麻将部以全国赛为目标，在不同地区的选手之间展开比赛。长野的山间车站与街道，以及阿知贺篇的奈良吉野，构成主要舞台。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '按本篇、阿知贺篇和全国赛分区游览，保留各学校背景的版本差异。',
  }),
  entry('machikado-mazoku', {
    regions: ['kanto'],
    primaryCities: ['多摩市'],
    synopsisNote: '吉田优子突然觉醒魔族力量，与千代田桃的日常在多魔市展开。圣迹樱丘站周边、河岸与住宅街坡道提供了大量现实背景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '可与《侧耳倾听》共用京王线圣迹樱丘站，将公共坡道、商业设施和多摩川分段安排。',
  }),
  entry('mimi-wo-sumaseba', {
    regions: ['kanto'],
    primaryCities: ['多摩市'],
    synopsisNote: '月岛雫顺着借书卡上的名字和一只猫，走进山丘上的旧物店，也决定尝试写自己的故事。圣迹樱丘的坡道与环岛是最重要的巡礼空间。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '从车站前青春邮筒出发走伊吕波坂与樱丘环岛，作品中的地球屋保持虚构建筑身份。',
  }),
  entry('natsume-yuujinchou', {
    regions: ['kyushu'],
    primaryCities: ['人吉市', '相良村', '锦町', '多良木町'],
    synopsisNote: '夏目贵志与猫咪老师把友人帐上的名字归还给妖怪，在山林、旧车站和神社之间逐渐找到可以留下的家。人吉球磨是现实巡礼的核心地区。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '优先田町菅原天满宫与雨宫神社。肥萨线八代至吉松仍处于灾后不通状态，进出人吉采用高速巴士与当地接驳，乡村路段预留往返时间。',
  }),
  entry('higurashi', {
    regions: ['chubu'],
    primaryCities: ['白川村', '高山市'],
    synopsisNote: '六月的雏见泽村反复迎来祭典与谜案。白川乡荻町合掌造聚落、神社与山坡构成作品中村落的重要视觉原型。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '白川乡始终是有人居住的世界遗产聚落。聚落公共道路与正式开放民家可以参观，夜间点灯按当季预约制度安排。',
  }),
  entry('shirobako', {
    regions: ['kanto'],
    primaryCities: ['武藏野市', '三鹰市', '东京'],
    synopsisNote: '宫森葵和高中伙伴进入各自的动画行业岗位，在紧张的交付、会议与创作中理解团队协作。武藏境及吉祥寺一带保留着许多工作与生活的街景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '车站、商店街和餐馆适合现实走访，动画公司办公楼与制作现场遵守访客制度。',
  }),
  entry('kyoukai-no-kanata', {
    regions: ['kansai'],
    primaryCities: ['橿原市', '奈良市'],
    synopsisNote: '栗山未来与神原秋人在妖梦和校园生活之间相遇。近铁橿原神宫前、高之原与奈良站周边的道路和栏杆，能够对照长月市的多个背景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '长月市由多处真实街景组成，建议按近铁站点切分，不把全部场景压缩到一所学校。',
  }),
  entry('summertime-render', {
    regions: ['kansai'],
    primaryCities: ['和歌山市'],
    synopsisNote: '网代慎平为潮的葬礼回到日都岛，岛上的影子和不断重复的时间把他带向真相。友之岛、加太港与和歌山市沿岸是核心现实模型。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '友之岛渡船依天气与季节运行，冬季减班并有休航日。炮台遗址只进入开放通道，离岛当天保留返船余量。',
  }),
  entry('spirited-away', {
    regions: ['chugoku-shikoku', 'kanto'],
    primaryCities: ['松山市', '小金井市'],
    synopsisNote: '千寻误入神明来访的浴场，在油屋劳动并寻找回家的办法。道后温泉本馆和江户东京建筑园等现实建筑为影片提供了多种视觉素材。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '吉卜力公开资料说明油屋综合多处温泉建筑，道后温泉确实参与了取材。松山本馆2024年7月11日全馆重开，普通入浴、预约休息室与客室私汤需分别选择。',
  }),
  entry('zombieland-saga', {
    regions: ['kyushu'],
    primaryCities: ['佐贺市', '唐津市', '嬉野市', '伊万里市'],
    synopsisNote: '七位来自不同时代的少女组成芙兰秀秀，为让佐贺重新热闹起来而四处演出。唐津的洋馆与城郭、嬉野温泉和地方商店共同组成作品的地区记忆。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '唐津城、旧唐津银行与西博尔德之汤均可纳入实景路线。住宅兼事务所的外观和内部背景取材应分别理解。',
  }),

  // 第五档 · 13 部
  entry('kyokou-suiri', {
    regions: ['kanto', 'kyushu'],
    primaryCities: ['东京', '多摩市', '北九州市'],
    synopsisNote: '岩永琴子与樱川九郎在妖怪和人类之间处理怪异事件。比起揭示惟一答案，琴子更擅长建立足以让不同听众接受的解释。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '上野国际儿童图书馆、多摩中央公园及涩谷一带已有漫画或动画实景对照。门司港的旧车站与海峡历史只作为九州推理主题彩蛋，未认定为原作取景地。',
  }),
  entry('ave-mujica', {
    regions: ['kanto'],
    primaryCities: ['东京'],
    synopsisNote: '丰川祥子组建以面具和舞台叙事为核心的乐队，成员们试图在表演之中隐藏或重建自己的身份。东京的街道与音乐空间承接了MyGO的另一面。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '适合与MyGO的池袋街景及现场音乐活动连线，演出和剧场场景只在公开售票或对外开放时进入。',
  }),
  entry('toradora', {
    regions: ['kanto'],
    primaryCities: ['东京'],
    synopsisNote: '高须龙儿与逢坂大河原本打算帮助对方追求喜欢的人，却在一次次一起吃饭、上学和争吵之后改变了自己的心意。北赤羽、上板桥等地保留着动画背景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '河川敷、桥梁、车站与商店街是主要散步地点。圣诞节前后的城市灯光适合延伸冬季主题。',
  }),
  entry('mimosa-no-kokuhaku', {
    regions: ['hokkaido', 'chubu'],
    primaryCities: ['稚内市', '福井市'],
    synopsisNote: '纸木咲马与槙之木汐在一座乡镇重新面对儿时的友谊、喜欢的人与他人的期待。八目迷借汐选择以自己的方式生活，写下关系改变时的犹疑和勇气。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '第五卷中，咲马与汐在北海道修学旅行途中来到宗谷岬。可从稚内站前乘巴士往返。车站是实用换乘点，福井是延伸阅读站。故事中的乡间学校和住宅没有绑定现实地址。',
  }),
  entry('sakura-no-shiro', {
    regions: [],
    primaryCities: [],
    synopsisNote: '一通电话让主人公重返早已离开的故乡。曾经改变整座小城的少女、她留下的记忆和又一次盛开的樱花，令过去与眼前的人逐渐重叠。',
    hasVerifiedRealLocations: false,
    thematicEasterEggNote: '沿用作品契约的中日文键名。中文出版物《樱花之城》对应三秋缒的《さくらのまち》，故事中的樱花小城保持文学空间。赏樱线路可借用花期与旧街道意象，不指定未经证实的现实原型。',
  }),
  entry('yorukura', {
    regions: ['kanto'],
    primaryCities: ['东京'],
    synopsisNote: '光月真昼在夜晚的涩谷遇见山之内花音，几名少女以JELEE的名义重新开始创作。大型屏幕、涂鸦、步行街与商场灯光构成她们活动的城市。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '以涩谷站、宫下公园和周边公开街区为主，夜景拍摄避开拥挤路口和车辆通道。',
  }),
  entry('revue-starlight', {
    regions: ['kanto', 'kansai'],
    primaryCities: ['东京', '京都市'],
    synopsisNote: '爱城华恋与神乐光围绕童年的约定重逢，舞台少女们在一次次Revue中争夺属于自己的闪耀。东京塔和都市铁路是作品最鲜明的现实符号。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '以东京塔、芝公园及公开铁路视角为主，京都对应部分角色与旅程背景。地下选拔舞台保留为虚构演出空间。',
  }),
  entry('white-album-2', {
    regions: ['kanto', 'hokkaido'],
    primaryCities: ['东京', '市川市', '函馆市'],
    synopsisNote: '北原春希、小木曾雪菜与冬马和纱通过学园祭演出走近彼此，随后的冬天把音乐、约定和告别纠缠在一起。关东车站与街道存在具体背景对照。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '新宿、市川等地有游戏或动画背景探访记录。函馆元町、函馆山、金森红砖仓库与朝市组成北海道雪港主题线，借用冬日与离别意象，和关东的作品实景分级展示。',
  }),
  entry('umineko', {
    regions: ['kanto', 'kansai'],
    primaryCities: ['东京', '横滨市', '神户市'],
    synopsisNote: '右代宫家在暴风雨中的六轩岛举行家族会议，魔女与推理的规则不断改变人们对事件的理解。原作背景吸收了多座近代西洋建筑与庭园的素材。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '旧古河庭园、旧前田侯爵邸等公开建筑可作背景对照。六轩岛是虚构岛屿，西洋馆背景依原作、移植版及动画版本区分。',
  }),
  entry('project-sekai', {
    regions: ['kanto'],
    primaryCities: ['东京', '横滨市'],
    synopsisNote: '不同音乐团体在现实城市与各自的SEKAI之间往返，寻找继续创作或表演的理由。涩谷的路口、舞台和公开街区能辨认出部分现实背景。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '现实街区、演唱会合作设施与虚拟SEKAI分开记录。可从涩谷步行线延伸到横滨滨水音乐及主题活动。',
  }),
  entry('dazai-shayokan', {
    regions: ['tohoku'],
    primaryCities: ['五所川原市', '弘前市'],
    synopsisNote: '太宰治出生的津轻金木旧宅现为太宰治纪念馆「斜阳馆」。木造宅邸的房间、书信和展品，使《津轻》与作家早年的家庭经历有了可亲访的空间。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '津轻铁道金木站步行可达斜阳馆，冬季可衔接暖炉列车。馆名借自《斜阳》，参观时区分作家出生地与小说具体场景。',
  }),
  entry('miyazawa-ginga', {
    regions: ['tohoku'],
    primaryCities: ['花卷市', '盛冈市'],
    synopsisNote: '乔班尼与康帕内拉搭上穿越星空的列车。宫泽贤治故乡花卷的纪念馆、童话村、岩手的铁路与河川，连接了作家的生活和银河铁道的想象。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '花卷的文学设施与作家生活遗迹属于现实节点。银河车站和星空线路属于小说世界，可用黄昏列车与观星设施延伸体验。',
  }),
  entry('kawabata-yukiguni', {
    regions: ['chubu', 'kanto'],
    primaryCities: ['汤泽町', '水上町'],
    synopsisNote: '穿过长长的隧道，岛村来到积雪覆盖的温泉乡。越后汤泽和川端康成曾驻笔的旅馆，让《雪国》开篇的边界感可以通过一次真实铁路旅行重新感受。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '以上越线清水隧道、越后汤泽站、高半旅馆与雪国馆为主。原著经典隧道意象与新干线实际经过的隧道应分别理解。',
  }),
  entry('kamitsubaki-studio', {
    regions: ['kanto'],
    primaryCities: ['东京涩谷', '新宿', '惠比寿', '幕张'],
    synopsisNote: '以花谱、理芽、春猿火、ヰ世界情緒、幸祜（V.W.P）为核心的创意音乐厂牌。涩谷是观察者的原点：从 TOWER RECORDS 涩谷店 2F、涩谷 PARCO 原 3.5D 旧址与理芽扶梯、宫下公园高架下，到惠比寿 AL 画廊与神南 Studio Sola 个展足迹、新宿《過去を喰らう》MV 路口及武道馆/代代木/幕张大型演出圣地。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '神椿目前无固定常设咖啡或门店，POP-UP 与个展均为期间限定；出行前请查阅官方 X 与 FINDME STORE by THINKR 公告。',
  }),
  entry('kamitsubaki-city', {
    regions: ['kanto'],
    primaryCities: ['东京涩谷', '秋叶原', '横滨'],
    synopsisNote: '围绕虚拟都市「神椿市」与五位魔女の娘展开的跨媒体企划与动画。现实舞台与涩谷街区深度映射，官方「圣地たび×神椿市建设中。」联动过 TOWER RECORDS 涩谷店、涩谷 MODI、Animate 涩谷等核心据点。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '实体立牌与印章拉力依活动周期更新，日常可沿涩谷十字路口—PARCO—MODI—塔店步行巡礼。',
  }),
  entry('albemuth-sinsekai', {
    regions: ['kanto'],
    primaryCities: ['东京新宿', '东京涩谷'],
    synopsisNote: '出身 SINSEKAI STUDIO（后并入 KAMITSUBAKI）的双人虚拟歌手组合 Albemuth（明透 ASU × 存流 ARU）。代表曲《スロウリー》《インソムニア》《アンダーキッズ》等以架空深脊界美学闻名。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: 'MV 视觉多为米山舞等创作的架空都市，无固定写实外景；本攻略收录 Zepp Shinjuku 演出足迹、TOWER RECORDS 涩谷店周年 POP-UP 据点与 FINDME STORE 周边指引。',
  }),
  entry('yorushika', {
    regions: ['chubu', 'chugoku-shikoku', 'kanto', 'tohoku'],
    primaryCities: ['高冈市（雨晴）', '常滑市', '伊予市（下滩）', '立川市', '练马区', '横须贺市', '花卷市'],
    synopsisNote: 'n-buna 与 suis 组成的双人摇滚乐队，以强烈的文学性与夏海铁道意象著称。从富山雨晴海岸与越中国分站《ただ君に晴れ》、爱知常滑《花に亡霊》、爱媛下滩站《だから僕は音楽を辞めた》、立川昭和纪念公园《春泥棒》，到练马关町/东伏见、横须贺猿岛《パレード》与花卷《又三郎》，与本攻略冬夏环线高度契合。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '练马关町与上石神井为普通居民生活区，巡礼拍照时注意安静与隐私；雨晴海岸与猿岛受海风与轮渡班次影响，出行前核对当日海况。',
  }),
  entry('atarayo', {
    regions: ['kanto'],
    primaryCities: ['东京台场', '大田区洗足池', '下北泽'],
    synopsisNote: '以「可惜夜（令人惋惜天明的美好之夜）」为名的东京乐队，代表作《10月無口な君を忘れる》《夏霞》《僕は…》。以东京湾黄昏与深夜情绪闻名。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '《10月無口な君を忘れる》《夏霞》等多数实写 MV 官方未公开外景地址；攻略收录台场 DECKS Tokyo Beach 发行纪念 Mini Live 圣地，并联动《僕は…》对应动画《我心里危险的东西》洗足池巡礼。',
  }),
  entry('bokuyaba', {
    regions: ['kanto'],
    primaryCities: ['东京大田区（洗足池）', '东京目黑区'],
    synopsisNote: '市川京太郎与山田杏奈在放学后与休日逐步走近的青春恋爱物语。第 2 季片头曲由可惜夜（Atarayo）献唱《僕は…》，以东急池上线洗足池周边为主要现实参考街区。',
    hasVerifiedRealLocations: true,
    thematicEasterEggNote: '洗足池公园与池畔步道适合与台场/自由之丘或涩谷半日线顺路衔接，避开学校校门及居民区近距离拍摄。',
  }),
];

// 保证作品目录与 canonical 定义一一对应，并防止同一作品重复占用目录行。
const catalogIds = new Set(WORKS_CATALOG.map((work) => work.id));

if (
  catalogIds.size !== WORKS_CATALOG.length ||
  WORKS_CATALOG.length !== CANONICAL_WORK_LIST.length ||
  CANONICAL_WORK_LIST.some((work) => !catalogIds.has(work.id))
) {
  const missing = CANONICAL_WORK_LIST
    .filter((work) => !catalogIds.has(work.id))
    .map((work) => work.id);

  throw new Error(
    `Work catalog mismatch: canonical=${CANONICAL_WORK_LIST.length}, catalog=${WORKS_CATALOG.length}, unique=${catalogIds.size}, missing=${missing.join(',')}`,
  );
}
