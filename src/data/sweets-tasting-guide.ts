import type { RegionId, Season } from '../types/travel';

export const SWEETS_GUIDE_AS_OF = '2026-12-26';

export type SweetsChapter =
  | 'uji'
  | 'gifu'
  | 'sapporo'
  | 'otaru'
  | 'nagasaki'
  | 'apple-wagashi'
  | 'kanto'
  | 'dogo';

export type SweetsSeasonLabel =
  | '时令限定'
  | '往季记录'
  | '当季吃法'
  | '本店限定'
  | '季节包装'
  | '每月轮换';

export interface SweetsSignatureItem {
  nameJa: string;
  nameZh: string;
  priceJpy: number;
  unit: string;
}

export interface SweetsFlavorProfile {
  sweetness: number;
  teaOrRoast: number;
  creaminess: number;
  seasonalRarity: number;
  queueIntensity: number;
}

export interface SweetsSource {
  label: string;
  url: string;
}

export interface SweetsDossier {
  id: string;
  linkedPoiId?: string;
  chapter: SweetsChapter;
  nameZh: string;
  nameJa: string;
  city: string;
  region: RegionId;
  addressJa: string;
  pairingWork: string;
  tastingNote: string;
  signatureItems:
    | readonly [SweetsSignatureItem, SweetsSignatureItem]
    | readonly [SweetsSignatureItem, SweetsSignatureItem, SweetsSignatureItem];
  winterSpecial: string;
  summerSpecial: string;
  seasonLabels: Record<Season, SweetsSeasonLabel>;
  flavorProfile: SweetsFlavorProfile;
  queueStrategy: string;
  closedDaysWarning: string;
  orderingPhraseJa: string;
  searchKeywords: string;
  instagramKeyword: string;
  tabelogUrl: string;
  tabelogSearchUrl: string;
  xSearchUrl: string;
  instagramSearchUrl: string;
  youtubeSearchUrl: string;
  googleMapsUrl: string;
  sources: readonly SweetsSource[];
}

type SourceCitation = `[${string}](https://${string})`;

type DossierInput = Omit<
  SweetsDossier,
  | 'tabelogUrl'
  | 'tabelogSearchUrl'
  | 'xSearchUrl'
  | 'instagramSearchUrl'
  | 'youtubeSearchUrl'
  | 'googleMapsUrl'
  | 'sources'
> & {
  tabelogPath: string;
  references: readonly [SourceCitation, ...SourceCitation[]];
};

function dish(
  nameJa: string,
  nameZh: string,
  priceJpy: number,
  unit = '单份',
): SweetsSignatureItem {
  return { nameJa, nameZh, priceJpy, unit };
}

function profile(
  sweetness: number,
  teaOrRoast: number,
  creaminess: number,
  seasonalRarity: number,
  queueIntensity: number,
): SweetsFlavorProfile {
  const values = { sweetness, teaOrRoast, creaminess, seasonalRarity, queueIntensity };

  if (Object.values(values).some((value) => !Number.isInteger(value) || value < 1 || value > 100)) {
    throw new RangeError('风味评分必须为 1 至 100 的整数');
  }

  return values;
}

function sourceFromCitation(citation: SourceCitation): SweetsSource {
  const boundary = citation.indexOf('](');

  return {
    label: citation.slice(1, boundary),
    url: citation.slice(boundary + 2, -1),
  };
}

function dossier(input: DossierInput): SweetsDossier {
  const { tabelogPath, references, ...entry } = input;
  const prefecture = tabelogPath.split('/')[0];
  const instagramName = entry.instagramKeyword.slice(1);
  const instagramSearchUrl = entry.instagramKeyword.startsWith('@')
    ? `https://www.instagram.com/${encodeURIComponent(instagramName)}/`
    : `https://www.instagram.com/explore/tags/${encodeURIComponent(instagramName)}/`;

  return {
    ...entry,
    tabelogUrl: `https://tabelog.com/${tabelogPath}/`,
    tabelogSearchUrl: `https://tabelog.com/${prefecture}/rstLst/?sk=${encodeURIComponent(entry.nameJa)}`,
    xSearchUrl: `https://x.com/search?q=${encodeURIComponent(`${entry.searchKeywords} filter:images`)}&src=typed_query&f=media`,
    instagramSearchUrl,
    youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(entry.searchKeywords)}`,
    googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${entry.nameJa} ${entry.addressJa}`)}`,
    sources: references.map(sourceFromCitation),
  };
}

/**
 * 价格以日元计。单价、礼盒价、套餐价与历史菜单价分别注明。
 * 五维评分为编辑评估。作品关联包括同城巡礼搭配，不代表店铺均为作品原型。
 * 只有与旅行目录精确对应的店铺或设施才提供 linkedPoiId。
 */
export const SWEETS_TASTING_DOSSIERS: readonly SweetsDossier[] = [
  dossier({
    id: 'uji-nakamura-tokichi',
    linkedPoiId: 'poi-kansai-uji-nakamura',
    chapter: 'uji',
    nameZh: '中村藤吉本店 · 宇治本店',
    nameJa: '中村藤吉本店 宇治本店',
    city: '宇治市',
    region: 'kansai',
    addressJa: '京都府宇治市宇治壱番10',
    pairingWork: '《吹响！上低音号》／《莉兹与青鸟》',
    tastingNote:
      '竹筒里最有意思的是温度差。先舀一口表面的抹茶奶油，再把勺子伸到茶冻和白玉的位置。茶冻的凉意会把奶油压下去，最后才是绿茶的苦味。吃完沿宇治桥通走向平等院。',
    signatureItems: [
      dish('まるとパフェ［抹茶］', '竹筒丸十抹茶芭菲', 2480, '本店堂食'),
      dish('生茶ゼリイ［抹茶］', '抹茶生茶冻', 1800, '堂食'),
      dish('生茶ゼリイ［ほうじ茶］', '焙茶生茶冻', 1800, '堂食'),
    ],
    winterSpecial:
      '本店曾在情人节前后推出「コイスルまるとパフェ」，用巧克力和莓果衬出茶味，部分配料含洋酒。未遇上复售时，焙茶生茶冻也很适合搭一杯热茶。',
    summerSpecial:
      '留意「宇治きん氷」。往年有抹茶蜜、焙茶蜜和双茶蜜三种选择，五月至八月底曾有供应。想比较茶香，选双茶蜜，先分别尝过再混合。',
    seasonLabels: { winter: '往季记录', summer: '往季记录' },
    flavorProfile: profile(67, 98, 79, 88, 98),
    queueStrategy:
      '咖啡厅10:00开始营业，不接受订席。建议09:15到本店入口看发券机，近期有09:17至09:30开始发券的记录，时间会浮动。取号时可留意室内和露台的不同队列，官网能看等候组数。常规最晚受理16:00，繁忙时会提前截止。',
    closedDaysWarning:
      '通常无固定周休，常规营业至17:30，最后点单16:30。2026年12月31日最晚受理15:00，2027年1月1日休业，1月2日起恢复常规营业。',
    orderingPhraseJa: 'まるとパフェの抹茶を一つお願いします。店内でいただきます。',
    searchKeywords: '中村藤吉本店 宇治 まるとパフェ',
    instagramKeyword: '@nakamura_tokichi_official',
    tabelogPath: 'kyoto/A2607/A260701/26000722',
    references: [
      '[本店营业与候位人数](https://tokichi.jp/pages/stores)',
      '[本店芭菲实付价格](https://tabelog.com/kyoto/A2607/A260701/26000722/dtlrvwlst/B539452725/)',
      '[茶冻与芭菲参考价](https://rawjpn.com/ja/spots/nakamura-tokichi-uji)',
      '[开门前取号记录](https://tabelog.com/kyoto/A2607/A260701/26000722/dtlrvwlst/B536078502/)',
      '[冬季芭菲记录](https://tokichi.jp/blogs/life-with-cha/20240215)',
      '[夏季刨冰记录](https://tokichi.jp/blogs/life-with-cha/ujikingori)',
    ],
  }),
  dossier({
    id: 'uji-itohkyuemon',
    linkedPoiId: 'poi-kansai-uji-itohkyuemon',
    chapter: 'uji',
    nameZh: '伊藤久右卫门 · 宇治本店茶房',
    nameJa: '伊藤久右衛門 宇治本店',
    city: '宇治市',
    region: 'kansai',
    addressJa: '京都府宇治市莵道荒槇19-3',
    pairingWork: '《吹响！上低音号》／《莉兹与青鸟》',
    tastingNote:
      '若只能吃一杯，喜欢茶味就选基础款，想一次尝到抹茶卷、茶团子和蕨饼就选「特選よくばり」。抹茶粉可以分两次加，第二次留到冰淇淋融化以后。',
    signatureItems: [
      dish('伊藤久右衛門パフェ', '招牌宇治抹茶芭菲', 1090),
      dish('特選伊藤久右衛門パフェ', '特选抹茶芭菲', 1390),
      dish('特選よくばり抹茶パフェ', '特选满载抹茶芭菲', 1690),
    ],
    winterSpecial:
      '十二月中旬至二月中旬预计供应「抹茶チョコレートパフェ」，单点1,390日元。另有冬季「抹茶くず湯とわらび餅」1,190日元，热葛汤适合走完大吉山以后喝。',
    summerSpecial:
      '五月下旬至六月下旬看紫阳花芭菲，七月上旬至八月中旬换成蜜桃抹茶芭菲，两款单点均为1,390日元。七月上旬至九月中旬还可留意本店的双色金时刨冰。',
    seasonLabels: { winter: '时令限定', summer: '时令限定' },
    flavorProfile: profile(74, 95, 84, 99, 93),
    queueStrategy:
      '认准京阪宇治站与三室户站之间的本店。10:00开门，建议09:50抵达，现场办理顺序票，票面二维码和官网可查看等候组数及叫号。不接受电话订席。周末尽量在11:00前登记，取票后先逛同楼茶叶柜台。',
    closedDaysWarning:
      '通常10:00至18:00，茶房最后点单17:30，满员时提前停止受理。1月1日、2日休业，另有不定休，2027年1月3日恢复营业。',
    orderingPhraseJa:
      '特選よくばり抹茶パフェを一つお願いします。単品でお願いします。',
    searchKeywords: '伊藤久右衛門 宇治本店 抹茶パフェ',
    instagramKeyword: '@itohkyuemon',
    tabelogPath: 'kyoto/A2607/A260701/26002107',
    references: [
      '[茶房菜单、季节日历与叫号](https://www.itohkyuemon.co.jp/corporate/shop/uji/sabo/)',
      '[宇治本店营业公告](https://www.itohkyuemon.co.jp/corporate/shop/uji/)',
      '[现场发券记录](https://tabelog.com/kyoto/A2607/A260701/26002107/dtlrvwlst/B533758286/)',
    ],
  }),
  dossier({
    id: 'uji-tsujiri',
    chapter: 'uji',
    nameZh: '辻利 · 宇治本店',
    nameJa: '辻利 宇治本店',
    city: '宇治市',
    region: 'kansai',
    addressJa: '京都府宇治市宇治妙楽156',
    pairingWork: '《吹响！上低音号》宇治桥通散步',
    tastingNote:
      '这家茶房有一小片能看见庭院的露台。抹茶芭菲里的白玉、奶冻和薄脆口感各异，另附茶蜜时先尝原味，等冰淇淋化开一点再淋。草莓款的酸味更明显。',
    signatureItems: [
      dish('抹茶パフェ', '抹茶芭菲', 1650, '堂食参考'),
      dish('抹茶パフェ（いちご）', '草莓抹茶芭菲', 1650, '堂食参考'),
      dish('焼き餅抹茶ぜんざい', '烤年糕抹茶红豆汤', 1155, '按未税菜单换算'),
    ],
    winterSpecial:
      '十二月菜单可见「焼き餅抹茶ぜんざい」。趁年糕表面还有焦香时先咬一口，再把余下部分浸进抹茶红豆汤。',
    summerSpecial:
      '暑期有「ミルク宇治金時抹茶アイス付き」的到店记录，约1,386日元。炼乳、红豆和冰淇淋可分开加，九月过后刨冰可能已经撤下。',
    seasonLabels: { winter: '当季吃法', summer: '往季记录' },
    flavorProfile: profile(69, 91, 76, 78, 68),
    queueStrategy:
      '茶叶柜台10:00开，茶房11:00才开始接客。建议10:45到店，满席时按现场指引使用发券机。室内12席、露台10席，雨天别把露台座位算进等待预期。避开14:00至15:30。',
    closedDaysWarning:
      '常规全年营业，年末年初及临时维护另行安排。茶房11:00至17:30，最后点单17:00，拥挤时会提早停止受理。',
    orderingPhraseJa: '抹茶パフェを一つお願いします。いちごの方もありますか。',
    searchKeywords: '辻利 宇治本店 抹茶パフェ',
    instagramKeyword: '@tsujiri_jp',
    tabelogPath: 'kyoto/A2607/A260701/26028094',
    references: [
      '[辻利宇治本店与座席](https://www.kataoka.com/tsujiri/shop/ujihonten/)',
      '[茶房电子菜单](https://tsujiri-ujihonten.lbb-r.com/store/detail?h=&i=&m_d=&store_id=13249)',
      '[草莓芭菲价格](https://tabelog.com/kyoto/A2607/A260701/26028094/dtlrvwlst/B535581267/)',
      '[夏季刨冰价格](https://tabelog.com/kyoto/A2607/A260701/26028094/dtlrvwlst/B534262446/)',
      '[满席发券记录](https://tabelog.com/kyoto/A2607/A260701/26028094/dtlrvwlst/B538491009/)',
    ],
  }),
  dossier({
    id: 'uji-tsuen',
    chapter: 'uji',
    nameZh: '通圆茶屋 · 宇治桥东端',
    nameJa: '通圓 宇治本店',
    city: '宇治市',
    region: 'kansai',
    addressJa: '京都府宇治市宇治東内1',
    pairingWork: '《吹响！上低音号》宇治桥／京阪宇治站',
    tastingNote:
      '隔着窗看宇治川，先喝一小口玉露，再吃一颗茶团子。团子很软，甜度收得克制，重复喝第二口茶时，会更容易尝到玉露的鲜味。',
    signatureItems: [
      dish('玉露「ふじつぼ」とお菓子のセット', '藤壶玉露与茶点', 1160, '套组参考'),
      dish('抹茶サンデー', '抹茶圣代', 1160, '堂食参考'),
      dish('宇治茶とお菓子のセット', '宇治茶与茶团子', 1160, '煎茶套餐参考'),
    ],
    winterSpecial:
      '试试热「抹茶ぜんざい」，让红豆的甜味和热茶的苦味轮流出现。想吃得轻些，就选玉露配茶团子。',
    summerSpecial:
      '往年夏季有宇治金时刨冰和冷红豆汤。若当天供应冷汤，先吃浮在冰上的白玉，再把香草冰淇淋拌进汤底。',
    seasonLabels: { winter: '当季吃法', summer: '往季记录' },
    flavorProfile: profile(49, 97, 36, 60, 55),
    queueStrategy:
      '京阪宇治站出来过马路即可抵达。建议10:30开门时直接入店，或13:00前结束用餐；满席时按现场队列等待。茶点和选茶可以一起点，给后面的河岸散步留出约40分钟。',
    closedDaysWarning:
      '官网列全年营业，10:30至17:30，最后点单16:00。茶荞麦面有供应时段，下午到店优先安排茶点。',
    orderingPhraseJa:
      '玉露のふじつぼと、茶だんごのセットを一つお願いします。',
    searchKeywords: '通圓 宇治橋 茶だんご',
    instagramKeyword: '@tsuen1160',
    tabelogPath: 'kyoto/A2607/A260701/26000727',
    references: [
      '[通圆官方门店资料](https://tsuentea.com/pages/shop)',
      '[玉露与圣代价格](https://www.amakaratecho.jp/shop/1351875_15194.html)',
      '[煎茶与茶点价格](https://tabelog.com/kyoto/A2607/A260701/26000727/dtlrvwlst/B530510367/)',
      '[夏季甜点记录](https://tabelog.com/kyoto/A2607/A260701/26000727/dtlrvwlst/B472140313/)',
    ],
  }),

  dossier({
    id: 'gifu-andlady',
    linkedPoiId: 'poi-chubu-gifu-andlady',
    chapter: 'gifu',
    nameZh: 'AND LADY 洋菓子店',
    nameJa: '洋菓子店 アンドレディ',
    city: '岐阜市',
    region: 'chubu',
    addressJa: '岐阜県岐阜市常盤町20',
    pairingWork: '《小市民》春季限定草莓挞事件',
    tastingNote:
      '先去玻璃柜前看看今天剩下哪些蛋糕。萨瓦兰浸了朗姆酒，柔软的蛋糕体几乎能用叉背切开。想给下一家留点胃口，可以只买一杯布丁。这里参加过JR东海与动画的正式联动。',
    signatureItems: [
      dish('サバラン', '朗姆酒萨瓦兰', 420, '单个参考'),
      dish('アンドレ', '安德烈蛋糕', 420, '单个参考'),
      dish('おもてなしプリン', '招待布丁', 290, '单杯参考'),
    ],
    winterSpecial:
      '草莓季到店先问当天的「いちごタルト」。2025年动画联动版曾售1,500日元且须电话预约，活动已经结束。若没有草莓挞，可选带酒香的萨瓦兰。',
    summerSpecial:
      '2025年联动留下了一张很像小佐内会收藏的季节日历。蜜瓜鲜奶油蛋糕每块600日元，八月下旬售完后换成同价的阳光玫瑰葡萄蛋糕。再访时先问当季水果。',
    seasonLabels: { winter: '当季吃法', summer: '往季记录' },
    flavorProfile: profile(76, 39, 86, 94, 64),
    queueStrategy:
      '建议10:00至10:30到店看首批蛋糕。想指定口味，前一营业日致电058-264-3533询问能否留货。堂食与购买整盒甜点的安排不同，进门先说人数及是否外带。',
    closedDaysWarning:
      '通常周二休息，营业10:00至20:00，咖啡区常规至18:30。产品售完可能提前结束。萨瓦兰与安德烈均有含朗姆酒的到店记录。',
    orderingPhraseJa:
      '今日は、いちごタルトはありますか。なければ、おもてなしプリンを一つお願いします。',
    searchKeywords: '岐阜 アンドレディ 小市民',
    instagramKeyword: '@andlady1',
    tabelogPath: 'gifu/A2101/A210101/21001633',
    references: [
      '[JR东海《小市民》联动菜单](https://recommend.jr-central.co.jp/oshi-tabi/shoshimin003/)',
      '[近期蛋糕价格与配料记录](https://tabelog.com/gifu/A2101/A210101/21001633/dtlrvwlst/B538980360/)',
      '[岐阜当地店铺采访](https://sakadachibooks.com/and-lady/)',
    ],
  }),
  dossier({
    id: 'gifu-attacher',
    linkedPoiId: 'poi-chubu-gifu-attacher',
    chapter: 'gifu',
    nameZh: 'Attacher 法式西点',
    nameJa: 'パティスリー アタッシェ',
    city: '岐阜市',
    region: 'chubu',
    addressJa: '岐阜県岐阜市薮田南4-14-17',
    pairingWork: '《小市民》夏季限定热带水果芭菲事件 · 同城选店',
    tastingNote:
      '可以把这里当作一次酸甜度的比较。草莓鲜奶油蛋糕胜在轻盈，芝士塔的焦香停留得更久。若看见店家的橙香蒙布朗，留意栗子泥里那一点柑橘酸味。',
    signatureItems: [
      dish('ガトーフレーズ', '草莓鲜奶油蛋糕', 628, '单块参考'),
      dish('タルトフロマージュ', '芝士塔', 598, '单个参考'),
      dish('シューアラクレーム', '鲜奶油泡芙', 432, '单个参考'),
    ],
    winterSpecial:
      '草莓供应期可以寻找「フレジエ ピスターシュ」，大颗草莓搭开心果蛋糕体。2026年圣诞系列还有「シャンティーノエル」，整只节庆蛋糕须按当期预约安排购买。',
    summerSpecial:
      '优先看「ヴェリーヌ・テペッシュ」。白桃果肉和果冻覆在红茶奶冻上。另一款「ダナン」以荔枝香气见长，两款都随季节和生产批次轮换。',
    seasonLabels: { winter: '往季记录', summer: '每月轮换' },
    flavorProfile: profile(68, 48, 92, 91, 60),
    queueStrategy:
      '建议10:00至10:45到店，周末不要把选蛋糕安排在傍晚。普通蛋糕可在营业时间内向门店咨询预留，堂食座位不接受预约，邮件也不能订蛋糕。电话058-214-9119。',
    closedDaysWarning:
      '周二定休。工作日10:00至18:30，周末和法定假日10:00至18:00。节庆整蛋糕的预约与取货时间另行安排。',
    orderingPhraseJa:
      'ガトーフレーズとタルトフロマージュを一つずつお願いします。店内でいただけますか。',
    searchKeywords: '岐阜 アタッシェ ケーキ',
    instagramKeyword: '@attacher_official',
    tabelogPath: 'gifu/A2101/A210101/21010321',
    references: [
      '[本店营业日与地址](https://attacher.jp/access/)',
      '[草莓与开心果系列](https://attacher.jp/item/petit-gateaux/)',
      '[夏季水果西点](https://attacher.jp/item/petit-gateaux_2/)',
      '[蒙布朗系列](https://attacher.jp/item/petit-gateaux_3/)',
      '[2026圣诞菜单](https://attacher.jp/item/chiristmas/)',
      '[近期单品价格](https://tabelog.com/gifu/A2101/A210101/21010321/dtlrvwlst/)',
    ],
  }),
  dossier({
    id: 'gifu-tamaiya',
    linkedPoiId: 'poi-chubu-gifu-tamaiya',
    chapter: 'gifu',
    nameZh: '玉井屋本铺 · 长良川鲇菓子',
    nameJa: '玉井屋本舗',
    city: '岐阜市',
    region: 'chubu',
    addressJa: '岐阜県岐阜市湊町42',
    pairingWork: '《小市民》川原町与长良川一带',
    tastingNote:
      '「登り鮎」有软软的求肥内馅，「やき鮎」则是把山药揉进面糊烤出来的脆点。把两条小鱼并排放在纸上，最先闻到的是鸡蛋和烤面粉的香气。这里还做过鲇鱼反过来吞鸬鹚的「下剋上鮎」。',
    signatureItems: [
      dish('登り鮎', '登鲇求肥蛋糕', 216, '单个参考'),
      dish('下剋上鮎', '鲇鱼与鸬鹚造型烧菓子', 1026, '单枚起'),
      dish('やき鮎', '山药烤鲇菓子', 1458, '官方礼盒起价'),
    ],
    winterSpecial:
      '2026年十一月二十六日至十二月二十九日的生菓子有「小柑子」「冬ごもり」「小春日」，每个324日元。遇见下一期月替生菓子，可以请店员介绍当天的造型。',
    summerSpecial:
      '七月曾有「清流」「願い星」，八月轮到「きんぎょ」「鬼燈」「岩清水」。想吃现烤登鲇，可核对每月第三个周六的「つきいち」，盂兰盆节所在月份可能暂停。',
    seasonLabels: { winter: '每月轮换', summer: '每月轮换' },
    flavorProfile: profile(62, 64, 15, 96, 49),
    queueStrategy:
      '本店08:00开门，建议08:30至09:30买当天的生菓子。茶席一般从09:00起接客。现烤活动日先在店头确认批次和等候位置，普通外带可直接到柜台。',
    closedDaysWarning:
      '通常周三休息，营业08:00至19:00。2026年12月28日、2027年1月1日休业，12月30日至31日09:00至18:00，1月2日至3日09:00至15:00。',
    orderingPhraseJa:
      '登り鮎を二つと、今日の上生菓子を一つお願いします。おすすめはどれですか。',
    searchKeywords: '岐阜 玉井屋本舗 登り鮎',
    instagramKeyword: '@tamaiyahonpo',
    tabelogPath: 'gifu/A2101/A210101/21006143',
    references: [
      '[玉井屋本铺官网](https://www.tamaiyahonpo.com/)',
      '[登鲇与礼盒](https://tamaiya-honpo.co/products/detail/4)',
      '[烤鲇礼盒](https://tamaiya-honpo.co/products/detail/5)',
      '[下剋上鮎价格](https://tamaiya-honpo.co/products/detail/24)',
      '[单品价格](https://www.lets-gifu.com/spe/recommend/icon-1/)',
      '[月替生菓子与年末日历](https://www.lets-gifu.com/spot/790/info/)',
      '[十二月生菓子](https://www.lets-gifu.com/spot/790/info/d-46941/)',
    ],
  }),
  dossier({
    id: 'gifu-bentendo',
    chapter: 'gifu',
    nameZh: '弁天堂 · 手作栗粉饼',
    nameJa: 'ベンテンドー',
    city: '岐阜市',
    region: 'chubu',
    addressJa: '岐阜県岐阜市神田町5-12',
    pairingWork: '《小市民》秋季限定栗金团事件 · 同城选店',
    tastingNote:
      '栗粉饼表面那层细粉来自过筛后的栗肉。别急着拍太久，先尝刚买到的软饼。栗粉甜，年糕本身几乎不加甜味，一口下去能分清这两层。栗金团则更适合认真比较不同批次的栗香。',
    signatureItems: [
      dish('栗粉餅', '栗粉饼', 770, '4个装，栗季'),
      dish('栗きんとん', '手作栗金团', 1200, '4个装，栗季'),
      dish('あんみつ', '豆沙水果寒天蜜豆', 380, '单杯'),
    ],
    winterSpecial:
      '每年九月起以新栗制作，库存用完即结束。2026年首批于九月五日开售，入冬后先确认栗粉饼还有没有。已售完时可改买草莓卷或卡仕达布丁。',
    summerSpecial:
      '夏天选「あんみつ」，可以比较白蜜和黑蜜。栗粉饼有明确的秋季原料周期，七八月不要为它专程绕路；店内也有蛋糕卷、泡芙和布丁。',
    seasonLabels: { winter: '时令限定', summer: '当季吃法' },
    flavorProfile: profile(56, 52, 18, 100, 83),
    queueStrategy:
      '本店10:30开门，栗季建议10:10到附近，开门后按现场队列购买。门店资料列不接受订席，另有电话留货成功的记录，需指定数量时可打058-262-1397确认。新栗上市周末优先排在全天第一站。',
    closedDaysWarning:
      '通常10:30至18:00，不定休。栗粉饼售完可能提前关店，年末跨年时间每年单独发布。鲜制与冷冻包装的保存方式不同。',
    orderingPhraseJa:
      '栗粉餅はまだありますか。あれば、四個入りを一箱お願いします。',
    searchKeywords: '岐阜 ベンテンドー 栗粉餅',
    instagramKeyword: '@bentendo_offical',
    tabelogPath: 'gifu/A2101/A210101/21007911',
    references: [
      '[弁天堂门店资料](https://kurikomochi.com/store)',
      '[完整商品与价格](https://kurikomochi.com/commodity)',
      '[栗粉饼的供应季节](https://kurikomochi.com/kurikomochi)',
      '[2026新栗开售公告](https://kurikomochi.com/news/post-1389)',
      '[电话留货记录](https://tabelog.com/gifu/A2101/A210101/21007911/dtlrvwlst/B535616032/)',
    ],
  }),

  dossier({
    id: 'sapporo-parfaiteria-pal',
    linkedPoiId: 'poi-hokkaido-sapporo-parfaiteria-pal',
    chapter: 'sapporo',
    nameZh: 'Parfaiteria PaL · 深夜芭菲',
    nameJa: '夜パフェ専門店 パフェテリア パル',
    city: '札幌市',
    region: 'hokkaido',
    addressJa: '北海道札幌市中央区南4条西2丁目10-1 南4西2ビル6F',
    pairingWork: '《铃兰》薄野摩天轮之后的夜晚',
    tastingNote:
      '从最上面的巧克力装饰吃起，接着挖一勺开心果冰淇淋和烤杏仁脆片。玻璃杯底还藏着开心果布丁。想保留口感差异，别在开头就把十几层配料搅在一起。',
    signatureItems: [
      dish('ピスタチオとチョコレートのパフェ', '开心果巧克力芭菲', 2080, '近期菜单'),
      dish('招き猫パフェ〜黒猫は厄除けに〜', '黑色招财猫芭菲', 2580, '轮换菜单'),
      dish('バクッキー', '貘形伯爵茶可可饼干', 480, '伴手礼'),
    ],
    winterSpecial:
      '2026年圣诞菜单中，本店的作品叫「クリスマスアゲハ」。节后可留意黑色招财猫款，黑糖冰淇淋、柚子牛奶冰淇淋和草莓夹在同一杯里。',
    summerSpecial:
      '2026年七月曾推出「ふらのぼんぼん」，以富良野蜜瓜、薰衣草、红肉蜜瓜雪葩和酸奶冰淇淋组合。夏夜到店先看当周新作，轮换速度很快。',
    seasonLabels: { winter: '往季记录', summer: '往季记录' },
    flavorProfile: profile(78, 72, 93, 99, 97),
    queueStrategy:
      '18:00开店，建议17:45抵达楼下，按指引去六楼排队。普通座位不接受预约，近期有现场排队、没有离店候位系统的记录。想避开晚饭后的高峰，可18:00先吃芭菲，或工作日稍晚再来。',
    closedDaysWarning:
      '通常无固定周休。周日至周四及法定假日营业至24:00，周五、周六及节前夜至次日02:00，最后点单均提前30分钟。跨年12月31日至1月2日休业，12月27日至30日及1月3日至5日排队最晚受理23:30。部分配料含酒。',
    orderingPhraseJa:
      'ピスタチオとチョコレートのパフェを一つお願いします。お酒は入っていますか。',
    searchKeywords: 'パフェテリアパル 札幌 夜パフェ',
    instagramKeyword: '@parfaiteriapal',
    tabelogPath: 'hokkaido/A0101/A010103/1049420',
    references: [
      '[札幌本店营业与预约规定](https://yoru-parfait-gaku.com/parfait/shop-info/)',
      '[本店新作日历](https://yoru-parfait-gaku.com/category/parfait/parfaiteria-pal/)',
      '[十二月二十五日更新菜单](https://tabelog.com/hokkaido/A0101/A010103/1049420/dtlmenu/)',
      '[圣诞四店限定](https://yoru-parfait-gaku.com/news/%E3%80%90-sapporo-christmas-parfait-%E3%80%91/)',
      '[富良野蜜瓜新作](https://yoru-parfait-gaku.com/news/%E6%96%B0%E4%BD%9C%F0%9F%8D%88%E3%83%91%E3%83%95%E3%82%A7/)',
      '[现场排队方式](https://tabelog.com/hokkaido/A0101/A010103/1049420/dtlrvwlst/B523121411/)',
    ],
  }),
  dossier({
    id: 'sapporo-parfait-sato',
    chapter: 'sapporo',
    nameZh: '佐藤 · 芭菲、咖啡与酒',
    nameJa: 'パフェ、珈琲、酒、佐藤',
    city: '札幌市',
    region: 'hokkaido',
    addressJa: '北海道札幌市中央区南1条西2丁目1-2 木NINARUビル2F・3F',
    pairingWork: '《铃兰》札幌大通夜间散步',
    tastingNote:
      '盐焦糖和开心果两球最好一起舀。焦糖的苦味刚好压住坚果油脂，底下的黑加仑慕斯又把味觉拉回酸味。若想尝日式配料，梅子雪葩和毛豆蒙布朗的组合更特别。',
    signatureItems: [
      dish('塩キャラメルとピスタチオ', '盐焦糖与开心果芭菲', 1994),
      dish('豆と梅、ほうじ茶', '豆、梅与焙茶芭菲', 1994),
      dish('ショコラとアーモンド', '巧克力杏仁芭菲', 2088),
    ],
    winterSpecial:
      '冷天适合「ショコラとアーモンド」。若当日有季节板上的南瓜奶茶款，可比较南瓜泥和奶茶带来的两种甜味，过往限时款参考2,088日元。',
    summerSpecial:
      '往年盛夏有蜜桃芭菲，也有芒果与李子的组合。水果款曾在晚间售完，喜欢鲜果的人可趁下午刚开门时到店。',
    seasonLabels: { winter: '当季吃法', summer: '往季记录' },
    flavorProfile: profile(71, 82, 94, 90, 95),
    queueStrategy:
      '本店13:00起营业。直接到木NINARU大楼二、三楼的芭菲接待处，普通席不可预约。建议13:00至14:00或17:30至18:30，店方特别提示20:00以后为高峰。楼下一层的佐藤堂是甜点零售柜台。',
    closedDaysWarning:
      '通常13:00至24:00，周五、周六及节前夜常延长至次日01:00，最后点单提前30分钟。临时休业看门店公告。18:00以后点酒可能另收330日元小食费。',
    orderingPhraseJa:
      '塩キャラメルとピスタチオのパフェを一つお願いします。季節のパフェも教えてください。',
    searchKeywords: 'パフェ佐藤 札幌 塩キャラメル',
    instagramKeyword: '@honten_pf_sato_do',
    tabelogPath: 'hokkaido/A0101/A010102/1077806',
    references: [
      '[本店菜单与附加费用](https://tabelog.com/hokkaido/A0101/A010102/1077806/dtlmenu/)',
      '[札幌官方观光介绍](https://www.sapporo.travel/gourmet/shop/shop_649/)',
      '[蜜桃季到店记录](https://tabelog.com/hokkaido/A0101/A010102/1077806/dtlrvwlst/B534208749/)',
      '[南瓜奶茶限定记录](https://tabelog.com/hokkaido/A0101/A010102/1077806/dtlrvwlst/B539140348/)',
      '[楼层与品牌分布](https://satodo.jp/)',
    ],
  }),
  dossier({
    id: 'sapporo-satodo',
    chapter: 'sapporo',
    nameZh: '佐藤堂本店 · 开心果熊最中',
    nameJa: '佐藤堂 本店',
    city: '札幌市',
    region: 'hokkaido',
    addressJa: '北海道札幌市中央区南1条西2丁目1-2 木NINARUビル1F',
    pairingWork: '《铃兰》札幌大通伴手礼',
    tastingNote:
      '北海道木雕熊衔着鲑鱼的模样被做成了最中饼皮。先尝一小块开心果馅，另一口带上红豆。冷藏款多了新鲜草莓，外壳和奶油的温差比常温款更鲜明。',
    signatureItems: [
      dish('北海道熊もなか（小倉餡）', '北海道熊最中·小仓豆馅', 490, '近期单个参考'),
      dish('北海道熊もなか（コーヒー餡）', '北海道熊最中·咖啡馅', 490, '近期单个参考'),
      dish('北海道熊もなか（苺入り）', '草莓开心果鲜最中', 490, '冷藏单个参考'),
    ],
    winterSpecial:
      '优先试带草莓的冷藏熊最中，开心果奶油里还能吃到坚果颗粒。鲜果款有当日食用的要求，拍完照就趁脆吃掉。',
    summerSpecial:
      '热天可问有没有「熊もなかアイスクリーム」，售完时换成咖啡馅常温款。季节果馅会变动，大丸店出现过蔓越莓馅，购买前要确认本店当天的口味。',
    seasonLabels: { winter: '当季吃法', summer: '当季吃法' },
    flavorProfile: profile(73, 79, 72, 77, 46),
    queueStrategy:
      '一楼13:00开门，建议13:00至15:00选购。只买最中就走一楼柜台，先确定是否需要冷藏和当日食用。若还计划去楼上吃芭菲，先询问剩余数量，再决定取货顺序。',
    closedDaysWarning:
      '佐藤堂官网列13:00至24:00，无固定周休。零售柜台与楼上堂食有各自的供应和收单安排，鲜制款可能提前卖完。',
    orderingPhraseJa:
      '北海道熊もなかの小倉餡とコーヒー餡を一つずつお願いします。常温で持ち歩けますか。',
    searchKeywords: '佐藤堂 本店 札幌 熊もなか',
    instagramKeyword: '@honten_pf_sato_do',
    tabelogPath: 'hokkaido/A0101/A010102/1078111',
    references: [
      '[佐藤堂官网与一楼营业时间](https://satodo.jp/)',
      '[常温与鲜果款近期价格](https://tabelog.com/hokkaido/A0101/A010102/1078111/dtlrvwlst/B533305758/)',
      '[熊最中的造型与配料](https://moula.jp/articles/life/entry-8577.html)',
      '[大丸店季节果馅记录](https://shopblog.dmdepart.jp/sapporo/detail/?cd=131269&scd=003258)',
    ],
  }),
  dossier({
    id: 'sapporo-initial',
    chapter: 'sapporo',
    nameZh: 'INITIAL Sapporo · 狸小路夜芭菲',
    nameJa: 'イニシャル サッポロ',
    city: '札幌市',
    region: 'hokkaido',
    addressJa: '北海道札幌市中央区南3条西5-36-1 F.DRESS五番街ビル2F',
    pairingWork: '《铃兰》薄野与狸小路步行线',
    tastingNote:
      '「いちごづくし」里的草莓会以鲜果、腌渍果肉和莓果酱几种形态出现。先尝鲜果，再带上一点开心果冰淇淋，吃到下层的醋渍草莓时，整杯的酸度会突然变得鲜明。',
    signatureItems: [
      dish('いちごづくし', '满杯草莓芭菲', 2500),
      dish('チョコバナナキャラメル', '巧克力焦糖香蕉芭菲', 2500),
      dish('クリスマスパフェ', '圣诞莓果开心果芭菲', 2600, '2026圣诞菜单'),
    ],
    winterSpecial:
      '冬季草莓款会随进货更换品种，菜单有使用甘王草莓的记录。2026年圣诞杯将草莓、莓果与开心果组合，节后以当日菜单为准。',
    summerSpecial:
      '留意蜜瓜和数量限定的蜜桃芭菲。蜜瓜的甜味在杯口最明显，下面的雪葩融得很快，拍照后尽早开吃。',
    seasonLabels: { winter: '往季记录', summer: '往季记录' },
    flavorProfile: profile(75, 54, 89, 96, 88),
    queueStrategy:
      '狸小路五丁目二楼，不接受预订，依到店顺序安排。近期门店资料列周一至周六14:30起、周日14:30起，特殊假日17:00起。建议工作日17:00至18:00或普通周末15:00到店，入座后用桌面二维码点单。',
    closedDaysWarning:
      '通常周一至周六至23:30，周日至23:00，最后点单提前30分钟。2026年12月30日13:00至21:00，12月31日至2027年1月2日休业，1月3日17:00恢复。店方注明所有芭菲均含酒且无法去除。',
    orderingPhraseJa:
      'いちごづくしを一つお願いします。使っているいちごの品種を教えていただけますか。',
    searchKeywords: 'INITIAL 札幌 いちごづくし',
    instagramKeyword: '@initial_sapporo',
    tabelogPath: 'hokkaido/A0101/A010103/1051823',
    references: [
      '[分店菜单与含酒说明](https://tabelog.com/hokkaido/A0101/A010103/1051823/dtlmenu/)',
      '[近期营业日历与鲜果记录](https://tabelog.com/hokkaido/A0101/A010103/1051823/?cid=faq_business_hours)',
      '[门店季节更新](https://www.instagram.com/initial_sapporo/)',
    ],
  }),
  dossier({
    id: 'sapporo-garaku',
    linkedPoiId: 'poi-hokkaido-sapporo-garaku',
    chapter: 'sapporo',
    nameZh: 'GARAKU · 札幌本店汤咖喱',
    nameJa: 'スープカレーGARAKU 札幌本店',
    city: '札幌市',
    region: 'hokkaido',
    addressJa: '北海道札幌市中央区南3条東2丁目6-1 プレサント南3東2 B1F',
    pairingWork: '《铃兰》札幌市中心 · 夜芭菲之前',
    tastingNote:
      '第一勺只喝汤，尝一尝和风高汤与香料的交界。第二勺舀少量米饭浸进汤里，最后再配炙烤猪肉。若晚上还要吃一整杯芭菲，米饭选小份就足够。',
    signatureItems: [
      dish('とろとろ炙り角煮', '炙烤软糯猪角煮汤咖喱', 1640),
      dish('やわらかチキンレッグと野菜', '嫩鸡腿蔬菜汤咖喱', 1480),
      dish('やさい15品目大地の恵', '十五种蔬菜汤咖喱', 1390),
    ],
    winterSpecial:
      '冬天可点本店限定「カニ甲羅チーズ焼きと大漁 港の恵」，3,790日元，蟹壳里放入蟹肉、蟹膏和芝士炙烤。若准备接着吃甜点，两人各选不同汤咖喱更容易控制分量。',
    summerSpecial:
      '十五种蔬菜款里可以找到茄子、秋葵、南瓜和莲藕。建议从2至3级辣度起步，先尝汤底，想更辣再用桌上的香辛料。',
    seasonLabels: { winter: '本店限定', summer: '当季吃法' },
    flavorProfile: profile(20, 94, 21, 64, 96),
    queueStrategy:
      '请导航到南3条东2丁目的新址。午餐11:30开始，新址有11:00发放整理券的记录，建议10:40抵达。晚餐17:00开，建议16:30到入口确认当日排队方式。普通席不可预订，先看店员指引再离队。',
    closedDaysWarning:
      '不定休，汤底售完即结束。午餐11:30至15:30，最后点单15:00；晚餐17:00至21:00，最后点单20:30。旧址南2条西2丁目已迁出。',
    orderingPhraseJa:
      'とろとろ炙り角煮を一つ、辛さは二番、ライスはＳサイズでお願いします。',
    searchKeywords: 'スープカレーGARAKU 札幌本店',
    instagramKeyword: '@soupcurry_garaku',
    tabelogPath: 'hokkaido/A0101/A010102/1082918',
    references: [
      '[本店官方菜单与单价](https://www.s-garaku.com/menu.php)',
      '[最新门店地址与营业时段](https://www.s-garaku.com/shoplist.php)',
      '[辣度与饭量选法](https://s-garaku.com/news.php?id=45)',
      '[迁址后午间排队记录](https://tabelog.com/hokkaido/A0101/A010102/1082918/dtlrvwlst/B533279472/)',
    ],
  }),
  dossier({
    id: 'sapporo-suage-plus',
    chapter: 'sapporo',
    nameZh: 'Suage+ · 炭烤鸡腿与素炸蔬菜',
    nameJa: 'スープカリー スアゲ プラス',
    city: '札幌市',
    region: 'hokkaido',
    addressJa: '北海道札幌市中央区南4条西5丁目 都志松ビル2F',
    pairingWork: '《铃兰》NORBESA摩天轮南侧',
    tastingNote:
      '这碗最值得先吃的是鸡皮。炭火烤出的焦脆感一泡进汤里就会慢慢消失。串起来的蔬菜可以一块一块尝，最后把米饭浸进带着烤香的汤底。',
    signatureItems: [
      dish('パリパリ桜姫鶏と野菜カレー', '炭烤樱姬鸡与蔬菜', 1650),
      dish('道産ひまわり畑ポークの角煮カレー', '北海道向日葵猪角煮', 1750),
      dish('チキンレッグカレー（揚げ）', '素炸带骨鸡腿汤咖喱', 1650),
    ],
    winterSpecial:
      '2026年十月一日至十二月底的联名海鲜汤咖喱「プレミアム贅沢蟹盛りの海鮮スープカレー」，配北海道扇贝、蟹肉奶油可乐饼和雪蟹肉。点单前确认剩余份数。',
    summerSpecial:
      '夏天可选樱姬鸡蔬菜汤咖喱，或把鸡腿选成素炸款。趁热吃完外层酥皮，再让茄子和其他蔬菜吸饱汤汁。',
    seasonLabels: { winter: '时令限定', summer: '当季吃法' },
    flavorProfile: profile(22, 97, 25, 70, 91),
    queueStrategy:
      '工作日11:30、周末及法定假日11:00开门，建议提前15至20分钟到达。店在二楼，先在一楼楼梯附近找发券机，保留号码并按票面提示绑定LINE。15:00至16:30可以避开两轮正餐高峰。邻店Suage2可能分流客人。',
    closedDaysWarning:
      '官网列无固定周休，常规营业至21:00，最后点单20:30，拥挤时提前结束。年末年初有札幌各店专门公告。门店接受现金与PayPay，不收信用卡。',
    orderingPhraseJa:
      'パリパリ桜姫鶏と野菜カレーを一つお願いします。辛さは控えめで、ライスは少なめでお願いします。',
    searchKeywords: '札幌 Suage スープカレー',
    instagramKeyword: '@soupcurry_suage',
    tabelogPath: 'hokkaido/A0101/A010103/1006004',
    references: [
      '[Suage+官方菜单与支付方式](https://suage.mom/stores/suage-plus/)',
      '[蟹肉海鲜限定公告](https://suage.mom/news/1587/)',
      '[札幌跨年营业公告](https://suage.mom/news/1269/)',
      '[一楼发券实访记录](https://tabelog.com/hokkaido/A0101/A010103/1006004/dtlrvwlst/B536462339/)',
    ],
  }),

  dossier({
    id: 'otaru-letao',
    linkedPoiId: 'poi-hokkaido-otaru-letao',
    chapter: 'otaru',
    nameZh: 'LeTAO 本店 · 双层芝士与塔楼',
    nameJa: '小樽洋菓子舗ルタオ 本店',
    city: '小樽市',
    region: 'hokkaido',
    addressJa: '北海道小樽市堺町7-16',
    pairingWork: '《铃兰》小樽运河与堺町散步',
    tastingNote:
      '先吃北海道限定的现制双层芝士，再尝底部带饼干的威尼斯芝士塔。前者像一层细雪落在烤芝士上，后者的焦香和奶味更浓。离开前记得去最上层展望室看看童话十字路口。',
    signatureItems: [
      dish('奇跡の口どけセット', '双层芝士与威尼斯芝士塔', 1700, '含饮品'),
      dish('ショコラの誘惑セット', '巧克力双拼蛋糕', 1700, '含饮品'),
      dish('ふわほろモンブラン〜黄金のミルク〜', '金色牛奶细丝蒙布朗', 1870, '上午限量，含饮品'),
    ],
    winterSpecial:
      '先问上午限量蒙布朗还有没有。细栗泥与牛奶的香甜很适合冬天，若当期换成草莓或焙茶版本，现场菜单会列出新的口味。',
    summerSpecial:
      '留意数量限定「季節のスイーツセット」，曾列1,750日元含饮品。往季蒙布朗有柠檬、开心果等变化，常规双层芝士也可以搭一杯冷红茶。',
    seasonLabels: { winter: '本店限定', summer: '往季记录' },
    flavorProfile: profile(76, 52, 99, 85, 93),
    queueStrategy:
      '二楼咖啡厅09:00开始，建议08:50抵达。非繁忙期的普通工作日可提前电话预约10:00至16:00的座位，当日、周末和长假不接受预约。满席时去二楼发券机，票面可关联LINE。七岁以上每人至少点一份。',
    closedDaysWarning:
      '通常09:00至18:00，咖啡厅最后点单17:30。2026年12月31日至2027年1月3日营业至17:00，最后点单16:30，元旦10:00开门，其他三天09:00开门。展望室按现场开放安排进入。',
    orderingPhraseJa:
      '奇跡の口どけセットを一つお願いします。飲み物は温かい紅茶にします。',
    searchKeywords: 'ルタオ本店 小樽 奇跡の口どけセット',
    instagramKeyword: '@letao_official',
    tabelogPath: 'hokkaido/A0106/A010601/1000304',
    references: [
      '[本店展望室、菜单与电话](https://www.letao-brand.jp/shop/letao/)',
      '[咖啡厅套餐价格](https://tabelog.com/hokkaido/A0106/A010601/1000304/dtlmenu/)',
      '[预约时段与现场发券](https://tabelog.com/hokkaido/A0106/A010601/1000304/)',
      '[跨年营业公告](https://www.letao-brand.jp/news/?id=n-3037)',
    ],
  }),
  dossier({
    id: 'otaru-rokkatei',
    linkedPoiId: 'poi-hokkaido-otaru-rokkatei',
    chapter: 'otaru',
    nameZh: '六花亭小樽运河店 · 朗姆葡萄夹心',
    nameJa: '六花亭 小樽運河店',
    city: '小樽市',
    region: 'hokkaido',
    addressJa: '北海道小樽市堺町7-22',
    pairingWork: '《铃兰》小樽仓库街与堺町',
    tastingNote:
      '经典奶油夹心把朗姆葡萄干夹进白巧克力与黄油调成的馅里，饼干回软后像薄薄的蛋糕。现场吃一份限定销售门店的冰夹心，再带走一盒常规款，最能比较温度对黄油香的影响。',
    signatureItems: [
      dish('マルセイバターサンド', '朗姆葡萄奶油夹心', 870, '官方5个装'),
      dish('マルセイアイスサンド', '门店限定冰夹心', 320, '现场单份参考'),
      dish('雪こんチーズ', '可可薄饼雪芝士夹心', 300, '现场单份参考'),
    ],
    winterSpecial:
      '2026年十二月品牌月历有「十勝川西長いもシフォン（バター）」，单个620日元，销售期至十二月三十一日。各店到货不同，进门先看季节柜。',
    summerSpecial:
      '优先买冰夹心，当场吃完。另有鲜蓝莓版「マルセイバターサンド」的本店销售记录，约250日元，需冷藏并当天食用，曾由时令款转为常规供应。',
    seasonLabels: { winter: '时令限定', summer: '当季吃法' },
    flavorProfile: profile(82, 53, 98, 79, 69),
    queueStrategy:
      '建议10:00至10:30到店。先在柜台询问冰夹心和雪芝士库存，再去二楼休息区。近期有付费咖啡150日元的记录。普通礼盒可在返程时再买，冷藏和冷冻品留到最后。',
    closedDaysWarning:
      '官方常规营业10:00至18:00，跨年与设施维护依门店日历。经典朗姆葡萄夹心为多门店常规商品，含洋酒。冰夹心限部分门店售卖，不保证全天有货。',
    orderingPhraseJa:
      'マルセイアイスサンドを一つと、マルセイバターサンドの五個入りを一箱お願いします。',
    searchKeywords: '六花亭 小樽運河店 マルセイアイスサンド',
    instagramKeyword: '@rokkatei.official',
    tabelogPath: 'hokkaido/A0106/A010601/1006989',
    references: [
      '[六花亭小樽运河店营业时间](https://www.rokkatei.co.jp/shop/sapporo/)',
      '[官方商品价格](https://www.rokkatei-eshop.com/store/ProductList.aspx?PSIZE=20&SKEY=price&SORDER=1&page=2)',
      '[十二月季节商品](https://www.rokkatei.co.jp/news/product/20261201-25855/)',
      '[小樽冰夹心与雪芝士记录](https://tabelog.com/hokkaido/A0106/A010601/1006989/dtlrvwlst/)',
      '[鲜蓝莓夹心销售记录](https://tabelog.com/hokkaido/A0106/A010601/1006989/dtlrvwlst/B531496844/)',
      '[跨年门店日历](https://www.rokkatei.co.jp/news/info/20261218-10807/)',
    ],
  }),
  dossier({
    id: 'otaru-kitaichi-hall',
    linkedPoiId: 'poi-hokkaido-otaru-kitaichi',
    chapter: 'otaru',
    nameZh: '北一硝子三号馆 · 北一厅',
    nameJa: '北一ホール',
    city: '小樽市',
    region: 'hokkaido',
    addressJa: '北海道小樽市堺町7-26',
    pairingWork: '《铃兰》小樽石仓与灯火',
    tastingNote:
      '清晨进仓库时，167盏煤油灯还在陆续点亮。这里的皇家奶茶用北海道牛奶煮茶叶，入口先是茶涩，接着才有乳香。夏天的蓝靛果莓芭菲则带着明显的果酸。',
    signatureItems: [
      dish('北一特製ロイヤルミルクティ', '北一特制皇家奶茶', 780),
      dish('ハスカップとベリーのパフェ', '蓝靛果莓果芭菲', 930),
      dish('十勝小豆のクリームぜんざい', '十胜红豆冰淇淋甜汤', 830),
    ],
    winterSpecial:
      '选热皇家奶茶，配十胜红豆甜汤。若想看煤油灯逐盏亮起来，普通营业日09:00开始的点灯过程比下午的满座时段更从容。',
    summerSpecial:
      '蓝靛果和莓果芭菲很适合堺町散步后降温。若遇软冰淇淋设备暂停，可换成750日元的蓝靛果苏打。',
    seasonLabels: { winter: '当季吃法', summer: '当季吃法' },
    flavorProfile: profile(63, 86, 83, 72, 81),
    queueStrategy:
      '不接受订位。点灯通常09:00至09:30，建议08:45到入口，参观名额按先后顺序安排。饮品甜点09:30开始，先在收银台点单，把票交给右侧柜台，拿到餐品后再入座。周二至周五的非节假日下午有钢琴演奏安排。',
    closedDaysWarning:
      '常规09:00至17:30，甜点最后点单17:00。2026年12月31日至2027年1月3日17:00闭店，元旦11:00开，1月2日至3日10:00开。点灯和设备维护须看当日公告。',
    orderingPhraseJa:
      '北一特製ロイヤルミルクティをホットで一つ、ハスカップとベリーのパフェを一つお願いします。',
    searchKeywords: '小樽 北一ホール ランプ ミルクティー',
    instagramKeyword: '@kitaichiglass_otaru_official',
    tabelogPath: 'hokkaido/A0106/A010601/1000052',
    references: [
      '[北一厅点灯与钢琴安排](https://kitaichiglass.co.jp/kitaichihall/)',
      '[自助点单流程与完整菜单](https://kitaichiglass.co.jp/kitaichihall/kitaichihall_menu/)',
      '[2026至2027跨年营业表](https://kitaichiglass.co.jp/nenmatsunenshi2026_2027/)',
    ],
  }),

  dossier({
    id: 'nagasaki-fukusaya',
    linkedPoiId: 'poi-kyushu-nagasaki-fukusaya',
    chapter: 'nagasaki',
    nameZh: '福砂屋长崎本店 · 双目糖长崎蛋糕',
    nameJa: '福砂屋 長崎本店',
    city: '长崎市',
    region: 'kyushu',
    addressJa: '長崎県長崎市船大工町3-1',
    pairingWork: '《你的颜色》／《来自多彩世界的明天》',
    tastingNote:
      '撕下底纸时稍微放慢一点，尽量把粗粒双目糖留在蛋糕上。先尝湿润的蛋香，再咬到最下面的细小糖粒。五三烧的蛋黄味更浓，荷兰蛋糕则有可可与果仁的香气。',
    signatureItems: [
      dish('カステラ 0.6号', '经典双目糖长崎蛋糕', 1566, '一条，切10片'),
      dish('オランダケーキ 0.6号', '可可荷兰蛋糕', 1566, '一条'),
      dish('特製五三焼カステラ', '特制五三烧长崎蛋糕', 3834, '一条装'),
    ],
    winterSpecial:
      '长崎地区2026年十二月二十六日起推出丁未年生肖「干支キューブ」，限量售完结束。寒椿包装在十二月二十一日至次年一月六日暂停，注意两种包装的销售日期。',
    summerSpecial:
      '2026年七月一日至八月二十日，长崎等地区曾售「涼やか金魚キューブ」，当期324日元。高温会让底部粗糖逐渐融化，买回后按包装说明存放。',
    seasonLabels: { winter: '季节包装', summer: '季节包装' },
    flavorProfile: profile(86, 45, 31, 78, 66),
    queueStrategy:
      '本店09:30开门，建议09:30至10:00购买五三烧和数量限定包装。这里是糕点零售店，直接在柜台报规格与盒数。若要带上长途列车，结账前请店员确认赏味期限。',
    closedDaysWarning:
      '2025年11月起取消周三固定休息。通常09:30至17:00。2026年12月31日与2027年1月1日休业，1月2日缩短为13:00至18:00。价格采用2026年10月调整后的标准。',
    orderingPhraseJa:
      'カステラの〇・六号を一本お願いします。賞味期限はいつまでですか。',
    searchKeywords: '福砂屋 長崎本店 カステラ',
    instagramKeyword: '@fukusaya_castella1624',
    tabelogPath: 'nagasaki/A4201/A420101/42000057',
    references: [
      '[长崎本店与跨年营业表](https://www.fukusaya.co.jp/store/kyushu.html?stamp=1684935869422)',
      '[经典长崎蛋糕价格](https://www.fukusaya.co.jp/sp/item_price/castella.html)',
      '[2026年价格调整](https://fukusaya.jp/view/news/20260901094403)',
      '[长崎地区生肖包装](https://www.fukusaya.co.jp/sp/item_price/cube_area01_nagasaki.html)',
      '[夏季金鱼包装记录](https://www.fukusaya.co.jp/news/2026/07/)',
    ],
  }),
  dossier({
    id: 'nagasaki-tsuruchan',
    linkedPoiId: 'poi-kyushu-nagasaki-tsuruchan',
    chapter: 'nagasaki',
    nameZh: '鹤茶屋 · ツル茶ん',
    nameJa: 'ツル茶ん',
    city: '长崎市',
    region: 'kyushu',
    addressJa: '長崎県長崎市油屋町2-47',
    pairingWork: '《来自多彩世界的明天》思案桥与滨町一带',
    tastingNote:
      '一盘土耳其饭把炸猪排、意面和调味米饭放在一起。先分开尝，再把猪排沾上一点酱汁。饭后奶昔要用勺子挖，第一口像带蛋香的细碎冰沙，融到最后才变成可以喝的甜牛奶。',
    signatureItems: [
      dish('昔なつかしトルコライス', '老式长崎土耳其饭', 1880, '近期实付参考'),
      dish('元祖長崎風ミルクセーキ', '长崎式冰沙奶昔', 820, '整份参考'),
      dish('ハーフミルクセーキ', '半份冰沙奶昔', 420, '用餐加点参考'),
    ],
    winterSpecial:
      '吃完热腾腾的土耳其饭再点半份奶昔。保留杯底一点细冰，等炼乳和蛋香慢慢浮出来，冬天也能吃到这款全年供应的甜点。',
    summerSpecial:
      '整份「元祖長崎風ミルクセーキ」最适合从坡道走回来以后吃。它曾是夏季商品，后来改为全年供应。拿到后直接用勺子从杯边向中间挖。',
    seasonLabels: { winter: '当季吃法', summer: '当季吃法' },
    flavorProfile: profile(79, 49, 87, 40, 75),
    queueStrategy:
      '不接受订位，建议10:30至11:00入店，或17:00恢复正餐时抵达。12:00至13:30容易遇上用餐队列。15:00至17:00有只做咖啡甜点、不出正餐的记录，专程吃土耳其饭要避开。',
    closedDaysWarning:
      '近期门店资料列10:00至21:00、周三休息，地方观光页另列元旦休业。节假日或周三计划前往，先致电095-824-2679确认。较早的网上菜单价格低于近期实付记录。',
    orderingPhraseJa:
      '昔なつかしトルコライスを一つと、食後にハーフミルクセーキを一つお願いします。',
    searchKeywords: '長崎 ツル茶ん トルコライス',
    instagramKeyword: '@tsuruchan_1925',
    tabelogPath: 'nagasaki/A4201/A420101/42000064',
    references: [
      '[长崎观光联盟与奶昔由来](https://www.nagasaki-tabinet.com/eat/64362)',
      '[近期营业与周休记录](https://tabelog.com/nagasaki/A4201/A420101/42000064/?cid=faq_business_hours)',
      '[土耳其饭与半份奶昔实付价](https://tabelog.com/nagasaki/A4201/A420101/42000064/dtlrvwlst/B531860154/)',
      '[整份奶昔实付价](https://tabelog.com/nagasaki/A4201/A420101/42000064/dtlrvwlst/B527498528/)',
    ],
  }),

  dossier({
    id: 'hirosaki-taisho-roman',
    linkedPoiId: 'poi-tohoku-hirosaki-taisho-roman',
    chapter: 'apple-wagashi',
    nameZh: '藤田纪念庭园 · 大正浪漫喫茶室',
    nameJa: '大正浪漫喫茶室',
    city: '弘前市',
    region: 'tohoku',
    addressJa: '青森県弘前市上白銀町8-1 藤田記念庭園 洋館',
    pairingWork: '《飞翔的魔女》弘前洋馆与苹果园',
    tastingNote:
      '这里最值得做的是点两家不同果园或糕点店的苹果派。津轻梦苹果农园有温热供应的记录，欧克莱尔则有冷食版本。交替吃两口，会发现相同的苹果，烤过与冷却后的香气完全不同。',
    signatureItems: [
      dish('タムラファームのアップルパイ', '田村农园苹果派', 660, '单块，按当日供应'),
      dish('オークレールのアップルパイ', '欧克莱尔苹果派', 660, '单块，按当日供应'),
      dish('津軽ゆめりんごファームのアップルパイ', '津轻梦苹果农园苹果派', 660, '单块，按当日供应'),
    ],
    winterSpecial:
      '往年十二月至次年三月曾供应「焼きりんご」，弘前苹果配朗姆葡萄干、坚果和肉桂酱。若今天没有烤苹果，问问哪一款苹果派可以温热供应。',
    summerSpecial:
      '选冷食苹果派，或问当日能否做带香草冰淇淋、莓果酱和饼干的「アップルパイスペシャルプレート」。果酸与冰淇淋的甜味很合拍。',
    seasonLabels: { winter: '往季记录', summer: '当季吃法' },
    flavorProfile: profile(61, 68, 55, 87, 90),
    queueStrategy:
      '09:30开始营业，建议09:20在洋馆附近等候。堂食到咖啡厅入口操作顺番系统；只外带苹果派可直接去收银台，无须登记。樱花祭期间不接受预约。最后点单16:00，等候人数过多时提前停止受理。',
    closedDaysWarning:
      '通常09:30至16:30，喫茶室原则全年营业。2026年12月31日至2027年1月1日休业。洋馆咖啡厅和庭园其他区域的开放日历各自独立。',
    orderingPhraseJa:
      '今日のアップルパイの中で、酸味が強いものと、温かいものを一つずつお願いします。',
    searchKeywords: '弘前 大正浪漫喫茶室 アップルパイ',
    instagramKeyword: '@taishoroman__',
    tabelogPath: 'aomori/A0202/A020201/2000802',
    references: [
      '[弘前观光协会与取号说明](https://hirosaki-kanko.or.jp/edit.html?id=taishoroman_cafe)',
      '[咖啡厅官方菜单](https://www.hirosaki-kanko.or.jp/individual/taishoroman_cafe/menu.pdf)',
      '[苹果派价格与冷热供应](https://tabelog.com/aomori/A0202/A020201/2000802/dtlrvwlst/B534121250/)',
      '[冬季烤苹果记录](https://www.ringodaigaku.com/eat/restaurant/roman.html)',
      '[跨年休业公告](https://hirosaki-kanko.or.jp/new_details.html?id=CNT00112170911544944)',
    ],
  }),
  dossier({
    id: 'aomori-a-factory',
    linkedPoiId: 'poi-tohoku-aomori-a-factory',
    chapter: 'apple-wagashi',
    nameZh: 'A-FACTORY · あら、りんご。',
    nameJa: 'あら、りんご。 A-FACTORY店',
    city: '青森市',
    region: 'tohoku',
    addressJa: '青森県青森市柳川1-4-2 A-FACTORY 1F',
    pairingWork: '《云之彼端，约定的地方》／《飞翔的魔女》',
    tastingNote:
      '经典苹果派按品种区分，买之前先看当天写的是哪一种苹果。若想吃浓缩后的果香，再选一块反烤苹果塔。坐在青森湾边比较一口清脆、一口焦糖化的苹果，很适合作为东北段的最后一站。',
    signatureItems: [
      dish('クラシックアップルパイ', '品种别经典苹果派', 497, '官方菜单参考'),
      dish('タルトタタン（カット）', '法式反烤苹果塔', 648, '官方菜单648至680'),
      dish('りんごパイ', '小苹果酥派', 380, '官方菜单参考'),
    ],
    winterSpecial:
      '冬季可挑焦糖色最深的反烤苹果塔，再配无酒精苹果汁。往年二月下旬起推出过白色情人节「りんごケーキ」，A-FACTORY店也曾参加销售。',
    summerSpecial:
      '寻找冷食「サマーアップルパイ」。过往版本搭配苹果和柠檬奶油芝士，2026年夏季有本店购入记录。若想比较果酸，可再选一个标明苹果品种的经典款。',
    seasonLabels: { winter: '往季记录', summer: '往季记录' },
    flavorProfile: profile(65, 61, 49, 86, 56),
    queueStrategy:
      '一楼あら、りんご。10:00开门，建议10:00至11:00先买按品种制作的苹果派。现场柜台购买，不接受订席。若主柜台售罄，可看同层SKIP EGG，通常10:00至18:00，最后点单17:30。',
    closedDaysWarning:
      'あら、りんご。常规10:00至19:00，随A-FACTORY不定休，年末年初另有缩时公告。柜台价格可能随门店和苹果品种变化。同馆苹果西打有含酒与无酒精产品，购买前看标签。',
    orderingPhraseJa:
      'クラシックアップルパイを一つお願いします。今日のりんごは何という品種ですか。',
    searchKeywords: '青森 A-FACTORY あらりんご アップルパイ',
    instagramKeyword: '@a_la_ringo',
    tabelogPath: 'aomori/A0201/A020101/2012934',
    references: [
      '[A-FACTORY柜台与营业时段](https://afactory-abc.com/floorguide/)',
      '[品牌门店资料](https://alaringo.com/brand/store/)',
      '[门店商品与价格](https://alaringo.com/brand/menu/?A-FACTORY=)',
      '[夏季冷食苹果派](https://alaringo.com/contents/news/news-752/)',
      '[冬末苹果蛋糕记录](https://alaringo.com/contents/news/news-958-2/)',
      '[跨年设施安排](https://afactory-abc.com/news/2026-2027_business_hours_change/)',
    ],
  }),
  dossier({
    id: 'kyoto-demachi-futaba',
    chapter: 'apple-wagashi',
    nameZh: '出町双叶 · 名代豆大福',
    nameJa: '出町ふたば',
    city: '京都市',
    region: 'kansai',
    addressJa: '京都府京都市上京区出町通今出川上ル青龍町236',
    pairingWork: '《玉子市场》出町桝形商店街',
    tastingNote:
      '真正的名字是「名代豆餅」。外层麻糬还带着弹性，赤豌豆的盐味让细豆沙显得格外温柔。拿到手后找个允许停留的地方趁新鲜吃，别把它留成第二天的早餐。',
    signatureItems: [
      dish('名代豆餅', '名代豆大福', 280, '2026年12月单个'),
      dish('水尾 柚子もち', '水尾柚子麻糬', 300, '冬至前后单个'),
      dish('おしるこ', '红豆甜汤礼袋', 1140, '3份装参考'),
    ],
    winterSpecial:
      '冬至前后留意淡黄色的「水尾 柚子もち」，2026年十二月店头价300日元。柚子皮的清香能把豆沙的甜味收得很干净。',
    summerSpecial:
      '六月留意「水無月」，三角形的外郎糕上铺着红豆。若当天还有蕨饼，也可以和豆饼分别买一份，比较两种完全不同的黏糯感。',
    seasonLabels: { winter: '时令限定', summer: '时令限定' },
    flavorProfile: profile(58, 23, 8, 89, 97),
    queueStrategy:
      '通常08:30开门，建议08:00至08:15抵达。能提前确定数量时，尽量在前一营业日闭店前致电075-231-1658咨询留货。预约取货向入口工作人员报姓名及时间，临时购买按现场指引排队。百货店的预约规则不适用于这里。',
    closedDaysWarning:
      '通常08:30至17:30，周二及每月第四个周三休息，节庆有调休。年末正月用年糕的预约与一般豆饼分开办理。店头以现金结算为宜，鲜豆饼当天食用。',
    orderingPhraseJa:
      '名代豆餅を二つお願いします。今日中にいただきます。季節のお餅もありますか。',
    searchKeywords: '出町ふたば 名代豆餅',
    instagramKeyword: '#出町ふたば',
    tabelogPath: 'kyoto/A2601/A260302/26001520',
    references: [
      '[京都官方晨间散步与季节和果子](https://ja.kyoto.travel/times/morning/article/single.php?id=589)',
      '[2026年十二月店头价格与日历](https://kyoto.tips/kyoto-demachi-futaba-mochi-2026)',
      '[本店电话预约流程](https://anahideo.com/mamemochi-yoyaku/)',
      '[现场等候与预约取货记录](https://tabelog.com/kyoto/A2601/A260302/26001520/dtlrvwlst/)',
    ],
  }),
  dossier({
    id: 'kyoto-kamo-mitarashi',
    chapter: 'apple-wagashi',
    nameZh: '加茂御手洗茶屋 · 下鸭团子',
    nameJa: '加茂みたらし茶屋',
    city: '京都市',
    region: 'kansai',
    addressJa: '京都府京都市左京区下鴨松ノ木町53',
    pairingWork: '《四叠半神话大系》下鸭神社与纠之森',
    tastingNote:
      '一串有五颗团子，最上面的一颗和下面四颗隔了一点距离。先尝焦香的表面，再把盘里剩下的黑糖酱油蜜蘸干净。刚烤好时，外层微脆，里面仍然很软。',
    signatureItems: [
      dish('みたらし団子', '御手洗酱油团子', 500, '堂食3串，附茶'),
      dish('みたらし団子', '外带御手洗团子', 750, '外带5串起'),
      dish('いそまきあべ川', '海苔卷与黄豆粉年糕', 850, '4个参考'),
    ],
    winterSpecial:
      '冷天可留意红豆年糕汤与白味噌杂煮。浓稠的白味噌汤配烤年糕，适合清晨走完纠之森以后暖手。',
    summerSpecial:
      '夏季有刨冰系列，往年出现过甘夏柑与菠萝的清酸组合。团子刚烤好时先吃两串，再慢慢吃冰，能保留焦香。',
    seasonLabels: { winter: '往季记录', summer: '时令限定' },
    flavorProfile: profile(65, 84, 9, 75, 78),
    queueStrategy:
      '建议09:30开门时入店，或在11:00前结束。堂食不接受订位，门外排队时先向店员确认堂食和外带的队尾。平日外带有接受预订的资料，数量较多可提前联系门店。',
    closedDaysWarning:
      '通常周三及每月另两日不定休。平日09:30至18:30，最后点单17:30；周末与节假日有延长至19:00的安排。下鸭神社祭典期间提前确认营业时间。',
    orderingPhraseJa:
      'みたらし団子を三本、店内でお願いします。温かいお茶もいただけますか。',
    searchKeywords: '加茂みたらし茶屋 下鴨神社',
    instagramKeyword: '#加茂みたらし茶屋',
    tabelogPath: 'kyoto/A2601/A260503/26001758',
    references: [
      '[京都当地采访与价格](https://kyotokurasu.jp/kbs-recommend/80836)',
      '[近期年糕与蕨饼价格](https://tabelog.com/kyoto/A2601/A260503/26001758/dtlrvwlst/B535202671/)',
      '[冬夏甜点与团子由来](https://macaro-ni.jp/86832)',
      '[夏季刨冰记录](https://tabelog.com/kyoto/A2601/A260503/26001758/dtlrvwlst/B43897905/)',
    ],
  }),

  dossier({
    id: 'tokyo-shirohige',
    linkedPoiId: 'poi-kanto-shirohige-cream-puff',
    chapter: 'kanto',
    nameZh: '白髭泡芙工房 · 世田谷代田店',
    nameJa: '白髭のシュークリーム工房',
    city: '东京',
    region: 'kanto',
    addressJa: '東京都世田谷区代田5-3-1 1F',
    pairingWork: '《孤独摇滚！》下北泽与代田散步',
    tastingNote:
      '泡芙皮烤得偏香，卡仕达与鲜奶油的混合馅有很清楚的香草味。巧克力款用两种巧克力，收尾能尝到一点橙香。想比较季节差异，可以买一只常规款和一只当季水果款。',
    signatureItems: [
      dish('カスタード＆生クリーム', '卡仕达与鲜奶油泡芙', 700, '单个含税'),
      dish('チョコレートクリーム', '双巧克力奶油泡芙', 740, '单个含税'),
      dish('ストロベリークリーム', '草莓奶油泡芙', 740, '1至6月'),
    ],
    winterSpecial:
      '十月至十二月有熊本和栗「マロン＆マロンクリーム」及树莓奶油芝士款。一月至三月换成焦糖香蕉，草莓款则从一月供应到六月。各款官网标价740日元。',
    summerSpecial:
      '七月至九月有蓝莓酸奶和芒果两种口味，均为740日元。芒果馅还加入百香果，蓝莓款则用北海道酸奶，酸度更柔和。',
    seasonLabels: { winter: '时令限定', summer: '时令限定' },
    flavorProfile: profile(73, 47, 96, 95, 90),
    queueStrategy:
      '世田谷代田店一楼10:30开门，建议10:15到附近。确定日期和口味后，可在营业时间拨03-5787-6221询问泡芙预留，说明是代田店取货。整蛋糕另须预约。现场购买先选口味，再决定包装。',
    closedDaysWarning:
      '通常10:30至18:00，周二休，周二逢假日改休周三。2026年12月31日营业至15:00，2027年1月1日至8日休业，1月9日恢复。泡芙需冷藏并在购买当天吃完。',
    orderingPhraseJa:
      'カスタード＆生クリームを一つと、季節限定のシュークリームを一つ、持ち帰りでお願いします。',
    searchKeywords: '白髭のシュークリーム工房 世田谷代田',
    instagramKeyword: '@shirohige_puff',
    tabelogPath: 'tokyo/A1318/A131812/13161008',
    references: [
      '[官网口味月份与最新价格](https://shiro-hige.net/products/)',
      '[代田店预约联系方式](https://shiro-hige.net/reservation/)',
      '[2026至2027跨年公告](https://shiro-hige.net/whats-new/news-3/)',
      '[电话预留与现场购买记录](https://tabelog.com/tokyo/A1318/A131812/13161008/)',
    ],
  }),
  dossier({
    id: 'tokyo-trois-chambres',
    linkedPoiId: 'poi-kanto-shimokita-trois-chambres',
    chapter: 'kanto',
    nameZh: 'Trois Chambres · 下北泽昭和喫茶',
    nameJa: 'トロワ・シャンブル',
    city: '东京',
    region: 'kanto',
    addressJa: '東京都世田谷区代沢5-36-14 湯浅ビル2F',
    pairingWork: '《孤独摇滚！》下北泽演出前的空档',
    tastingNote:
      '坐在吧台可以看店员用法兰绒滤布冲咖啡。深烘的「ニレ」苦味很清楚，冷制芝士蛋糕里却有一丝柠檬酸。两者来回吃，比给咖啡加很多糖更能尝出咖啡豆的香气。',
    signatureItems: [
      dish('チーズケーキ・レア', '冷制芝士蛋糕', 450, '单块参考'),
      dish('ニレ・ブレンド', '深烘榆树拼配咖啡', 650, '近期单杯参考'),
      dish('チーズケーキセット', '芝士蛋糕配冰咖啡', 1050, '近期套餐参考'),
    ],
    winterSpecial:
      '深烘热咖啡配芝士蛋糕，第一口先不加奶。若当天有烤制芝士蛋糕，可和冷制款比较奶香与酸度。',
    summerSpecial:
      '冰咖啡搭冷制芝士蛋糕。让冰块慢慢融化，前几口是深烘的苦香，后半杯的酸味会更清晰。适合在下午演出前短坐。',
    seasonLabels: { winter: '当季吃法', summer: '当季吃法' },
    flavorProfile: profile(45, 98, 78, 25, 65),
    queueStrategy:
      '近期营业资料列09:30开门。建议工作日09:30至11:00，或16:30以后上二楼询问吧台空位。周末下午人多，若需要多人连坐应预先向店家确认。备好现金。',
    closedDaysWarning:
      '通常09:30至20:00，无固定周休，年末另有调整。近期资料列全席可吸烟，介意烟味或同行有未成年人时，请改选其他店。',
    orderingPhraseJa:
      'ニレ・ブレンドとレアチーズケーキをお願いします。カウンター席は空いていますか。',
    searchKeywords: '下北沢 トロワシャンブル チーズケーキ',
    instagramKeyword: '#トロワシャンブル',
    tabelogPath: 'tokyo/A1318/A131802/13013091',
    references: [
      '[店铺与咖啡文化采访](https://san-tatsu.jp/articles/374599/)',
      '[近期冰咖啡套餐记录](https://tabelog.com/tokyo/A1318/A131802/13013091/dtlrvwlst/B531772344/)',
      '[拼配咖啡价格记录](https://tabelog.com/tokyo/A1318/A131802/13013091/dtlrvwlst/B537661273/)',
      '[冷制芝士蛋糕价格](https://tabelog.com/tokyo/A1318/A131802/13013091/dtlrvwlst/B534224275/)',
    ],
  }),
  dossier({
    id: 'tokyo-shibuya-nishimura',
    linkedPoiId: 'poi-kanto-shibuya-nishimura',
    chapter: 'kanto',
    nameZh: '涩谷西村 · 道玄坂水果芭菲',
    nameJa: '渋谷西村 フルーツパーラー 道玄坂店',
    city: '东京',
    region: 'kanto',
    addressJa: '東京都渋谷区宇田川町22-2 2F',
    pairingWork: '《citrus》涩谷街区与十字路口',
    tastingNote:
      '水果店开在一楼，芭菲在二楼。先在楼下看看今天哪种水果占了最大的柜面，再上楼决定点哪杯。两人同行时，建议一杯单一品种，一杯综合水果，能尝出成熟度带来的差异。',
    signatureItems: [
      dish('フルーツパフェ', '综合鲜果芭菲', 1830),
      dish('特選 あまおう苺パフェ', '特选甘王草莓芭菲', 3300, '草莓季'),
      dish('プリンセスパフェ「マスクメロン」', '麝香蜜瓜公主芭菲', 5500, '数量限定'),
    ],
    winterSpecial:
      '当前冬季菜单可见红美人柑橘与草莓芭菲1,930日元，以及白草莓「初恋の香り」与甘王的双莓杯3,700日元。鲜果供应会随产区变化。',
    summerSpecial:
      '往年夏季开过蜜桃专题。选择鲜桃芭菲时先吃顶部切片，果汁滴进杯里以后，再尝下面的香草冰淇淋。',
    seasonLabels: { winter: '时令限定', summer: '往季记录' },
    flavorProfile: profile(72, 20, 83, 98, 85),
    queueStrategy:
      '咖啡厅不接受订位。周一至周六10:30、周日和法定假日10:00开，建议开门前5至10分钟抵达。直接上二楼查看候位表，写下姓名和人数后等叫号。不要在一楼水果零售柜台排堂食队。',
    closedDaysWarning:
      '常规营业至21:00，最后点单20:20，年末年初另有特别时段。季节菜单与高价蜜瓜杯可能提前售完。',
    orderingPhraseJa:
      'フルーツパフェを一つお願いします。今いちばん旬の果物は何ですか。',
    searchKeywords: '渋谷西村 フルーツパーラー パフェ',
    instagramKeyword: '@shibuya_nishimura_fruits',
    tabelogPath: 'tokyo/A1303/A130301/13001901',
    references: [
      '[道玄坂店实时推荐菜单](https://snfruits.com/menu/)',
      '[楼层、营业与预约规则](https://snfruits.com/shop/)',
      '[夏季桃子专题记录](https://snfruits.com/news/1050/)',
      '[二楼登记候位记录](https://tabelog.com/tokyo/A1303/A130301/13001901/dtlrvwlst/B535488648/)',
    ],
  }),
  dossier({
    id: 'kawagoe-umon',
    chapter: 'kanto',
    nameZh: '菓匠右门 · 时之钟店',
    nameJa: '菓匠右門 時の鐘店',
    city: '川越市',
    region: 'kanto',
    addressJa: '埼玉県川越市幸町15-13',
    pairingWork: '《月色真美》藏造老街与时之钟',
    tastingNote:
      '「いも恋」的切面里有一整片红薯和一层颗粒红豆馅，外皮用糯米粉做成。刚蒸好时先掰成两半，闻一闻冒上来的红薯香，再小口尝。站在钟楼下时，捧在手里的热气很适合冬天。',
    signatureItems: [
      dish('いも恋', '红薯红豆糯皮馒头', 250, '按现行5个装折算'),
      dish('芋ぽて', '细腻红薯小点', 200, '官方单个价'),
      dish('紫いもソフトクリーム', '紫薯软冰淇淋', 400, '店头参考'),
    ],
    winterSpecial:
      '选蒸笼里刚取出的「いも恋」。冬至附近品牌另有柚子和果子，但各分店的销售名单不同，时之钟店优先选热红薯点心。',
    summerSpecial:
      '紫薯、牛奶和双色软冰淇淋有店头购买记录。天气热时建议选双色，把紫薯的粉糯感和牛奶的凉意放在一起。',
    seasonLabels: { winter: '当季吃法', summer: '当季吃法' },
    flavorProfile: profile(69, 42, 40, 51, 62),
    queueStrategy:
      '认准时之钟旁幸町15-13的门店。10:00开门，建议10:00至10:30先买热馒头，避开中午观光团。普通外带在柜台按顺序购买，无须预约座位。钟楼附近人流密集，停在允许饮食的地方吃完再走。',
    closedDaysWarning:
      '官网列10:00至18:00，除年末年初外通常无固定周休。2026年9月品牌调整了部分商品价格，单个现场售价以柜台为准。',
    orderingPhraseJa:
      '蒸したてのいも恋を一つお願いします。ここで食べてもいいですか。',
    searchKeywords: '川越 菓匠右門 時の鐘 いも恋',
    instagramKeyword: '#菓匠右門',
    tabelogPath: 'saitama/A1103/A110303/11016740',
    references: [
      '[时之钟店营业与地址](https://www.imokoi.com/company)',
      '[红薯馒头现行价格](https://www.imokoi.com/item/%E3%81%84%E3%82%82%E6%81%8B)',
      '[芋ぽて单品价格](https://www.imokoi.com/item/%E8%8A%8B%E3%81%BD%E3%81%A6)',
      '[紫薯软冰淇淋店头记录](https://tabelog.com/saitama/A1103/A110303/11016740/dtlrvwlst/B536737197/)',
    ],
  }),

  dossier({
    id: 'matsuyama-dogo-purin',
    chapter: 'dogo',
    nameZh: '道后布丁 · 整颗蜜柑与牛奶',
    nameJa: '道後ぷりん',
    city: '松山市',
    region: 'chugoku-shikoku',
    addressJa: '愛媛県松山市道後湯之町13-9',
    pairingWork: '《对我垂涎欲滴的非人少女》道后温泉小旅行',
    tastingNote:
      '玻璃瓶里先是一整颗蜜柑，再是一层透明果冻，底下才是柔软的牛奶布丁。第一勺只尝果肉，第二勺从瓶壁挖到底，让三层一起入口。泡完温泉以后尤其清爽。',
    signatureItems: [
      dish('道後ぷりん', '整颗蜜柑招牌布丁', 540, '单瓶参考'),
      dish('とろけるぷりん', '入口即化鲜奶布丁', 480, '按3瓶实付折算'),
    ],
    winterSpecial:
      '冬季优先选整颗蜜柑布丁。若柜台有草莓系季节布丁，可以问清当天口味，两人分别吃一瓶，比较柑橘和莓果的酸度。',
    summerSpecial:
      '店家有「季節のぷりん」轮换系列，曾出现草莓果冻款。热天也可选「ぷりんパフェ」，用软冰淇淋和鲜奶布丁比较两种不同的乳香。',
    seasonLabels: { winter: '当季吃法', summer: '每月轮换' },
    flavorProfile: profile(67, 22, 91, 76, 53),
    queueStrategy:
      '建议工作日10:00至10:30、普通周日09:30至10:00购买。柜台按顺序接待，不接受订席。若计划先泡温泉，最好出浴后再取冷藏布丁，避免在更衣柜里存放。',
    closedDaysWarning:
      '2026年10月更新的营业时间为工作日10:00至19:00，周六10:00至21:00，周日09:30至19:30。通常无固定休息日，法定假日及繁忙期另行调整。',
    orderingPhraseJa:
      'みかんが丸ごと入った道後ぷりんを一つお願いします。今日の季節のぷりんは何味ですか。',
    searchKeywords: '道後ぷりん 松山 みかん',
    instagramKeyword: '@dogopurin',
    tabelogPath: 'ehime/A3801/A380101/38013418',
    references: [
      '[道后布丁官方产品与营业时间](https://dogopurin.com/)',
      '[道后温泉旅馆协同组合店铺介绍](https://www.dogo.or.jp/eat/dogopurin/)',
      '[近期单品与多瓶实付记录](https://tabelog.com/ehime/A3801/A380101/38013418/dtlrvwlst/B535511198/)',
      '[季节草莓果冻布丁记录](https://kaizoku-ehime.jp/67498/)',
    ],
  }),
];
