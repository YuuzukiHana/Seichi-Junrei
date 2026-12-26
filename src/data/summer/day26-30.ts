import type { DayPlan } from '@/types/travel';

// 一位成人独行，住宿按整间含税总额计，铁路、巴士和渡轮按成人单程票计。
// 出租车及观光包车使用整车费用，宅急便按一件行李的完整运费计。
// 票价以所给行程为基础，新增区间、包车和住宿采用夏季预算，未实时询价。
// 离岛日采用三段渡轮与两岛预约出租车，时段按夏季船班的接续目标编排。
// 第30天午后音乐巡礼以8月15日深夜出发的夜行巴士能接上札幌早班北斗号为条件。
// 第29天的整间房费继续全额保留，跨夜巴士仅在第30天计费一次。
export const SUMMER_DAYS_26_30: DayPlan[] = [
  {
    day: 26,
    season: 'summer',
    dateLabel: '8月12日',
    title: '积丹蓝、玻璃铃兰与朝里站的海风',
    subtitle: '小樽站 → 积丹神威岬 → 小樽运河与玻璃工坊 → 北一硝子 → LeTAO与六花亭 → 朝里海边无人站',
    region: 'hokkaido',
    baseCity: '札幌',
    trainLivery: 'hokuto-hokkaido',
    paceSummary:
      '清晨在札幌酒店交付一件寄往东京的大箱，乘JR到小樽。先搭预约包车沿国道229号去积丹神威岬，趁上午光线好走完海岬步道。午后回到小樽运河，沿堺町通逛玻璃工坊和甜品店，傍晚从南小樽乘普通列车到朝里站下车看海，再乘下一班普通列车回札幌连住。',
    weatherSeasonalNote:
      '盛夏晴天的积丹海水层次分明，神威岬步道却几乎没有树荫。强风、雷雨及道路施工可能造成入口临时关闭。带防晒帽、防滑鞋和饮水。朝里海岸风大，拍摄列车时严格留在站内安全区域或公共道路上。',
    spots: [
      {
        poiId: 'poi-ocean-shakotan-cape-kamui',
        timeSlot: '09:45–11:10',
        stayMinutes: 85,
        highlight:
          '从神威岬停车区走向海岬入口，沿两侧都是大海的起伏步道前行。阳光照进海底，近岸浅滩透出绿松石色，外海一路加深成盛夏的积丹蓝。走到灯塔附近的开放展望区，回望伸进海里的狭长山脊与神威岩。',
        mealOrDessertNote:
          '札幌出发前准备饭团、鸡蛋和茶，早餐预算650日元。随身带足饮水，步道上不依赖餐饮设施。',
        customNote:
          '85分钟包含停车区至海岬前端的往返步行与取景。先确认女人禁制之门一带公布的开放范围和关门时间。10:35前开始回撤，11:10回到停车区，强风封门时在入口附近的开放展望区看海。',
      },
      {
        poiId: 'poi-hokkaido-otaru-canal',
        timeSlot: '13:00–14:35',
        stayMinutes: 95,
        highlight:
          '从浅草桥沿小樽运河慢慢走，把煤气灯、水面和石仓屋顶收入同一幅画面。午餐后转入堺町一带的玻璃工坊，寻找铃兰形的小花和透明风铃，接续《铃兰》的小樽段落。',
        mealOrDessertNote:
          '在运河与堺町之间吃一份海鲜定食或寿司午餐，预算1900日元。玻璃工坊的短时工艺体验门票另计2500日元。',
        customNote:
          '13:00–13:35午餐，13:35–14:05沿运河散步，14:05–14:35参加提前预约的短时玻璃工艺体验。选择能当日完成领取的项目，确认成品包装方式和工坊营业时间。',
      },
      {
        poiId: 'poi-hokkaido-otaru-kitaichi',
        timeSlot: '14:50–15:30',
        stayMinutes: 40,
        highlight:
          '走进北一硝子三号馆的石仓空间，看不同厚度的玻璃怎样折射煤油灯的暖光。在北一大厅坐一会儿，听木地板上的脚步声与杯碟轻轻碰撞的声音。',
        mealOrDessertNote:
          '一杯冰咖啡或北海道牛奶饮品预算600日元。稍作休息后继续沿堺町通前往童话十字路口。',
        customNote:
          '北一大厅的入场、座位与摄影规则按店内说明执行。候位过长时优先参观三号馆公开卖场，留出两家甜品店的营业时间。',
      },
      {
        poiId: 'poi-hokkaido-otaru-letao',
        timeSlot: '15:40–16:20',
        stayMinutes: 40,
        highlight:
          '在童话十字路口旁的LeTAO本店点一份双层芝士蛋糕。冷藏后的细腻奶酪与较轻的上层在舌尖融开，再从窗边看小樽午后的街景。',
        mealOrDessertNote:
          '一份双层芝士蛋糕配饮品，预算1100日元。按当季菜单选单人份甜点，给六花亭的小点心留出空间。',
        customNote:
          '堂食先取号，候位时间过长时选择可立即享用的单份甜品。接下来要前往离岛，伴手礼优先选择常温保存的烘焙点心。',
      },
      {
        poiId: 'poi-hokkaido-otaru-rokkatei',
        timeSlot: '16:25–16:50',
        stayMinutes: 25,
        highlight:
          '在六花亭小樽运河店挑一块葡萄干奶油夹心，慢慢尝黄油饼干、白巧克力和葡萄干的味道。离开堺町前再看一眼橱窗里的玻璃小花。',
        mealOrDessertNote:
          '单份六花亭点心预算350日元。需要冷藏的商品当天吃完，留意赏味期限和保存温度。',
        customNote:
          '16:50离店，步行去距离堺町南端较近的南小樽站。提前查好停靠朝里站的普通列车，保留下一班回札幌的接续时间。',
      },
      {
        poiId: 'poi-ocean-otaru-asari-station',
        timeSlot: '17:35–18:10',
        stayMinutes: 35,
        highlight:
          '从JR函馆本线朝里站下车，这座海边无人站的月台与日本海只隔着短短一段距离。沿公开道路走到能看见海岸的位置，等一列电车从山脚与海面之间经过。傍晚的光落在窗玻璃上，列车驶远后又只剩海浪声。',
        mealOrDessertNote:
          '回札幌后吃一份热定食，晚餐预算1400日元。全天早餐、海鲜午餐、北一饮品、LeTAO、六花亭和晚餐合计6000日元。',
        customNote:
          '朝里站安排实际下车停留。出入站按现场乘车设备和车票规则操作，提前确认下一班停站普通列车。只走站内开放通道和公共道路，不进入轨道、道口警戒区域或居民私地。',
      },
    ],
    transports: [
      {
        from: 'JR札幌酒店',
        to: '札幌站',
        mode: 'walk',
        lineName: '札幌站西侧步行通道',
        durationMin: 7,
        costJpy: 0,
        passCovered: false,
        note:
          '06:30前后在酒店前台交付宅急便，保留运单照片和追踪号码。证件、充电宝、药品及离岛所需物品放入随身包，随后步行去车站。',
      },
      {
        from: '札幌站',
        to: '小樽站',
        mode: 'local-rail',
        lineName: 'JR函馆本线 快速エアポート或普通列车',
        durationMin: 40,
        costJpy: 800,
        passCovered: true,
        note:
          '选择07:05前后出发、07:45前后抵达的班次，按成人单程票计。朝小樽方向优先坐右侧，先从车窗看钱函至朝里的海岸，傍晚再实际下车。',
      },
      {
        from: '小樽站',
        to: '积丹神威岬停车区',
        mode: 'taxi',
        lineName: '小樽预约观光包车，经余市、古平与国道229号',
        durationMin: 100,
        costJpy: 24000,
        passCovered: false,
        reservationRequired: true,
        note:
          '08:00在小樽站前接车，目标09:40抵达神威岬。整车去程预算24000日元，计入海岬等候时间。出发前确认入口公告、国道通行状况和回程会合地点。',
      },
      {
        from: '积丹神威岬停车区',
        to: '小樽运河浅草桥',
        mode: 'taxi',
        lineName: '积丹半岛预约观光包车，经古平、余市返回小樽',
        durationMin: 100,
        costJpy: 22000,
        passCovered: false,
        reservationRequired: true,
        note:
          '11:15离开神威岬，目标12:55在小樽运河附近下车。回程整车22000日元，往返及等候整车共46000日元。假日道路拥堵时优先保证回城和朝里站的铁路接续。',
      },
      {
        from: '小樽运河与玻璃工坊街区',
        to: '北一硝子三号馆',
        mode: 'walk',
        lineName: '堺町通石仓步行线',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note:
          '沿堺町通向南步行，经过店铺装卸区域时避开作业车辆。玻璃成品用缓冲包装单独收好。',
      },
      {
        from: '北一硝子三号馆',
        to: 'LeTAO本店',
        mode: 'walk',
        lineName: '堺町通至童话十字路口',
        durationMin: 8,
        costJpy: 0,
        passCovered: false,
        note:
          '从石仓区继续向童话十字路口步行，抵达后先看堂食取号与最后点单时间。',
      },
      {
        from: 'LeTAO本店',
        to: '六花亭小樽运河店',
        mode: 'walk',
        lineName: '堺町通甜点步行线',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note:
          '沿堺町通步行到六花亭，随身保管玻璃制品与易压坏的点心。',
      },
      {
        from: '六花亭小樽运河店',
        to: '南小樽站',
        mode: 'walk',
        lineName: '童话十字路口至南小樽站步行线',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note:
          '16:50出发，经公开人行道上坡前往南小樽站，确认札幌方向列车在朝里停车。',
      },
      {
        from: '南小樽站',
        to: '朝里站',
        mode: 'local-rail',
        lineName: 'JR函馆本线 普通列车，经小樽筑港',
        durationMin: 9,
        costJpy: 270,
        passCovered: true,
        note:
          '按成人单程票计，选择17:15–17:25之间可用的停站普通列车。经小樽筑港后在朝里实际下车，快速列车的停站范围须在上车前确认。',
      },
      {
        from: '朝里站',
        to: '札幌站',
        mode: 'local-rail',
        lineName: 'JR函馆本线 普通列车 札幌方向',
        durationMin: 38,
        costJpy: 680,
        passCovered: true,
        note:
          '按朝里重新乘车的成人单程票计。18:10结束海边散步，提前到站等候下一班普通列车。朝札幌方向优先选择车厢左侧看海。',
      },
      {
        from: '札幌站',
        to: 'JR札幌酒店',
        mode: 'walk',
        lineName: '札幌站西侧酒店步行线',
        durationMin: 7,
        costJpy: 0,
        passCovered: false,
        note:
          '回酒店检查宅急便追踪状态，整理防风衣、晕船用品、防水袋和四晚换洗衣物，确认明天富良野方向的列车。',
      },
    ],
    hotel: {
      nameZh: 'JR札幌酒店',
      nameJa: 'JRイン札幌',
      area: '札幌站西侧酒店步行圈'.replace('酒店步行圈', '步行圈'),
      isPrivateOnsen: false,
      priceRangeJpy: '15000–28000日元／整间·晚（单人全包口径，双人同行可平摊房费）',
      estimatedNightJpy: 22000,
      bookingTip:
        '8月12日连续住宿第二晚，按一位成人独住的整间含税预算22000日元计。清晨交件时核对东京酒店邮编、联系电话、入住日期与预订姓名，退房前备好富良野及宗谷本线车票。',
    },
    luggageForwarding: {
      fromCity: '札幌',
      toHotelArea: '东京四谷站附近酒店',
      carrier: 'Yamato Takkyubin',
      estimatedJpy: 3200,
      tip:
        '8月12日从札幌寄出一件大箱，按140规格单件全程运费3200日元计，指定8月16日送达东京四谷京阪酒店。取得酒店代收同意后填写入住日期及订单姓名，交件时核对长宽高合计、实际重量和运单金额。盂兰盆节期间持续查看配送进度。',
    },
    dayPlanB:
      '神威岬入口因强风关闭时，先在开放展望区看积丹海岸，随后提早返回小樽。国道229号出现长时间管制时取消半岛包车，改为上午游览小樽运河、玻璃工坊及甜品店，下午乘普通列车到朝里。函馆本线沿海区间停运时核对高速巴士，并取消无法安全抵达的海边站点。宅急便延迟时及时联系东京酒店延长代收期限。',
    // 整间住宿22000 + 交通47750 + 单件宅急便3200 + 餐饮甜品6000 + 玻璃工坊体验门票2500。
    estimatedDailyCostJpy: 81450,
  },
  {
    day: 27,
    season: 'summer',
    dateLabel: '8月13日',
    title: '富良野的风，把花田吹成彩色条纹',
    subtitle: '富良野薰衣草特急 → 中富良野富田农场 → 哈密瓜冰淇淋 → 旭川',
    region: 'hokkaido',
    baseCity: '旭川',
    trainLivery: 'hokuto-hokkaido',
    paceSummary:
      '早晨从札幌乘季节特急前往富良野，再换富良野线到中富良野。中午至下午留出三个半小时逛富田农场，傍晚沿富良野线北上旭川。夜间确认宗谷号、宗谷巴士和三段离岛船班。',
    weatherSeasonalNote:
      '8月中旬已经过了薰衣草的主要花期，部分花田完成收割。先看农场当周开花信息，优先安排仍有花穗的晚生薰衣草、夏季彩色花田和温室。盆地中午日照强，午后容易出现短时雷阵雨。',
    spots: [
      {
        poiId: 'poi-hokkaido-nakafurano-farm-tomita',
        timeSlot: '11:45–15:20',
        stayMinutes: 215,
        highlight:
          '从中富良野的田野走向富田农场。先上坡看彩色花带怎样沿缓坡排列，再沿开放小径寻找晚生薰衣草。收割后的坡地仍有淡淡的草香，盛开的鼠尾草、万寿菊和夏花把视线引向十胜岳连峰。',
        mealOrDessertNote:
          '札幌车站早餐700日元，农场咖喱饭或轻食1200日元，北海道哈密瓜冰淇淋650日元，薰衣草软冰450日元，旭川晚餐1500日元。全天餐饮甜品合计4500日元。',
        customNote:
          '11:45–12:25走花田主线，12:25–13:15午餐，13:15–14:20看坡地与开放温室，14:20–15:20吃冰品并拍摄午后花田。农场公开区域免票，只走指定道路，不跨入花垄。',
      },
    ],
    transports: [
      {
        from: 'JR札幌酒店',
        to: '札幌站',
        mode: 'walk',
        lineName: '札幌站西侧步行线',
        durationMin: 7,
        costJpy: 0,
        passCovered: false,
        note:
          '按已订列车时间提前30分钟抵达车站，确认季节特急运行日与站台。大件行李已经寄往东京，只携带北上小包。',
      },
      {
        from: '札幌站',
        to: '富良野站',
        mode: 'limited-express',
        lineName: 'JR特急フラノラベンダーエクスプレス',
        durationMin: 125,
        costJpy: 5500,
        passCovered: true,
        reservationRequired: true,
        note:
          '按一位成人普通车指定席单程计。优先预约08:00前后出发的富良野薰衣草特急，开行日期按JR北海道夏季临时列车公告核定，经泷川进入富良野盆地。',
      },
      {
        from: '富良野站',
        to: '中富良野站',
        mode: 'local-rail',
        lineName: 'JR富良野线 旭川方向',
        durationMin: 12,
        costJpy: 300,
        passCovered: true,
        note:
          '按成人单程普通车票计。选择中富良野停靠的列车，目标11:15前后到达。临时薰衣草花田站只在实际停靠且接续合适时使用。',
      },
      {
        from: '中富良野站',
        to: '富田农场',
        mode: 'walk',
        lineName: '中富良野町花田步行路线',
        durationMin: 25,
        costJpy: 0,
        passCovered: false,
        note:
          '从常设车站沿公开道路前往农场，穿越铁路只使用正式道口。晴天注意防晒与补水。',
      },
      {
        from: '富田农场',
        to: '中富良野站',
        mode: 'walk',
        lineName: '富田农场至中富良野站回程步行线',
        durationMin: 25,
        costJpy: 0,
        passCovered: false,
        note:
          '15:20离园，目标15:45到站。入园前先确认旭川方向计划搭乘的普通列车及下一班可用车次。',
      },
      {
        from: '中富良野站',
        to: '旭川站',
        mode: 'local-rail',
        lineName: 'JR富良野线 经美瑛北上',
        durationMin: 60,
        costJpy: 1200,
        passCovered: true,
        note:
          '按成人单程普通车票计。选择16:00以后适合接续的班次，目标18:00前抵达旭川，途中从车窗欣赏美瑛方向起伏的农田。',
      },
      {
        from: '旭川站',
        to: 'JR旭川酒店',
        mode: 'walk',
        lineName: '旭川站直连通道',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note:
          '办理入住后在车站附近吃晚餐，准备次日车上食品与防风用品，确认宗谷本线运行信息。',
      },
    ],
    hotel: {
      nameZh: 'JR旭川酒店',
      nameJa: 'JRイン旭川',
      area: '旭川站直连商业设施',
      isPrivateOnsen: false,
      priceRangeJpy: '15000–28000日元／整间·晚（单人全包口径，双人同行可平摊房费）',
      estimatedNightJpy: 19500,
      bookingTip:
        '按一位成人独住的整间含税预算19500日元预订可取消客房。办理入住后确认旭川站进站通道、次日宗谷号站台和早餐购买地点，夜间再次检查礼文与利尻两岛风浪预报。',
    },
    dayPlanB:
      '富良野薰衣草特急当日未开行或售罄时，改乘札幌至旭川的特急ライラック或カムイ，再沿富良野线南下中富良野。薰衣草完成收割时集中欣赏夏季彩色花田、开放温室与农场冰品。雷雨期间到室内商店和餐厅避雨，保留能够在晚间抵达旭川的普通列车。',
    // 整间住宿19500 + 交通7000 + 餐饮甜品4500，富田农场公开区域免票。
    estimatedDailyCostJpy: 31000,
  },
  {
    day: 28,
    season: 'summer',
    dateLabel: '8月14日',
    title: '宗谷岬，六月二十四日的风',
    subtitle: '宗谷本线北上 → 日本最北端之地碑 → 《铃兰》背风草坡终章 → 稚内港',
    region: 'hokkaido',
    baseCity: '稚内',
    trainLivery: 'hokuto-hokkaido',
    paceSummary:
      '上午从旭川乘特急宗谷北上，午间抵达稚内。先把行李交给连住酒店，再换宗谷巴士前往宗谷岬。按确认过的返程公交时间选择长短两条散步路线，傍晚回稚内港核对明早的登船入口。',
    weatherSeasonalNote:
      '宗谷岬即使在8月也可能有强风、低云与海雾，体感温度明显低于旭川。准备防风外套和能固定的帽子。故事中的6月24日与实际到访日期相隔近两个月，八月的草坡以夏草和当季野花为主。',
    spots: [
      {
        poiId: 'poi-hokkaido-soya-cape',
        timeSlot: '14:15–16:35',
        stayMinutes: 140,
        highlight:
          '站在日本最北端之地碑的白色三角轮廓旁，先看一会儿鄂霍次克海方向的水色。沿公开步道走到能避开正面海风的草坡边。《铃兰》写到6月24日，这次抵达是8月14日。给两张照片之间留出一页空白，记下风的方向、草的颜色和当时能听见的声音。',
        mealOrDessertNote:
          '旭川出发前早餐700日元，宗谷号车上午餐便当1300日元，岬角热饮300日元，回稚内吃海鲜定食2500日元。全天餐饮合计4800日元。',
        customNote:
          '14:15先完成纪念碑与背风方向的核心巡礼。确认较晚返程巴士后再延长停留至16:35。拍摄野花使用步道边缘视角，不踩草坡、不挖取铃兰，也不将八月的其他白花误认作故事日期的花期。',
      },
      {
        poiId: 'poi-hokkaido-wakkanai-ferry',
        timeSlot: '18:35–18:55',
        stayMinutes: 20,
        highlight:
          '沿稚内港外围走到Heartland Ferry渡轮总站，辨认次日清晨的步行旅客入口、候船区域与通往酒店的道路。海峡另一侧的礼文岛与利尻岛，留给明天的第一艘船。',
        mealOrDessertNote:
          '回酒店前买好翌日清晨船上的饭团、常温饮料和小份饼干，费用列入翌日早餐。',
        customNote:
          '提前保存稚内至香深、香深至沓形、鸳泊至稚内三段订位凭证。夜间窗口关闭时只确认公开入口和公告，船班状态通过运营方公布的运行信息核对。',
      },
    ],
    transports: [
      {
        from: 'JR旭川酒店',
        to: '旭川站',
        mode: 'walk',
        lineName: '旭川站直连通道',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note:
          '08:30前后进入车站，带好指定席车票与午餐便当，提前核实宗谷本线全线运行状态。',
      },
      {
        from: '旭川站',
        to: '稚内站',
        mode: 'limited-express',
        lineName: 'JR宗谷本线 特急宗谷',
        durationMin: 220,
        costJpy: 9500,
        passCovered: true,
        reservationRequired: true,
        note:
          '按一位成人普通车指定席单程计。目标09:00前后从旭川出发、12:40前后抵达稚内。经名寄、音威子府与幌延北上，车上完成午餐并核对宗谷巴士接续。',
      },
      {
        from: '稚内站',
        to: '稚内萨菲尔酒店',
        mode: 'walk',
        lineName: '稚内站至北防波堤方向步行线',
        durationMin: 8,
        costJpy: 0,
        passCovered: false,
        note:
          '抵达后直接将过夜行李交给酒店前台，随身只带防风衣、饮水和摄影用品。',
      },
      {
        from: '稚内萨菲尔酒店',
        to: '稚内站前巴士总站',
        mode: 'walk',
        lineName: '酒店至KITAcolor巴士总站步行线',
        durationMin: 8,
        costJpy: 0,
        passCovered: false,
        note:
          '目标13:05前回到巴士总站，在窗口确认往返车次、返程站牌以及当日最后一班可用车辆。',
      },
      {
        from: '稚内站前巴士总站',
        to: '宗谷岬',
        mode: 'bus',
        lineName: '宗谷巴士 天北宗谷岬线',
        durationMin: 50,
        costJpy: 1500,
        passCovered: false,
        note:
          '优先选择13:20前后出发、14:10前后抵达的班次。按一位成人去程单程票1500日元计，登车前确认回城班次。',
      },
      {
        from: '宗谷岬',
        to: '稚内站前巴士总站',
        mode: 'bus',
        lineName: '宗谷巴士 天北宗谷岬线 稚内方向',
        durationMin: 50,
        costJpy: 1500,
        passCovered: false,
        note:
          '按一位成人回程单程票1500日元计。长线散步以确认16:50–17:25之间有可用返程车为前提。若只有14:55前后的早回程车，则14:40结束巡礼并提前候车。',
      },
      {
        from: '稚内站前巴士总站',
        to: '稚内渡轮总站',
        mode: 'walk',
        lineName: '稚内港步行通道',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note:
          '回城后沿公开人行道前往码头，避开车辆装卸区。强风时缩短港边停留，重点确认清晨登船入口。',
      },
      {
        from: '稚内渡轮总站',
        to: '稚内萨菲尔酒店',
        mode: 'walk',
        lineName: '稚内港至北防波堤周边酒店步行线',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note:
          '沿有照明的港区道路返回酒店，实测次日清晨步行所需时间，办理入住并确认最早出门方式。',
      },
    ],
    hotel: {
      nameZh: '稚内萨菲尔酒店',
      nameJa: 'サフィールホテル稚内',
      area: '稚内站、北防波堤与稚内港步行圈',
      isPrivateOnsen: false,
      priceRangeJpy: '15000–28000日元／整间·晚（单人全包口径，双人同行可平摊房费）',
      estimatedNightJpy: 26000,
      bookingTip:
        '盂兰盆节及离岛旺季连续预订8月14日、15日两晚，一位成人独住的整间含税预算26000日元。选择可取消的同房型，确认清晨05:00可离开酒店、返航延误后的晚归手续及行李保管安排。',
    },
    dayPlanB:
      '宗谷号晚点错过午后巴士时，先查下一班可以完成往返的组合。没有安全返程班次时，向当地出租车公司询问整车往返报价，或留在稚内站与港区室内活动。岬角强风时取消草坡段，在安全位置完成纪念碑巡礼。翌日离岛出现停航预警时，当晚联系船公司、两岛司机和酒店确认改签及取消条件。',
    // 整间住宿26000 + 交通12500 + 餐饮4800，宗谷岬与港区公开区域免票。
    estimatedDailyCostJpy: 43300,
  },
  {
    day: 29,
    season: 'summer',
    dateLabel: '8月15日',
    title: '花之浮岛与一座倒映在水里的富士',
    subtitle: '稚内港 → 礼文岛桃岩展望台 → 香深至沓形岛际船 → 利尻岛姬沼 → 鸳泊港返航',
    region: 'hokkaido',
    baseCity: '稚内',
    trainLivery: 'hokuto-hokkaido',
    paceSummary:
      '05:10离开酒店，乘Heartland Ferry清晨航班登礼文岛。上午走桃岩展望台往返短线，午间从香深港乘夏季岛际船抵达利尻岛沓形港。预约车辆接往姬沼，再送到鸳泊港，傍晚乘船回稚内。三段船班与两岛车辆接续确认后执行双岛路线。',
    weatherSeasonalNote:
      '礼文岛低海拔即可遇见高山植物，8月的花种随坡向和花期变化。海上浓雾、强风、涌浪会分别影响各条航线。清晨出门前和每次换船前重新确认运航情况，雨天湿滑的草坡与木栈道需要防滑鞋。',
    spots: [
      {
        poiId: 'poi-hokkaido-wakkanai-ferry',
        timeSlot: '05:25–06:10',
        stayMinutes: 45,
        highlight:
          '在稚内港的晨光里看码头逐渐忙起来。先确认礼文岛香深港的检票口，把今天的三张船票按顺序放好。第一艘船驶出防波堤后，回头看稚内城逐渐缩成一条细线。',
        mealOrDessertNote:
          '清淡早餐预算600日元，准备饭团、饮用水和常温饼干。容易晕船时按药品说明提前使用适合自己的晕船药，航行中尽量看向远方。',
        customNote:
          '目标06:30前后启航，按运营方公布的报到截止时间倒排到港。核对三段航线的运航状态、座席类别与岛际船实际停靠港，区分沓形港和鸳泊港。',
      },
      {
        poiId: 'poi-hokkaido-rebun-momoiwa',
        timeSlot: '09:00–10:45',
        stayMinutes: 105,
        highlight:
          '从礼文岛桃岩登山口沿公开步道上到展望台。风贴着草坡向海面滚去，岩壁与低矮花丛交替出现。寻找8月仍在开放的高山花卉，把桃岩、海崖与远处的利尻富士放进同一幅画面。',
        mealOrDessertNote:
          '离开步道后回香深港吃海鲜定食或昆布汤，午餐预算2000日元。先确认岛际船正常运行，再决定是否入店用餐。',
        customNote:
          '采用桃岩登山口至展望台的原路往返段，提前约定10:45回程接车。不得进入花丛、翻越护栏或采摘植物。完整纵走至知床地区需要另排半日。',
      },
      {
        poiId: 'poi-hokkaido-rishiri-himenuma',
        timeSlot: '14:25–15:15',
        stayMinutes: 50,
        highlight:
          '从利尻岛姬沼入口走上林间木道，在水面开阔处等待一阵风过去。若云层散开，利尻富士会连同山脚森林一起倒映在湖中。保留一张没有人物的画面，让山峰在水里完整落下。',
        mealOrDessertNote:
          '岛上饮料及点心500日元，返抵稚内后的晚餐1500日元。全天早餐、礼文午餐、利尻点心和晚餐合计4600日元。',
        customNote:
          '司机在约定停车区等候。按返航船班倒排离开时间，目标15:15离开姬沼。水面起风时改拍林木与山峰，木道维修时只走开放段，给鸳泊港报到留足时间。',
      },
    ],
    transports: [
      {
        from: '稚内萨菲尔酒店',
        to: '稚内渡轮总站',
        mode: 'walk',
        lineName: '稚内港清晨步行线',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note:
          '05:10出门，主要行李留在连住酒店。随身携带证件、三段乘船凭证、防风衣、现金、饮水及备用电源。',
      },
      {
        from: '稚内港',
        to: '礼文岛香深港',
        mode: 'ferry',
        lineName: 'Heartland Ferry 稚内→香深',
        durationMin: 115,
        costJpy: 6800,
        passCovered: false,
        reservationRequired: true,
        note:
          '目标06:30前后出发、08:25前后抵达。按一位成人一等座席及旺季适用费用的单程票6800日元计，订票时核对座席类别和报到截止时间。',
      },
      {
        from: '礼文岛香深港',
        to: '桃岩登山口',
        mode: 'taxi',
        lineName: '礼文岛预约出租车 香深港接船',
        durationMin: 15,
        costJpy: 2400,
        passCovered: false,
        reservationRequired: true,
        note:
          '整车预算2400日元。提前登记抵港船班和乘客姓名，08:40前后与司机会合，确认车辆可到达的登山口及回程接客位置。',
      },
      {
        from: '桃岩登山口',
        to: '礼文岛香深港',
        mode: 'taxi',
        lineName: '礼文岛预约出租车 桃岩返港',
        durationMin: 15,
        costJpy: 2400,
        passCovered: false,
        reservationRequired: true,
        note:
          '整车预算2400日元。10:45前后上车，目标11:00回到香深港。礼文岛两次独立接送整车合计4800日元。',
      },
      {
        from: '礼文岛香深港',
        to: '利尻岛沓形港',
        mode: 'ferry',
        lineName: 'Heartland Ferry 香深→沓形 夏季岛际航线',
        durationMin: 40,
        costJpy: 3000,
        passCovered: false,
        reservationRequired: true,
        note:
          '按一位成人岛际船单程票3000日元计。优先选择12:50前后出发、13:30前后抵达沓形的夏季班次，给香深港登船手续留足时间。实际抵达港若为鸳泊，须提前变更司机接船地点。',
      },
      {
        from: '利尻岛沓形港',
        to: '姬沼停车区',
        mode: 'taxi',
        lineName: '利尻岛预约出租车 沓形经鸳泊方向至姬沼',
        durationMin: 35,
        costJpy: 8000,
        passCovered: false,
        reservationRequired: true,
        note:
          '整车预算8000日元，包含沓形港接船与姬沼游览期间的等候。目标13:45前后上车，14:20抵达姬沼。岛际船晚点时优先压缩湖边停留时间。',
      },
      {
        from: '姬沼停车区',
        to: '利尻岛鸳泊港',
        mode: 'taxi',
        lineName: '利尻岛预约出租车 姬沼至鴛泊港',
        durationMin: 20,
        costJpy: 3200,
        passCovered: false,
        reservationRequired: true,
        note:
          '整车本段3200日元，利尻岛接送及等候整车合计11200日元。目标15:15出发、15:35抵达鸳泊渡轮总站，至少提前60分钟回到候船区。',
      },
      {
        from: '利尻岛鸳泊港',
        to: '稚内港',
        mode: 'ferry',
        lineName: 'Heartland Ferry 鴛泊→稚内',
        durationMin: 100,
        costJpy: 6400,
        passCovered: false,
        reservationRequired: true,
        note:
          '优先选择17:30–17:45前后出发的夏季返航班次，按一位成人一等座席单程票6400日元计。抵达稚内后保留第二晚港区住宿。',
      },
      {
        from: '稚内渡轮总站',
        to: '稚内萨菲尔酒店',
        mode: 'walk',
        lineName: '稚内港返宿步行线',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note:
          '预计19:30前后回到酒店附近。晚餐后核对翌日稚内、旭川、札幌、新函馆北斗及东京的联程车票。',
      },
    ],
    hotel: {
      nameZh: '稚内萨菲尔酒店',
      nameJa: 'サフィールホテル稚内',
      area: '稚内站、北防波堤与稚内港步行圈',
      isPrivateOnsen: false,
      priceRangeJpy: '15000–28000日元／整间·晚（单人全包口径，双人同行可平摊房费）',
      estimatedNightJpy: 26000,
      bookingTip:
        '连续住宿第二晚，保持原有客房，按一位成人独住的整间含税预算26000日元。双岛往返仅带日用小包，晚间确认次日清晨退房、便当购买及步行至稚内站所需时间。',
    },
    dayPlanB:
      '清晨去程取消时留在稚内，按开放情况参观港区室内设施并确认次日铁路。香深至沓形航班取消而香深至稚内仍正常时，立即改订礼文直返稚内的可用班次，取消利尻岛接送。已经登岛但所有返航取消时，先在码头登记改签并联系岛上住宿，同时通知稚内与东京酒店、调整翌日JR指定席。出发前无法确认三段船班与两岛车辆时，优先执行礼文单岛往返。',
    // 整间住宿26000 + 三段渡轮16200 + 两岛整车16000 + 餐饮甜品4600。
    estimatedDailyCostJpy: 62800,
  },
  {
    day: 30,
    season: 'summer',
    dateLabel: '8月16日',
    title: '穿过青函隧道，沿《斜阳》与《僕は…》回到四谷夏夜',
    subtitle: '跨夜巴士返札幌 → 北斗号与隼号 → 练马关町 → 东伏见高架桥 → 洗足池 → 四谷',
    region: 'kanto',
    baseCity: '东京',
    trainLivery: 'shinkansen',
    paceSummary:
      '为保留东京午后的音乐巡礼，8月15日晚从离岛返回稚内酒店后洗漱、休息并提前退房，乘预约夜行巴士南下札幌。8月16日清晨接北斗号，在新函馆北斗换隼号，争取14:00前抵达东京。寄存随身包后沿西武新宿线前往练马关町和东伏见，再经高田马场、五反田转东急池上线到洗足池。夜间回东京站取包，乘中央线到四谷收官。',
    weatherSeasonalNote:
      '8月16日处于盂兰盆节返程高峰，跨夜巴士与两段指定席须提前落实。2027年夜行班次及早班铁路接续尚未实时核验，主线以夜行车能在05:30前后抵达札幌市中心为条件。东京午后炎热，利用铁路换乘和商场休息，入夜后只走有照明的公共道路。',
    spots: [
      {
        poiId: 'poi-music-nerima-sekimachi',
        timeSlot: '15:15–15:40',
        stayMinutes: 25,
        highlight:
          '从西武新宿线武藏关站走进练马区关町一带，看商店街、低矮住宅和轨道沿线的夏日树影。沿上石神井与武藏关之间的城市风景，回望n-buna在东京西郊生活与创作的起点。',
        mealOrDessertNote:
          '清晨在札幌购买早餐，预算700日元。新函馆北斗换车前备好便当，在隼号上吃午餐，预算1,400日元。',
        customNote:
          '只沿车站周边公共道路和商店街散步，不寻找私人住址，不拍摄住宅内部。15:40开始回武藏关站，继续向西乘一站。',
      },
      {
        poiId: 'poi-music-higashifushimi-viaduct',
        timeSlot: '16:05–16:30',
        stayMinutes: 25,
        highlight:
          '在西东京的东伏见高架桥旁，沿人行道找桥梁、护栏与八月天空相接的角度。回想夜鹿《八月、某、月明かり》里的夏天，也把《斜阳》的午后光线留在这段铁路沿线。',
        mealOrDessertNote:
          '在东伏见站附近补充冷茶、冰饮和小点心，下午预算700日元。',
        customNote:
          '只从开放的人行空间取景，保持桥面、自行车道和路口畅通。16:30离开高架桥，步行回东伏见站，给跨越东京西侧至城南的铁路换乘留足时间。',
      },
      {
        poiId: 'poi-music-senzokuike-bokuyaba',
        timeSlot: '18:15–18:55',
        stayMinutes: 40,
        highlight:
          '从洗足池站过街走进公园，沿池畔看树影、弯曲的岸线和快要落下去的夕阳。把可惜夜Atarayo《僕は…》与《我心里危险的东西》里的放学时光接在一起，坐在长椅上等水面慢慢变暗。',
        customNote:
          '按日落前后的光线安排短程池畔散步，公共园路免票。选择靠近车站、视野开阔且有照明的岸线，18:55开始回站。雷雨时立即离开水边。',
      },
      {
        poiId: 'poi-kanto-yotsuya-station',
        timeSlot: '20:50–21:10',
        stayMinutes: 20,
        highlight:
          '从四谷站赤坂口走出来，再看一次东京的铁路、街灯与夏夜天空。三十天前从下北泽的地下舞台出发，今天从宗谷的海风一路回来，最后一段路留给《你的名字。》里的四谷站。',
        mealOrDessertNote:
          '19:45前后回东京站取出随身包，在车站餐饮区吃一份定食或荞麦面，晚餐预留1,800日元。全天餐饮甜品合计4,600日元。',
        customNote:
          '回看《铃兰》的九处实景，从青森港、函馆元町、函馆山、登别地狱谷、樽前山、支笏湖、札幌摩天轮、小樽运河一直到宗谷岬。把最后一张四谷夜景夹进手账，随后步行回酒店领取札幌寄来的大箱。',
      },
    ],
    transports: [
      {
        from: '稚内萨菲尔酒店',
        to: '稚内站前巴士总站',
        mode: 'walk',
        lineName: '稚内港至KITAcolor巴士总站步行线',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note:
          '本段属于8月16日返京行程的前夜接续。8月15日双岛返航后回酒店休息，确认夜行班次后约22:20提前退房，步行至总站。第29天已计入的整间房费26,000日元全额保留。',
      },
      {
        from: '稚内站前巴士总站',
        to: '札幌市中心夜行巴士下车点',
        mode: 'bus',
        lineName: '稚内至札幌都市间高速巴士・夜行班次',
        durationMin: 390,
        costJpy: 7500,
        passCovered: false,
        reservationRequired: true,
        note:
          '按一位成人跨夜单程预算7,500日元，仅在第30天计费。以8月15日23:00前后出发、8月16日05:30前后到札幌为接续目标。订票时核对夜行班次是否开行、实际下车站与抵达时间，确认可以接续早班北斗号后采用此线。',
      },
      {
        from: '札幌市中心夜行巴士下车点',
        to: 'JR札幌站',
        mode: 'taxi',
        lineName: '札幌市内清晨短程出租车',
        durationMin: 10,
        costJpy: 1200,
        passCovered: false,
        reservationRequired: false,
        note:
          '按整车预留1,200日元，目标05:40前后到札幌站。提前备好指定席车票与早餐，巴士落客点靠近车站且时间充裕时可步行。',
      },
      {
        from: '札幌站',
        to: '新函馆北斗站',
        mode: 'limited-express',
        lineName: 'JR北海道 特急北斗・函馆方向早班车',
        durationMin: 200,
        costJpy: 9800,
        passCovered: true,
        reservationRequired: true,
        note:
          '成人普通车指定席单程预算9,800日元。优先预订06:00前后发车、09:20前后抵达新函馆北斗的早班北斗号，核对札幌进站和新函馆北斗换乘时间。车上吃早餐并休息。',
      },
      {
        from: '新函馆北斗站',
        to: '东京站',
        mode: 'shinkansen',
        lineName: 'JR北海道新干线、东北新干线 はやぶさ（隼号）',
        durationMin: 253,
        costJpy: 24500,
        passCovered: true,
        reservationRequired: true,
        note:
          '成人普通车指定席单程预算24,500日元。以09:35前后发车、13:48前后抵达东京为接续目标，预留至少十五分钟换乘。经青函隧道、新青森、盛冈、仙台和大宫南下，在车上吃午餐。',
      },
      {
        from: '东京站新干线到达区',
        to: '东京站检票口外寄存柜及中央线入口',
        mode: 'walk',
        lineName: '东京站站内通道・丸之内侧寄存区',
        durationMin: 20,
        costJpy: 0,
        passCovered: false,
        note:
          '抵达东京后先出站，将随身过夜包存入检票口外的寄存柜，单件预留500日元并计入杂费。保存柜号、楼层和取件凭证，大箱由四谷酒店代收。目标14:15前后进入中央线站台。',
      },
      {
        from: '东京站',
        to: '高田马场站',
        mode: 'local-rail',
        lineName: 'JR中央线快速＋山手线外环・新宿换乘',
        durationMin: 25,
        costJpy: 260,
        passCovered: true,
        reservationRequired: false,
        note:
          '东京站出站寄存后重新购票，成人联程预算260日元。乘中央线快速到新宿，在JR付费区内换乘池袋方向山手线，目标14:40前后抵达高田马场。',
      },
      {
        from: 'JR高田马场站',
        to: '西武高田马场站',
        mode: 'walk',
        lineName: '高田马场站西武线换乘通道',
        durationMin: 8,
        costJpy: 0,
        passCovered: false,
        note:
          '按西武新宿线指示换乘，确认上石神井方向的列车及武藏关停站安排。',
      },
      {
        from: '高田马场站',
        to: '武藏关站',
        mode: 'local-rail',
        lineName: '西武新宿线・上石神井、田无方向',
        durationMin: 20,
        costJpy: 260,
        passCovered: false,
        reservationRequired: false,
        note:
          '成人单程预算260日元。目标14:50前后出发，可乘直达普通或准急列车，也可在上石神井换乘各站停车，确认所乘列车停靠武藏关。',
      },
      {
        from: '武藏关站',
        to: '练马区关町街区',
        mode: 'walk',
        lineName: '武藏关站前商店街・关町公共道路',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note:
          '从车站步行进入关町一带，沿商店街和开放街道观察东京西郊的日常风景。',
      },
      {
        from: '练马区关町街区',
        to: '武藏关站',
        mode: 'walk',
        lineName: '关町街区回站步行线',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note:
          '15:40结束街区巡礼，返回武藏关站，乘田无方向各站停车。',
      },
      {
        from: '武藏关站',
        to: '东伏见站',
        mode: 'local-rail',
        lineName: '西武新宿线・各站停车',
        durationMin: 2,
        costJpy: 160,
        passCovered: false,
        reservationRequired: false,
        note:
          '按独立乘车的一名成人短途票160日元计，向西乘一站抵达东伏见。',
      },
      {
        from: '东伏见站',
        to: '东伏见高架桥周边',
        mode: 'walk',
        lineName: '东伏见站周边公共步道',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note:
          '沿开放的人行道前往桥梁周边，避开机动车匝道和铁路设施。',
      },
      {
        from: '东伏见高架桥周边',
        to: '东伏见站',
        mode: 'walk',
        lineName: '东伏见街区回站步行线',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note:
          '16:30开始回站，补充饮水后进入高田马场、西武新宿方向站台。',
      },
      {
        from: '东伏见站',
        to: '高田马场站',
        mode: 'local-rail',
        lineName: '西武新宿线・上石神井、高田马场方向',
        durationMin: 25,
        costJpy: 260,
        passCovered: false,
        reservationRequired: false,
        note:
          '成人单程预算260日元。目标16:50前后出发，按实际接续选择直达普通列车或在上石神井换乘急行，17:15前后抵达高田马场。',
      },
      {
        from: '西武高田马场站',
        to: 'JR高田马场站',
        mode: 'walk',
        lineName: '高田马场站JR换乘通道',
        durationMin: 8,
        costJpy: 0,
        passCovered: false,
        note:
          '转入JR山手线新宿、涩谷、品川方向站台，留出傍晚通勤人流的换乘时间。',
      },
      {
        from: '高田马场站',
        to: '五反田站',
        mode: 'local-rail',
        lineName: 'JR山手线内环・新宿、涩谷方向',
        durationMin: 24,
        costJpy: 260,
        passCovered: true,
        reservationRequired: false,
        note:
          '成人单程预算260日元。目标17:25前后乘车，经新宿、原宿、涩谷、惠比寿与目黑到五反田。',
      },
      {
        from: 'JR五反田站',
        to: '东急五反田站',
        mode: 'walk',
        lineName: '五反田站东急池上线换乘通道',
        durationMin: 8,
        costJpy: 0,
        passCovered: false,
        note:
          '沿东急池上线指示进入蒲田方向站台，确认前往洗足池的普通列车。',
      },
      {
        from: '五反田站',
        to: '洗足池站',
        mode: 'local-rail',
        lineName: '东急池上线・蒲田方向',
        durationMin: 11,
        costJpy: 180,
        passCovered: false,
        reservationRequired: false,
        note:
          '成人单程预算180日元。目标18:00前后从五反田出发，经户越银座、旗之台、长原到洗足池。',
      },
      {
        from: '洗足池站',
        to: '洗足池公园',
        mode: 'walk',
        lineName: '洗足池站前・中原街道人行横道',
        durationMin: 4,
        costJpy: 0,
        passCovered: false,
        note:
          '出站后经有信号灯的人行横道前往池畔，确认傍晚开放的园路。',
      },
      {
        from: '洗足池公园',
        to: '洗足池站',
        mode: 'walk',
        lineName: '洗足池南岸・车站回程步道',
        durationMin: 4,
        costJpy: 0,
        passCovered: false,
        note:
          '18:55离开池畔，沿来时的公共步道回站。',
      },
      {
        from: '洗足池站',
        to: '五反田站',
        mode: 'local-rail',
        lineName: '东急池上线・五反田方向',
        durationMin: 11,
        costJpy: 180,
        passCovered: false,
        reservationRequired: false,
        note:
          '成人返程单程预算180日元，目标19:05前后乘车。东急池上线两次独立乘车合计360日元。',
      },
      {
        from: '东急五反田站',
        to: 'JR五反田站',
        mode: 'walk',
        lineName: '五反田站JR换乘通道',
        durationMin: 7,
        costJpy: 0,
        passCovered: false,
        note:
          '换乘JR山手线内环，往品川、东京方向候车。',
      },
      {
        from: '五反田站',
        to: '东京站',
        mode: 'local-rail',
        lineName: 'JR山手线内环・品川、新桥、东京方向',
        durationMin: 18,
        costJpy: 210,
        passCovered: true,
        reservationRequired: false,
        note:
          '成人单程预算210日元。目标19:25前后上车、19:43前后到东京站，出检票口后回到下午使用的寄存柜。',
      },
      {
        from: '东京站寄存柜',
        to: '东京站中央线入口',
        mode: 'walk',
        lineName: '东京站丸之内侧・站内外连通通道',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note:
          '按柜号取回随身包，确认没有遗留物品。随后在车站餐饮区吃晚餐，20:30前后重新进站。',
      },
      {
        from: '东京站',
        to: '四谷站',
        mode: 'local-rail',
        lineName: 'JR中央线快速・御茶之水、新宿方向',
        durationMin: 10,
        costJpy: 210,
        passCovered: true,
        reservationRequired: false,
        note:
          '东京站出站取包和用餐后独立购票，成人单程预算210日元。目标20:35前后出发、20:45前后抵达四谷，沿赤坂口方向出站。',
      },
      {
        from: '四谷站',
        to: '东京四谷京阪酒店',
        mode: 'walk',
        lineName: '四谷站前与新宿通步行线',
        durationMin: 7,
        costJpy: 0,
        passCovered: false,
        note:
          '21:10结束站前散步，沿主路前往酒店。办理入住后核对8月12日札幌寄出的宅急便追踪号码、收件姓名与行李标签，领取大箱。',
      },
    ],
    hotel: {
      nameZh: '东京四谷京阪酒店',
      nameJa: 'ホテル京阪 東京四谷',
      area: '东京四谷站与新宿通步行圈',
      isPrivateOnsen: false,
      priceRangeJpy: '15000–28000日元／整间·晚（单人全包口径，双人同行可平摊房费）',
      estimatedNightJpy: 20000,
      bookingTip:
        '本预算包含8月16日晚东京住宿，一位成人独住的整间含税预算20,000日元。提前登记21:15前后抵达，确认酒店代收札幌寄件。铁路延误时在前台规定的联系截止时间前通知酒店。',
    },
    dayPlanB:
      '若8月15日夜行巴士停运、售罄、离岛返航延误，或无法接上札幌早班北斗号，保留稚内原房过夜。8月16日清晨从稚内乘特急サロベツ经旭川、札幌换北斗号，在新函馆北斗接隼号。原全铁路方案约21:30进入东京，只剩四谷站夜间收官的时间，单人全包预算73,810日元。若夜行巴士正常但铁路延误至15:30后抵京，优先保留关町与东伏见，按日落和体力决定洗足池停留。大幅延误时直接入住四谷酒店，领取宅急便。',
    // 跨夜与长途交通43000 = 夜行巴士7500 + 札幌出租车1200 + 北斗号9800 + 隼号24500。
    // 东京市内交通1980 = JR260 + 西武260 + 西武160 + 西武260 + JR260 + 东急180 + 东急180 + JR210 + JR210。
    // 单人交通合计44980 = 43000 + 1980。
    // 餐饮甜品4600 = 早餐700 + 午餐1400 + 下午饮品点心700 + 晚餐1800。
    // 整间住宿20000 + 交通44980 + 餐饮甜品4600 + 东京站单件寄存500 = 70080。
    // 札幌至东京的单件宅急便已由第26天全额计入，第29天稚内第二晚整间房费保持不变。
    estimatedDailyCostJpy: 70080,
  },
];
