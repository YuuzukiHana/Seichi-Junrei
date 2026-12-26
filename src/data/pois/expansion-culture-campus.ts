import type { Spot, SpotWorkRef } from '../../types/travel';
import { CANONICAL_WORKS } from '../work-ids';

// 2026-12-26 核验，营业时间均为日本当地时间，金额按成人个人参观计算。
// 25 个新增 ID 与坐标均已完成批内去重。核验范围为内联契约和本批数据，未运行 tsc 或跨库查重。
// 校园与商圈的坐标选用主要建筑或核心店铺。免费入场地点的消费、交通及自选体验另计。
// 作品关联涵盖实际取景、官方联动及主题旅行，具体性质在 animeScene 中标明。

function workRef(workId: string): SpotWorkRef {
  const work = CANONICAL_WORKS[workId];

  if (!work || work.id !== workId) {
    throw new Error(`无法识别作品目录 ID ${workId}`);
  }

  return {
    workId: work.id,
    titleZh: work.titleZh,
    titleJa: work.titleJa,
    tier: work.tier,
    tags: [...work.tags],
  };
}

export const CULTURE_AND_CAMPUS_POIS: Spot[] = [
  // 日本大学校园与文学史迹

  // [校园参观规定](https://www.u-tokyo.ac.jp/ja/about/campus-guide/public02_05.html)
  // [本乡本馆入馆说明](https://www.um.u-tokyo.ac.jp/entry_jp.html) · [开放日历](https://www.um.u-tokyo.ac.jp/info/calendar)
  // [博物馆公告](https://www.um.u-tokyo.ac.jp/) · [安田讲堂坐标](https://mapcarta.com/ja/W134668789)
  {
    id: 'poi-culture-utokyo-hongo',
    nameZh: '东京大学本乡校区 · 安田讲堂与三四郎池',
    nameJa: '東京大学 本郷キャンパス・安田講堂・三四郎池',
    region: 'kanto',
    prefecture: '东京都',
    city: '文京区',
    lat: 35.71342,
    lng: 139.76231,
    category: 'pilgrimage',
    secondaryCategories: ['nature'],
    works: [],
    animeScene: '从正门沿银杏并木走向安田讲堂，再下到夏目漱石《三四郎》中的育德园心字池。池面与红砖钟楼之间的高差，正好串起江户庭园和近代大学两段历史。最后到综合研究博物馆本乡本馆看自然史与人类学收藏。',
    bestTime: '11 月下旬至 12 月上旬的工作日上午看银杏。夏季建议 08:30 先走庭园，10:00 进博物馆。',
    access: '东京地铁南北线东大前站出发，沿本乡通走到正门。丸之内线或都营大江户线本乡三丁目站更靠近博物馆和赤门。地图定位安田讲堂。',
    openingHours: '校园自由参观 07:00–18:00。综合研究博物馆本乡本馆 10:00–17:00，16:30 停止入馆，免费。少于 15 人的校园自由参观无需登记，15 人以上须至少提前 7 天登记。学生带领的正式导览须另行预约。',
    closedDays: '赤门自 2021 年起因抗震整修关闭，校方预计 2027 年 9 月前后完工。2027 年 1 月 16–17 日、2 月 25–26 日考试期间禁止入校。博物馆通常周六、周日及日本节假日休馆，特展期间部分周六加开。2026 年 12 月 28 日至 2027 年 1 月 6 日、2027 年 1 月 13 日及 2 月 18 日休馆。',
    tips: '从本乡通外侧看赤门，绕行正门入校。安田讲堂以外观为主，教学楼和研究室不对自由参观开放。博物馆团体另须申请。三四郎池的石阶在雨后容易打滑，校园拍摄限个人用途。',
    planB: '考试封校时沿本乡三丁目向菊坂散步，寻找樋口一叶旧居遗迹。仅博物馆闭馆时，可保留银杏大道、讲堂外观与三四郎池，再乘地铁去上野。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.71342%2C139.76231',
    recommendedDurationMin: 150,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [北海道大学校园参观](https://www.hokudai.ac.jp/sub/inquiry/faq.html)
  // [综合博物馆开放信息](https://www.museum.hokudai.ac.jp/outline/open/) · [跨年休馆公告](https://www.museum.hokudai.ac.jp/topics/22538/)
  // [综合博物馆坐标](https://www.navitime.co.jp/poi?spot=02301-pn0000003)
  {
    id: 'poi-culture-hokudai-sapporo',
    nameZh: '北海道大学札幌校区 · 白杨林与北大综合博物馆',
    nameJa: '北海道大学 札幌キャンパス・ポプラ並木・北海道大学総合博物館',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '札幌市',
    lat: 43.072472,
    lng: 141.342098,
    category: 'pilgrimage',
    secondaryCategories: ['nature'],
    works: [],
    animeScene: '从中央草坪的小溪走到克拉克博士胸像，沿校园主路进入综合博物馆，再从花木园眺望白杨林荫道。北 13 条门附近的银杏大道适合留到回程，秋天的金黄树冠和冬天的积雪呈现完全不同的校园景色。',
    bestTime: '10 月下旬至 11 月初看银杏，6–7 月看白杨和草坪。冬季建议 10:00–14:30 完成户外路线。',
    access: 'JR 札幌站北口步行约 6 分钟到大学正门，至综合博物馆全程约 13 分钟。地铁南北线北 12 条站至博物馆约 9 分钟。地图定位博物馆。',
    openingHours: '校园公共步道适合白天自由参观。综合博物馆 10:00–17:00，免费，个人无需预约。除高中团体外，团体参观原则上须提前一个月申请。',
    closedDays: '综合博物馆周一休馆，周一遇日本节假日则开放并顺延至下一工作日休馆。每年 12 月 28 日至次年 1 月 4 日休馆，考试和校务安排可能增加临时休馆日。校园公共步道与馆舍分别管理。',
    tips: '校园内是克拉克博士胸像，伸手指向远方的全身立像位于羊丘展望台。老白杨林的限制区域不可进入，沿花木园开放步道观赏。冬季穿防滑鞋，北 13 条门可作为单程散步出口。',
    planB: '雨雪较大时先参观博物馆的骨骼标本与北海道自然史展览，再从正门返回札幌站。周一可保留校园散步，结束后利用札幌站地下商业街避寒。',
    stampDesignId: 'sapporo-noria',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=43.072472%2C141.342098',
    recommendedDurationMin: 165,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [东北大学史料馆来馆指南](https://www.archives.tohoku.ac.jp/visit/) · [鲁迅纪念展示室](https://www.archives.tohoku.ac.jp/exhibitions/luxun/)
  // [阶梯教室预约](https://www.tohoku.ac.jp/japanese/profile/establishment/01/establishment0108/) · [冬季休馆通知](https://www.archives.tohoku.ac.jp/news/2026-12-11/)
  // [史料馆坐标](https://famimap.jp/place/103808/%E6%9D%B1%E5%8C%97%E5%A4%A7%E5%AD%A6%E5%8F%B2%E6%96%99%E9%A4%A8)
  {
    id: 'poi-culture-tohoku-sendai',
    nameZh: '东北大学片平校区 · 鲁迅纪念展示室与阶梯教室',
    nameJa: '東北大学 片平キャンパス・史料館・魯迅の階段教室',
    region: 'tohoku',
    prefecture: '宫城县',
    city: '仙台市',
    lat: 38.25349,
    lng: 140.8733,
    category: 'pilgrimage',
    works: [],
    animeScene: '重读《藤野先生》之后，到鲁迅纪念展示室了解周树人在仙台医学专门学校的留学生活。预约成功后还可走进旧六号教室，亲眼看看阶梯座席、黑板和讲台之间的距离。',
    bestTime: '优先选择周三或周五上午，10:00 看史料馆，随后按预约时段进入阶梯教室。',
    access: '地铁东西线青叶通一番町站或南北线五桥站步行约 10 分钟。JR 仙台站西口步行约 20 分钟。地图定位片平校区史料馆，阶梯教室报到处位于 B04 本部栋 3。',
    openingHours: '史料馆周一至周五 10:00–17:00，16:45 最后入馆，普通观展免费免预约。鲁迅阶梯教室周三、周五 10:30–12:00、13:00–16:00 开放，最迟须在前一天通过大学表单预约，每次最多 20 人。',
    closedDays: '史料馆周六、周日、日本节假日及学校夏季、年末年初休业期关闭，2026 年 12 月 29 日至 2027 年 1 月 3 日休馆。阶梯教室另逢校庆、学校休业日关闭，2026 年 12 月 30 日及 2027 年 1 月 1 日不开放。',
    tips: '史料馆展示室、档案阅览室与阶梯教室各有独立规则。阅读档案须另行预约申请。阶梯教室按确认时间到 B04 的展示室报到，不能直接前往教学楼找座位。',
    planB: '未约到阶梯教室时参观史料馆的鲁迅专题与校史常设展。周末可沿片平校区外围历史建筑走向广濑川，接青叶通一番町的书店与咖啡馆。',
    stampDesignId: 'aomori-ferry',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=38.25349%2C140.8733',
    recommendedDurationMin: 100,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [国际文学馆参观与预约](https://www.waseda.jp/culture/wihl/facility/visit) · [馆内设施](https://www.waseda.jp/culture/wihl/facility/facility)
  // [2026 至 2027 年冬季日历](https://www.waseda.jp/culture/wihl/other/14039) · [校园参观](https://www.waseda.jp/top/about/work/campus-tours)
  // [大隈讲堂坐标](https://commons.wikimedia.org/wiki/Category%3AOkuma_Auditorium)
  {
    id: 'poi-culture-waseda-campus',
    nameZh: '早稻田大学 · 大隈讲堂与村上春树图书馆',
    nameJa: '早稲田大学 早稲田キャンパス・大隈記念講堂・国際文学館',
    region: 'kanto',
    prefecture: '东京都',
    city: '新宿区',
    lat: 35.708932,
    lng: 139.721554,
    category: 'pilgrimage',
    works: [],
    animeScene: '从大隈讲堂的钟塔走到国际文学馆，沿贯通地下一层和一层的书架阶梯下楼。村上春树的书房复原展示、各语种译本和音响室，把小说里经常出现的阅读与听唱片带回了校园。',
    bestTime: '周二、周四或周五 10:00 开馆时进入文学馆，午餐前看大隈讲堂与大隈重信铜像。',
    access: '东京地铁东西线早稻田站 3a、3b 出口步行约 7 分钟，或乘都电荒川线至早稻田站步行约 5 分钟。文学馆距校内东门约 1 分钟。地图定位大隈讲堂。',
    openingHours: '国际文学馆 10:00–17:00，免费，个人及 20 人以内团体无需预约。21 人以上须至少提前一周提交申请并取得馆方确认。校园可个人自由参观，大隈讲堂内部通常不开放自由参观。',
    closedDays: '文学馆每周三休馆，另有校历休馆。已公布的冬季休馆期为 2026 年 12 月 21 日至 2027 年 1 月 13 日，另于 2027 年 2 月 1 日至 3 月 2 日休馆。考试期间校园通行可能受限。',
    tips: '馆内允许遵守规定拍照，不可录像或近距离拍摄书页。拥挤时可能排队限流。可以带一本自己熟悉的村上作品，比较日文版与译本的封面设计。',
    planB: '文学馆休馆时沿大隈讲堂外围走到都电早稻田站，再乘车去面影桥或鬼子母神前。遇入试封校可直接乘东西线前往高田马场逛旧书店。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.708932%2C139.721554',
    recommendedDurationMin: 120,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // 动漫周边、动画制作资料与实体音乐收藏

  // [无线电会馆营业时间](https://akihabara-radiokaikan.co.jp/access/) · [AmiAmi 店铺案内](https://akihabara-radiokaikan.co.jp/shoplist/amiami/)
  // [五楼店铺](https://akihabara-radiokaikan.co.jp/floor-guide/?f=5) · [整馆休馆公告](https://akihabara-radiokaikan.co.jp/28738/)
  // [跨年营业调整](https://akihabara-radiokaikan.co.jp/30730/) · [建筑坐标](https://mapcarta.com/W47127856)
  {
    id: 'poi-culture-akihabara-radio',
    nameZh: '秋叶原无线电会馆与中央通 · 手办及中古模型',
    nameJa: '秋葉原ラジオ会館・中央通り フィギュア＆中古ホビー巡り',
    region: 'kanto',
    prefecture: '东京都',
    city: '千代田区',
    lat: 35.69788,
    lng: 139.77195,
    category: 'pilgrimage',
    works: [workRef('bocchi-the-rock'), workRef('mygo')],
    animeScene: '适合寻找《孤独摇滚！》和 MyGO!!!!! 的手办、乐器造型周边及角色立牌。四楼看 AmiAmi 的新品与中古区，五楼对比海洋堂和宇宙船的模型展示，再沿中央通向末广町方向逛二手店。这是一条周边收藏路线。',
    bestTime: '工作日 11:00–14:00，等主要手办店开门后集中比价。周末午后电梯和收银台容易排队。',
    access: 'JR 秋叶原站电器街口向南出站即到黄色招牌的无线电会馆。逛完沿中央通北行，可从银座线末广町站离开。',
    openingHours: '会馆主要卖场 10:00–20:00，四楼 AmiAmi 通常 11:00–20:00，2027 年 1 月 1–3 日改为 10:00–20:00。普通购物免预约，各店的收购柜台另有截止时间。',
    closedDays: '原则上全年营业，每年 6 月法定设备检查日全馆休业。独立商户另有盘点、临时休息及年末年初调整。',
    tips: '中古商品先看「未開封」「開封済」「箱傷み」「欠品」标识，再确认底座、替换脸和支架是否齐全。分开记录含税价格与盒子尺寸，带大件回国前预留行李空间。',
    planB: '会馆休业时改逛中央通及秋叶原站周边的中古商店。若目标款售罄，先记下厂商、比例和商品编号，再到中野百老汇比较。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.69788%2C139.77195',
    recommendedDurationMin: 150,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [御茶之水站前店](https://s-clair.com/shop/176) · [店铺官方资讯](https://diskunion-ochanomizuekimae.blog.jp/archives/16243817.html)
  // [动画与游戏唱片](https://diskunion-ochanomizuekimae.blog.jp/archives/31965039.html) · [跨年营业日历](https://diskunion-ochanomizuekimae.blog.jp/archives/32018067.html)
  // [店铺坐标](https://www.navitime.co.jp/poi?spot=02022-1145086)
  {
    id: 'poi-culture-akihabara-vinyl',
    nameZh: '秋叶原至御茶之水 · Disk Union 中古黑胶与动画原声',
    nameJa: 'ディスクユニオン お茶の水駅前店・アニソン＆中古レコード巡り',
    region: 'kanto',
    prefecture: '东京都',
    city: '千代田区',
    lat: 35.698571,
    lng: 139.765393,
    category: 'pilgrimage',
    works: [workRef('bocchi-the-rock'), workRef('mygo')],
    animeScene: '从秋叶原的角色周边转到御茶之水的实体音乐收藏。用「結束バンド」「MyGO!!!!!」检索唱片，再翻动画原声、日摇和中古黑胶区。向车站西侧走还能接上御茶之水乐器街，适合喜欢吉他与乐队动画的旅行者。',
    bestTime: '工作日 12:00 开门后，或周末 11:00 刚营业时。若要接神保町古书街，尽量在 15:30 前离店。',
    access: 'JR 秋叶原站乘中央·总武线各站停车一站到御茶之水站，从圣桥口步行约 1 分钟。店铺位于神田骏河台 4-3 新御茶之水大楼 2 楼。',
    openingHours: '工作日 12:00–20:00，周六、周日及日本节假日 11:00–20:00。2026 年 12 月 31 日 11:00–19:00，2027 年 1 月 3 日 12:00–20:00。普通选购无需预约。',
    closedDays: '通常无固定周休，2027 年 1 月 1–2 日休业，1 月 4 日恢复通常营业。特殊促销与盘点以店铺公告为准。',
    tips: '先用艺人名和唱片编号找货，注意区分黑胶 LP、单曲 CD、原声集和附蓝光的初回盘。中古盘面与封套分开评级，检查腰封、歌词册及特典。热门动画唱片库存随收购变化。',
    planB: '找不到目标版本时，到店内其他日摇或电影原声架比较同一制作人的作品。休业日从圣桥看列车穿过神田川，再沿骏河台下坡前往神保町。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.698571%2C139.765393',
    recommendedDurationMin: 100,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [Animate 池袋本店](https://www.animate.co.jp/shop/ikebukuro/) · [楼层指南](https://www.animate.co.jp/shop/ikebukuro/floor/)
  // [2026 至 2027 年跨年时间](https://www.animate.co.jp/special/53766/)
  // [吉尼斯世界纪录](https://www.guinnessworldrecords.com/news/2024/4/animate-ikebukuro-flagship-store-is-officially-the-worlds-biggest-anime-shop-768683)
  // [商店坐标](https://mapcarta.com/N3166174415)
  {
    id: 'poi-culture-ikebukuro-animate',
    nameZh: 'Animate 池袋总店与乙女路 · 动漫旗舰店巡礼',
    nameJa: 'アニメイト池袋本店・乙女ロード',
    region: 'kanto',
    prefecture: '东京都',
    city: '丰岛区',
    lat: 35.73115,
    lng: 139.71545,
    category: 'pilgrimage',
    works: [
      workRef('mygo'),
      workRef('ave-mujica'),
      workRef('yagakimi'),
    ],
    animeScene: '在获得吉尼斯世界最大动漫商店认证的旗舰店里，从漫画原作逛到乐队企划的实体音乐与角色商品。沿东池袋向阳光城走，乙女路的中古店适合寻找早期徽章、限定立牌和已经结束的联动商品。',
    bestTime: '工作日 10:00–12:00 先逛总店，午后去乙女路。新品发售日提前查看限定卖场入场办法。',
    access: 'JR 池袋站东口步行约 5 分钟，地址为东池袋 1-20-7。离店后经 Sunshine 60 通一带向阳光城方向步行，可衔接乙女路和阳光水族馆。',
    openingHours: '总店通常 10:00–21:00。2026 年 12 月 30 日至 20:00，12 月 31 日至 2027 年 1 月 1 日至 19:00，1 月 2–3 日至 20:00。普通卖场免预约，限定展售、剧场与部分联动活动另行发券或抽选。',
    closedDays: '总店无固定周休，临时调整依店方公告。乙女路独立店铺各有定休日，部分店中午才营业。',
    tips: '四、五楼集中角色商品，六楼集中 CD、影碟与游戏。热门主题商店可能使用 LINE 整理券，取得入场资格也不保证库存。先确认活动会场楼层和每人限购数。',
    planB: '限定卖场满员时先到漫画与唱片楼层，再去乙女路比对中古价格。下雨可利用阳光城地下通道，接水族馆或商场室内行程。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.73115%2C139.71545',
    recommendedDurationMin: 150,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [Mandarake 中野店楼层及营业时间](https://www.mandarake.co.jp/dir/nkn/)
  // [动画馆藏品](https://www.mandarake.co.jp/shop/nkn/anime-kan.html) · [セルコレ原画店](https://nakano-broadway.com/2023/10/saco/)
  // [商场坐标](https://mapcarta.com/W743181007)
  {
    id: 'poi-culture-nakano-broadway',
    nameZh: '中野百老汇 · 绝版画集、动画原画与中古手办',
    nameJa: '中野ブロードウェイ・まんだらけ中野店',
    region: 'kanto',
    prefecture: '东京都',
    city: '中野区',
    lat: 35.70919,
    lng: 139.66574,
    category: 'pilgrimage',
    works: [workRef('shirobako')],
    animeScene: '看过《白箱》后，可以在这里沿着动画制作流程找实物。四楼动画馆有赛璐珞片、脚本与设定资料，セルコレ经营原画和赛璐珞片，三楼适合找旧漫画及画集，二楼各小店则陈列年代跨度很大的模型与玩具。',
    bestTime: '周二、周四或周五 12:00–16:30，先看较早关门的原画店，再慢慢翻书。',
    access: 'JR 中央线、总武线或东京地铁东西线到中野站，北口沿有顶棚的 SUNMALL 商店街直行约 5 分钟即到。',
    openingHours: 'Mandarake 中野店通常 12:00–20:00。四楼セルコレ工作日 12:00–17:00，周六、周日 12:00–18:00。普通购物无需预约，独立店铺分别营业。',
    closedDays: 'Mandarake 中野店通常全年营业，整馆检修时可能调整。セルコレ周三休息。其他商户自行确定周休与跨年营业时间。',
    tips: '先辨别「原画」「動画」「セル画」「複製原画」再比较价格，确认是否包含背景纸与配套线稿。高价纸品尽量查看背面和边缘，征得店员同意后再拍照。',
    planB: '原画店休息时转向四楼动画馆与三楼旧书区，找官方设定集、分镜书和旧杂志。上午到达可先逛 SUNMALL，等主要店铺中午开门。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.70919%2C139.66574',
    recommendedDurationMin: 180,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // 书店、文具与建筑散步

  // [代官山 T-SITE 店铺时间](https://store.tsite.jp/daikanyama/floor/shop/) · [书店楼层](https://store.tsite.jp/daikanyama/floor/shop/tsutaya-books/)
  // [交通指南](https://store.tsite.jp/daikanyama/access/) · [跨年时间](https://store.tsite.jp/daikanyama/news/t-site/58486-1607581204.html)
  // [T-SITE 坐标](https://mapcarta.com/W59075788)
  {
    id: 'poi-culture-daikanyama-tsutaya',
    nameZh: '代官山茑屋书店 · T-SITE 建筑与晨间咖啡',
    nameJa: '代官山 蔦屋書店・代官山T-SITE',
    region: 'kanto',
    prefecture: '东京都',
    city: '涩谷区',
    lat: 35.64934,
    lng: 139.69982,
    category: 'pilgrimage',
    works: [],
    animeScene: '三栋白色建筑的外墙由密集的 T 字形图案组成。沿连接书馆的杂志长廊走一遍，再挑建筑、摄影、旅行或文学书架细看。喜欢实体音乐可以去一号馆二楼，最后到三号馆选一支旅行用笔。',
    bestTime: '08:00 到园区喝咖啡、看建筑外景，09:00 书店开门后再逛书架。工作日早晨座位相对好找。',
    access: '东急东横线代官山站步行约 5 分钟，沿旧山手通进入代官山 T-SITE。也可从中目黑方向散步上坡抵达。',
    openingHours: '茑屋书店 09:00–22:00，星巴克 07:00–22:00。2026 年 12 月 31 日书店 09:00–18:00、星巴克 07:00–18:00，2027 年 1 月 2–3 日两店均为 10:00–18:00。一般进店无需预约。',
    closedDays: '书店与星巴克通常元旦休息，2027 年 1 月 1 日确定休业。园区各餐厅、画廊及活动空间有独立休息日。',
    tips: '园区 07:00 开始营业的店铺不包括书店。先看外墙纹理和庭院，再进入书馆。付费休息空间与普通咖啡座的使用条件不同，带未结账书籍入座前先确认店内规则。',
    planB: '书店尚未开门可去园区面包店吃早餐。雨天主要安排三栋书馆的室内楼层；若园区休业，可沿旧山手通看建筑外观，再乘东横线返回涩谷。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.64934%2C139.69982',
    recommendedDurationMin: 120,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [银座伊东屋总店楼层、营业与邮寄服务](https://www.ito-ya.co.jp/store/ginza/ginza/index.html)
  // [总店坐标](https://www.navitime.co.jp/poi?spot=02301-1300575)
  {
    id: 'poi-culture-ginza-itoya',
    nameZh: '银座伊东屋 G.Itoya · 手账、钢笔与明信片',
    nameJa: '銀座 伊東屋 本店 G.Itoya',
    region: 'kanto',
    prefecture: '东京都',
    city: '中央区',
    lat: 35.673101,
    lng: 139.767233,
    category: 'pilgrimage',
    works: [],
    animeScene: '从红色回形针招牌进入十二层的文具店。先在四楼挑手账与内页，三楼试钢笔和墨水，二楼选一张明信片写给未来的自己。店内设有邮筒，旅途中的一封信可以直接从银座寄出。',
    bestTime: '工作日 10:00–12:00 试笔、选纸和写卡片，周末建议刚开门就到。',
    access: '东京地铁银座站 A13 出口向京桥方向步行约 3 分钟，或有乐町线银座一丁目站 8 号出口过银座通步行约 1 分钟。',
    openingHours: '主要卖场周一至周六 10:00–20:00，周日及日本节假日 10:00–19:00。十二楼 CAFE Stylo 通常 11:30–21:00，20:00 最后点餐。2026 年 12 月 31 日卖场 10:00–18:00，2027 年 1 月 2–3 日 11:00–18:00。',
    closedDays: '平时无固定周休，2027 年 1 月 1 日全店休业。个别维修、定制及活动服务有独立预约和休息安排。',
    tips: '普通购物免预约。二楼 Write & Post 可借用书写工具并购买邮票，寄往海外时让店员确认邮资。钢笔试写先询问店员，手账注意核对起始月份和活页孔距。',
    planB: '热门钢笔柜台排队时先逛纸品、收纳与手账楼层。若餐厅满座，可在二楼完成明信片，之后从银座一丁目乘地铁前往下一站。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.673101%2C139.767233',
    recommendedDurationMin: 105,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [千代田区神保町古书街指南](https://visit-chiyoda.tokyo/app/spot/detail/50) · [一诚堂书店](https://www.isseido-books.co.jp/index.html)
  // [一诚堂跨年休业公告](https://www.isseido-books.co.jp/shop/news/240846/%E3%80%90%E5%B9%B4%E6%9C%AB%E5%B9%B4%E5%A7%8B%E4%BC%91%E6%A5%AD%E3%81%AE%E3%81%8A%E7%9F%A5%E3%82%89%E3%81%9B%E3%80%91-4/)
  // [古书街坐标](https://mapcarta.com/zt/N5403391605)
  {
    id: 'poi-culture-jimbocho-books',
    nameZh: '神保町古书街 · 文学旧版、电影册与纸上散步',
    nameJa: '神田神保町古書店街・靖国通り・すずらん通り',
    region: 'kanto',
    prefecture: '东京都',
    city: '千代田区',
    lat: 35.69586,
    lng: 139.75861,
    category: 'pilgrimage',
    works: [workRef('mimi-wo-sumaseba')],
    animeScene: '借《侧耳倾听》里追寻阅读痕迹的心情逛旧书街。沿靖国通从骏河台下走向神保町，先找文学旧版和美术画册，再到矢口书店看电影场刊与剧本。把看到的旧藏书票、版次和装帧记进手账，形成自己的阅读地图。',
    bestTime: '周二至周五 11:00–16:30。秋季神田古本祭期间户外书架尤其丰富，活动日期每年公布。',
    access: '东京地铁半藏门线、都营新宿线或三田线神保町站 A5、A7 出口。地图定位古书街核心路段，从御茶之水站沿骏河台下坡也可抵达。',
    openingHours: '街道全天可步行，普通购物无需预约。代表店一诚堂书店通常 10:00–18:30，2026 年 12 月 29 日提前至 18:00 结束营业。其他旧书店各自开门，集中在 10:00–19:00 之间。',
    closedDays: '各店独立休业，周日和日本节假日关门的商户较多。一诚堂书店周日及节假日休息，另于 2026 年 12 月 30 日至 2027 年 1 月 5 日休业。',
    tips: '先写下日文书名、作者、出版社与希望购买的版次。旧书的「初版」和「初刷」需要分别确认，购买画集检查附页、书腰与水渍。贵重古籍请让书店人员协助翻阅。',
    planB: '周日先找仍在营业的大型书店和咖啡馆，再走铃兰通。遇大雨可将线路缩短到神保町站附近，或转去御茶之水的唱片店。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.69586%2C139.75861',
    recommendedDurationMin: 150,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [表参道 Hills 建筑设计](https://www.omotesandohills.com/information/about/architect.html) · [营业日历](https://www.omotesandohills.com/information/opening_hour.html)
  // [交通指南](https://www.omotesandohills.com/access/train.html) · [明治神宫逐月开闭门时间](https://www.meijijingu.or.jp/sanpai/2.php)
  // [初诣特别安排](https://www.meijijingu.or.jp/hatsumoude/) · [表参道 Hills 坐标](https://mapcarta.com/W139070534)
  {
    id: 'poi-culture-omotesando-harajuku',
    nameZh: '表参道建筑散步 · 原宿与明治神宫南参道',
    nameJa: '表参道ヒルズ・原宿・明治神宮南参道',
    region: 'kanto',
    prefecture: '东京都',
    city: '涩谷区',
    lat: 35.6673,
    lng: 139.70852,
    category: 'pilgrimage',
    secondaryCategories: ['nature'],
    works: [],
    animeScene: '沿榉树大道观察街边建筑的退台、玻璃和树影，进入安藤忠雄设计的表参道 Hills，走一圈与街道坡度相近的螺旋坡道。经过同润馆向原宿站继续，越过神宫桥后，城市橱窗逐渐换成鸟居、砂石路与林荫。',
    bestTime: '冬季 09:00 先从原宿口参拜，11:00 后看商业建筑。夏季可在 15:00 前后从表参道向明治神宫走，留足林中步行时间。',
    access: '东京地铁表参道站 A2 出口步行约 2 分钟到表参道 Hills，明治神宫前〈原宿〉站 5 号出口约 3 分钟。JR 原宿站附近的神宫南入口至本殿另需约 10 分钟。',
    openingHours: '公共街道全天通行。表参道 Hills 商店通常 11:00–20:00，2026 年 12 月 1–27 日延至 21:00，12 月 31 日及 2027 年 1 月 2–3 日至 19:00。明治神宫按日照逐月调整，12 月 06:40–16:00，1 月 06:40–16:20，6 月 05:00–18:30。普通参拜免预约。',
    closedDays: '明治神宫普通参拜无固定休息日，跨年初诣另行延长开放并实施人流管制。表参道 Hills 不定休，2027 年 1 月 1 日全馆休业。',
    tips: '明治神宫冬季关门很早，抵达原宿口时至少预留 40 分钟。表参道 Hills 的室内坡道适合观察内外地面高度的变化。神宫御苑、博物馆与普通参拜分别计费及管理。',
    planB: '神宫已经闭门时改走表参道 Hills 室内坡道与同润馆外观。雨势较大可从明治神宫前站结束路线，次日清晨再走神宫南参道。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.6673%2C139.70852',
    recommendedDurationMin: 140,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [Kakimori 店铺开放时间](https://kakimori.com/pages/stores) · [定制笔记本预约](https://kakimori.com/pages/order-notebook)
  // [跨年休业与制作周期](https://kakimori.com/blogs/news/2026december)
  // [三筋 1-6-2 店址坐标](https://www.navitime.co.jp/poi?spot=02022-1067137)
  {
    id: 'poi-culture-kuramae-kakimori',
    nameZh: '藏前 Kakimori · 定制旅行手账与调色墨水',
    nameJa: 'カキモリ・Inkstand by Kakimori',
    region: 'kanto',
    prefecture: '东京都',
    city: '台东区',
    lat: 35.703153,
    lng: 139.785696,
    category: 'pilgrimage',
    works: [workRef('kimi-tsuzuru')],
    animeScene: '以《与你编缀的泡沫》的书写主题为线索，亲手选择封面、内页、线圈和搭扣，做一本只用于本次旅行的笔记本。若预约了调墨体验，可以把旅途中记住的海色或暮色调成一瓶墨水。',
    bestTime: '周二至周五 11:00–13:00，给挑选纸张、装订和当日取件留出时间。',
    access: '都营浅草线藏前站 A1 出口步行约 8 分钟，或从新御徒町站步行约 8 分钟。地址为台东区三筋 1-6-2 一楼，地图定位同址的 Kakimori 与 Inkstand。',
    openingHours: '11:00–18:00，定制笔记本通常 17:30 截止受理。普通购物免预约，笔记本平日通常可直接办理，周末及日本节假日须预约。调墨体验实行预约制，当日余位可向店员咨询。',
    closedDays: '每周一休息，逢节假日的周一也休业。2026 年 12 月 30 日至 2027 年 1 月 4 日跨年休业。黄金周、盂兰盆节及年末的定制办理规则另行调整。',
    tips: '先用自己常用的笔试纸，比较背透、吸墨与干燥速度。烫印、刻名等服务可能需要再次到店，2026 年年末的特殊加工有提前截止日期。预估费用仅计进店，定制按材料另付。',
    planB: '预约满额时可购买现成笔记本、钢笔尖或墨水，沿藏前街区继续看独立纸品店。周一则把文具采购移到银座伊东屋。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.703153%2C139.785696',
    recommendedDurationMin: 90,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // 上野博物馆群、近现代建筑与濑户内海艺术

  // [国立科学博物馆上野本馆入馆指南](https://www.kahaku.go.jp/riyou/nyukan-annai/)
  // [地球馆改修范围](https://www.kahaku.go.jp/news/nid00005792.html) · [日本馆陨石展示](https://www.kahaku.go.jp/tenji/topics/narashino.html)
  // [建筑坐标](https://mapcarta.com/W203960902)
  {
    id: 'poi-culture-ueno-kahaku',
    nameZh: '国立科学博物馆 · 日本馆与地球馆',
    nameJa: '国立科学博物館 上野本館・日本館・地球館',
    region: 'kanto',
    prefecture: '东京都',
    city: '台东区',
    lat: 35.71599,
    lng: 139.77659,
    category: 'pilgrimage',
    secondaryCategories: ['nature'],
    works: [workRef('koisuru-asteroid')],
    animeScene: '以《恋爱小行星》的地学兴趣为起点，从日本馆三楼的落地陨石、列岛形成与海生爬行动物化石看起，再到地球馆地下一楼观察恐龙骨架。两馆的展览可以从一块陨石一直读到生命演化。',
    bestTime: '工作日 09:00 入馆，上午走日本馆，午后看地球馆。只留半天时优先日本馆三楼与地球馆地下一楼。',
    access: 'JR 上野站公园口步行约 5 分钟，经过国立西洋美术馆后向东北方向走。东京地铁上野站或京成上野站步行约 10 分钟。',
    openingHours: '常设展 09:00–17:00，16:30 停止入馆。一般及大学生 630 日元，可现场购票或提前购买电子票，普通个人常设展免预约。特别展和指定体验须按各自票务规则办理。',
    closedDays: '每周一休馆，周日或周一遇日本节假日、公共假日时通常改周二休馆。每年 12 月 28 日至次年 1 月 1 日休馆，6 月前后另有馆内维护期。特别展期间可能调整开放日。',
    tips: '一张常设展门票涵盖日本馆和地球馆。地球馆二楼科学技术史展区部分关闭，地下三楼自 2026 年 9 月 8 日起改修关闭。想看万年自鸣钟可前往日本馆一楼南翼，实际展出以现场为准。',
    planB: '若改修影响想看的展区，改走日本馆陨石与自然史、地球馆恐龙及哺乳动物标本。周一全馆休息时可安排神保町古书街，或查询当天开放的上野其他馆舍。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.71599%2C139.77659',
    recommendedDurationMin: 210,
    estimatedCostJpy: 630,
    seasonSuitability: 'all',
  },

  // [国立西洋美术馆利用指南](https://www.nmwa.go.jp/jp/visit/) · [常设展票价](https://www.nmwa.go.jp/en/visit/)
  // [展览与维护安排](https://www.nmwa.go.jp/jp/information/) · [特纳展日历](https://www.nmwa.go.jp/jp/exhibitions/2026turner.html)
  // [交通指南](https://www.nmwa.go.jp/jp/visit/map.html) · [建筑坐标](https://mapcarta.com/28168018)
  {
    id: 'poi-culture-ueno-nmwa',
    nameZh: '国立西洋美术馆 · 勒·柯布西耶世界遗产建筑',
    nameJa: '国立西洋美術館・ル・コルビュジエ建築',
    region: 'kanto',
    prefecture: '东京都',
    city: '台东区',
    lat: 35.71541,
    lng: 139.77585,
    category: 'pilgrimage',
    works: [],
    animeScene: '先在前庭观察罗丹雕塑与混凝土立面，再进入列入世界文化遗产的本馆。十九世纪大厅的三角天窗、圆柱和坡道会随着行走改变光线与视角，沿坡道上楼后回望雕塑，再看松方收藏中的西洋绘画。',
    bestTime: '周五、周六 17:30 后利用夜间开放，或工作日 09:30 第一批进馆。想拍建筑外观可提前到前庭附近。',
    access: 'JR 上野站公园口步行约 1 分钟，京成上野站步行约 7 分钟。与国立科学博物馆和东京文化会馆相邻。',
    openingHours: '通常 09:30–17:30，周五、周六延长至 20:00，均提前 30 分钟停止入馆。常设展成人 500 日元、大学生 250 日元，个人普通票无需指定时段。特展另计，20 人以上团体须提前申请。',
    closedDays: '周一休馆，遇日本节假日或补休日则开馆并顺延至下一工作日。12 月 28 日至次年 1 月 1 日休馆。常设展因设施维护计划于 2027 年 1 月 12 日至 3 月 19 日长期关闭，特纳展按独立展期开放至 2 月 21 日。',
    tips: '常设展通常每月第二个周日实施 Kawasaki Free Sunday，维护期除外。特展票能否同时观看常设展取决于当日展厅开放状态。建筑爱好者可在十九世纪大厅的不同高度观察采光。',
    planB: '常设展关闭期间先查特展是否开放，若只为建筑而来，可从公园公共道路看外立面，再转去东京都美术馆比较前川国男的建筑设计。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.71541%2C139.77585',
    recommendedDurationMin: 120,
    estimatedCostJpy: 500,
    seasonSuitability: 'all',
  },

  // [东京国立博物馆入馆与闭室日历](https://www.tnm.jp/modules/r_free_page/index.php?id=113&lang=ja)
  // [本馆展览目录](https://www.tnm.jp/modules/r_exhibition/index.php?controller=hall&hid=12&lang=ja)
  // [2027 年新年国宝展出公告](https://www.tnm.jp/uploads/r_press/350.pdf) · [博物馆坐标](https://mapcarta.com/28168016)
  {
    id: 'poi-culture-ueno-tnm',
    nameZh: '东京国立博物馆 · 本馆日本美术与国宝巡礼',
    nameJa: '東京国立博物館 本館・日本美術の流れ',
    region: 'kanto',
    prefecture: '东京都',
    city: '台东区',
    lat: 35.71907,
    lng: 139.77582,
    category: 'pilgrimage',
    works: [],
    animeScene: '沿本馆二楼的时代顺序读日本绘画、书法和工艺，再回到一楼看刀剑、漆器与雕刻。国宝轮换展陈，出发前选定一两件当期作品，观察屏风折痕、绢本质地和金箔在不同角度下的变化。',
    bestTime: '周五、周六 15:30 后可接夜间开放。2027 年 1 月 1–17 日可专程前往本馆第 12 室看长谷川等伯的国宝《松林图屏风》。',
    access: 'JR 上野站公园口或莺谷站南口步行约 10 分钟，东京地铁上野站、根津站及京成上野站步行约 15 分钟。正门入场后沿水池走向本馆。',
    openingHours: '通常 09:30–17:00，周五、周六及次日周一为日本节假日的周日延至 20:00，均提前 30 分钟停止入馆。2027 年 1 月 1 日 12:00–20:00。普通馆藏展成人 1,000 日元、大学生 500 日元，可现场购票，无需个人预约。',
    closedDays: '周一休馆，遇日本节假日或公共假日则顺延至下一工作日。2026 年 12 月 26–31 日全馆休馆。本馆第 4 室自 2026 年 10 月 26 日、第 2–3 室自 12 月 14 日起闭室，均计划至 2027 年 4 月 25 日结束。',
    tips: '第 2 室国宝室维护期间仍可能有国宝在其他展厅展出，先查当日展品目录。特别展另售票。正门已实施金属探测和行李检查，建议额外预留 15–20 分钟，部分书画禁止拍摄。',
    planB: '目标展厅关闭时优先查看本馆第 12 室、东洋馆和法隆寺宝物馆的当日开放情况。全馆休馆可沿上野公园北侧走到国际儿童图书馆或谷中街区。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.71907%2C139.77582',
    recommendedDurationMin: 195,
    estimatedCostJpy: 1000,
    seasonSuitability: 'all',
  },

  // [东京都美术馆入馆指南](https://www.tobikan.jp/guide/) · [免费公共空间](https://www.tobikan.jp/support/faq2.html)
  // [奥赛美术馆藏品展开放与预约](https://www.tobikan.jp/exhibition/2026_orsay.html)
  // [建筑坐标](https://mapcarta.com/28168020)
  {
    id: 'poi-culture-ueno-tobikan',
    nameZh: '东京都美术馆 · 红砖庭院与镜面球雕塑',
    nameJa: '東京都美術館・前川國男建築と野外彫刻',
    region: 'kanto',
    prefecture: '东京都',
    city: '台东区',
    lat: 35.71711,
    lng: 139.77318,
    category: 'pilgrimage',
    works: [],
    animeScene: '沿前川国男设计的红砖建筑下行到广场，绕井上武吉的镜面球体雕塑走半圈，看树木、天空和砖墙怎样随脚步移动。可以把这里与国立西洋美术馆放在同一天，比较师生两代建筑师处理自然光和庭院的方式。',
    bestTime: '周二至周四 09:30 入馆看建筑和展览，或选择特展期间的周五傍晚。雨后广场反光适合观察砖色。',
    access: 'JR 上野站公园检票口步行约 7 分钟，东京地铁上野站 7 号出口或京成上野站步行约 10 分钟，位于上野动物园附近。',
    openingHours: '通常 09:30–17:30，特展及企划展期间周五延至 20:00，提前 30 分钟停止入馆。公共空间免费，展览分别售票。奥赛藏品展自 2027 年 1 月 4 日起 09:00 开展，周五及 2 月起的周三延至 20:00。',
    closedDays: '全馆通常每月第一、第三个周一休馆，特展及企划展通常每周一休室，遇日本节假日顺延至下一工作日。2026 年 12 月 21 日至 2027 年 1 月 3 日、2027 年 1 月 12 日全馆关闭。奥赛展于 1 月 4 日等指定周一特别开放。',
    tips: '免费建筑参观与购票看展分开安排。奥赛藏品展成人当日票 2,400 日元，自 2027 年 1 月 30 日起的周末及节假日、3 月展期内全部开放日须预约时段。其他展览使用各自的售票规则。',
    planB: '特展售罄时仍可在全馆开放日参观公共大厅、艺术休息区和野外雕塑。全馆检修时选择国立西洋美术馆或上野公园内的建筑散步。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.71711%2C139.77318',
    recommendedDurationMin: 100,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [国际儿童图书馆开放时间](https://www.kodomo.go.jp/use/date/) · [年度休馆日历](https://www.kodomo.go.jp/use/date/calendar)
  // [自由参观及导览](https://www.kodomo.go.jp/use/tour/public) · [楼层地图](https://www.kodomo.go.jp/use/room/floor)
  // [建筑沿革](https://www.kodomo.go.jp/about/building/institution) · [图书馆坐标](https://www.navitime.co.jp/poi?spot=00004-13104100003)
  {
    id: 'poi-culture-ueno-childrens-library',
    nameZh: '国际儿童图书馆 · 明治红砖馆与绘本长廊',
    nameJa: '国立国会図書館 国際子ども図書館',
    region: 'kanto',
    prefecture: '东京都',
    city: '台东区',
    lat: 35.719493,
    lng: 139.773683,
    category: 'pilgrimage',
    works: [workRef('miyazawa-ginga')],
    animeScene: '沿旧帝国图书馆保存下来的大楼梯走到儿童书画廊，比较明治建筑和安藤忠雄参与改造的玻璃空间。喜欢宫泽贤治的人可以查询《银河铁道之夜》的不同绘本版本，看看画家如何描绘同一片星空。',
    bestTime: '周二、周四或周五 09:30–11:30。与东京国立博物馆同日参观时，可先看图书馆，再把下午留给日本美术。',
    access: 'JR 上野站公园口步行约 10–15 分钟，沿东京国立博物馆西侧向东京艺术大学方向走。台东区循环巴士可在旧东京音乐学校奏乐堂附近下车。',
    openingHours: '09:30–17:00，免费。个人自由入馆和普通阅览无需预约或办证，馆方导览须事先申请。儿童书研究资料室原则上面向 18 岁以上读者，使用时另办手续。',
    closedDays: '每周一、每月第三个周三、日本法定节假日及年末年初休馆，5 月 5 日儿童节特别开放，年度日历优先。2026 年 12 月 28 日至 2027 年 1 月 4 日、2027 年 1 月 11 日关闭。',
    tips: '红砖馆一楼有儿童阅览空间和世界主题书室，二楼为儿童书画廊，三楼为书籍博物馆及大厅。馆藏仅供馆内使用，不能个人外借。拍摄建筑与展品前留意不同区域的许可标识。',
    planB: '阅览区拥挤时先看大楼梯、玻璃连廊与公共展览空间。闭馆日可转去谷中街巷，或沿东京艺术大学外围返回上野公园。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.719493%2C139.773683',
    recommendedDurationMin: 90,
    estimatedCostJpy: 0,
    seasonSuitability: 'all',
  },

  // [地中美术馆票务及参观规则](https://www.benesse-artsite.jp/art/chichu.html)
  // [直岛岛内交通](https://benesse-artsite.jp/access/naoshima/) · [开放日历](https://benesse-artsite.jp/calendar/monthly.html)
  // [2027 年维护日程](https://benesse-artsite.jp/news/20260630-3558.html) · [跨年营业安排](https://benesse-artsite.jp/news/nenmatsunenshi_2026_27.pdf)
  // [美术馆建筑坐标](https://mapcarta.com/36389894)
  {
    id: 'poi-culture-naoshima-chichu',
    nameZh: '直岛地中美术馆 · 安藤忠雄与莫奈睡莲',
    nameJa: '地中美術館・直島',
    region: 'chugoku-shikoku',
    prefecture: '香川县',
    city: '直岛町',
    lat: 34.44778,
    lng: 133.98488,
    category: 'pilgrimage',
    secondaryCategories: ['nature'],
    works: [],
    animeScene: '进入埋入山坡的清水混凝土建筑，从露天几何庭院转进以自然光照亮的莫奈《睡莲》展室，再看詹姆斯·特瑞尔的光空间和沃尔特·德·玛利亚的石球装置。云层经过时，同一幅画的色温也会随之改变。',
    bestTime: '优先预约 10:00–11:30 入馆，给自然光展室、作品排队和返程巴士留出余量。夏季如有延长开放，可选择下午较晚时段。',
    access: '从冈山县宇野港或香川县高松港乘船到直岛宫浦港，换町营巴士至つつじ荘，再乘 Benesse 场内免费接驳车到地中美术馆售票中心。地图定位美术馆建筑，先按指示到票务与入馆接待处。',
    openingHours: '通常 10:00–17:00，16:00 最后入馆，部分旺季延长开放。2026 年 12 月 31 日为 10:00–15:00，14:00 最后入馆。实行日期及时段指定预约制，平日网票 2,500 日元、周末及节假日 2,700 日元，现场余票分别为 2,800、3,000 日元。',
    closedDays: '周一休馆，遇日本节假日或公共假日则开馆并通常改翌日休馆。2027 年 1 月 12 日至 3 月 19 日整馆长期维护，期间不可入馆。跨年及艺术活动期间按岛上开放日历运行。',
    tips: '先锁定美术馆时段，再订船和安排岛内巴士。网票售罄时现场也没有当日票。建议提前 20–30 分钟到售票中心，部分空间须脱鞋。进入馆内接待区后禁止拍照、录像和临摹，馆内咖啡厅也需要有效入馆资格。',
    planB: '售罄或维护时先查直岛新美术馆、家计划及其他艺术设施当天开放情况。2027 年 1 月 12–18 日多馆同时检修，可把重点放在宫浦港海边、本村街巷与当日开放的户外作品，避免为闭馆项目专程登岛。',
    stampDesignId: 'dogo-onsen',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.44778%2C133.98488',
    recommendedDurationMin: 150,
    estimatedCostJpy: 2500,
    seasonSuitability: 'all',
  },

  // 海洋生物与水族馆

  // [新江之岛水族馆营业日历与票价](https://www.enosui.com/basicinfo.php) · [交通指南](https://www.enosui.com/access.php)
  // [水槽及活动](https://www.enosui.com/show_index.php) · [海景观赏位置](https://www.enosui.com/special/spacerental.php)
  // [藤泽市动画巡礼资料](https://www.fujisawa-kanko.jp/global-data/2024093018505647.pdf#page=26)
  // [水族馆坐标](https://mapcarta.com/ja/W727347470)
  {
    id: 'poi-culture-enoshima-aquarium',
    nameZh: '新江之岛水族馆 · 相模湾大水槽与水母幻想厅',
    nameJa: '新江ノ島水族館・相模湾大水槽・クラゲファンタジーホール',
    region: 'kanto',
    prefecture: '神奈川县',
    city: '藤泽市',
    lat: 35.31008,
    lng: 139.47946,
    category: 'nature',
    secondaryCategories: ['pilgrimage'],
    works: [workRef('aobuta'), workRef('kase-san')],
    animeScene: '藤泽市巡礼资料收录了《青春猪头少年》第 1 话麻衣到访和第 5 话咲太与朋绘约会的水族馆。沿相模湾大水槽、水母幻想厅、二楼海景平台走一圈，晴天面向大海时左侧是江之岛，右侧可望富士山。《牵牛花与加濑同学》作为海边约会主题联游。',
    bestTime: '冬季晴日上午看富士山的机会较好，建议开馆即入。夏季先看室内展区，再到片濑西滨散步，避开正午沙滩暴晒。',
    access: '小田急江之岛线片濑江之岛站步行约 3 分钟，江之电江之岛站步行约 10 分钟。水族馆位于江之岛大桥北侧的陆地海岸，无需先过桥上岛。',
    openingHours: '2026 年 12 月 26–31 日及 2027 年 1 月 2–6 日 09:00–17:00，元旦 09:00–16:00。1 月 7–17 日、1 月 25 日至 2 月 28 日 10:00–17:00。3 月通常 09:00–17:00，3 月 21 日延至 18:00。最后入场为闭馆前 1 小时，成人 2,800 日元。',
    closedDays: '无固定周休，2027 年 1 月 18–24 日因设施检查休馆。暑假、黄金周及活动日采用特别营业日历。',
    tips: '普通开放日可现场购票，繁忙日期可能实施指定时段预约，海豚接触等付费体验须另查预约。水母区关闭闪光灯，靠近玻璃减少倒影。富士山能见度受天气影响，优先把海景平台安排在云量较少的时段。',
    planB: '富士山被云遮住时延长水母厅与相模湾水槽的停留。整馆检修期间沿片濑西滨、江之岛弁天桥和江之电沿线走《青春猪头少年》海岸路线。',
    stampDesignId: 'chichibu-bridge',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.31008%2C139.47946',
    recommendedDurationMin: 165,
    estimatedCostJpy: 2800,
    seasonSuitability: 'all',
  },

  // [海游馆营业与休馆日](https://www.kaiyukan.com/info/hours/) · [日期票价](https://www.kaiyukan.com/info/ticket/kaiyukan/)
  // [指定时段购票规则](https://www.kaiyukan.com/info/faq/) · [交通与摩天轮位置](https://www.kaiyukan.com/info/access/)
  // [跨年开放时间](https://www.kaiyukan.com/press/261223_newyear.pdf) · [鲸鲨展示](https://www.kaiyukan.com/about/news/20790.html)
  // [海游馆建筑坐标](https://arch.hilo-ba.com/buildings/osaka-aquarium-kaiyukan)
  {
    id: 'poi-culture-osaka-kaiyukan',
    nameZh: '大阪海游馆 · 太平洋鲸鲨大水槽与天保山海滨',
    nameJa: '海遊館・太平洋水槽・天保山ハーバービレッジ',
    region: 'kansai',
    prefecture: '大阪府',
    city: '大阪市',
    lat: 34.65452,
    lng: 135.42896,
    category: 'nature',
    works: [],
    animeScene: '乘长扶梯到上层后沿环形展线逐层下降，同一座太平洋大水槽会从水面、鲸鲨侧身直到深处的鱼群反复出现在眼前。出馆后步行就能到天保山大摩天轮，把白天的水下世界和大阪港暮色接在一起。',
    bestTime: '开馆首个时段看鲸鲨，或 15:00–16:00 入馆，接傍晚灯光与摩天轮。冬季日落较早，应按当天日落时间倒推。',
    access: '大阪 Metro 中央线大阪港站 1 号出口步行约 5 分钟，沿天保山大摩天轮方向前行。海游馆与摩天轮同处天保山港湾区域，两项门票分别购买。',
    openingHours: '每日开闭馆时间浮动，普通日多为 09:30、10:00 或 10:30 开馆，约 20:00 闭馆。2026 年 12 月 26–31 日 08:30–20:30，2027 年 1 月 1 日 09:00–20:00，1 月 2–3 日 08:30–20:00，闭馆前 1 小时停止入馆。',
    closedDays: '无固定周休，2027 年 1 月 13–14 日为设备检修休馆日。其余临时调整及摩天轮的独立停运安排须分别确认。',
    tips: '实行每 15 分钟一档的指定时间入馆，官网可预购电子票，当天窗口和网络仍可购买未售完时段。成人按日期约 2,700–3,500 日元，预算按高峰价计算。馆方已调整再次入馆政策，建议完成全部展线后再出馆吃饭或乘摩天轮。',
    planB: '入馆时段尚早可先逛天保山 Market Place、港边广场或摩天轮。遇强风摩天轮停运时，将时间留给水槽观察和室内餐饮；海游馆休馆时另查港湾设施开放安排。',
    stampDesignId: 'uji-byodoin',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=34.65452%2C135.42896',
    recommendedDurationMin: 180,
    estimatedCostJpy: 3500,
    seasonSuitability: 'all',
  },

  // [名古屋港水族馆日历](https://nagoyaaqua.jp/calendar/) · [常见问题与季节时间](https://nagoyaaqua.jp/faq/)
  // [单馆和联票价格](https://nagoyaaqua.jp/fee/) · [南极观测船富士号](https://nagoyaaqua.jp/garden-pier/fuji/)
  // [设施检修及售票通知](https://l-tike.com/bw-ticket/leisure/nagoyaaqua/) · [交通指南](https://nagoyaaqua.jp/access/)
  // [水族馆坐标](https://mapcarta.com/W1197287138)
  {
    id: 'poi-culture-nagoya-aquarium',
    nameZh: '名古屋港水族馆 · 虎鲸、海豚与南极观测船富士号',
    nameJa: '名古屋港水族館・南極観測船ふじ',
    region: 'chubu',
    prefecture: '爱知县',
    city: '名古屋市',
    lat: 35.09097,
    lng: 136.87803,
    category: 'nature',
    secondaryCategories: ['pilgrimage'],
    works: [workRef('adachi-shimamura')],
    animeScene: '从岐阜的《安达与岛村》巡礼延伸到名古屋港，安排一次以水族馆为主题的双人旅行。北馆观察虎鲸的公开训练与海豚活动，南馆沿海洋环境变化走向南极展区，随后登上真正执行过南极观测任务的富士号。这一站属于主题联游。',
    bestTime: '09:30 入馆先看北馆当天的训练时间表，午后看南馆，15:00 前后登富士号。建议至少预留半天。',
    access: '从名古屋站经金山换乘地铁名港线，在终点名古屋港站下车，3 号出口步行约 5 分钟。富士号停泊于同一花园码头区域，可步行衔接。',
    openingHours: '通常 09:30–17:30，12 月至 3 月中旬通常为 09:30–17:00，黄金周及暑期指定日可延至 20:00，闭馆前 1 小时停止入馆。富士号通常 09:30–17:00，16:30 最后入场。个人可现场或线上购票。',
    closedDays: '通常周一休馆，遇日本节假日改翌日。黄金周、7–9 月、年末年初和春假期间通常连续开放。水族馆及包括富士号在内的港区设施于 2027 年 1 月 18–22 日进行设备维护休馆。',
    tips: '成人水族馆票 2,030 日元，富士号单票 300 日元，两项合计 2,330 日元。若还要登展望室和参观海洋博物馆，可买 2,440 日元的四设施通票，水族馆窗口售至 14:00。训练与演出可能因动物状态调整。',
    planB: '公开训练取消时改在北馆水下观察窗停留，再去南馆看企鹅和海洋生态。富士号维护时保留水族馆路线；整区检修日可改去名古屋市科学馆或大须商店街。',
    stampDesignId: 'gifu-sweets',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.09097%2C136.87803',
    recommendedDurationMin: 240,
    estimatedCostJpy: 2330,
    seasonSuitability: 'all',
  },

  // [小樽水族馆全年营业窗口](https://otaru-aq.jp/guide/openningtime) · [2026 至 2027 年冬季公告](https://otaru-aq.jp/choineta/news/news-36909)
  // [通常期票价](https://otaru-aq.jp/guide/tickets-summer) · [冬季票价](https://otaru-aq.jp/guide/tickets)
  // [巴士时刻与乘车地点](https://otaru-aq.jp/guide/bus) · [水族馆坐标](https://mapcarta.com/W473908898)
  {
    id: 'poi-culture-otaru-aquarium',
    nameZh: '小樽水族馆 · 祝津海崖、露天海兽园与雪中企鹅',
    nameJa: 'おたる水族館・祝津の海獣公園',
    region: 'hokkaido',
    prefecture: '北海道',
    city: '小樽市',
    lat: 43.23706,
    lng: 141.01186,
    category: 'nature',
    works: [],
    animeScene: '通常营业期沿祝津海岸的坡道走到露天海兽公园，海豹、海狮和海浪之间只隔着天然海岸改造的池岸。冬季则把重点放在本馆、海豚馆与企鹅雪中散步，积雪中的脚印是这条海边路线独有的冬日风景。',
    bestTime: '6–9 月上午适合看露天海兽池。冬季建议 10:00 入馆，提前查看企鹅散步和海豚活动场次，14:30 后开始准备返程。',
    access: 'JR 小樽站前巴士总站 3 号乘车处搭北海道中央巴士 10 路或 11 路至おたる水族館。经高岛约 20 分钟，经赤岩约 25 分钟，冬季需预留积雪延误时间。',
    openingHours: '2026 年 3 月 14 日至 10 月 15 日通常 09:00–17:00，10 月 16 日至 11 月 23 日 09:00–16:00。冬季营业期为 2026 年 12 月 12 日至 2027 年 2 月 23 日，10:00–16:00，15:30 最后入馆。通常期也在闭馆前 30 分钟停止入馆。',
    closedDays: '2026 年 11 月 24 日至 12 月 11 日整馆休业。冬季营业期间海兽公园与游乐园全期关闭。2027 年 2 月 23 日为当季冬季营业末日，之后须按新年度开馆日历安排行程。',
    tips: '成人通常期 1,800 日元，冬季 1,300 日元，普通个人入馆可购当日票，无需预约参观时段。冬季公告的企鹅雪中散步时刻为 11:30、12:40、13:30、14:40，是否举行取决于积雪、天气及动物状态。海边风大，坡道需要防滑鞋。',
    planB: '冬季不要把露天海兽池列为必看。遇风雪或巴士运行异常时留在小樽市区，改走运河仓库、堺町通玻璃工坊和音乐盒堂。整馆换季休业时直接安排市区路线。',
    stampDesignId: 'otaru-canal',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=43.23706%2C141.01186',
    recommendedDurationMin: 165,
    estimatedCostJpy: 1800,
    seasonSuitability: 'all',
  },

  // [阳光水族馆营业与票价](https://sunshinecity.jp/aquarium/ticket/) · [季节营业时间](https://sunshinecity.jp/information/opening_hour.html)
  // [预约及当日购票](https://sunshinecity.jp/aquarium/information/faq.html) · [跨年时间](https://sunshinecity.jp/news/entry-39574.html)
  // [检修公告](https://sunshinecity.jp/zh-cn/aquarium/news/entry-35986.html) · [交通指南](https://sunshinecity.jp/aquarium/access/)
  // [MyGO!!!!! 与 Ave Mujica 官方活动](https://sunshinecity.jp/aquarium/event_performance/event/entry-39683.html)
  // [联动票和首三日卖场预约](https://prtimes.com/main/html/rd/p/000010014.000016064.html)
  // [水族馆坐标](https://mapcarta.com/N1420765129)
  {
    id: 'poi-culture-sunshine-aquarium',
    nameZh: '池袋阳光水族馆 · 屋顶空中企鹅与乐队联动',
    nameJa: 'サンシャイン水族館・天空のペンギン',
    region: 'kanto',
    prefecture: '东京都',
    city: '丰岛区',
    lat: 35.72914,
    lng: 139.72027,
    category: 'nature',
    secondaryCategories: ['pilgrimage'],
    works: [
      workRef('yagakimi'),
      workRef('mygo'),
      workRef('ave-mujica'),
    ],
    animeScene: '从屋顶透明水槽下仰望游过城市天际线的企鹅，再到室内看水母与大型水槽。《终将成为你》第 13 话的水族馆约会可作为主题联游灵感。2027 年 1 月 22 日至 2 月 23 日，这里正式举办 MyGO!!!!! 与 Ave Mujica 的「迷い星のaquarium」联动。',
    bestTime: '选择开馆后的首个时段，趁屋顶光线明亮先看天空企鹅。联动期间建议工作日上午到达，给馆内巡游和特设卖场分开留时间。',
    access: '东京地铁有乐町线东池袋站 6、7 号出口经地下通道到阳光城，按指示前往 World Import Mart 大楼的水族馆电梯。也可从池袋站东口经 Animate 与乙女路步行到达。',
    openingHours: '春夏通常工作日 10:00–19:00、周末及节假日 09:30–20:00，秋冬通常工作日 10:00–18:00、周末及节假日 09:30–18:00。2026 年 12 月 26 日至 2027 年 1 月 3 日为 09:30–18:00。最后入场为闭馆前 30 分钟。',
    closedDays: '无固定周休，2027 年 1 月 14 日设备检修休馆。屋顶生物展示可能因天气、夜间饲养安排和动物状态暂停，夏季晚间开放也不保证所有动物持续展示。',
    tips: '成人普通票 2,600–3,200 日元。周末、节假日及 B、C、D 指定日建议提前取得时段票或适用的网页整理券。联动特设会场 10:00–18:00，17:30 停止入场，免费，本馆另购票。1 月 22–24 日周边卖场须预约，LivePocket 计划于 2026 年 12 月 28 日 12:00 起先到先得，当天出示手机二维码。带特典联动票计划于 2027 年 1 月 8 日 12:00 起通过 Asoview 发售。',
    planB: '遇雨先走室内水母和鱼类展区。联动卖场未取得整理券时可保留正常水族馆游览，首三日的馆内巡游活动可按官方规则独立购买。整馆休息时改逛 Animate、乙女路及阳光城室内商场。',
    stampDesignId: 'tokyo-shimokita',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=35.72914%2C139.72027',
    recommendedDurationMin: 135,
    estimatedCostJpy: 3200,
    seasonSuitability: 'all',
  },

  // [仙台海之杜水族馆营业和票价](https://www.uminomori.jp/umino/info/index.html)
  // [休馆与团体参观规则](https://www.uminomori.jp/umino/faq/) · [公共交通](https://www.uminomori.jp/umino/access/index.html)
  // [三陆大水槽与沙丁鱼群](https://www.uminomori.jp/umino/2022sol/index.html)
  // [水族馆坐标](https://famimap.jp/place/100486/%E4%BB%99%E5%8F%B0%E3%81%86%E3%81%BF%E3%81%AE%E6%9D%9C%E6%B0%B4%E6%97%8F%E9%A4%A8)
  {
    id: 'poi-culture-sendai-umino',
    nameZh: '仙台海之杜水族馆 · 三陆海岸与沙丁鱼群',
    nameJa: '仙台うみの杜水族館・いのちきらめくうみ',
    region: 'tohoku',
    prefecture: '宫城县',
    city: '仙台市',
    lat: 38.27107,
    lng: 140.9804,
    category: 'nature',
    works: [],
    animeScene: '大水槽「いのちきらめくうみ」重现三陆海域，成群沙丁鱼在从上方落下的自然光里同时转向。先站在远处看整个鱼群的轮廓，再靠近玻璃观察单条鱼怎样跟上队伍，最后沿东北海岸主题展区了解当地渔业与海洋生态。',
    bestTime: '冬季 10:00 开馆后先确认大水槽演出时间，午前看自然光下的鱼群。夏季根据当日延长营业安排避开亲子客流高峰。',
    access: '从 JR 仙台站乘仙石线约 18 分钟到中野荣站，南口出站后步行约 15 分钟，或换乘宫城交通运营的仙台海之杜水族馆直达巴士。返程先查巴士发车时间。',
    openingHours: '2026 年 11 月 4 日至 2027 年 3 月 19 日 10:00–17:00，16:30 最后入馆。其他季节按官方逐期营业日历开放。成人 2,400 日元，普通个人可现场或线上购票，团体须事前预约。',
    closedDays: '原则上全年开放，年末年初通常照常营业。设备维护、恶劣天气和动物照护可能导致临时休馆或部分活动取消。',
    tips: '大水槽的鱼群演出与海豚等活动分别排期，进馆先看当天时间表。部分互动体验有名额与独立收费，普通入馆票不自动包含。冬季从中野荣站步行时海风较强，可优先衔接直达巴士。',
    planB: '鱼群演出暂停时仍可在大水槽观察自然游动，再看东北沿岸生态与室内展区。若水族馆临时关闭，可前往附近仙台港商业区，或乘仙石线返回仙台市中心。',
    stampDesignId: 'aomori-ferry',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=38.27107%2C140.9804',
    recommendedDurationMin: 150,
    estimatedCostJpy: 2400,
    seasonSuitability: 'all',
  },
];
