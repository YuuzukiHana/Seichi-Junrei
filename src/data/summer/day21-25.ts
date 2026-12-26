import type { DayPlan } from '@/types/travel';

// 一位成人独行，普通住宿按整间含税总额计，交通按成人单程票或整车费用计。
// 票价以所给行程为基础，新增区间、包车和住宿采用夏季预算，未实时询价。
// passCovered 仅标识全国版 JR Pass 的适用资格，日预算保留单买交通费用。
// 各日总额包含整间住宿、全部交通、当日另付餐饮甜品及门票，含餐房价不重复计餐。
export const SUMMER_DAYS_21_25: DayPlan[] = [
  {
    day: 21,
    season: 'summer',
    dateLabel: '8月7日',
    title: '银河铁道驶入津轻的苹果园',
    subtitle: '花卷宫泽贤治童话村与纪念馆 → 弘前大正浪漫苹果派 → 弘前公园绿荫',
    region: 'tohoku',
    baseCity: '弘前',
    trainLivery: 'shinkansen',
    paceSummary:
      '以东京站清晨出发为计价起点，上午在新花卷站附近走完两座文学设施，中午经盛冈、新青森北上。抵达弘前先把行李交给站前酒店，再去藤田纪念庭园吃苹果派，傍晚沿护城河散步。今晚提前休息，明早04:40出发去日本海岸。',
    weatherSeasonalNote:
      '岩手与津轻盆地盛夏日照强，纪念馆所在山丘有连续石阶，带遮阳帽、饮水和防滑鞋。8月7日通常处于弘前睡魔祭会期末日，收尾活动、交通管制及弘前城修缮围挡均需结合当年公告安排。',
    spots: [
      {
        poiId: 'poi-tohoku-hanamaki-dowamura',
        timeSlot: '09:30–10:30',
        stayMinutes: 60,
        highlight:
          '从银河车站入口走进宫泽贤治童话村。先看贤治的学校里从黑暗走向星空的展厅，再沿草坪走向森林教室，把《银河铁道之夜》里的矿石、星座和远行放回花卷的夏日山野。',
        mealOrDessertNote:
          '在东京站买饭团、鸡蛋和饮料，车上早餐700日元。抵达童话村后先补水，再进入展厅。',
        customNote:
          '作品关联为 miyazawa-ginga。童话村与宫泽贤治纪念馆按成人两馆联票550日元计，购票后保留票根。提前查看两馆开放日历及临时展厅安排。',
      },
      {
        poiId: 'poi-tohoku-hanamaki-kenji-museum',
        timeSlot: '10:50–11:40',
        stayMinutes: 50,
        highlight:
          '登上胡四王山的文学山丘，依次阅读贤治的手稿、科学观察和农业实践展。回想童话村里见到的光点与矿物，再从山丘上看看真实的岩手田野。',
        mealOrDessertNote:
          '回新花卷站购买车站便当和饮茶，午餐1200日元，利用北上新青森的车程用餐。',
        customNote:
          '馆内摄影遵从各展区标识。约好11:40在纪念馆停车区乘车回站，离开前确认随身物品和下午两段新干线的换乘站台。',
      },
      {
        poiId: 'poi-tohoku-hirosaki-taisho-roman',
        timeSlot: '15:10–16:00',
        stayMinutes: 50,
        highlight:
          '走进藤田纪念庭园的洋馆，在大正浪漫喫茶室的窗边看庭园绿影。挑一款果肉切得厚实的苹果派，记下店牌上的苹果品种和制作店名。',
        mealOrDessertNote:
          '一份津轻苹果派配冰咖啡或苹果汁，甜点预算1300日元。喜欢酸味可优先挑选以红玉苹果制作的品种。',
        customNote:
          '《飞翔的魔女》弘前巡礼的甜点站。到店先确认候位时间和最后点单时间，预计无法赶上堂食时改购当日供应的外带苹果点心。',
      },
      {
        poiId: 'poi-tohoku-hirosaki-park',
        timeSlot: '16:10–17:30',
        stayMinutes: 80,
        highlight:
          '由追手门沿外濠走进弘前公园，寻找《飞翔的魔女》里熟悉的城门、林荫路与水面。盛夏的樱树撑起整片深绿色，傍晚的城墙与护城河倒影适合放进同一幅画面。',
        mealOrDessertNote:
          '晚餐在弘前站附近点一份贝烧味噌或津轻乡土定食，预算1600日元。全天早餐、便当、苹果派与晚餐合计4800日元。',
        customNote:
          '沿公开园路、城门和外濠活动，天守及本丸参观范围服从修缮公告。当天只走免费开放区域。若有睡魔祭收尾活动，控制停留时间，早点回酒店准备清晨的海岸包车。',
      },
    ],
    transports: [
      {
        from: '东京站',
        to: '新花卷站',
        mode: 'shinkansen',
        lineName: 'JR东北新干线 やまびこ',
        durationMin: 183,
        costJpy: 14600,
        passCovered: true,
        reservationRequired: true,
        note:
          '选择06:00前后出发、09:10前后抵达的停站列车。按一位成人普通车指定席单程计，提前领取车票并确认停靠新花卷。',
      },
      {
        from: '新花卷站',
        to: '宫泽贤治童话村',
        mode: 'taxi',
        lineName: '新花卷站出租车',
        durationMin: 8,
        costJpy: 1200,
        passCovered: false,
        note:
          '整车预算1200日元。直接前往童话村的银河车站入口，山丘上的纪念馆安排在第二站。',
      },
      {
        from: '宫泽贤治童话村',
        to: '宫泽贤治纪念馆',
        mode: 'walk',
        lineName: '童话村至胡四王山文学步道',
        durationMin: 20,
        costJpy: 0,
        passCovered: false,
        note:
          '沿导向牌登上文学山丘，石阶路段放慢脚步。雨后选择开放的铺装道路。',
      },
      {
        from: '宫泽贤治纪念馆',
        to: '新花卷站',
        mode: 'taxi',
        lineName: '花卷市区预约出租车',
        durationMin: 10,
        costJpy: 1400,
        passCovered: false,
        reservationRequired: true,
        note:
          '整车预算1400日元。11:40在纪念馆停车区上车，回站后留出购买便当和寻找站台的时间。',
      },
      {
        from: '新花卷站',
        to: '新青森站',
        mode: 'shinkansen',
        lineName: 'JR东北新干线 やまびこ／はやぶさ，经盛冈换乘',
        durationMin: 95,
        costJpy: 8300,
        passCovered: true,
        reservationRequired: true,
        note:
          '按一位成人新花卷至新青森的单程联程票计。优先检索12:10前后出发的组合，盛冈换乘留出15分钟，隼号提前预约指定席。',
      },
      {
        from: '新青森站',
        to: '弘前站',
        mode: 'local-rail',
        lineName: 'JR奥羽本线 弘前方向',
        durationMin: 40,
        costJpy: 700,
        passCovered: true,
        note:
          '乘普通或快速列车，按成人单程普通车票计。抵达弘前后先到中央口附近的连通街区寄放行李。',
      },
      {
        from: '弘前站',
        to: '弘前城市艺术酒店',
        mode: 'walk',
        lineName: '弘前站中央口站前步行线',
        durationMin: 3,
        costJpy: 0,
        passCovered: false,
        note:
          '把行李交给酒店前台，确认清晨退房和包车上车地点，随后直接前往藤田纪念庭园。',
      },
      {
        from: '弘前城市艺术酒店',
        to: '藤田纪念庭园洋馆',
        mode: 'taxi',
        lineName: '弘前站前至藤田纪念庭园出租车',
        durationMin: 12,
        costJpy: 1500,
        passCovered: false,
        note:
          '整车预算1500日元。节庆交通管制时在允许停靠的路口下车，沿人行道进入洋馆。',
      },
      {
        from: '藤田纪念庭园洋馆',
        to: '弘前公园追手门',
        mode: 'walk',
        lineName: '上白银町与外濠步行线',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note:
          '由洋馆出口前往追手门，经过临时活动设施时使用现场指定通道。',
      },
      {
        from: '弘前公园追手门',
        to: '弘前城市艺术酒店',
        mode: 'walk',
        lineName: '土手町商业街步行线',
        durationMin: 35,
        costJpy: 0,
        passCovered: false,
        note:
          '沿土手町返回车站方向，途中解决晚餐并买好翌日车上早餐。步行时长不含用餐及购物。',
      },
    ],
    hotel: {
      nameZh: '弘前城市艺术酒店',
      nameJa: 'アートホテル弘前シティ',
      area: '弘前站中央口步行圈',
      isPrivateOnsen: false,
      priceRangeJpy: '15000–28000日元／整间·晚（单人全包口径，双人同行可平摊房费）',
      estimatedNightJpy: 24000,
      bookingTip:
        '祭典期间优先锁定一位成人独住的可取消客房，按含税费整间总额24000日元计。选择不含早餐方案，提前登记次日04:30退房及04:40车辆接送。',
    },
    dayPlanB:
      '童话村或纪念馆休馆时，将参观时间集中给正常开放的一馆，再提前乘车前往弘前。东北新干线延误时保留苹果派与追手门外濠。若五能线发布翌日大范围停运预告，当晚确认弘前至青森的奥羽本线车次、海岸包车取消条件和渡轮状态。',
    // 整间住宿24000 + 交通27700 + 餐饮甜品4800 + 两馆联票550。
    estimatedDailyCostJpy: 57050,
  },
  {
    day: 22,
    season: 'summer',
    dateLabel: '8月8日',
    title: '骉木站的木窗，白神号的日本海',
    subtitle: '五能线骉木无人站 → 十二湖青池 → 千叠敷海岸 → 青森苹果西打 → 青函渡轮',
    region: 'tohoku',
    baseCity: '函馆',
    trainLivery: 'hokuto-hokkaido',
    paceSummary:
      '04:40从弘前乘预约包车向日本海岸出发，沿国道101号先到骉木站，在木造站舍与海边月台停留25分钟，再经深浦前往十二湖。上午搭乘北上的Resort白神号，从车窗重看刚走过的海岸。下午到青森港，目标17:15启航、20:55抵达函馆。',
    weatherSeasonalNote:
      '深浦海岸清晨可能有海雾，木造站舍周围容易受到侧风影响。白神山地林下湿滑，日本海沿岸强风、高浪和集中降雨会分别影响铁路与船班。出发前同时查看五能线运行信息、十二湖道路公告及津轻海峡渡轮运航公告。',
    spots: [
      {
        poiId: 'poi-ocean-gono-todoroki-station',
        timeSlot: '06:30–06:55',
        stayMinutes: 25,
        highlight:
          '在JR五能线骉木站（驫木駅）推开木造候车室的门。长椅、旧木窗和站名牌都朝着海风吹来的方向，走到月台上，越过铁轨就能看见辽阔的日本海。这座以海上夕阳闻名的无人站，清晨也有安静的蓝色天光。',
        mealOrDessertNote:
          '出发前准备好饭团、鸡蛋和茶，在去海岸的车上吃早餐，预算700日元。离开站舍时带走全部包装。',
        customNote:
          '在弘前至十二湖的去程专门停车实访，司机在合法停车位置等候。当天傍晚需要乘船过海，骉木站安排晨光取景。站内只走开放区域，拍照不越过安全线，不进入轨道或附近私人土地。',
      },
      {
        poiId: 'poi-tohoku-juniko-aoike',
        timeSlot: '08:00–09:00',
        stayMinutes: 60,
        highlight:
          '从奥十二湖停车区沿鸡头场之池走入山毛榉林，在青池木平台停下。光线穿过叶隙，池底的倒木像悬在蓝色玻璃里。沿开放的短程步道原路返回，听一会儿林间的水声。',
        mealOrDessertNote:
          '随身带足饮水和车上午餐。午间便当及饮料预算1300日元，清晨的山林行程不依赖沿线卖店营业。',
        customNote:
          '包车目的地为奥十二湖停车区，提前确认道路、停车场与青池步道的开放时间。09:00回到车辆附近，09:05离开，09:30前抵达十二湖站。',
      },
      {
        poiId: 'poi-tohoku-senjojiki-coast',
        timeSlot: '11:20–11:30',
        stayMinutes: 10,
        highlight:
          '让Resort白神号的车窗框住千叠敷海岸。大片岩棚向翡翠色海面伸展，浪花在岩缝里碎成白线，列车转弯时可以看见整段海岸依次展开。',
        mealOrDessertNote:
          '在车上享用已经准备好的便当，经过千叠敷时收好包装，留出完整的观景视野。',
        customNote:
          '这是列车行驶期间的观景窗口，已经包含在十二湖至青森的车程内。只有乘务员明确宣布可下车散策时才离开车厢，并在规定时间前返回站台。',
      },
      {
        poiId: 'poi-tohoku-aomori-a-factory',
        timeSlot: '14:00–14:40',
        stayMinutes: 40,
        highlight:
          '从青森站东口走向海湾，在A-FACTORY看看苹果西打的酿造空间，挑一瓶以津轻苹果为原料的饮品。透过海湾的玻璃窗回望青函联络船时代的港口轮廓。',
        mealOrDessertNote:
          '一份青森苹果派配无酒精苹果汁，预算1200日元。登船前另备清淡晚餐，减少油腻食物。',
        customNote:
          '14:40结束购物，预约14:45从海湾街区出发的出租车。若列车抵达青森时已经接近14:40，直接前往渡轮码头。',
      },
      {
        poiId: 'poi-tohoku-aomori-ferry',
        timeSlot: '15:15–16:45',
        stayMinutes: 90,
        highlight:
          '在青森港走进《铃兰》的启程场景。换好登船凭证，隔着候船大厅的玻璃看车辆驶入船腹。17:15离岸后，若甲板开放，就在海风里看本州岸线渐渐沉入暮色。',
        mealOrDessertNote:
          '船上晚餐选择饭团、三明治和热汤，预算1000日元。全天早餐、便当、苹果甜点与渡轮晚餐合计4200日元。',
        customNote:
          '确认津軽海峡フェリー青森航站楼、函馆方向及旺季报到截止时间。17:15为选班目标，实际航行按乘船日船票执行。甲板开放范围服从船员指引。',
      },
    ],
    transports: [
      {
        from: '弘前城市艺术酒店',
        to: 'JR五能线骉木站',
        mode: 'taxi',
        lineName: '弘前预约观光包车，经鲹泽与国道101号',
        durationMin: 110,
        costJpy: 33000,
        passCovered: false,
        reservationRequired: true,
        note:
          '04:40出发，目标06:30到站。整车首段预算33000日元，包含清晨接车和骉木站停留。订车时统一确认骉木、奥十二湖及十二湖站三个停靠点。',
      },
      {
        from: 'JR五能线骉木站',
        to: '奥十二湖停车区',
        mode: 'taxi',
        lineName: '预约观光包车，经深浦与十二湖进山道路',
        durationMin: 55,
        costJpy: 17000,
        passCovered: false,
        reservationRequired: true,
        note:
          '06:55继续沿海岸南下，目标07:50到达奥十二湖。整车本段预算17000日元，含进山道路及停车费用。',
      },
      {
        from: '奥十二湖停车区',
        to: 'JR十二湖站',
        mode: 'taxi',
        lineName: '预约观光包车，青池等候与十二湖站接驳',
        durationMin: 20,
        costJpy: 4000,
        passCovered: false,
        reservationRequired: true,
        note:
          '09:05离开停车区。等候和返站整车预算4000日元，三段包车合计54000日元。预订时确认含早朝接送、途中停靠、停车及回送的整车总额。',
      },
      {
        from: 'JR十二湖站',
        to: '青森站',
        mode: 'scenic-rail',
        lineName: 'JR五能线 Resort白神号 リゾートしらかみ1号',
        durationMin: 195,
        costJpy: 3600,
        passCovered: true,
        reservationRequired: true,
        note:
          '按成人单程乘车券与指定席费用合计。优先选择10:20前后经过十二湖、13:40前后抵达青森的北上班次。提前领取纸质车票，按编组图选择海侧座位。骉木站已在清晨实访，列车经过时从车窗重看海岸。',
      },
      {
        from: '青森站东口',
        to: 'A-FACTORY',
        mode: 'walk',
        lineName: '青森站前海湾步道',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note:
          '从东口向海湾方向步行，在确认渡轮正常运行后进入店内。',
      },
      {
        from: 'A-FACTORY',
        to: '津轻海峡渡轮青森码头',
        mode: 'taxi',
        lineName: '青森海湾至冲馆渡轮码头出租车',
        durationMin: 20,
        costJpy: 2200,
        passCovered: false,
        reservationRequired: true,
        note:
          '14:45前后上车，整车预算2200日元。目的地为冲馆地区津轻海峡渡轮航站楼，留出旺季道路拥堵及办理登船手续的时间。',
      },
      {
        from: '津轻海峡渡轮青森码头',
        to: '津轻海峡渡轮函馆码头',
        mode: 'ferry',
        lineName: '青函渡轮 津軽海峡フェリー 青森→函館',
        durationMin: 220,
        costJpy: 4200,
        passCovered: false,
        reservationRequired: true,
        note:
          '目标17:15启航、20:55抵港。按一位成人步行旅客旺季标准舱单程4200日元计。携带身份证件和订位凭证，按船票要求提前进入检票区。',
      },
      {
        from: '津轻海峡渡轮函馆码头',
        to: 'JR函馆酒店',
        mode: 'taxi',
        lineName: '函馆港町至函馆站预约出租车',
        durationMin: 20,
        costJpy: 2800,
        passCovered: false,
        reservationRequired: true,
        note:
          '整车预算2800日元。预订21:10前后接港并登记船班，延航时同步联系司机与酒店更新到达时间。',
      },
    ],
    hotel: {
      nameZh: 'JR函馆酒店',
      nameJa: 'JRイン函館',
      area: '函馆站与函馆朝市之间',
      isPrivateOnsen: false,
      priceRangeJpy: '15000–28000日元／整间·晚（单人全包口径，双人同行可平摊房费）',
      estimatedNightJpy: 21000,
      bookingTip:
        '连续预订8月8日及9日两晚，一位成人独住，按每晚整间含税21000日元计。登记渡轮抵港后的晚到入住，提前确认酒店签收行李的日期和预订姓名。',
    },
    dayPlanB:
      '骉木站附近道路出现管制时，沿司机确认的开放道路前往十二湖。五能线大范围停运或十二湖道路关闭时，从弘前乘奥羽本线直达青森，保住下午的跨海船班。列车晚点优先取消A-FACTORY。渡轮停航且铁路正常时，经新青森、新函馆北斗换乘北海道新干线与函馆Liner。跨海交通全部中断时留宿青森，次晨恢复通行后再赴函馆。',
    // 整间住宿21000 + 交通66800 + 餐饮甜品4200。
    estimatedDailyCostJpy: 92000,
  },
  {
    day: 23,
    season: 'summer',
    dateLabel: '8月9日',
    title: '星形城郭、海岬与八幡坂尽头的灯',
    subtitle: '函馆朝市 → 五棱郭塔 → 幸运小丑汉堡 → 金森仓库与元町 → 立待岬 → 函馆山夜景',
    region: 'hokkaido',
    baseCity: '函馆',
    trainLivery: 'hokuto-hokkaido',
    paceSummary:
      '清晨步行去朝市，乘市电向东北到五棱郭塔，随后沿市电5系统返回海湾。午餐在幸运小丑湾区本店解决，沿金森仓库走上元町坡道。下午由十字街转乘市电2系统去谷地头，步行到立待岬看津轻海峡，傍晚回到十字街登函馆山。',
    weatherSeasonalNote:
      '函馆港夏季常有海雾，市区晴朗时山顶也可能被低云遮住。立待岬正面迎海，强风时远离崖边。准备防风外套、防滑鞋及饮水，下午查看山顶实时影像与索道运行公告。',
    spots: [
      {
        poiId: 'poi-hokkaido-hakodate-morning-market',
        timeSlot: '07:05–08:00',
        stayMinutes: 55,
        highlight:
          '从函馆站旁走进朝市，先逛鱼铺与水产摊，再到盖饭横丁坐下。清晨港口的叫卖声与热汤蒸汽，接住昨晚从津轻海峡带来的海风。',
        mealOrDessertNote:
          '海鲜盖饭配味噌汤预算2500日元。按当日标价选择扇贝、鲑鱼卵和熟蟹，海胆价格偏高时改选小份拼盘。',
        customNote:
          '先看菜单含税价格与分量，拍摄摊位前尊重店家要求。08:00结束早餐，步行前往函馆站前电停。',
      },
      {
        poiId: 'poi-r2-hakodate-goryokaku-tower',
        timeSlot: '09:00–10:20',
        stayMinutes: 80,
        highlight:
          '登上函馆五棱郭塔，俯看护城河怎样围出完整的五角星。盛夏的树冠把城郭填成深绿，远处可以辨认函馆山和海湾。下塔后走一段五棱郭公园的护城河步道，近看刚才从空中看到的棱角。',
        mealOrDessertNote:
          '塔上参观后补水，留出胃口给海湾的幸运小丑汉堡。五棱郭塔成人展望门票预算1200日元。',
        customNote:
          '先登塔，再走免费开放的公园外围。展望台排队较长时缩短公园散步，10:20从塔下出发返回市电站。',
      },
      {
        poiId: 'poi-r2-food-hakodate-lucky-pierrot',
        timeSlot: '11:20–12:15',
        stayMinutes: 55,
        highlight:
          '进幸运小丑汉堡湾区本店，选一份招牌中华炸鸡汉堡。酱汁裹着刚炸好的鸡块，生菜和面包还保留着各自的口感。从店里出来，几步路就能回到红砖仓库与海湾。',
        mealOrDessertNote:
          '中华炸鸡汉堡、薯条和饮品合计预算1100日元。独自用餐按一份套餐准备，下午还有牛奶冰淇淋和海岬散步。',
        customNote:
          '认准湾区本店的门面与排队入口。遇午间长队时询问外带所需时间，取餐后在允许用餐的海湾休息区享用。',
      },
      {
        poiId: 'poi-hokkaido-hakodate-kanemori',
        timeSlot: '12:20–13:05',
        stayMinutes: 45,
        highlight:
          '沿金森红砖仓库的运河与吊桥散步，看砖墙、船桅和水面映出的红色。走进石仓的阴影里歇一会儿，再从临水一侧回望函馆港。',
        mealOrDessertNote:
          '选一份北海道牛奶冰淇淋，预算500日元。沿岸风大时进入室内休息区用餐。',
        customNote:
          '先走公开海湾步道，再进入已营业的商铺。13:05离开仓库区，沿八幡坂方向上坡。',
      },
      {
        poiId: 'poi-hokkaido-hakodate-motomachi',
        timeSlot: '13:20–14:05',
        stayMinutes: 45,
        highlight:
          '沿元町走上八幡坂，在坡顶的人行道回望平直道路尽头的港湾。重走《铃兰》的函馆坡道，也可以对照《白色相簿2》相关街景，看夏日树冠怎样遮住一部分屋檐。',
        mealOrDessertNote:
          '在坡顶短暂休息，补充饮水，前往立待岬前备好一份轻食。',
        customNote:
          '从人行道选择取景角度，避开车道与住宅入口。教堂内部参观遵守礼拜和开放安排，随后沿南侧街道下坡去十字街。',
      },
      {
        poiId: 'poi-ocean-hakodate-tachimachi',
        timeSlot: '15:05–15:50',
        stayMinutes: 45,
        highlight:
          '从谷地头一路走到函馆立待岬，眼前的街道忽然让给整片津轻海峡。沿开放展望区看海浪撞上深色岩壁，空气通透时还可以辨认远处本州的岸线。昨天乘船经过的海面，今天就在脚下。',
        mealOrDessertNote:
          '在有遮挡的休息区吃饭团并补充饮水，轻食和饮料预算400日元。包装随身带回市区。',
        customNote:
          '从谷地头电停步行往返，经过墓地区域保持安静。只在护栏内的开放区域观景，不下到海崖岩棚。15:50开始返回，给函馆山索道留足排队时间。',
      },
      {
        poiId: 'poi-hokkaido-hakodate-mt',
        timeSlot: '18:00–19:55',
        stayMinutes: 115,
        highlight:
          '在函馆山展望台等海湾由蓝转紫。两侧海岸线把城市收束成细长的光带，街灯由近及远亮起。沿《铃兰》的视角回望渡轮驶来的方向，看函馆港与津轻海峡之间的日本三大夜景。',
        mealOrDessertNote:
          '下山后在函馆站前吃盐味拉面或热定食，晚餐预算1500日元。全天餐饮与甜点合计6000日元，五棱郭塔门票单列。',
        customNote:
          '山顶海拔约334米。日落前抵达展望区，先确认末班索道与下山等候时间。摄影设备随身固定，轮流使用观景栏杆。',
      },
    ],
    transports: [
      {
        from: 'JR函馆酒店',
        to: '函馆朝市',
        mode: 'walk',
        lineName: '函馆站西侧朝市通路',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note:
          '大件行李留在连住客房，带好交通卡、现金和轻便随身包。',
      },
      {
        from: '函馆朝市',
        to: '函馆站前电停',
        mode: 'walk',
        lineName: '朝市至函馆站前广场',
        durationMin: 7,
        costJpy: 0,
        passCovered: false,
        note:
          '由站前广场走向汤之川方向的乘车站台，过轨道时使用正式人行横道。',
      },
      {
        from: '函馆站前电停',
        to: '五棱郭公园前电停',
        mode: 'tram',
        lineName: '函馆市电2系统或5系统 汤之川方向',
        durationMin: 17,
        costJpy: 230,
        passCovered: false,
        note:
          '成人单程乘车。确认车头方向为湯の川，在五稜郭公園前下车，沿主要商业街前往五棱郭塔。',
      },
      {
        from: '五棱郭公园前电停',
        to: '函馆五棱郭塔',
        mode: 'walk',
        lineName: '行启通与五棱郭公园入口步行线',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note:
          '沿塔身可见的方向步行，提前到展望台售票入口，开馆后先上塔。',
      },
      {
        from: '函馆五棱郭塔',
        to: '五棱郭公园前电停',
        mode: 'walk',
        lineName: '行启通回程步行线',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note:
          '10:20从塔下出发，回到函馆站及海湾方向的乘车站台。',
      },
      {
        from: '五棱郭公园前电停',
        to: '末广町电停',
        mode: 'tram',
        lineName: '函馆市电5系统 函館どつく前方向',
        durationMin: 25,
        costJpy: 250,
        passCovered: false,
        note:
          '按成人单程计。乘5系统经函馆站前、十字街前往末广町，在海湾一侧下车。',
      },
      {
        from: '末广町电停',
        to: '幸运小丑汉堡湾区本店',
        mode: 'walk',
        lineName: '末广町至海湾商业街步行线',
        durationMin: 8,
        costJpy: 0,
        passCovered: false,
        note:
          '向港口方向下坡，先到湾区本店确认堂食和外带排队情况。',
      },
      {
        from: '幸运小丑汉堡湾区本店',
        to: '金森红砖仓库',
        mode: 'walk',
        lineName: '海湾仓库群临水通道',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note:
          '沿海湾公开步道进入仓库区，从运河和吊桥一侧开始散步。',
      },
      {
        from: '金森红砖仓库',
        to: '元町八幡坂',
        mode: 'walk',
        lineName: '海湾至八幡坂上坡步行线',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note:
          '经过市电轨道与路口时按信号灯通行，沿人行道慢慢上坡。',
      },
      {
        from: '元町八幡坂',
        to: '十字街电停',
        mode: 'walk',
        lineName: '元町教堂群与十字街下坡步行线',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note:
          '14:05下坡，前往市电2系统谷地头方向的乘车站台。',
      },
      {
        from: '十字街电停',
        to: '谷地头电停',
        mode: 'tram',
        lineName: '函馆市电2系统 谷地頭方向',
        durationMin: 8,
        costJpy: 210,
        passCovered: false,
        note:
          '按成人单程计，在终点谷地头下车。出站后先确认回程班次和立待岬道路开放状态。',
      },
      {
        from: '谷地头电停',
        to: '函馆立待岬',
        mode: 'walk',
        lineName: '谷地头至住吉町海岬步行线',
        durationMin: 25,
        costJpy: 0,
        passCovered: false,
        note:
          '沿开放的公共道路前往岬角，坡道路段留意车辆与路边标识。',
      },
      {
        from: '函馆立待岬',
        to: '谷地头电停',
        mode: 'walk',
        lineName: '立待岬至谷地头回程步行线',
        durationMin: 25,
        costJpy: 0,
        passCovered: false,
        note:
          '15:50开始回撤，约16:15到电停，利用候车时间查看函馆山实时能见度。',
      },
      {
        from: '谷地头电停',
        to: '十字街电停',
        mode: 'tram',
        lineName: '函馆市电2系统 汤之川方向',
        durationMin: 8,
        costJpy: 210,
        passCovered: false,
        note:
          '按成人单程计。回到十字街后沿南部坂上行，前往索道山麓站。',
      },
      {
        from: '十字街电停',
        to: '函馆山索道山麓站',
        mode: 'walk',
        lineName: '南部坂上坡步行线',
        durationMin: 12,
        costJpy: 0,
        passCovered: false,
        note:
          '预计16:45前后抵达山麓站，留出休息、购票与旺季排队时间。',
      },
      {
        from: '函馆山索道山麓站',
        to: '函馆山山顶站',
        mode: 'ropeway',
        lineName: '函館山ロープウェイ 上行',
        durationMin: 5,
        costJpy: 1200,
        passCovered: false,
        note:
          '按成人上行单程票计。目标18:00前登顶，乘车前确认能见度、风速与末班下行时间。',
      },
      {
        from: '函馆山山顶站',
        to: '函馆山索道山麓站',
        mode: 'ropeway',
        lineName: '函館山ロープウェイ 下行',
        durationMin: 5,
        costJpy: 1200,
        passCovered: false,
        note:
          '按成人下行单程票计。19:55前后开始排队，灯光亮起后的集中下山时段另留等候余量。',
      },
      {
        from: '函馆山索道山麓站',
        to: '十字街电停',
        mode: 'walk',
        lineName: '南部坂下坡步行线',
        durationMin: 12,
        costJpy: 0,
        passCovered: false,
        note:
          '夜间沿有照明的人行道下坡，注意台阶、轨道和交叉路口。',
      },
      {
        from: '十字街电停',
        to: '函馆站前电停',
        mode: 'tram',
        lineName: '函馆市电2系统或5系统 汤之川方向',
        durationMin: 10,
        costJpy: 210,
        passCovered: false,
        note:
          '按成人单程计。回到函馆站附近用晚餐，提前备好明天清晨的车上早餐。',
      },
      {
        from: '函馆站前电停',
        to: 'JR函馆酒店',
        mode: 'walk',
        lineName: '函馆站前广场与酒店通道',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note:
          '返回酒店整理北斗号指定席票、登山用品和次日洞爷站接车信息。',
      },
    ],
    hotel: {
      nameZh: 'JR函馆酒店',
      nameJa: 'JRイン函館',
      area: '函馆站与函馆朝市之间',
      isPrivateOnsen: false,
      priceRangeJpy: '15000–28000日元／整间·晚（单人全包口径，双人同行可平摊房费）',
      estimatedNightJpy: 21000,
      bookingTip:
        '8月9日为连续住宿第二晚，保留原房，一位成人独住的整间含税预算21000日元。确认清晨退房手续，设好05:00起床提醒，提前准备车上早餐。',
    },
    dayPlanB:
      '立待岬出现强风或道路管制时，延长元町和金森仓库停留。函馆山持续被云雾遮挡时，改在海湾散步看仓库亮灯。索道停运而登山巴士正常运行时，可按当日班次改乘巴士。发生雷电或山路封闭时留在市区，提前回酒店休息。',
    // 整间住宿21000 + 交通3510 + 餐饮甜品6000 + 五棱郭塔门票1200。
    estimatedDailyCostJpy: 31710,
  },
  {
    day: 24,
    season: 'summer',
    dateLabel: '8月10日',
    title: '从洞爷湖的晨光走进支笏湖的夏林',
    subtitle: '北斗号 → 洞爷湖温泉湖畔 → 登别地狱谷 → 樽前山七合目 → 支笏湖私汤 #5',
    region: 'hokkaido',
    baseCity: '支笏湖温泉',
    trainLivery: 'hokuto-hokkaido',
    paceSummary:
      '清晨从函馆搭乘北斗号，提前在洞爷站下车。预约车辆接往洞爷湖温泉湖岸，沿雕刻公园散步后向东前往登别地狱谷。午后经苫小牧方向进入樽前山七合目，走完见晴台往返短线，15:15前后把行李送到支笏湖旅馆，16:20办理私汤客室入住。',
    weatherSeasonalNote:
      '洞爷湖面清晨可能有薄雾，登别地狱谷附近留意热泉和硫化氢警示。樽前山五合目至七合目道路受季节、施工及火山活动影响，提前确认车辆通行、停车场、步道和警戒范围。遇雷电、浓雾或熊出没管制时及时撤回。',
    spots: [
      {
        poiId: 'poi-r2-toya-lake-onsen',
        timeSlot: '08:30–09:10',
        stayMinutes: 40,
        highlight:
          '从洞爷湖温泉街走到湖畔雕刻公园，沿岸边找一张面朝中岛的长椅。早晨的游船还没有把水面划碎，云影慢慢越过湖心，回头能看见有珠山方向起伏的火山轮廓。',
        mealOrDessertNote:
          '清晨在北斗号上吃饭团、鸡蛋和饮料，早餐预算700日元。湖边只补水，把午餐和下午行程留给登别与樽前山。',
        customNote:
          '洞爷湖长跑花火大会在夏季会期内通常每晚举行，烟花船沿温泉街湖岸移动。今天安排晨间湖畔散步，夜间入住支笏湖，保留私汤与旅馆晚餐时间。雕刻公园公开步道免票。',
      },
      {
        poiId: 'poi-hokkaido-noboribetsu-jigokudani',
        timeSlot: '10:20–11:05',
        stayMinutes: 45,
        highlight:
          '从登别地狱谷第一展望台走上开放木栈道，看硫黄色岩壁、喷气孔和地表升起的白雾。《铃兰》的北海道旅程在这里从海港与湖泊转入火山地貌。',
        mealOrDessertNote:
          '提前备好饭团、熟食和饮用水，午餐预算1300日元。在前往樽前山途中利用司机安排的休息点用餐。',
        customNote:
          '参观范围限于第一展望台和当日开放的主要栈道，不延伸至大汤沼环线。遵守热泉、喷气孔与封闭区域标识，11:05回到预约车辆附近。',
      },
      {
        poiId: 'poi-hokkaido-tarumae',
        timeSlot: '13:10–14:25',
        stayMinutes: 75,
        highlight:
          '从樽前山七合目登山口出发，沿开放山麓步道走到见晴台。越过层层针叶林，支笏湖的深蓝水面从树梢之间显现。坐下来听一阵风，再沿原路回到登山口，留下《铃兰》山林段落的真实视角。',
        mealOrDessertNote:
          '上坡前补足饮水，随身携带已经计入午餐的能量食品。包装全部带回车内。',
        customNote:
          '七合目见晴台为本次折返点，75分钟包含上坡、观景和返回停车区。出发前确认五合目至七合目车辆通行许可及火山信息，不向限制区域和熔岩穹丘延伸。',
      },
      {
        poiId: 'poi-hokkaido-shikotsu',
        timeSlot: '15:30–16:10',
        stayMinutes: 40,
        highlight:
          '在旅馆寄放行李后走向湖岸。从山林里看到的蓝色终于来到脚边，回头辨认樽前山的轮廓，看一阵风怎样把平静湖面分成深浅不同的颜色。',
        mealOrDessertNote:
          '湖畔购买一份牛奶冰淇淋，预算400日元。全天另付早餐、午餐和甜品合计2400日元，晚餐已含在客房方案中。',
        customNote:
          '把山上与湖边的照片按相同方向排列，保存《铃兰》支笏湖章节的空间关系。湖水深且低温，沿公开湖岸步道活动。',
      },
      {
        poiId: 'poi-hokkaido-shikotsu-mizu-no-uta',
        timeSlot: '16:20–17:50',
        stayMinutes: 90,
        highlight:
          '入住支笏湖鹤雅水之谣，打开带温泉露天风吕客室的窗门，让林间的风吹进来。先补充水分、稍作休息，再泡第一轮私汤。晚餐后回到房间，还有一段安静的湖畔夜晚。',
        mealOrDessertNote:
          '预订一泊二食方案，含今晚晚餐和翌日早餐。入住时确认用餐场次、过敏食材以及翌日最早早餐时间。',
        customNote:
          '全程私汤 #5。预订支持一位成人入住的温泉露天風呂付客室，核对客室浴池的温泉供水、餐食、服务费、住宿税及入汤税。整间含私汤与两餐按56000日元计。',
      },
    ],
    transports: [
      {
        from: 'JR函馆酒店',
        to: '函馆站',
        mode: 'walk',
        lineName: '函馆站直连步行通道',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note:
          '05:30前后完成退房，提前进站，携带已领取的北斗号指定席车票与早餐。',
      },
      {
        from: '函馆站',
        to: '洞爷站',
        mode: 'limited-express',
        lineName: 'JR北海道 特急北斗 札幌方向',
        durationMin: 115,
        costJpy: 6690,
        passCovered: true,
        reservationRequired: true,
        note:
          '优先选择06:00前后出发、08:00前后抵达洞爷站的早班北斗号。按成人单程普通车指定席计，预约车辆在洞爷站出口接车。',
      },
      {
        from: '洞爷站',
        to: '洞爷湖温泉湖畔',
        mode: 'taxi',
        lineName: '洞爷站预约观光包车，洞爷湖温泉方向',
        durationMin: 20,
        costJpy: 3500,
        passCovered: false,
        reservationRequired: true,
        note:
          '08:05前后接车，整车首段3500日元。沿国道前往温泉街湖岸，行李随车保管，约定09:10在湖畔停车区再次会合。',
      },
      {
        from: '洞爷湖温泉湖畔',
        to: '登别地狱谷停车区',
        mode: 'taxi',
        lineName: '道南预约观光包车，经道央自动车道至登别温泉',
        durationMin: 65,
        costJpy: 20000,
        passCovered: false,
        reservationRequired: true,
        note:
          '09:10出发，目标10:15抵达地狱谷停车区。整车本段20000日元，包含湖畔等候、道路通行及停车费用。',
      },
      {
        from: '登别地狱谷停车区',
        to: '樽前山七合目登山口',
        mode: 'taxi',
        lineName: '道南预约观光包车，经苫小牧方向及樽前山进山道路',
        durationMin: 115,
        costJpy: 35000,
        passCovered: false,
        reservationRequired: true,
        note:
          '11:10出发，目标13:05到达登山口。整车本段35000日元，计入登别及山上等候和途中午餐休息。预订时确认司机熟悉进山道路及车辆通行限制。',
      },
      {
        from: '樽前山七合目登山口',
        to: '支笏湖鹤雅水之谣',
        mode: 'taxi',
        lineName: '预约观光包车 樽前山至支笏湖温泉',
        durationMin: 45,
        costJpy: 9000,
        passCovered: false,
        reservationRequired: true,
        note:
          '14:30离开登山口，目标15:15抵达旅馆。本段整车9000日元，洞爷站至支笏湖四段整车费用共67500日元。结束包车后先将行李交给旅馆。',
      },
      {
        from: '支笏湖鹤雅水之谣',
        to: '支笏湖温泉湖岸',
        mode: 'walk',
        lineName: '支笏湖温泉街至湖畔步行线',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note:
          '寄放行李后轻装前往湖边，沿公开道路寻找能看见樽前山的开阔位置。',
      },
      {
        from: '支笏湖温泉湖岸',
        to: '支笏湖鹤雅水之谣',
        mode: 'walk',
        lineName: '支笏湖湖畔温泉街回程步行线',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note:
          '16:10离开湖岸，16:20办理入住，确认晚餐时段与翌日前往千岁站的预约接送。',
      },
    ],
    hotel: {
      nameZh: '支笏湖鹤雅水之谣',
      nameJa: 'しこつ湖 鶴雅リゾートスパ 水の謌',
      area: '北海道千岁市支笏湖温泉',
      isPrivateOnsen: true,
      privateBathType: 'in-room-rotenburo',
      priceRangeJpy: '52000–58000日元／整间·晚（含私汤，单人全包口径，双人同行按旅馆人头计价另计）',
      estimatedNightJpy: 56000,
      bookingTip:
        '私汤 #5按一位成人独住、整间含温泉露天风吕及一泊二食预算56000日元。优先查看官方单人入住日历，确认房型支持独住、浴池使用温泉、税费已计入总额，并核对晚餐入场时间、早晨用餐时间和取消条件。',
      poiId: 'poi-hokkaido-shikotsu-mizu-no-uta',
    },
    dayPlanB:
      '樽前山进山道路关闭、火山警戒升级或见晴台步道封闭时，取消山上徒步，从登别直接前往支笏湖，延长游客中心和湖岸停留。洞爷湖遇浓雾时缩短湖畔散步，优先保证地狱谷与旅馆晚餐时间。若道央道路大范围管制，联系司机和旅馆调整抵达时刻，避免错过已预约的私汤客室。',
    // 整间住宿含私汤及两餐56000 + 交通74190 + 另付餐饮甜品2400。
    estimatedDailyCostJpy: 132590,
  },
  {
    day: 25,
    season: 'summer',
    dateLabel: '8月11日',
    title: '薄野七号座舱，和一杯深夜芭菲',
    subtitle: '北海道大学 → 汤咖喱与大通公园 → 白色恋人公园 → 北海道神宫 → nORIA → 达摩烤肉 → 藻岩山',
    region: 'hokkaido',
    baseCity: '札幌',
    trainLivery: 'hokuto-hokkaido',
    paceSummary:
      '在支笏湖吃完旅馆早餐，乘预约车辆到千岁站，换JR进入札幌。先寄行李并逛北海道大学，午餐吃GARAKU汤咖喱。下午沿地铁东西线去白色恋人公园，回程在圆山公园下车参拜北海道神宫。傍晚回薄野乘摩天轮、吃达摩烤肉，再上藻岩山看夜景，最后留一杯深夜芭菲。',
    weatherSeasonalNote:
      '8月11日为日本山之日，巧克力工厂、餐厅、摩天轮与山顶索道都容易出现长队。大通啤酒花园按年度活动日期开放。提前查看地铁运行和藻岩山风速，备好防晒用品与夜间薄外套。',
    spots: [
      {
        poiId: 'poi-culture-hokudai-sapporo',
        timeSlot: '09:30–10:10',
        stayMinutes: 40,
        highlight:
          '从北海道大学札幌校区正门走进校园，沿榆树和中央草坪向北，看清晨的光穿过树冠，落在古河讲堂附近的草地上。走到校园主干道旁，远望白杨林方向的夏日绿意。',
        mealOrDessertNote:
          '早餐已包含在支笏湖旅馆的一泊二食方案中。校园散步期间只补水，午餐留给札幌汤咖喱。',
        customNote:
          '以正门、中央草坪、古河讲堂外观及综合博物馆周边的公开校园道路为主。遇假日闭馆时继续户外散步，不进入教学楼、实验区和封闭林地。',
      },
      {
        poiId: 'poi-r2-food-sapporo-soupcurry-garaku',
        timeSlot: '10:50–12:10',
        stayMinutes: 80,
        highlight:
          '从北海道大学一路走回札幌市中心，在GARAKU本店尝一碗带和风高汤香气的札幌汤咖喱。鸡腿、烤蔬菜和清亮汤汁各自保留口感，米饭可以一勺一勺浸入汤里。',
        mealOrDessertNote:
          '一份鸡腿蔬菜汤咖喱配普通饭量，午餐预算1900日元。首次点餐选择中低辣度，给晚上的炭火羊肉和芭菲留出胃口。',
        customNote:
          '时段包含开店前取号与候位。抵达后先确认当天取号规则，预计超过12:10仍无法入座时，改选附近正常营业的汤咖喱店，保留下午东西线行程。',
      },
      {
        poiId: 'poi-hokkaido-sapporo-odori',
        timeSlot: '12:20–12:40',
        stayMinutes: 20,
        highlight:
          '沿大通公园的花坛和喷泉散步，稍稍离开午间拥挤的商业街。遇上札幌夏祭与大通啤酒花园，可以在露天长桌附近看看夏日市集，再去地铁站。',
        mealOrDessertNote:
          '补充一瓶饮用水，预算200日元。把下午的甜点留给巧克力公园与圆山。',
        customNote:
          '核对当年札幌夏祭的营业日期和会场范围。活动结束后仍可沿公开绿地散步，12:40前往地铁东西线。',
      },
      {
        poiId: 'poi-r2-sapporo-shiroi-koibito',
        timeSlot: '13:15–14:10',
        stayMinutes: 55,
        highlight:
          '从宫之泽站走进白色恋人公园，沿红砖建筑和夏季庭园来到巧克力工厂。隔着玻璃看薄饼烘烤、夹入白巧克力和包装的流水线，最后回到庭院听整点钟声。',
        mealOrDessertNote:
          '一份白巧克力风味软冰淇淋预算500日元。工厂收费参观区成人门票预算800日元。',
        customNote:
          '先进入已预约的工厂参观区，再看庭园和钟楼。用55分钟完成生产线参观与甜点，若生产线暂停运转，重点看巧克力展陈与公开庭园。',
      },
      {
        poiId: 'poi-r2-sapporo-hokkaido-jingu',
        timeSlot: '14:50–15:25',
        stayMinutes: 35,
        highlight:
          '从圆山公园穿过高大的树木，走到北海道神宫的鸟居与参道。城市里的车声逐渐远去，碎石在脚下轻轻作响。参拜结束后沿林荫路返回公园。',
        mealOrDessertNote:
          '在神宫附近的六花亭休息处尝一枚现烤判官样，预算200日元。荞麦糯米外皮带着烘烤香气，趁热吃最合适。',
        customNote:
          '神宫公开参道与参拜区域免票。遵守境内摄影标识，遇休息处提前售罄时直接返回圆山公园站。',
      },
      {
        poiId: 'poi-hokkaido-sapporo-noria',
        timeSlot: '16:10–16:40',
        stayMinutes: 30,
        highlight:
          '走上NORBESA屋顶，抬头找红色摩天轮缓慢转过来的七号座舱。随着座舱升高，薄野的招牌退到脚下，西侧的山线从楼顶之间露出来。《铃兰》的札幌章节就在这一圈里。',
        mealOrDessertNote:
          '乘坐前收好饮料与食物。摩天轮成人乘坐票预算1000日元。',
        customNote:
          '七号座舱按现场安全调度分配。若可以指定，优先选择七号座舱。无法指定时先记录七号经过的画面，再按工作人员安排乘坐。高处摄影时固定好手机。',
      },
      {
        poiId: 'poi-r2-food-sapporo-daruma',
        timeSlot: '16:50–18:00',
        stayMinutes: 70,
        highlight:
          '从摩天轮走到薄野的成吉思汗达摩烤肉店，在吧台前看炭火烧热凸起的铁锅。把羊肉放在锅顶，洋葱和蔬菜铺在下方，等肉汁沿着纹路流下来，再配一口白饭。',
        mealOrDessertNote:
          '独自用餐点羊肉、蔬菜、白饭和无酒精饮品，晚餐预算3300日元。按食量加点，保留晚间芭菲的空间。',
        customNote:
          '优先选择4.4店或本店的首轮营业时段，按实际开门时间提前排队。确认附近分店排队情况，18:00左右结束用餐，随即前往藻岩山。',
      },
      {
        poiId: 'poi-hokkaido-sapporo-moiwa',
        timeSlot: '19:15–20:05',
        stayMinutes: 50,
        highlight:
          '乘索道和山顶迷你缆车来到海拔约531米的藻岩山。傍晚余光从西侧山脊退去，札幌棋盘状街道逐行点亮，城市的灯光一直铺到石狩平原远处。',
        mealOrDessertNote:
          '山顶以观景和休息为主，随身饮水。下山后回薄野吃季节水果芭菲。',
        customNote:
          '札幌入选日本新三大夜景都市，藻岩山是代表观景地。先确认索道末班、下山等候时间和市电运行情况。遇强风时进入室内展望空间。',
      },
      {
        poiId: 'poi-hokkaido-sapporo-parfaiteria-pal',
        timeSlot: '21:35–22:20',
        stayMinutes: 45,
        highlight:
          '回到薄野的夜色里，在Parfaiteria PaL点一杯收尾芭菲。先吃最上层的新鲜水果，再让勺子穿过冰淇淋、奶油、果冻与底部的酥粒，把札幌的夏夜慢慢吃完。',
        mealOrDessertNote:
          '深夜芭菲预算2200日元，按当季菜单选择哈密瓜、桃子或莓果。全天另付汤咖喱、饮水、冰淇淋、判官样、达摩烤肉和芭菲合计8300日元。',
        customNote:
          '到店确认取号方式、最后点单时间和甜点是否含酒。22:20前后结束用餐，回酒店完成翌日宅急便运单准备。',
      },
    ],
    transports: [
      {
        from: '支笏湖鹤雅水之谣',
        to: '千岁站',
        mode: 'taxi',
        lineName: '支笏湖温泉至JR千岁站预约出租车',
        durationMin: 40,
        costJpy: 10000,
        passCovered: false,
        reservationRequired: true,
        note:
          '预订07:35接车，在旅馆吃完早场早餐后出发。整车预算10000日元，目标08:15抵达千岁站，留出上午校园散步时间。',
      },
      {
        from: '千岁站',
        to: '札幌站',
        mode: 'local-rail',
        lineName: 'JR千岁线 快速エアポート',
        durationMin: 32,
        costJpy: 1050,
        passCovered: true,
        note:
          '乘08:30前后停靠千岁的札幌方向列车，按一位成人普通车厢单程票计。大件行李放在车内指定位置。',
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
          '先把行李交给连住酒店，领取宅急便运单，确认翌日清晨是否可以在前台交件。',
      },
      {
        from: 'JR札幌酒店',
        to: '北海道大学札幌校区正门',
        mode: 'walk',
        lineName: '札幌站西侧至北大正门步行线',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note:
          '沿车站北侧公共道路进入校园，优先走中央草坪与古河讲堂附近的树荫路。',
      },
      {
        from: '北海道大学札幌校区',
        to: 'GARAKU札幌本店',
        mode: 'walk',
        lineName: '札幌站前地下步行空间与大通街区',
        durationMin: 35,
        costJpy: 0,
        passCovered: false,
        note:
          '10:10离开校园，经札幌站和地下步行空间向南，按餐厅当天公布的入口前往取号。',
      },
      {
        from: 'GARAKU札幌本店',
        to: '大通公园',
        mode: 'walk',
        lineName: '南二条通至大通公园步行线',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note:
          '午餐后向北折回大通，选择有花坛和喷泉的公开园段。',
      },
      {
        from: '大通公园',
        to: '地铁大通站',
        mode: 'walk',
        lineName: '大通公园地下出入口',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note:
          '进入札幌市营地铁东西线，前往宫之泽方向站台。',
      },
      {
        from: '地铁大通站',
        to: '宫之泽站',
        mode: 'local-rail',
        lineName: '札幌市营地铁东西线 宮の沢方向',
        durationMin: 17,
        costJpy: 290,
        passCovered: false,
        note:
          '按成人单程票计，在终点宫之泽站下车，沿白色恋人公园方向的出口离站。',
      },
      {
        from: '宫之泽站',
        to: '白色恋人公园',
        mode: 'walk',
        lineName: '宫之泽站至巧克力工厂步行线',
        durationMin: 8,
        costJpy: 0,
        passCovered: false,
        note:
          '沿公开人行道走向红砖建筑，提前准备工厂参观凭证。',
      },
      {
        from: '白色恋人公园',
        to: '宫之泽站',
        mode: 'walk',
        lineName: '巧克力工厂至宫之泽站回程步行线',
        durationMin: 8,
        costJpy: 0,
        passCovered: false,
        note:
          '14:10离园，沿南侧公共道路返回东西线车站。',
      },
      {
        from: '宫之泽站',
        to: '圆山公园站',
        mode: 'local-rail',
        lineName: '札幌市营地铁东西线 新さっぽろ方向',
        durationMin: 11,
        costJpy: 250,
        passCovered: false,
        note:
          '按成人单程票计，经琴似、西28丁目前往圆山公园站。',
      },
      {
        from: '圆山公园站',
        to: '北海道神宫',
        mode: 'walk',
        lineName: '圆山公园林荫路与神宫参道',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note:
          '沿圆山公园开放通道进入神宫参道，避开封闭林地与自行车通行区域。',
      },
      {
        from: '北海道神宫',
        to: '圆山公园站',
        mode: 'walk',
        lineName: '神宫参道与圆山公园回程步行线',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note:
          '15:25从神宫出发，经圆山公园返回地铁站。',
      },
      {
        from: '圆山公园站',
        to: '地铁大通站',
        mode: 'local-rail',
        lineName: '札幌市营地铁东西线 新さっぽろ方向',
        durationMin: 6,
        costJpy: 210,
        passCovered: false,
        note:
          '按成人单程票计，在大通站下车，经地下街向狸小路与薄野方向步行。',
      },
      {
        from: '地铁大通站',
        to: 'NORBESA屋顶摩天轮',
        mode: 'walk',
        lineName: '狸小路与南三条西街区',
        durationMin: 12,
        costJpy: 0,
        passCovered: false,
        note:
          '沿地下街和狸小路方向走到NORBESA，进入楼内后按观览车标识乘电梯上屋顶。',
      },
      {
        from: 'NORBESA屋顶摩天轮',
        to: '成吉思汗达摩4.4店',
        mode: 'walk',
        lineName: '南三条西至南四条西薄野街区',
        durationMin: 7,
        costJpy: 0,
        passCovered: false,
        note:
          '16:40离开摩天轮，经薄野街区步行到店，按首轮营业与排队情况选择座位。',
      },
      {
        from: '成吉思汗达摩4.4店',
        to: '藻岩山索道山麓站',
        mode: 'taxi',
        lineName: '薄野至藻岩山山麓预约出租车',
        durationMin: 20,
        costJpy: 2400,
        passCovered: false,
        reservationRequired: true,
        note:
          '18:00前后出发，整车预算2400日元。直接抵达山麓站，给山之日索道排队留出约35分钟。',
      },
      {
        from: '藻岩山索道山麓站',
        to: '藻岩山山顶展望台',
        mode: 'ropeway',
        lineName: '札幌もいわ山ロープウェイ与もーりすカー上行',
        durationMin: 20,
        costJpy: 1200,
        passCovered: false,
        note:
          '按成人上行单程联票计，在中腹站换乘山顶迷你缆车。乘车前核对当日末班下山时间。',
      },
      {
        from: '藻岩山山顶展望台',
        to: '藻岩山索道山麓站',
        mode: 'ropeway',
        lineName: 'もーりすカー与藻岩山索道下行',
        durationMin: 20,
        costJpy: 1200,
        passCovered: false,
        note:
          '按成人下行单程联票计。20:05开始下山，经中腹站换乘索道，途中确认返回薄野的市电班次。',
      },
      {
        from: '藻岩山索道山麓站',
        to: 'ロープウェイ入口电停',
        mode: 'walk',
        lineName: '藻岩山山麓至市电站步行线',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note:
          '沿有照明的开放道路下坡，注意住宅区路口与市电轨道。',
      },
      {
        from: 'ロープウェイ入口电停',
        to: '薄野市电站',
        mode: 'tram',
        lineName: '札幌市电 经山鼻地区返回薄野',
        durationMin: 25,
        costJpy: 230,
        passCovered: false,
        note:
          '按成人单程票计，选择经山鼻地区到薄野的方向。下车后从街面回望亮灯的红色摩天轮。',
      },
      {
        from: '薄野市电站',
        to: 'Parfaiteria PaL',
        mode: 'walk',
        lineName: '南四条与薄野夜间步行线',
        durationMin: 8,
        costJpy: 0,
        passCovered: false,
        note:
          '沿公开街道前往芭菲店，进店前确认取号方式和最后点单时间。',
      },
      {
        from: 'Parfaiteria PaL',
        to: 'JR札幌酒店',
        mode: 'walk',
        lineName: '札幌站前通夜间步行线',
        durationMin: 28,
        costJpy: 0,
        passCovered: false,
        note:
          '沿车站方向的主街返回酒店。地下通道关闭后使用地面人行道，回房完成黑猫宅急便运单与离岛随身包整理。',
      },
    ],
    hotel: {
      nameZh: 'JR札幌酒店',
      nameJa: 'JRイン札幌',
      area: '札幌站西侧步行圈',
      isPrivateOnsen: false,
      priceRangeJpy: '15000–28000日元／整间·晚（单人全包口径，双人同行可平摊房费）',
      estimatedNightJpy: 22000,
      bookingTip:
        '连续预订8月11日及12日两晚，按一位成人独住的整间含税预算22000日元计。今晚完成宅急便运单、东京酒店收件信息与次日清晨交件安排。',
    },
    dayPlanB:
      '清晨接车晚点时缩短北大校园散步，保留汤咖喱与东西线沿线两站。白色恋人公园工厂预约已满时参观公开庭园和商店。神宫遇参拜高峰时走主参道往返。摩天轮因雷雨停运时在薄野室内休息，达摩本店排队过长时查询附近分店。藻岩山能见度不足或索道停运时，提前回薄野吃芭菲，并在返程途中再次查看摩天轮运行情况。',
    // 整间住宿22000 + 交通16830 + 餐饮甜品8300 + 工厂门票800 + 摩天轮票1000。
    estimatedDailyCostJpy: 48930,
  },
];
