import type { DayPlan } from '../../types/travel';

// 2027 年夏季单人巡礼。公共交通按一位成人逐段计费，往返票只在去程计入，出租车按整车计费。
// 住宿按一人独享整间客房的含税预算计算，宅急便按单件计费，已含在住宿中的餐食不重复计入。
// 票价采用给定区间的成人基准，新增区间按普通单程票估算。游览窗口与购票时的实际班次分开安排。
// passCovered 按全国版普通车厢 JAPAN RAIL PASS 的适用范围标记，日预算按未使用通票计算。

export const SUMMER_DAYS_11_15: DayPlan[] = [
  {
    day: 11,
    season: 'summer',
    dateLabel: '7月28日',
    title: '友之岛的红砖炮台、大阪海游馆与两座摩天轮',
    subtitle: '从《夏日重现》的纪淡海峡回到道顿堀，吃一份わなか章鱼烧，再去看鲸鲨与大阪夜景',
    region: 'kansai',
    baseCity: '大阪',
    trainLivery: 'keihan-uji',
    paceSummary:
      '清晨从南海难波出发，上午乘船去友之岛，沿第三炮台遗迹走到灯塔。午后返航，回难波吃章鱼烧，经过道顿堀前往大阪港。傍晚在海游馆留足90分钟，再乘天保山和梅田HEP FIVE两座摩天轮。大箱清晨交酒店寄存，晚上回馆办理入住。',
    weatherSeasonalNote:
      '7月28日是周三，出发前要确认友之岛汽船暑期特别运行安排。纪淡海峡风浪会影响靠岸，岛上林道潮湿，带防滑鞋、驱蚊用品、小手电和至少1.5升饮水。大阪湾出现雷暴或强风时，优先保留海游馆的室内参观。',
    spots: [
      {
        poiId: 'poi-kansai-wakayama-kada',
        timeSlot: '08:00–08:50',
        stayMinutes: 50,
        highlight:
          '从加太站穿过渔村走到港口，看看防波堤内的渔船与远处的纪淡海峡。在友之岛汽船窗口买好往返票，确认返航顺序，再沿港边感受《夏日重现》开篇的海岛气息。',
        mealOrDessertNote:
          '在难波买好早餐、午餐饭团、冷茶和盐味小食。港边有营业的店铺时，可以把午餐换成一份加太鲷鱼饭。',
        customNote:
          '常规航期通常周三停航，暑期另有特别运行安排。提前核对7月28日的航班公告，购票时落实13:30前后返航的安排。',
      },
      {
        poiId: 'poi-kansai-wakayama-tomogashima',
        timeSlot: '09:20–13:05',
        stayMinutes: 225,
        highlight:
          '从冲之岛野奈浦码头沿开放步道前往第三炮台遗迹，慢慢辨认红砖拱门、旧弹药库和通往海面的石阶。穿过林间光斑，再往友之岛灯塔方向走，在能望见淡路岛的草坡停下来听海风。',
        mealOrDessertNote:
          '11:30左右在开放的休息区吃自带午餐，补足水分再走灯塔段。空瓶和包装全部带回加太。',
        customNote:
          '第三炮台及周边步道留90分钟，灯塔方向留60分钟，午餐和休息留45分钟，其余时间用于回码头。13:05前回到乘船区，避开封闭遗迹、深蛇池和虎岛。',
      },
      {
        poiId: 'poi-r2-food-osaka-wanaka-takoyaki',
        timeSlot: '16:25–16:50',
        stayMinutes: 25,
        highlight:
          '从南海难波站走到千日前的章鱼烧道乐わなか本店，看师傅用竹签把面糊翻成圆球。趁外皮还带一点酥脆，在店内用餐区吃完，再沿商店街向道顿堀走。',
        mealOrDessertNote:
          '给一份章鱼烧预留800日元。优先选四味拼盘，先尝盐味，再吃酱汁、酱油和当日提供的其他口味，刚出炉时先挑开散热。',
        customNote:
          '千日前本店靠近难波花月。若队伍超过入馆时间允许的余量，可改到沿途营业的わなか道顿堀店，保留一份章鱼烧的预算。',
      },
      {
        poiId: 'poi-classic-osaka-dotonbori-glico',
        timeSlot: '17:00–17:10',
        stayMinutes: 10,
        highlight:
          '走到戎桥，从桥面一侧看道顿堀川、固力果跑者和沿岸招牌。下午的天光还在，正好看清河岸步道与密集广告牌之间的层次。',
        customNote:
          '沿桥面边缘短暂停留，避开通行人流。拍完直接沿御堂筋方向回地下铁难波站，给海游馆预约入场留足时间。',
      },
      {
        poiId: 'poi-classic-osaka-kaiyukan',
        timeSlot: '18:00–19:30',
        stayMinutes: 90,
        highlight:
          '进入大阪海游馆，从日本森林展区沿螺旋动线逐层下行。到太平洋大水槽前多停一会儿，看鲸鲨从头顶游过，再换到下层观察鱼群绕着岩礁转向。最后留一点时间给水母展区和临海出口。',
        mealOrDessertNote:
          '成人入馆按暑期浮动票价预留3,600日元。参观前补水，出馆后到相邻的天保山市场街吃晚餐。',
        customNote:
          '优先购买18:00左右的指定入馆时段，核对当天闭馆及最后入馆时间。若返航时间发生变化，先处理入馆时段调整，再决定道顿堀和摩天轮的停留长度。',
      },
      {
        poiId: 'poi-kansai-osaka-tempozan',
        timeSlot: '19:35–20:25',
        stayMinutes: 50,
        highlight:
          '从海游馆出口走到天保山市场街，吃完晚餐后乘大摩天轮升到港湾上空。往西看暮色里的海面与货轮，转向市区时寻找港区桥梁和渐渐亮起的道路。',
        mealOrDessertNote:
          '晚餐预留1,600日元，选大阪烧、荞麦面或定食。摩天轮普通座舱另预留1,000日元。',
        customNote:
          '乘坐一圈约15分钟。透明座舱排队较长时选择普通座舱，先核对市场街餐厅最后接单时间与摩天轮最后售票时间。',
      },
      {
        poiId: 'poi-kansai-osaka-hepfive',
        timeSlot: '21:20–21:55',
        stayMinutes: 35,
        highlight:
          '走进梅田HEP FIVE，乘红色摩天轮从商场楼顶升到高楼之间。等座舱转向大阪站方向，看列车、车流和写字楼的灯光交错在一起，和刚才的大阪湾夜景放在一起记住。',
        mealOrDessertNote:
          '摩天轮预留800日元。下轮后买好明早的饮用水，直接回难波休息。',
        customNote:
          '到商场前核对摩天轮恢复营业情况、设备检修及末班售票时间。当天已经早起登岛，排队过长时在大阪站周边的有顶连廊看夜景。',
      },
    ],
    transports: [
      {
        from: '南海难波站',
        to: '和歌山市站',
        mode: 'limited-express',
        lineName: '南海本线 特急サザン自由席',
        durationMin: 75,
        costJpy: 970,
        passCovered: false,
        reservationRequired: false,
        note: '以05:40前后离开难波为目标，提前与酒店约好清晨寄存大箱。乘普通自由席车厢，按成人单程基本车资计费。',
      },
      {
        from: '和歌山市站',
        to: '加太站',
        mode: 'local-rail',
        lineName: '南海加太线',
        durationMin: 25,
        costJpy: 400,
        passCovered: false,
        reservationRequired: false,
        note: '在和歌山市站预留约10分钟换乘，优先选择能赶上上午渡船的班次。遇到鲷鱼主题彩绘列车时可以顺便乘坐。',
      },
      {
        from: '加太站',
        to: '加太港友之岛汽船乘船处',
        mode: 'walk',
        lineName: '加太渔港步行路线',
        durationMin: 25,
        costJpy: 0,
        passCovered: false,
        note: '沿友ヶ島汽船方向标志穿过渔村，途中补充饮水，抵港后直接到售票窗口确认登岛安排。',
      },
      {
        from: '加太港',
        to: '友之岛野奈浦码头',
        mode: 'ferry',
        lineName: '友ヶ島汽船 加太港至友ヶ島',
        durationMin: 20,
        costJpy: 2500,
        passCovered: false,
        reservationRequired: false,
        note: '以09:00前后开航为目标，成人往返船票2,500日元在本段一次计入。个人散客按当日售票与登船顺序乘船。',
      },
      {
        from: '友之岛野奈浦码头',
        to: '加太港',
        mode: 'ferry',
        lineName: '友ヶ島汽船 返航',
        durationMin: 20,
        costJpy: 0,
        passCovered: false,
        reservationRequired: false,
        note: '优先搭乘13:30前后的返航班次，使用去程购买的往返票。船方提前安排撤离时立即回码头。',
      },
      {
        from: '加太港',
        to: '加太站',
        mode: 'walk',
        lineName: '加太港至南海加太站',
        durationMin: 25,
        costJpy: 0,
        passCovered: false,
        note: '下船后整理鞋底泥沙，沿渔村道路回站，提前查看加太线与南海本线的接续。',
      },
      {
        from: '加太站',
        to: '和歌山市站',
        mode: 'local-rail',
        lineName: '南海加太线',
        durationMin: 25,
        costJpy: 400,
        passCovered: false,
        reservationRequired: false,
        note: '乘和歌山市方向列车，车内休息补水，回程按成人单程车资计入。',
      },
      {
        from: '和歌山市站',
        to: '南海难波站',
        mode: 'limited-express',
        lineName: '南海本线 特急サザン自由席',
        durationMin: 70,
        costJpy: 970,
        passCovered: false,
        reservationRequired: false,
        note: '选择难波方向的普通自由席车厢，争取16:15前后到站。大箱留在酒店，直接从南海难波站前往千日前。',
      },
      {
        from: '南海难波站',
        to: 'わなか千日前本店',
        mode: 'walk',
        lineName: '难波站东侧、难波千日前商店街',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note: '从车站东侧沿难波花月方向前进，先看店前排队长度，再决定在本店或道顿堀沿线门店用餐。',
      },
      {
        from: 'わなか千日前本店',
        to: '道顿堀戎桥',
        mode: 'walk',
        lineName: '千日前商店街、道顿堀步行街',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note: '沿商店街向北走到道顿堀川，再往戎桥方向前进，章鱼烧在店内吃完后出发。',
      },
      {
        from: '道顿堀戎桥',
        to: '地下铁难波站',
        mode: 'walk',
        lineName: '道顿堀川南岸、御堂筋地下通道',
        durationMin: 7,
        costJpy: 0,
        passCovered: false,
        note: '沿御堂筋方向进入地下铁站，按御堂筋线北行标志前往本町方向站台。',
      },
      {
        from: '难波站',
        to: '大阪港站',
        mode: 'local-rail',
        lineName: 'Osaka Metro 御堂筋线、中央线',
        durationMin: 25,
        costJpy: 290,
        passCovered: false,
        reservationRequired: false,
        note: '在本町站换乘中央线往大阪港方向，站内换乘按一张成人单程票计费。',
      },
      {
        from: '大阪港站',
        to: '大阪海游馆',
        mode: 'walk',
        lineName: '大阪港站至天保山港湾步行道',
        durationMin: 8,
        costJpy: 0,
        passCovered: false,
        note: '沿海游馆指示前往入口，预留检票和整理随身物品的时间。',
      },
      {
        from: '大阪海游馆',
        to: '天保山大摩天轮',
        mode: 'walk',
        lineName: '天保山海滨、市场街连通步道',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note: '出馆后沿市场街方向前进，餐厅和摩天轮相邻，可以在港区一次完成晚餐与乘轮。',
      },
      {
        from: '天保山大摩天轮',
        to: '大阪港站',
        mode: 'walk',
        lineName: '天保山市场街至大阪港站',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note: '从市场街沿原路回大阪港站，进站前确认中央线往本町方向的班次。',
      },
      {
        from: '大阪港站',
        to: '梅田站',
        mode: 'local-rail',
        lineName: 'Osaka Metro 中央线、御堂筋线',
        durationMin: 30,
        costJpy: 290,
        passCovered: false,
        reservationRequired: false,
        note: '本町换乘御堂筋线北行，出站后沿阪急大阪梅田站方向前进，另留约10分钟穿过地下通道。',
      },
      {
        from: '地下铁梅田站',
        to: 'HEP FIVE',
        mode: 'walk',
        lineName: '梅田地下街、阪急百货周边通道',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note: '按照HEP FIVE的商场指引进入摩天轮所在楼层，先确认当晚排队入口。',
      },
      {
        from: 'HEP FIVE',
        to: '地下铁梅田站',
        mode: 'walk',
        lineName: '梅田商场连通通道',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note: '乘轮结束后回到御堂筋线梅田站，夜间部分商场通道关闭时沿地面人行道前进。',
      },
      {
        from: '梅田站',
        to: '难波站',
        mode: 'local-rail',
        lineName: 'Osaka Metro 御堂筋线',
        durationMin: 15,
        costJpy: 240,
        passCovered: false,
        reservationRequired: false,
        note: '乘南行列车直达难波，从酒店附近出口回馆领取大箱并入住，睡前查看次日摩耶山夜间运行公告。',
      },
    ],
    hotel: {
      nameZh: '大阪难波格拉斯丽酒店',
      nameJa: 'ホテルグレイスリー大阪なんば',
      area: '大阪市浪速区，地下铁难波站西侧',
      isPrivateOnsen: false,
      priceRangeJpy: '15,000–26,000 日元／整间·晚（单人全包，双人同行可平摊房费）',
      estimatedNightJpy: 16800,
      bookingTip:
        '预订一人入住的禁烟客房，按整间含税16,800日元估算。提前确认清晨寄存、深夜入住和翌日上午宅急便受理时间，登岛及夜游期间只带轻便背包。',
    },
    dayPlanB:
      '友之岛汽船周三停航或风浪过大时，在加太渔村与淡岛神社周边散步，吃鲷鱼午餐后提前回大阪，延长海游馆和道顿堀的停留。若只能搭11:00前后的去程船，登岛后走第三炮台短线，按船方指定班次返航。返航较晚时优先保留海游馆和章鱼烧，依次取消梅田、天保山乘轮。强风导致摩天轮暂停时，在市场街或梅田地下街用餐。',
    // 单人餐饮门票 10,000 = 早餐600 + 岛上午餐饮水1,600 + 章鱼烧800 + 晚餐1,600 + 海游馆3,600 + 天保山1,000 + HEP FIVE800。
    // 住宿16,800 + 交通6,060 + 餐饮门票10,000 = 32,860。
    estimatedDailyCostJpy: 32860,
  },
  {
    day: 12,
    season: 'summer',
    dateLabel: '7月29日',
    title: '从西宫北口的时钟到摩耶山的万家灯火',
    subtitle: '《凉宫春日的忧郁》沿线散步、神户港Mosaic大摩天轮与日本三大夜景',
    region: 'kansai',
    baseCity: '京都',
    trainLivery: 'keihan-uji',
    paceSummary:
      '上午在西宫北口与甲阳园走一段阪急沿线的日常街景，午后把最热的两小时留给神户港的商场和摩天轮。傍晚乘摩耶View Line登山，在掬星台看天色由蓝转黑，夜间下山后搭JR新快速去京都，连续入住三晚。',
    weatherSeasonalNote:
      '神户港湿热，摩耶山顶入夜后风凉，随身带一件薄外套。夏季延长运行日末班下行可能安排至20:50，乘山下缆车前先核对当天星之站公告。雷电、强风和浓雾都可能影响山上运行。',
    spots: [
      {
        poiId: 'poi-kansai-nishinomiya-park',
        timeSlot: '09:20–09:50',
        stayMinutes: 30,
        highlight:
          '从阪急西宫北口站西北侧走到北口公园，找到春日时钟和SOS团集合时熟悉的站前空间。沿广场边缘走一圈，看看巴士、行人和商业街之间的距离。',
        customNote:
          '避开自行车道和车站出入口，拍完站前全景后步行前往附近的珈琲屋Dream。',
      },
      {
        poiId: 'poi-kansai-nishinomiya-dream',
        timeSlot: '09:55–10:50',
        stayMinutes: 55,
        highlight:
          '在迁址后的珈琲屋Dream坐下来，点一杯自家烘焙咖啡，看看店内获准公开的作品陈列。留出一段不用赶车的早餐时间，感受SOS团常去喫茶店的日常气氛。',
        mealOrDessertNote:
          '早餐预留1,200日元，选冰咖啡配吐司、蛋糕或当日甜点组合。',
        customNote:
          '店铺通常每月3日、13日、23日休息。7月29日避开了这些日期，出发前再查看临时营业通知，拍摄店内陈设先征得同意。',
      },
      {
        poiId: 'poi-kansai-kobe-mosaic',
        timeSlot: '12:45–15:15',
        stayMinutes: 150,
        highlight:
          '在神户港Harborland的Mosaic临海露台看港塔、博物馆白色屋顶和停泊的船只。午餐后乘一圈大摩天轮，从海面一侧回望六甲山系，再回到有空调的商场休息。',
        mealOrDessertNote:
          '午餐预留2,200日元，选神户洋食或汉堡排套餐，饭后留800日元尝布丁或冰淇淋。摩天轮门票预留1,000日元。',
        customNote:
          '摩天轮乘坐约10分钟，余下时间用于午餐、港边散步和室内休息。设备检修时从Mosaic公共露台看港景。',
      },
      {
        poiId: 'poi-kansai-kobe-maya',
        timeSlot: '18:15–19:55',
        stayMinutes: 100,
        highlight:
          '从星之站走到掬星台，趁天色尚亮辨认神户港、人工岛和大阪湾的海岸线。日落后留在同一个方向，看阪神之间的道路灯光逐渐连成一片，再走到另一侧看山脚密密的灯火。',
        mealOrDessertNote:
          '16:00左右在三宫吃晚餐，预留1,800日元。山上饮水和小点心另留600日元，随身带上山。',
        customNote:
          '19:55离开展望台，优先搭20:10前后能接续下山的班次。现场核对星之站末班下行和虹之站换乘时间，留出排队余量。',
      },
    ],
    transports: [
      {
        from: '难波站',
        to: '梅田站',
        mode: 'local-rail',
        lineName: 'Osaka Metro 御堂筋线',
        durationMin: 12,
        costJpy: 240,
        passCovered: false,
        reservationRequired: false,
        note: '退房寄出大箱后乘北行列车到梅田，沿阪急电铁标志步行至大阪梅田站。',
      },
      {
        from: '阪急大阪梅田站',
        to: '西宫北口站',
        mode: 'local-rail',
        lineName: '阪急神户本线',
        durationMin: 20,
        costJpy: 280,
        passCovered: false,
        reservationRequired: false,
        note: '选择停靠西宫北口的特急或快速列车，出站后先走西北口，公园和Dream均可步行到达。',
      },
      {
        from: '西宫北口站',
        to: '甲阳园站',
        mode: 'local-rail',
        lineName: '阪急神户本线、甲阳线',
        durationMin: 20,
        costJpy: 200,
        passCovered: false,
        reservationRequired: false,
        note: '经夙川换乘短编组甲阳线，沿途看住宅区、绿树和缓坡，按一次成人单程车资计费。',
      },
      {
        from: '甲阳园站站前广场',
        to: '甲阳园站检票口',
        mode: 'walk',
        lineName: '甲阳园站前及住宅坡道散步',
        durationMin: 25,
        costJpy: 0,
        passCovered: false,
        note: '11:10–11:35沿公共道路走一段上坡路，回望车站和山脚街区。避开学校入口与私人住宅门前，炎热时在站前树荫休息。',
      },
      {
        from: '甲阳园站',
        to: '阪急神户三宫站',
        mode: 'local-rail',
        lineName: '阪急甲阳线、神户本线',
        durationMin: 30,
        costJpy: 300,
        passCovered: false,
        reservationRequired: false,
        note: '原线回夙川再换神户方向列车，到三宫后步行到JR三之宫站，过夜小包随身携带。',
      },
      {
        from: 'JR三之宫站',
        to: 'JR神户站',
        mode: 'local-rail',
        lineName: 'JR神户线',
        durationMin: 5,
        costJpy: 160,
        passCovered: true,
        reservationRequired: false,
        note: '从神户站经地下商业通道走向Harborland，再步行约10分钟到Mosaic海边。',
      },
      {
        from: 'JR神户站',
        to: 'JR三之宫站',
        mode: 'local-rail',
        lineName: 'JR神户线',
        durationMin: 5,
        costJpy: 160,
        passCovered: true,
        reservationRequired: false,
        note: '15:15后离开港区，回三宫休息和用餐。登山前查看山顶能见度以及两段缆车的运行状态。',
      },
      {
        from: '三宫站附近市巴士站',
        to: '摩耶ケーブル下',
        mode: 'bus',
        lineName: '神户市营巴士18系统',
        durationMin: 30,
        costJpy: 230,
        passCovered: false,
        reservationRequired: false,
        note: '以16:50–17:00出发为目标，核对站牌上的摩耶ケーブル下方向，提前到站候车。',
      },
      {
        from: '摩耶缆车站',
        to: '星之站',
        mode: 'ropeway',
        lineName: '摩耶View Line 地面缆车、空中索道',
        durationMin: 35,
        costJpy: 1800,
        passCovered: false,
        reservationRequired: false,
        note: '购买一张成人全线联程往返票，1,800日元在上山段一次计入。先搭地面缆车到虹之站，再步行换乘空中索道。',
      },
      {
        from: '星之站',
        to: '摩耶缆车站',
        mode: 'ropeway',
        lineName: '摩耶View Line 空中索道、地面缆车',
        durationMin: 35,
        costJpy: 0,
        passCovered: false,
        reservationRequired: false,
        note: '使用上山时购买的联程往返票下山，争取在当天末班之前至少一班离开星之站。',
      },
      {
        from: '摩耶缆车站',
        to: 'JR三之宫站',
        mode: 'taxi',
        lineName: '神户市区出租车',
        durationMin: 20,
        costJpy: 3000,
        passCovered: false,
        reservationRequired: false,
        note: '夜间从山下缆车站直接叫车到JR三之宫站，按整车3,000日元预留。到站后给购买饮料与寻找站台留15分钟。',
      },
      {
        from: 'JR三之宫站',
        to: '京都站',
        mode: 'local-rail',
        lineName: 'JR神户线、京都线 新快速',
        durationMin: 55,
        costJpy: 1110,
        passCovered: true,
        reservationRequired: false,
        note: '成人单程1,110日元，乘经大阪直通京都方向的新快速。若列车终到大阪，在大阪站换乘京都方向列车，目标22:30左右到酒店。',
      },
    ],
    hotel: {
      nameZh: '京都京阪格兰德酒店',
      nameJa: 'ホテル京阪 京都グランデ',
      area: '京都站八条东口，京都Avanti旁',
      isPrivateOnsen: false,
      priceRangeJpy: '15,000–26,000 日元／整间·晚（单人全包，双人同行可平摊房费）',
      estimatedNightJpy: 18000,
      bookingTip:
        '一次预订7月29日至8月1日连续三晚的一人入住禁烟客房，首晚整间含税预留18,000日元。提前登记22:30前后的到店时间，并确认酒店可以代收次日送到的宅急便。',
    },
    luggageForwarding: {
      fromCity: '大阪市',
      toHotelArea: '京都站八条东口・ホテル京阪 京都グランデ',
      carrier: 'Yamato Takkyubin',
      estimatedJpy: 2200,
      tip:
        '上午退房时寄出一件大箱，单件运费预留2,200日元，指定7月30日送达京都。运单填写与酒店预订一致的入住姓名、7月29日入住日期和联系电话。随身包保留一晚衣物、洗漱用品、药品与充电设备。',
    },
    dayPlanB:
      '摩耶View Line当天未延长运行时，根据最后下行时间提前上山。山顶浓雾、雷暴或全线停运时，下午继续留在Harborland，天黑后从Mosaic海边看港口灯光，20:00左右从神户站搭JR新快速前往京都。西宫遇大雨时取消甲阳园坡道，延长Dream早餐时间。',
    // 单人餐饮门票 7,600 = 早餐1,200 + 午餐2,200 + 甜品800 + 摩天轮1,000 + 晚餐1,800 + 饮水点心600。
    // 住宿18,000 + 交通7,480 + 宅急便2,200 + 餐饮门票7,600 = 35,280。
    estimatedDailyCostJpy: 35280,
  },
  {
    day: 13,
    season: 'summer',
    dateLabel: '7月30日',
    title: '宇治川的夏日绿意与冰爽抹茶芭菲',
    subtitle: '京阪宇治线、《利兹与青鸟》与《吹响！上低音号》，从大吉山走到久美子的长椅',
    region: 'kansai',
    baseCity: '京都',
    trainLivery: 'keihan-uji',
    paceSummary:
      '把一天完整留给宇治。早晨乘京阪宇治线进城，趁树荫还凉登大吉山，再沿东岸神社和朝雾桥走到久美子长椅。中午用茶荞麦面和抹茶芭菲消暑，下午逛平等院、表参道与宇治桥，最后去《利兹与青鸟》的林荫道路散步。',
    weatherSeasonalNote:
      '宇治盆地盛夏升温快，大吉山安排在上午。山路遇雷雨、倒木或动物出没警示时取消登山。宇治川涨水时避开低岸和中岛，午后把较长的休息时间放在茶房和凤翔馆。',
    spots: [
      {
        poiId: 'poi-kansai-uji-keihan',
        timeSlot: '08:00–08:15',
        stayMinutes: 15,
        highlight:
          '在京阪宇治线终点下车，看看站房立柱、弧形屋顶和出站后通向宇治川的道路。把列车驶离月台的声音和清晨的蝉鸣留作今天的开场。',
        mealOrDessertNote:
          '从京都出发前吃一份700日元左右的早餐，另带饮用水和一小包盐糖。',
        customNote:
          '京阪宇治站位于河川东侧，与JR宇治站分处不同街区。先往大吉山方向走，抹茶本店安排在过河之后。',
      },
      {
        poiId: 'poi-kansai-uji-daikichiyama',
        timeSlot: '08:30–09:45',
        stayMinutes: 75,
        highlight:
          '从宇治上神社附近的登山口进入佛德山林道，沿缓坡上行。到大吉山展望台后，在长椅上看宇治川、凤凰堂和远处住宅屋顶，寻找久美子与丽奈并肩望向城市的构图。',
        mealOrDessertNote:
          '上山前喝水，到展望台后吃一点盐糖，等呼吸平稳再下坡。',
        customNote:
          '上山、展望台停留和下山各留约25分钟。沿公开步道往返，高温预警生效时改走山脚的早蕨之道。',
      },
      {
        poiId: 'poi-kansai-uji-ujigami',
        timeSlot: '09:50–10:10',
        stayMinutes: 20,
        highlight:
          '从山路回到宇治上神社，在古老的木造社殿与树冠下稍作停留。看看参道上的光影，再沿早蕨之道向宇治神社方向散步。',
        customNote:
          '神事进行期间遵守现场动线，在树荫里休息后再走向河岸。',
      },
      {
        poiId: 'poi-kansai-uji-asagiri',
        timeSlot: '10:20–10:45',
        stayMinutes: 25,
        highlight:
          '从宇治神社附近走向朱红色朝雾桥，先在桥头看宇治川水流分开，再到桥中央回望满山绿叶。沿桥面慢走，回想《利兹与青鸟》和《吹响！上低音号》里的同行场景。',
        customNote:
          '从开放的中岛步道接往西岸，桥上避开自行车和其他行人。遇到泄洪或封桥时经宇治桥过河。',
      },
      {
        poiId: 'poi-kansai-uji-kumiko-bench',
        timeSlot: '11:00–11:20',
        stayMinutes: 20,
        highlight:
          '沿网代木之道找到井川用水机房前的久美子长椅。从河岸步道看长椅、树影与对岸山坡的位置，再坐下来听一会儿流水声。',
        customNote:
          '长椅有人使用时从步道远处观察。河岸施工或水位升高时，沿较高的市街道路返回平等院方向。',
      },
      {
        poiId: 'poi-kansai-uji-nakamura',
        timeSlot: '11:40–13:15',
        stayMinutes: 95,
        highlight:
          '步行到JR宇治站附近的中村藤吉本店，了解茶房候位方式，再在老茶铺里看看不同产区与焙火程度的茶叶。入座后慢慢吃完今天的抹茶午餐。',
        mealOrDessertNote:
          '茶荞麦面预留1,600日元，まるとパフェ抹茶芭菲预留2,000日元。依次尝抹茶冰淇淋、茶冻、红豆与白玉，配清茶收尾。',
        customNote:
          '到店先确认预计入座时间。若候位将占用平等院参观窗口，就在表参道吃午饭，把整份芭菲的预算留给下午的伊藤久右卫门。',
      },
      {
        poiId: 'poi-kansai-uji-byodoin',
        timeSlot: '13:30–14:55',
        stayMinutes: 85,
        highlight:
          '从平等院庭园绕阿字池看凤凰堂与夏树倒影，随后进入凤翔馆避暑，近看云中供养菩萨像与建筑细部。出馆后再走一段池边小路，比较不同方向的屋檐和水面反光。',
        mealOrDessertNote:
          '庭园与凤翔馆成人门票预留700日元，凤凰堂内部参观另留300日元。入馆前在允许饮水的休息区补水。',
        customNote:
          '先查看凤凰堂内部参观的现场场次，按余位安排庭园和博物馆的先后顺序。等待较长时优先完成庭园与凤翔馆。',
      },
      {
        poiId: 'poi-kansai-uji-omotesando',
        timeSlot: '15:00–15:25',
        stayMinutes: 25,
        highlight:
          '从平等院正门走回表参道，闻一闻茶铺门口焙茶的香味。挑一家老店，看看煎茶与焙茶的色泽，听店员介绍冷泡时的水温。',
        mealOrDessertNote:
          '午餐已经吃过芭菲时，下午选无糖冷茶，为接下来的河岸步行解暑。',
        customNote:
          '各茶铺有独立休业日，购买茶叶时优先选适合随行携带的密封包装。',
      },
      {
        poiId: 'poi-kansai-uji-bridge',
        timeSlot: '15:30–15:50',
        stayMinutes: 20,
        highlight:
          '从西岸登上宇治桥，在三之间附近回看上午走过的大吉山和朝雾桥方向。站在桥面感受河风，辨认两岸建筑与列车的位置。',
        customNote:
          '沿人行道向京阪宇治站方向过河，日晒强烈时直接走到东岸树荫下休息。',
      },
      {
        poiId: 'poi-kansai-uji-itohkyuemon',
        timeSlot: '16:00–16:45',
        stayMinutes: 45,
        highlight:
          '在伊藤久右卫门宇治本店茶房坐下来，看看当季抹茶甜点和茶器。若中午的中村藤吉茶房满席，这里就是今天的主甜品站。',
        mealOrDessertNote:
          '中午已经吃过芭菲时，点一杯约600日元的冰抹茶。中午未吃芭菲时，在这里选一份带白玉、抹茶冻或季节水果的宇治抹茶芭菲，全天按一份芭菲计费。',
        customNote:
          '先确认茶房最后接单时间。若上午已经确定中村藤吉候位过长，可以把此处的下午茶提前，再按预约车辆到达时间离店。',
      },
      {
        poiId: 'poi-kansai-uji-liz-sakura',
        timeSlot: '17:10–17:35',
        stayMinutes: 25,
        highlight:
          '到日产车体前巴士站附近的樱树道路。七月枝叶已经连成浓绿树冠，沿人行道走过站牌与路口，感受《利兹与青鸟》中希美和霙时而靠近、时而拉开距离的放学路。',
        mealOrDessertNote:
          '返回京都后在车站附近吃晚餐，预留1,900日元，可以选烤鱼定食、亲子丼或时令蔬菜料理。',
        customNote:
          '这里是正常使用的公共道路，拍摄时留在人行道内。午后雷雨持续时从京阪宇治站直接回京都。',
      },
    ],
    transports: [
      {
        from: '京都站',
        to: '东福寺站',
        mode: 'local-rail',
        lineName: 'JR奈良线',
        durationMin: 5,
        costJpy: 150,
        passCovered: true,
        reservationRequired: false,
        note: '07:00前后从酒店出发，乘停靠东福寺的JR奈良线列车，在东福寺换乘京阪电车。',
      },
      {
        from: '京阪东福寺站',
        to: '京阪宇治站',
        mode: 'local-rail',
        lineName: '京阪本线、京阪宇治线',
        durationMin: 35,
        costJpy: 350,
        passCovered: false,
        reservationRequired: false,
        note: '在中书岛站换宇治线，两段京阪线路按一次成人单程车资计费，预留站内换乘时间。',
      },
      {
        from: '京阪宇治站',
        to: '大吉山登山口',
        mode: 'walk',
        lineName: '宇治川东岸、早蕨之道',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note: '沿东岸走向宇治上神社附近的登山口，先看山路开放标志。登山往返时间已包含在景点停留内。',
      },
      {
        from: '大吉山登山口',
        to: '宇治上神社',
        mode: 'walk',
        lineName: '早蕨之道林荫步道',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note: '下山后沿公开参道进入神社，在树荫里稍作休息。',
      },
      {
        from: '宇治上神社',
        to: '朝雾桥东端',
        mode: 'walk',
        lineName: '早蕨之道、宇治神社参道',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note: '沿坡道经过宇治神社一带走到河边，顺着桥头指示进入朝雾桥。',
      },
      {
        from: '朝雾桥',
        to: '久美子长椅',
        mode: 'walk',
        lineName: '中岛开放步道、橘桥、网代木之道',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note: '从中岛走到橘桥一侧，过桥后沿西岸往上游走，寻找井川用水机房前的长椅。',
      },
      {
        from: '久美子长椅',
        to: '中村藤吉本店',
        mode: 'walk',
        lineName: '平等院外围街道、宇治桥通商店街',
        durationMin: 20,
        costJpy: 0,
        passCovered: false,
        note: '向JR宇治站方向步行，沿途选择有屋檐遮阳的一侧，到店后先登记茶房候位。',
      },
      {
        from: '中村藤吉本店',
        to: '平等院',
        mode: 'walk',
        lineName: '宇治桥通、平等院表参道',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note: '午餐后返回平等院入口，先了解凤凰堂内部参观的场次。',
      },
      {
        from: '平等院正门',
        to: '平等院表参道',
        mode: 'walk',
        lineName: '平等院门前步道',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note: '沿正门外的商店街向宇治桥方向前进，途中可以在茶铺室内避暑。',
      },
      {
        from: '平等院表参道',
        to: '宇治桥西端',
        mode: 'walk',
        lineName: '宇治桥西诘步行道',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note: '从紫式部像附近进入桥面人行道，过桥时留意自行车和迎面行人。',
      },
      {
        from: '宇治桥东端',
        to: '伊藤久右卫门宇治本店',
        mode: 'walk',
        lineName: '京阪宇治站前、莵道方向街道',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note: '经过京阪宇治站附近后沿公共道路前往宇治本店茶房，核对门店位置，避免绕到JR站前分店。',
      },
      {
        from: '伊藤久右卫门宇治本店',
        to: '日产车体前巴士站附近',
        mode: 'taxi',
        lineName: '宇治市区出租车',
        durationMin: 25,
        costJpy: 2600,
        passCovered: false,
        reservationRequired: false,
        note: '从茶房附近叫车前往日産車体前巴士站一带，在允许停车的地点下车，按整车2,600日元计费。',
      },
      {
        from: '日产车体前林荫道路',
        to: '近铁大久保站',
        mode: 'taxi',
        lineName: '宇治市区出租车',
        durationMin: 12,
        costJpy: 1200,
        passCovered: false,
        reservationRequired: false,
        note: '提前约好回程车辆，整车预留1,200日元。现场有合适的公交班次时也可直接乘车前往大久保站。',
      },
      {
        from: '近铁大久保站',
        to: '近铁京都站',
        mode: 'local-rail',
        lineName: '近铁京都线 急行',
        durationMin: 20,
        costJpy: 400,
        passCovered: false,
        reservationRequired: false,
        note: '乘停靠大久保的京都方向急行，回八条口酒店领取大阪寄来的行李，晚上在京都站内用餐。',
      },
    ],
    hotel: {
      nameZh: '京都京阪格兰德酒店',
      nameJa: 'ホテル京阪 京都グランデ',
      area: '京都站八条东口，近铁京都站与JR奈良线换乘区',
      isPrivateOnsen: false,
      priceRangeJpy: '15,000–26,000 日元／整间·晚（单人全包，双人同行可平摊房费）',
      estimatedNightJpy: 18000,
      bookingTip:
        '京都连续住宿的第二晚，保留原房间，整间含税预留18,000日元。回酒店先确认大阪寄来的大箱已经签收，整理未来两天的轻装衣物，晾干登山用具和折叠伞。',
    },
    dayPlanB:
      '大雨或山道关闭时取消大吉山，从京阪宇治站沿较高的街道到宇治上神社，再经宇治桥前往平等院。河道封闭时绕开中岛和低岸长椅。中村藤吉候位过长就把芭菲安排在伊藤久右卫门，提前确认最后接单时间。持续雷雨时取消日产车体前街道，从京阪宇治站经中书岛、东福寺回京都。',
    // 单人餐饮门票 7,800 = 早餐700 + 茶荞麦面1,600 + 芭菲2,000 + 冷茶600 + 平等院700 + 凤凰堂内部300 + 晚餐1,900。
    // 住宿18,000 + 交通4,700 + 餐饮门票7,800 = 30,500。
    estimatedDailyCostJpy: 30500,
  },
  {
    day: 14,
    season: 'summer',
    dateLabel: '7月31日',
    title: '清水寺晨光、京大时计台与鸭川纳凉床',
    subtitle: '沿南禅寺水路阁和哲学之道走进京都大学，再去《玉子市场》《四叠半神话大系》与《轻音少女》的街角',
    region: 'kansai',
    baseCity: '京都',
    trainLivery: 'keihan-uji',
    paceSummary:
      '清晨先上清水寺，沿东山向北看南禅寺水路阁、哲学之道和银阁寺。午前抵达京都大学吉田校区，从百周年时计台走到鸭川三角洲，在出町商店街吃午饭。下午穿过纠之森，乘叡山电车去修学院，傍晚回到三条大桥，坐在先斗町的纳凉床上等天黑。',
    weatherSeasonalNote:
      '7月31日是周六，清水寺与银阁寺尽量安排在上午。哲学之道有连续露天路段，随身带水和遮阳帽。鸭川跳石只在水位低、石面干燥且允许通行时体验。午后雷雨可能使纳凉床改为室内席。',
    spots: [
      {
        poiId: 'poi-classic-kyoto-kiyomizudera',
        timeSlot: '06:15–07:05',
        stayMinutes: 50,
        highlight:
          '趁清晨人流还少，从仁王门和三重塔前进入清水寺。沿本堂木廊走到清水舞台，看京都市区从东山树梢间展开，再从奥之院方向回望整座木构舞台。',
        mealOrDessertNote:
          '出门前吃一份约500日元的便携早餐。清水寺成人参拜费预留500日元，另带足上午步行用的饮水。',
        customNote:
          '按清晨开放时段安排本堂参拜。下山沿三年坂、二年坂与八坂通一带走回清水道，早晨商铺尚未普遍开门，适合安静看石板坡道和街屋。',
      },
      {
        poiId: 'poi-classic-kyoto-nanzenji-suirokaku',
        timeSlot: '08:15–08:40',
        stayMinutes: 25,
        highlight:
          '穿过南禅寺境内的林荫路，在水路阁下找一排向远处收拢的红砖拱门。换到侧面看琵琶湖疏水如何跨过寺院，再从树影里回望高大的三门。',
        customNote:
          '本段走水路阁和境内开放区域，沿地面步道观察砖拱。方丈庭园、三门登楼等收费区域留给另一次参观。',
      },
      {
        poiId: 'poi-classic-kyoto-ginkakuji',
        timeSlot: '09:25–10:05',
        stayMinutes: 40,
        highlight:
          '沿哲学之道一路向北走到银阁寺参道，入寺后看银沙滩、向月台和锦镜池边的观音殿。沿庭园缓坡走到稍高的位置，回看银阁屋顶和夏日的东山树冠。',
        mealOrDessertNote:
          '银阁寺成人参拜费预留500日元。走完庭园后在参道补水，再去银阁寺道巴士站。',
        customNote:
          '哲学之道的步行时间另计45分钟。本段留给银阁寺庭园与寺前街道，依照园内单向参观路线通行。',
      },
      {
        poiId: 'poi-classic-kyoto-university-clocktower',
        timeSlot: '10:40–11:10',
        stayMinutes: 30,
        highlight:
          '从京都大学吉田校区正门走向百周年时计台纪念馆，在大樟树广场看钟面、砖墙和树冠交叠的轮廓。绕广场走一圈，想象《四叠半神话大系》里大学生活与百万遍街区之间的距离。',
        customNote:
          '以正门、时计台外观和允许访客通行的广场为主。周末馆内开放与校园活动另有安排，沿公开路径参观，避开教学楼、研究区域和学生宿舍。',
      },
      {
        poiId: 'poi-kansai-kyoto-kamogawa-delta',
        timeSlot: '11:30–11:50',
        stayMinutes: 20,
        highlight:
          '从京大沿今出川通向西走到出町柳，在高野川与贺茂川汇合的三角洲找乌龟形跳石。从堤顶回看桥梁、河滩和对岸树木，认出《玉子市场》与《四叠半神话大系》中的鸭川。',
        customNote:
          '穿防滑鞋，双手保持自由。水位合适时只走靠岸的干燥石块，水流较急或石面湿滑时留在桥上和堤顶。',
      },
      {
        poiId: 'poi-kansai-kyoto-demachi',
        timeSlot: '12:00–13:05',
        stayMinutes: 65,
        highlight:
          '走进出町桝形商店街，沿拱形顶棚看鱼铺、菜店、豆腐店和和菓子铺。观察店招、悬挂装饰与街口的日常来往，寻找《玉子市场》兔山商店街的熟悉气息。',
        mealOrDessertNote:
          '在有冷气的食堂吃一份约1,200日元的荞麦面或亲子丼，再留300日元买一颗豆大福。热门店排队较长时选择沿街当天营业的和菓子铺。',
        customNote:
          '利用午餐时间完整休息，先让买菜的街坊通行。店铺内部和顾客近景拍摄前先征得同意。',
      },
      {
        poiId: 'poi-kansai-kyoto-tadasu',
        timeSlot: '13:20–13:50',
        stayMinutes: 30,
        highlight:
          '从南侧进入纠之森，在高大的榉树和小河旁缓慢前行。挑一段安静的林荫路听蝉声与脚下碎石声，体会《四叠半神话大系》里森林和城市紧挨在一起的感觉。',
        customNote:
          '沿公开林道走向神社，避开养护区域和围栏。雨后有断枝或临时封路时使用主参道。',
      },
      {
        poiId: 'poi-kansai-kyoto-shimogamo',
        timeSlot: '13:55–14:15',
        stayMinutes: 20,
        highlight:
          '走到下鸭神社楼门与舞殿，在参道尽头看朱红建筑和深绿树冠。御手洗川周边开放时，沿规定路线看看清水与石桥。',
        customNote:
          '御手洗祭和足浸神事按年度日期举行，普通参观时沿岸上步道通行。参拜后穿过纠之森回出町柳站。',
      },
      {
        poiId: 'poi-kansai-kyoto-shugakuin',
        timeSlot: '14:55–15:20',
        stayMinutes: 25,
        highlight:
          '乘叡山电车到修学院站，看看小站房、平交道、站前坡度和驶过街区的短编组列车。沿公共人行道走一圈，把《轻音少女》里的通学车站放回真实的京都住宅区。',
        customNote:
          '从站外拍摄列车，不在道口停留。候车时在有遮阳处补水，避免占用居民住宅和商铺出入口。',
      },
      {
        poiId: 'poi-kansai-kyoto-shirakawa',
        timeSlot: '15:40–16:10',
        stayMinutes: 30,
        highlight:
          '沿北白川疏水通选一段树荫浓密的水道慢慢走，看小桥、低矮围墙和绿叶在水面的倒影。站在桥头等一阵风吹过，寻找《轻音少女》放学路上的街角。',
        customNote:
          '水道两侧的街巷主要供居民通行。遇道路养护时沿平行道路绕回，16:10左右前往约车地点。',
      },
      {
        poiId: 'poi-kansai-kyoto-sanjo',
        timeSlot: '16:40–17:35',
        stayMinutes: 55,
        highlight:
          '回到三条大桥，先在桥边咖啡馆坐下休息，等热气散去再从桥上看鸭川两岸。沿西岸向南走一段，看看河滩上渐渐多起来的散步人群。',
        mealOrDessertNote:
          '下午茶预留500日元，选一杯冷泡茶或气泡水，给晚上的纳凉床料理留足胃口。',
        customNote:
          '17:15左右确认烹祥庵当晚户外席是否开放。河川敷湿滑或封闭时走木屋町及先斗町的街道路面。',
      },
      {
        poiId: 'poi-kansai-kyoto-kamogawa-yuka',
        timeSlot: '18:00–20:00',
        stayMinutes: 120,
        highlight:
          '在先斗町烹祥庵坐到面向鸭川的木平台上，看东山的轮廓慢慢暗下来。先看河堤上来往的散步人群，再等对岸灯光映进水里，慢慢吃完盛夏的纳凉床晚餐。',
        mealOrDessertNote:
          '一位成人的季节料理连同床席费和服务费预留7,000日元。订座时确认单人可选套餐，优先尝京野菜、凉菜和当日鱼料理。',
        customNote:
          '7月31日是周六，提前数周确认独自用餐的接待安排、户外席收费、雨天室内席及取消条件。烹祥庵通常周一休息。',
      },
    ],
    transports: [
      {
        from: '京都站乌丸口',
        to: '五条坂巴士站',
        mode: 'bus',
        lineName: '京都市营巴士206系统 东山方向',
        durationMin: 18,
        costJpy: 230,
        passCovered: false,
        reservationRequired: false,
        note: '前一晚填好宅急便运单，清晨出门时交前台寄件。从八条口穿过京都站，乘能在06:00前后到五条坂的东山方向早班车。',
      },
      {
        from: '五条坂巴士站',
        to: '清水寺仁王门',
        mode: 'walk',
        lineName: '五条坂、茶碗坂',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note: '沿茶碗坂缓慢上坡，趁清晨温度较低走到仁王门，进入开放的参拜区域。',
      },
      {
        from: '清水寺',
        to: '清水道巴士站',
        mode: 'walk',
        lineName: '清水坂、三年坂、二年坂、八坂通',
        durationMin: 25,
        costJpy: 0,
        passCovered: false,
        note: '从清水坂向北绕过三年坂与二年坂，再沿八坂通回到东大路通。石阶有露水时放慢脚步。',
      },
      {
        from: '清水道巴士站',
        to: '东山三条巴士站',
        mode: 'bus',
        lineName: '京都市营巴士202或206系统 北行',
        durationMin: 12,
        costJpy: 230,
        passCovered: false,
        reservationRequired: false,
        note: '乘经祇园、知恩院前往东山三条方向的班次，按成人市区单程均一票价计费。',
      },
      {
        from: '东山三条巴士站',
        to: '南禅寺水路阁',
        mode: 'walk',
        lineName: '三条通、蹴上、南禅寺境内步道',
        durationMin: 25,
        costJpy: 0,
        passCovered: false,
        note: '向东沿三条通走向蹴上，经开放的行人通道进入南禅寺境内，再按水路阁指示前进。',
      },
      {
        from: '南禅寺水路阁',
        to: '银阁寺参道',
        mode: 'walk',
        lineName: '永观堂外围、哲学之道、琵琶湖疏水分线',
        durationMin: 45,
        costJpy: 0,
        passCovered: false,
        note: '从南禅寺北侧沿永观堂外围前进，接上哲学之道，顺疏水一路向北走到银阁寺参道。沿途看看小桥与水面树影，在树荫处短暂休息。',
      },
      {
        from: '银阁寺',
        to: '银阁寺道巴士站',
        mode: 'walk',
        lineName: '银阁寺参道、今出川通',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note: '沿参道下行到今出川通，在往百万遍方向的站牌候车。',
      },
      {
        from: '银阁寺道巴士站',
        to: '百万遍巴士站',
        mode: 'bus',
        lineName: '京都市营巴士17或203系统 今出川通西行',
        durationMin: 8,
        costJpy: 230,
        passCovered: false,
        reservationRequired: false,
        note: '选择经百万遍的西行班次，避开正午前的连续暴晒。下车后沿东大路通向京都大学正门走。',
      },
      {
        from: '百万遍巴士站',
        to: '京都大学百周年时计台纪念馆',
        mode: 'walk',
        lineName: '东大路通、京大正门前、吉田校区公开步道',
        durationMin: 8,
        costJpy: 0,
        passCovered: false,
        note: '从百万遍路口向南走到京都大学正门，沿允许访客进入的路径前往大樟树广场。',
      },
      {
        from: '京都大学百周年时计台纪念馆',
        to: '鸭川三角洲',
        mode: 'walk',
        lineName: '京大正门、百万遍、今出川通、出町柳',
        durationMin: 20,
        costJpy: 0,
        passCovered: false,
        note: '由正门返回今出川通向西，经百万遍和出町柳站前走到河堤，先在较高处判断水位。',
      },
      {
        from: '鸭川三角洲',
        to: '出町桝形商店街',
        mode: 'walk',
        lineName: '出町桥、河原町通',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note: '经道路桥过河进入商店街，午餐和休息都安排在有遮阳顶棚的街区。',
      },
      {
        from: '出町桝形商店街',
        to: '纠之森南侧入口',
        mode: 'walk',
        lineName: '出町桥、下鸭神社参道',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note: '沿公共道路回到两河之间的林地，从南侧参道进入纠之森。',
      },
      {
        from: '纠之森',
        to: '下鸭神社楼门',
        mode: 'walk',
        lineName: '下鸭神社主参道',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note: '林道尽头接神社参拜区域，祭典期间遵照现场单向通行安排。',
      },
      {
        from: '下鸭神社',
        to: '叡山电车出町柳站',
        mode: 'walk',
        lineName: '纠之森参道、河合桥方向',
        durationMin: 20,
        costJpy: 0,
        passCovered: false,
        note: '从树荫较多的路线回出町柳，预留约10分钟购票和等车。',
      },
      {
        from: '叡山电车出町柳站',
        to: '修学院站',
        mode: 'local-rail',
        lineName: '叡山电铁叡山本线',
        durationMin: 10,
        costJpy: 250,
        passCovered: false,
        reservationRequired: false,
        note: '选择停靠修学院的列车，成人单程预留250日元。坐在窗边看短编组电车穿过住宅街。',
      },
      {
        from: '修学院站',
        to: '北白川疏水通附近',
        mode: 'taxi',
        lineName: '京都市区出租车',
        durationMin: 15,
        costJpy: 1600,
        passCovered: false,
        reservationRequired: false,
        note: '从修学院站叫车到北白川疏水通附近的合法下车点，整车预留1,600日元，把体力留给水道步行段。',
      },
      {
        from: '白川疏水通附近',
        to: '三条京阪站附近',
        mode: 'taxi',
        lineName: '京都市区出租车',
        durationMin: 20,
        costJpy: 2300,
        passCovered: false,
        reservationRequired: false,
        note: '16:10后从北白川直接回鸭川东岸，整车预留2,300日元。遇拥堵时在三条附近下车后步行过桥。',
      },
      {
        from: '三条大桥西端',
        to: '先斗町烹祥庵',
        mode: 'walk',
        lineName: '三条通、先斗町通',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note: '17:35左右沿先斗町向南走，提前约10分钟抵店报到。傍晚巷道较拥挤，靠边慢走。',
      },
      {
        from: '先斗町烹祥庵',
        to: '祇园四条站',
        mode: 'walk',
        lineName: '四条通、四条大桥',
        durationMin: 10,
        costJpy: 0,
        passCovered: false,
        note: '晚餐后从四条大桥过河，回头看先斗町一排亮起的床席灯光。',
      },
      {
        from: '祇园四条站',
        to: '东福寺站',
        mode: 'local-rail',
        lineName: '京阪本线',
        durationMin: 10,
        costJpy: 230,
        passCovered: false,
        reservationRequired: false,
        note: '乘南行且停靠东福寺的列车，在东福寺站换乘JR奈良线。',
      },
      {
        from: '东福寺站',
        to: '京都站',
        mode: 'local-rail',
        lineName: 'JR奈良线',
        durationMin: 5,
        costJpy: 150,
        passCovered: true,
        reservationRequired: false,
        note: '回京都站后往八条口酒店方向走，确认明早贵船餐厅的接待安排与岚山旅馆的晚餐时间。',
      },
    ],
    hotel: {
      nameZh: '京都京阪格兰德酒店',
      nameJa: 'ホテル京阪 京都グランデ',
      area: '京都站八条东口，京都Avanti旁',
      isPrivateOnsen: false,
      priceRangeJpy: '15,000–26,000 日元／整间·晚（单人全包，双人同行可平摊房费）',
      estimatedNightJpy: 21000,
      bookingTip:
        '京都连续住宿的第三晚，周六整间含税预留21,000日元。前一晚办好寄件资料，清晨将大箱交前台，晚上整理明天贵船、岚山及后天大垣所需的轻便背包。',
    },
    luggageForwarding: {
      fromCity: '京都市',
      toHotelArea: '岐阜站北口・コンフォートホテル岐阜',
      carrier: 'Yamato Takkyubin',
      estimatedJpy: 2500,
      tip:
        '7月31日上午寄出一件大箱，单件运费预留2,500日元，指定8月2日岐阜入住日送达。先确认酒店可代收，运单填写与预订一致的姓名。随身保留两晚换洗衣物、温泉用品、雨具和乘樽见铁道所需现金。',
    },
    dayPlanB:
      '清晨降雨时缩短三年坂和二年坂步行，乘市巴士经东山三条前往南禅寺。高温警报生效时，从南禅寺附近乘公交前往银阁寺道或百万遍，保留京大时计台与出町商店街的午餐。京都大学有活动限制入校时，从正门外看钟楼与大樟树。鸭川涨水时留在桥上和堤顶，雷雨持续时取消修学院坡道与白川疏水段。纳凉床撤席时使用提前确认的室内席。',
    // 单人餐饮门票 10,500 = 早餐500 + 清水寺500 + 银阁寺500 + 午餐1,200 + 豆大福300 + 冷茶500 + 纳凉床晚餐7,000。
    // 住宿21,000 + 交通5,220 + 宅急便2,500 + 餐饮门票10,500 = 39,220。
    estimatedDailyCostJpy: 39220,
  },
  {
    day: 15,
    season: 'summer',
    dateLabel: '8月1日',
    title: '贵船溪水上的午餐与岚山私汤 #3',
    subtitle: '乘叡山电车穿过浓绿枫林，在贵船川床纳凉，傍晚回花筏独享屋顶露天温泉',
    region: 'kansai',
    baseCity: '京都·岚山',
    trainLivery: 'keihan-uji',
    paceSummary:
      '退房后只带小背包去贵船。上午从出町柳乘叡山电车入山，在溪流旁慢走，午餐留给广文的川床料理。下午从贵船口乘预约车辆到嵯峨野，走竹林、过渡月桥，16:30左右入住花筏，把余下时间留给会席与私汤。',
    weatherSeasonalNote:
      '贵船比京都市中心凉爽，溪谷水位容易受上游降雨影响。出门前查看山区降雨、溪流水位与京都巴士运行信息。竹林雨后石面较滑，强风时避开高竹和落枝，屋顶贷切浴也需根据雷雨调整时段。',
    spots: [
      {
        poiId: 'poi-kansai-kyoto-kibune-kawadoko',
        timeSlot: '10:15–12:55',
        stayMinutes: 160,
        highlight:
          '沿贵船川走到料理旅馆广文，先确认当天川床开放和用餐安排。候餐时在溪边道路慢慢散步，再回到架在水面上的木平台，听水声穿过脚下，在树影里吃一顿京都夏日午餐。',
        mealOrDessertNote:
          '早餐预留900日元。贵船川床按一位成人的纳凉料理预留14,300日元，提前确认单人席、套餐内容及服务费。喜欢流水素面时可按现场受理规则选择一份素面午餐。',
        customNote:
          '8月1日是周日，优先预约11:30前后可接待单人的川床餐席。流水素面通常另行现场受理，取号后先看预计开餐时间，以12:55离店为目标。溪流涨水时按餐厅安排改用室内席。',
      },
      {
        poiId: 'poi-kansai-kyoto-bamboo',
        timeSlot: '15:05–15:45',
        stayMinutes: 40,
        highlight:
          '从嵯峨野一侧进入竹林小径，挑一段行人较少的道路慢慢走。阳光从高处竹叶之间落下来，风吹竹梢的声音和上午的溪水声很不一样。',
        mealOrDessertNote:
          '全天饮水、冰焙茶与少量点心共预留1,300日元。下午在嵯峨野商店街买一杯冷茶，把胃口留给旅馆会席。',
        customNote:
          '夏季以树荫和竹叶为看点。遵守单向引导与维护封闭标识，沿公开小径穿行。',
      },
      {
        poiId: 'poi-kansai-kyoto-togetsukyo',
        timeSlot: '16:00–16:25',
        stayMinutes: 25,
        highlight:
          '穿过岚山商店街到渡月桥北岸，先站在河边看峡谷方向的绿山和桥体，再沿人行道走到南岸。傍晚从南岸回望渡月桥，花筏就在桥边不远处。',
        customNote:
          '过桥时留意行人和自行车。桂川涨水时沿道路桥直接前往旅馆，避开低处河滩。',
      },
      {
        poiId: 'poi-kansai-kyoto-hanaikada',
        timeSlot: '16:30–20:45',
        stayMinutes: 255,
        highlight:
          '入住岚山温泉彩四季之宿花筏，完成本次旅行的私汤 #3。先在和室放下行李、喝茶，再按预约时段独占屋顶贷切露天风吕。等晚风从桂川方向吹来，慢慢泡一轮温泉，随后享用旅馆会席。',
        mealOrDessertNote:
          '一泊二食方案包含今晚会席和次日早餐，均计入整间住宿预算。订房时确认京料理内容、过敏原与最迟入席时间，泡汤前后各喝一杯水。',
        customNote:
          '按一人入住的含税房餐52,800日元及一次贷切浴2,200日元估算，整晚共55,000日元。提前落实晚餐前后的独占时段，并确认次晨最早早餐、结账与叫车时间。',
      },
    ],
    transports: [
      {
        from: '京都站',
        to: '东福寺站',
        mode: 'local-rail',
        lineName: 'JR奈良线',
        durationMin: 5,
        costJpy: 150,
        passCovered: true,
        reservationRequired: false,
        note: '07:45前后退房，携带一晚小背包出发，大件行李已经寄往岐阜。',
      },
      {
        from: '东福寺站',
        to: '出町柳站',
        mode: 'local-rail',
        lineName: '京阪本线、鸭东线',
        durationMin: 22,
        costJpy: 300,
        passCovered: false,
        reservationRequired: false,
        note: '乘出町柳方向列车，到终点后按叡山电车标志换乘，预留购票和购买饮水的时间。',
      },
      {
        from: '叡山电车出町柳站',
        to: '贵船口站',
        mode: 'scenic-rail',
        lineName: '叡山电铁鞍马线',
        durationMin: 30,
        costJpy: 500,
        passCovered: false,
        reservationRequired: false,
        note: '选择开往鞍马的列车，成人单程预留500日元。市原至二之濑之间留意枫叶隧道，遇到展望列车きらら时可坐面向车窗的座位。',
      },
      {
        from: '贵船口站前',
        to: '贵船巴士站',
        mode: 'bus',
        lineName: '京都巴士33系统',
        durationMin: 7,
        costJpy: 230,
        passCovered: false,
        reservationRequired: false,
        note: '出站即查看开往贵船的接续巴士，周末可能需要等下一班，给乘车和上坡步行合计留约50分钟。',
      },
      {
        from: '贵船巴士站',
        to: '料理旅馆广文',
        mode: 'walk',
        lineName: '贵船川沿岸道路',
        durationMin: 25,
        costJpy: 0,
        passCovered: false,
        note: '沿溪流向上游慢走，经过贵船神社本宫附近继续前进。山路狭窄，会车时在宽阔处靠边停下。',
      },
      {
        from: '料理旅馆广文',
        to: '贵船巴士站',
        mode: 'walk',
        lineName: '贵船川下游步行路线',
        durationMin: 25,
        costJpy: 0,
        passCovered: false,
        note: '12:55左右沿原路下坡，预留雨后道路与周末人流造成的延误。用餐前先核对返程巴士时间。',
      },
      {
        from: '贵船巴士站',
        to: '贵船口站前',
        mode: 'bus',
        lineName: '京都巴士33系统',
        durationMin: 7,
        costJpy: 230,
        passCovered: false,
        reservationRequired: false,
        note: '回程另计一张成人单程票，抵达贵船口后与预约车辆会合。',
      },
      {
        from: '贵船口站前',
        to: 'JR嵯峨岚山站附近',
        mode: 'taxi',
        lineName: '京都市区预约出租车',
        durationMin: 60,
        costJpy: 9500,
        passCovered: false,
        reservationRequired: true,
        note: '目标13:50前后会合，横穿京都北部前往嵯峨野。整车预留9,500日元，下订时确认接车地点、预约费与等候费。周末拥堵时优先保证花筏入住。',
      },
      {
        from: 'JR嵯峨岚山站附近',
        to: '嵯峨野竹林小径',
        mode: 'walk',
        lineName: '嵯峨天龙寺街区步行道',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note: '从车站周边沿公共道路向竹林入口步行，出发前在站区补水和使用洗手间。',
      },
      {
        from: '嵯峨野竹林小径',
        to: '渡月桥北岸',
        mode: 'walk',
        lineName: '长辻通、岚山商店街',
        durationMin: 15,
        costJpy: 0,
        passCovered: false,
        note: '从竹林南侧返回商店街，沿长辻通向桂川方向下行，繁忙路段靠边通行。',
      },
      {
        from: '渡月桥南岸',
        to: '岚山温泉花筏',
        mode: 'walk',
        lineName: '渡月桥南诘旅馆步道',
        durationMin: 5,
        costJpy: 0,
        passCovered: false,
        note: '从桥南侧沿旅馆指示走到前台，16:30左右办理入住，落实贷切浴时段与会席用餐地点。',
      },
    ],
    hotel: {
      nameZh: '岚山温泉彩四季之宿花筏',
      nameJa: '嵐山温泉 彩四季の宿 花筏',
      area: '京都市西京区，渡月桥南岸',
      isPrivateOnsen: true,
      privateBathType: 'reservable-kashikiri',
      priceRangeJpy: '48,000–58,000 日元／整间·晚（单人全包，含私汤及一泊二食，双人同行按旅馆人头计价另计）',
      estimatedNightJpy: 55000,
      bookingTip:
        '私汤 #3。筛选允许一位成人独住的和室一泊二食方案，房餐及税费预留52,800日元，另计一次屋顶贷切露天浴2,200日元，整晚预算55,000日元。下订时核对入汤税、京都住宿税、浴池使用时长和雨天安排，落实独占时段后再确认订房。',
      poiId: 'poi-kansai-kyoto-hanaikada',
    },
    dayPlanB:
      '广文无法接待单人川床会席时，提前到店选择流水素面，或预订贵船沿线接受单人的川床午餐。溪流涨水时改用室内席，山区巴士停运时留在出町柳吃凉面，提前去岚山。预约车辆无法接送时，从贵船口乘叡山电车回出町柳，经京阪三条、地下铁三条京阪和二条站换JR嵯峨野线。若抵达已过16:00，直接过渡月桥入住花筏，屋顶浴场遇雷雨时向前台调整独占时段。',
    // 单人餐饮门票 16,500 = 早餐900 + 贵船川床午餐14,300 + 饮水茶点1,300。晚餐与翌日早餐已含在住宿中。
    // 住宿55,000 + 交通10,910 + 餐饮门票16,500 = 82,410。
    estimatedDailyCostJpy: 82410,
  },
];
