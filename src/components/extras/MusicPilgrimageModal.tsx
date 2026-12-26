import * as React from 'react';
import type { Season, Spot } from '@/types/travel';
import type { CollectedStamp } from '@/types/stamps';
import { useTravelStore } from '@/store/useTravelStore';
import { tripYearLabel } from '@/utils/tripDates';

export interface MusicPilgrimageModalProps {
  isOpen: boolean;
  onClose: () => void;
  season: Season;
  allPois: Spot[];
  collectedStamps: Record<string, CollectedStamp>;
  onSelectPoi?: (poiId: string) => void;
  onAddSpotToDay?: (poiId: string) => void;
}

type ArtistKey = 'kamitsubaki' | 'albemuth' | 'yorushika' | 'atarayo';

const ARTIST_ORDER: readonly ArtistKey[] = [
  'kamitsubaki',
  'albemuth',
  'yorushika',
  'atarayo',
];

const SEASONS: readonly Season[] = ['winter', 'summer'];

const SEASON_LABELS: Record<Season, string> = {
  winter: '冬季',
  summer: '夏季',
};

const STORE_URL = 'https://findmestore.thinkr.jp/';

const SITES = {
  parco: {
    id: 'poi-music-shibuya-parco-35d',
    name: '涩谷 PARCO・3.5D',
    area: '东京 · 涩谷',
    mapQuery: '渋谷PARCO 東京都渋谷区宇田川町',
  },
  modi: {
    id: 'poi-music-shibuya-modi-animate',
    name: '涩谷 MODI・animate 周边',
    area: '东京 · 涩谷',
    mapQuery: '渋谷モディ 東京都渋谷区',
  },
  miyashita: {
    id: 'poi-music-miyashita-park-north',
    name: 'MIYASHITA PARK 北区',
    area: '东京 · 涩谷',
    mapQuery: 'MIYASHITA PARK North 渋谷',
  },
  galleryAl: {
    id: 'poi-music-ebisu-gallery-al',
    name: '惠比寿 Gallery AL',
    area: '东京 · 惠比寿',
    mapQuery: 'AL ギャラリー 恵比寿 東京都渋谷区',
  },
  studioSola: {
    id: 'poi-music-shibuya-studio-sola',
    name: '涩谷 Studio Sola',
    area: '东京 · 涩谷',
    mapQuery: 'Studio Sola 渋谷 東京',
  },
  hsCrossing: {
    id: 'poi-music-shinjuku-hs-crossing',
    name: '新宿 HS 街口',
    area: '东京 · 新宿',
    mapQuery: '新宿 HS 交差点 東京',
  },
  yoyogi: {
    id: 'poi-music-yoyogi-national-gym',
    name: '国立代代木竞技场',
    area: '东京 · 代代木',
    mapQuery: '国立代々木競技場 東京都渋谷区',
  },
  tower: {
    id: 'poi-gem-shibuya-tower-vinyl',
    name: 'TOWER RECORDS 涩谷店',
    area: '东京 · 涩谷',
    mapQuery: 'タワーレコード 渋谷店',
  },
  scramble: {
    id: 'poi-kanto-shibuya-scramble',
    name: '涩谷十字路口',
    area: '东京 · 涩谷',
    mapQuery: '渋谷スクランブル交差点',
  },
  shinjukuSouth: {
    id: 'poi-deep-shinjuku-south',
    name: '新宿站东南口',
    area: '东京 · 新宿',
    mapQuery: '新宿駅 東南口',
  },
  budokan: {
    id: 'poi-deep-budokan-tayasumon',
    name: '日本武道馆・田安门',
    area: '东京 · 九段下',
    mapQuery: '日本武道館 田安門',
  },
  makuhari: {
    id: 'poi-kanto-kaihin-makuhari',
    name: '海滨幕张・幕张 Messe',
    area: '千叶 · 美滨区',
    mapQuery: '幕張メッセ 千葉市美浜区',
  },
  zepp: {
    id: 'poi-music-zepp-shinjuku',
    name: 'Zepp Shinjuku (TOKYO)',
    area: '东京 · 新宿',
    mapQuery: 'Zepp Shinjuku TOKYO 東急歌舞伎町タワー',
  },
  amaharashi: {
    id: 'poi-ocean-toyama-amaharashi',
    name: '雨晴海岸',
    area: '富山 · 高冈',
    mapQuery: '雨晴海岸 富山県高岡市',
  },
  etchuKokubu: {
    id: 'poi-music-toyama-etchu-kokubu',
    name: '越中国分站',
    area: '富山 · 高冈',
    mapQuery: '越中国分駅 富山県高岡市',
  },
  tokoname: {
    id: 'poi-chubu-tokoname-yakimono',
    name: '常滑陶瓷散步道',
    area: '爱知 · 常滑',
    mapQuery: 'やきもの散歩道 常滑市',
  },
  shimonada: {
    id: 'poi-cs-iyo-shimonada',
    name: '下滩站',
    area: '爱媛 · 伊予',
    mapQuery: '下灘駅 愛媛県伊予市',
  },
  showaKinen: {
    id: 'poi-music-tachikawa-showa-kinen',
    name: '国营昭和纪念公园',
    area: '东京 · 立川／昭岛',
    mapQuery: '国営昭和記念公園 立川口',
  },
  nerima: {
    id: 'poi-music-nerima-sekimachi',
    name: '练马・武藏关与上石神井',
    area: '东京 · 练马',
    mapQuery: '武蔵関駅 練馬区 関町',
  },
  higashifushimi: {
    id: 'poi-music-higashifushimi-viaduct',
    name: '东伏见高架',
    area: '东京 · 西东京市',
    mapQuery: '東伏見 陸橋 西東京市',
  },
  sarushima: {
    id: 'poi-music-yokosuka-sarushima',
    name: '横须贺・猿岛',
    area: '神奈川 · 横须贺',
    mapQuery: '猿島 横須賀市 三笠桟橋',
  },
  mitaka: {
    id: 'poi-music-mitaka-yumeno-gallery',
    name: '三鹰画廊',
    area: '东京 · 三鹰',
    mapQuery: '三鷹市 ギャラリー由芽',
  },
  hanamaki: {
    id: 'poi-tohoku-hanamaki-dowamura',
    name: '宫泽贤治童话村',
    area: '岩手 · 花卷',
    mapQuery: '宮沢賢治童話村 岩手県花巻市',
  },
  decks: {
    id: 'poi-music-odaiba-decks',
    name: '台场 DECKS Tokyo Beach',
    area: '东京 · 台场',
    mapQuery: 'デックス東京ビーチ お台場',
  },
  senzokuike: {
    id: 'poi-music-senzokuike-bokuyaba',
    name: '洗足池公园',
    area: '东京 · 大田区',
    mapQuery: '洗足池公園 東京都大田区',
  },
  odaiba: {
    id: 'poi-kanto-odaiba-seaside',
    name: '台场海滨公园',
    area: '东京 · 台场',
    mapQuery: 'お台場海浜公園',
  },
  shelter: {
    id: 'poi-kanto-shimokitazawa-shelter',
    name: '下北泽 SHELTER',
    area: '东京 · 下北泽',
    mapQuery: '下北沢 SHELTER 東京都世田谷区',
  },
} as const;

type SiteKey = keyof typeof SITES;

interface MusicVisit {
  site: SiteKey;
  kind: string;
  description: string;
  songs?: readonly string[];
  keywords?: string;
  fit?: Record<Season, string>;
}

interface ListeningTrack {
  title: string;
  caption: string;
  search: string;
}

interface ArtistCollection {
  label: string;
  title: string;
  subtitle: string;
  aliases: string;
  guideTitle: string;
  guide: string;
  tracks?: readonly ListeningTrack[];
  visits: readonly MusicVisit[];
}

// 神椿新收录清单明确提供了 7 个 ID，另有 5 个既有联动。
// 同一地点在不同音乐人分组中共用 POI ID、打卡记录和本次加入状态。
const ARTISTS: Record<ArtistKey, ArtistCollection> = {
  kamitsubaki: {
    label: '神椿全系',
    title: '神椿工作室',
    subtitle: '花谱・理芽・ヰ世界情緒・V.W.P・神椿市建设中。',
    aliases:
      'KAMITSUBAKI STUDIO 神椿 花譜 花谱 KAF 理芽 RIM ヰ世界情緒 异世界情绪 Isekaijoucho V.W.P VWP 神椿市建設中。 观察者 観測者',
    guideTitle: '观察者巡礼提醒卡',
    guide:
      '神椿无常设咖啡店或门店。展览、周年 POP-UP 与线下企划通常有明确展期，部分场次需要提前预约。出发前请核对官方 X 和官网的举办地点、入场方式与个展预约信息。平日购买官方周边可前往 FINDME STORE by THINKR。',
    visits: [
      {
        site: 'parco',
        kind: '新收录 · 企划空间',
        description:
          '从涩谷 PARCO 追寻 3.5D 的企划足迹。适合与公园通、唱片店安排在同一下午，展览空间及楼层按当期公告确认。',
        keywords: '3.5D 神椿市建设中 渋谷パルコ 公园通 宇田川町',
      },
      {
        site: 'modi',
        kind: '新收录 · 限定企划',
        description:
          '把 MODI 与涩谷 animate 一带串成周边散步线。两处设施分别核对地址和活动日程，留意限定快闪与预约入场通知。',
        keywords: 'アニメイト 渋谷モディ POP-UP 周边 商店',
      },
      {
        site: 'miyashita',
        kind: '新收录 · 城市空间',
        description:
          '沿宫下公园北区的开放步道走一段，观察铁路、商场与街灯交叠的城市景观。接往涩谷唱片店十分方便。',
        keywords: '宫下公园 宮下公園 MIYASHITA PARK North',
      },
      {
        site: 'galleryAl',
        kind: '新收录 · 展览足迹',
        description:
          '惠比寿街区的展览空间。适合关注视觉创作与个展的观察者，确认展期和入场预约后再专程前往。',
        keywords: '恵比寿 Gallery AL 个展 画廊 原画展',
      },
      {
        site: 'studioSola',
        kind: '新收录 · 活动空间',
        description:
          '在涩谷活动地图中留意 Studio Sola 的公开企划。行前核对当次活动的会场地址，非公开时段请勿进入工作区域。',
        keywords: 'Studio Sola 涩谷 工作室 展会',
      },
      {
        site: 'hsCrossing',
        kind: '新收录 · 街头影像',
        description:
          '把新宿街头影像与站前夜景放在同一次散步中。大型屏幕的放映内容随投放周期变化，适合在东南口巡礼后顺路停留。',
        keywords: '新宿 路口 交差点 大屏 广告 夜景 HS',
      },
      {
        site: 'yoyogi',
        kind: '新收录 · 演出场馆',
        description:
          '从原宿一侧靠近竞技场，在公共区域观察屋顶曲线与场馆尺度。遇到演出日，请按现场引导选择入口与等候区域。',
        keywords: '代々木 第一体育館 原宿 Live 演唱会',
      },
      {
        site: 'tower',
        kind: '既有联动 · 唱片店',
        description:
          'TOWER RECORDS 涩谷店 2F 有花谱展与周年 POP-UP 的活动足迹。平日可以寻找实体唱片，展陈楼层和限定商品以当期店铺通知为准。',
        keywords: '花譜 花谱 周年 展览 タワレコ 黑胶 唱片 2F POP-UP',
      },
      {
        site: 'scramble',
        kind: '既有联动 · 城市意象',
        description:
          '从八公口进入涩谷最繁忙的街口，听一首歌的时间，看人潮与屏幕不断变换。请在安全的人行区域停留。',
        keywords: '八公口 ハチ公 渋谷スクランブル 十字路口',
      },
      {
        site: 'shinjukuSouth',
        kind: '既有联动 · 作品巡礼',
        description:
          '沿新宿站东南口的台阶与站前空间，寻找花谱《過去を喰らう》熟悉的街头气息。傍晚能同时看到天光与初亮的霓虹。',
        songs: ['過去を喰らう'],
        keywords: '花谱 花譜 过去を喰らう 新宿駅 東南口',
      },
      {
        site: 'budokan',
        kind: '既有联动 · Live 足迹',
        description:
          '从九段下经过田安门走向日本武道馆，重访花谱《不可解参(狂)》的演出足迹。没有入场券时可在开放的公园与外围步道参观。',
        songs: ['不可解参(狂)'],
        keywords: '花谱 花譜 日本武道館 九段下 田安門 不可解 Live',
      },
      {
        site: 'makuhari',
        kind: '既有联动 · 音乐节',
        description:
          '从海滨幕张站沿连廊前往幕张 Messe，回看神椿 FES 的大型会场足迹。各展馆距离较远，演出日务必确认所在展厅。',
        keywords: '神椿 FES KAMITSUBAKI FES 海浜幕張 幕張メッセ 音乐节',
      },
    ],
  },
  albemuth: {
    label: '明透・存流',
    title: '明透・存流',
    subtitle: 'Albemuth / SINSEKAI',
    aliases:
      'Albemuth SINSEKAI STUDIO 深脊界 明透 ASU 存流 ARU 米山舞 神椿',
    guideTitle: '从深脊界来到现实',
    guide:
      '两人的 MV 多采用米山舞等创作者参与打造的架空深脊界视觉，无固定写实外景。巡礼以 Zepp Shinjuku 的线下 Live 足迹为主，再去涩谷寻找实体唱片与限定周边。下方歌单包含关联选听曲目，版本与演唱者请以发布频道署名为准。',
    tracks: [
      {
        title: 'スロウリー',
        caption: '明透 · 午后散步',
        search: '明透 スロウリー',
      },
      {
        title: 'インソムニア',
        caption: '入夜选听',
        search: '明透 存流 インソムニア',
      },
      {
        title: 'アンダーキッズ',
        caption: '延伸选听 · ツユ原曲',
        search: 'ツユ アンダーキッズ',
      },
      {
        title: '新世界へ',
        caption: 'Live 前的歌单',
        search: 'Albemuth 明透 存流 新世界へ',
      },
    ],
    visits: [
      {
        site: 'zepp',
        kind: '线下 Live 足迹',
        description:
          '从东急歌舞伎町塔的公共入口寻找 Zepp Shinjuku 会场。适合把这一站留在傍晚，演出当日还需确认整列时间、入场券与饮料费。',
        songs: ['スロウリー', '新世界へ'],
        keywords: '歌舞伎町 東急歌舞伎町タワー Zepp Live 演唱会',
      },
      {
        site: 'tower',
        kind: '实体唱片 · 周边',
        description:
          '在涩谷店寻找 Albemuth、明透与存流的实体发行。到店前先查询库存，限定特典与活动展陈以店铺公告为准。',
        songs: ['インソムニア'],
        keywords: 'タワレコ 实体专辑 CD 唱片 商店 周边',
      },
      {
        site: 'scramble',
        kind: '歌单散步 · 城市夜色',
        description:
          '从唱片店步行返回涩谷站，在街口灯光下听完歌单的最后一首。这一段是城市听歌建议，保留架空视觉作品的想象空间。',
        songs: ['アンダーキッズ', 'スロウリー'],
        keywords: '八公口 涩谷 夜景 听歌 步行',
      },
    ],
  },
  yorushika: {
    label: '夜鹿',
    title: '夜鹿',
    subtitle: 'ヨルシカ / Yorushika',
    aliases: '夜鹿 ヨルシカ Yorushika n-buna ナブナ suis',
    guideTitle: '沿着歌名找风景',
    guide:
      '从富山湾的铁路、常滑的陶土小巷，到东京西郊的公园与高架。用曲目筛选串起作品关联地和沿线延伸点。冬夏顺路度按参考旅行线路标注，花期、海况与实际列车班次需在出发前确认。',
    visits: [
      {
        site: 'amaharashi',
        kind: '作品巡礼 · 海岸',
        description:
          '云层散开时，可以同时望见富山湾与远处的立山连峰。沿公共海岸步道寻找铁路和海面的交叠，冬季尤其留意积雪与风浪。',
        songs: ['ただ君に晴れ'],
        keywords: '雨晴海岸 富山湾 立山连峰 女岩 冰见线 氷見線',
        fit: {
          winter: '北陆顺路',
          summer: '富山海景半日线',
        },
      },
      {
        site: 'etchuKokubu',
        kind: '沿线延伸 · 铁路',
        description:
          '把越中国分与雨晴安排在同一趟冰见线行程中。留出候车时间，在站外公共道路感受靠海小站的尺度与节奏。',
        songs: ['ただ君に晴れ'],
        keywords: '越中国分駅 国分浜 高冈 氷見線 冰见线 富山湾',
        fit: {
          winter: '北陆顺路',
          summer: '雨晴海岸联游',
        },
      },
      {
        site: 'tokoname',
        kind: '作品联动 · 陶瓷街区',
        description:
          '沿常滑的陶管坡、砖窑与石板小路慢走，感受《想哭的我戴上了猫的面具》的舞台氛围。小巷连接居民住宅，请在公共步道取景。',
        songs: ['花に亡霊', '夜行'],
        keywords: '常滑 陶瓷散步道 陶管坡 やきもの散歩道 泣きたい私は猫をかぶる 名古屋',
        fit: {
          winter: '名古屋顺路',
          summer: '名古屋顺路',
        },
      },
      {
        site: 'shimonada',
        kind: '作品关联 · 海边车站',
        description:
          '在予赞线的小站望向濑户内海，傍晚适合听《だから僕は音楽を辞めた》。先确认返程列车，拍摄时保持站台安全距离。',
        songs: ['だから僕は音楽を辞めた'],
        keywords: '下灘駅 伊予灘 爱媛 松山 四国 濑户内海 予讃線 所以我放弃了音乐',
        fit: {
          winter: '四国沿海支线',
          summer: '四国主线已有',
        },
      },
      {
        site: 'showaKinen',
        kind: '作品巡礼 · 公园',
        description:
          '沿园内步道和开阔草地散步，寻找《春泥棒》的光影。冬季与盛夏都不在通常的赏樱期，可以分别看树影、草地和绿荫。',
        songs: ['春泥棒'],
        keywords: '立川 昭島 昭和記念公園 樱花 春小偷',
        fit: {
          winter: '东京圈半日线',
          summer: '立川绿荫半日线',
        },
      },
      {
        site: 'nerima',
        kind: '沿线延伸 · 住宅街',
        description:
          '从上石神井前往武藏关，沿车站附近的商店街与公共道路感受西武新宿线沿线的日常。可以继续向东伏见延伸。',
        songs: ['八月、某、月明かり'],
        keywords: '練馬区 関町 武蔵関 上石神井 西武新宿線 东京西郊',
        fit: {
          winter: '东京圈半日线',
          summer: '西郊傍晚散步',
        },
      },
      {
        site: 'higashifushimi',
        kind: '作品巡礼 · 高架',
        description:
          '在东伏见一带观察高架、铁路线与天空的关系。尽量选择光线充足的时段，留在合法开放的人行区域。',
        songs: ['八月、某、月明かり'],
        keywords: '東伏見 西東京市 陸橋 八月 某 月明かり 练马 东京西郊',
        fit: {
          winter: '练马沿线顺路',
          summer: '东京西郊一日线',
        },
      },
      {
        site: 'sarushima',
        kind: '作品关联 · 海岛',
        description:
          '从横须贺三笠码头乘船登岛，沿开放道参观砖墙、隧道与树荫。返程末班船和当天海况决定可停留时间。',
        songs: ['パレード'],
        keywords: '猿島 横須賀 三笠桟橋 东京湾 渡轮 Parade 游行',
        fit: {
          winter: '横须贺晴日支线',
          summer: '东京湾海岛一日线',
        },
      },
      {
        site: 'mitaka',
        kind: '作品关联 · 画廊',
        description:
          '把三鹰的画廊与街边小店放进同一次散步。画廊开放日期受展期影响，出发前先核实具体展览与开放地址。',
        songs: ['靴の花火'],
        keywords: '三鷹 ギャラリー 由芽 吉祥寺 鞋之烟花',
        fit: {
          winter: '东京圈半日线',
          summer: '三鹰吉祥寺顺路',
        },
      },
      {
        site: 'hanamaki',
        kind: '文学联动 · 童话村',
        description:
          '循着宫泽贤治《风又三郎》的文学线索来到花卷，在童话村的光影装置与自然空间里重听《又三郎》。',
        songs: ['又三郎'],
        keywords: '花巻 宮沢賢治 童話村 風の又三郎 岩手 东北 文学',
        fit: {
          winter: '东北花卷支线',
          summer: '东北主线顺路',
        },
      },
    ],
  },
  atarayo: {
    label: '可惜夜',
    title: '可惜夜',
    subtitle: 'あたらよ / Atarayo',
    aliases: '可惜夜 あたらよ Atarayo ひとみ',
    guideTitle: '黄昏歌单与线下足迹',
    guide:
      '《10月無口な君を忘れる》《夏霞》等多数实写 MV 的具体拍摄地未由官方公开。这里分别收录台场 Mini Live 足迹、《僕は…》的动画舞台联动，以及适合黄昏听歌的海滨与乐队街区。',
    tracks: [
      {
        title: '夏霞',
        caption: '傍晚 · 台场海滨',
        search: 'あたらよ 夏霞',
      },
      {
        title: '10月無口な君を忘れる',
        caption: '入夜 · 海滨灯光',
        search: 'あたらよ 10月無口な君を忘れる',
      },
      {
        title: '僕は…',
        caption: '洗足池 · 动画联动',
        search: 'あたらよ 僕は… 僕の心のヤバイやつ',
      },
    ],
    visits: [
      {
        site: 'decks',
        kind: '线下演出 · Mini Live',
        description:
          '从台场海滨公园站步行前往 DECKS Tokyo Beach，重访 Mini Live 的演出足迹。活动所在区域与开放安排请查阅当期会场公告。',
        songs: ['夏霞'],
        keywords: 'デックス東京ビーチ Mini Live 台场 小型演出 东京湾',
      },
      {
        site: 'senzokuike',
        kind: '动画联动 · S2 OP',
        description:
          '《僕は…》是《我心里危险的东西》第二季片头曲。沿洗足池的湖岸、桥与树荫散步，感受作品中的大田区日常。',
        songs: ['僕は…'],
        keywords:
          '洗足池公園 大田区 僕の心のヤバイやつ 我心里危险的东西 我心中的野兽 第二季 S2 OP',
      },
      {
        site: 'odaiba',
        kind: '推荐听歌 · 海滨黄昏',
        description:
          '从 DECKS 走向海滨公园，在日落前后看彩虹大桥和水面逐渐亮起。先听《夏霞》，再把十月的歌留给天色暗下来的时刻。',
        songs: ['夏霞', '10月無口な君を忘れる'],
        keywords: 'お台場海浜公園 彩虹大桥 海边 日落 东京湾 黄昏',
      },
      {
        site: 'shelter',
        kind: '推荐听歌 · 乐队夜色',
        description:
          '沿下北泽的唱片店与 Live House 街区散步，感受东京独立乐队的夜晚。进入 SHELTER 观演前请确认当日阵容与购票要求。',
        songs: ['10月無口な君を忘れる'],
        keywords: '下北沢 SHELTER Live House 独立乐队 夜景 唱片店',
      },
    ],
  },
};

interface RouteStep {
  site: SiteKey;
  mode: '步行' | '电车' | '电车＋步行';
  instruction: string;
}

interface MusicRoute {
  key: string;
  title: string;
  artist: ArtistKey;
  duration: '半日' | '一日';
  estimate: string;
  steps: readonly RouteStep[];
  tips: Record<Season, string>;
}

const ROUTES: readonly MusicRoute[] = [
  {
    key: 'shibuya',
    title: '涩谷神椿观察者半日步行线',
    artist: 'kamitsubaki',
    duration: '半日',
    estimate: '约 3–4 小时 · 全程步行',
    steps: [
      {
        site: 'scramble',
        mode: '步行',
        instruction: '从涩谷站八公口出发，经过十字路口，在街角确认当天的活动安排。',
      },
      {
        site: 'miyashita',
        mode: '步行',
        instruction: '向宫下公园方向前进，沿开放步道走到 MIYASHITA PARK 北区。',
      },
      {
        site: 'tower',
        mode: '步行',
        instruction: '转入神南一带，前往 TOWER RECORDS 寻找唱片和当期展陈。',
      },
      {
        site: 'modi',
        mode: '步行',
        instruction: '沿公园通前往 MODI，若有 animate 活动，再按活动地址前往对应店铺。',
      },
      {
        site: 'parco',
        mode: '步行',
        instruction: '继续沿公园通上坡抵达 PARCO，以展览、周边或休息时间结束行程。',
      },
    ],
    tips: {
      winter: '冬季日落早，建议午后出发，把室外街景放在前段，天黑后留给唱片店与展览。',
      summer: '盛夏可把室外步行放在傍晚，利用商场和唱片店安排补水与避暑时间。',
    },
  },
  {
    key: 'toyama',
    title: '富山雨晴×越中国分海景线',
    artist: 'yorushika',
    duration: '半日',
    estimate: '约 4–5 小时 · 冰见线＋步行',
    steps: [
      {
        site: 'amaharashi',
        mode: '电车＋步行',
        instruction: '从高冈站乘冰见线前往雨晴站，出站后沿公共道路步行至雨晴海岸。',
      },
      {
        site: 'etchuKokubu',
        mode: '电车',
        instruction: '返回雨晴站，乘往高冈方向的列车至越中国分站，在站外短暂停留后乘车返回高冈。',
      },
    ],
    tips: {
      winter: '出发前核对降雪、风浪和运行情况。立山连峰能见度受天气影响，建议为返程预留一班车的余量。',
      summer: '清晨与傍晚光线柔和。沿海遮阴有限，先查好相邻班次，再决定海岸停留时间。',
    },
  },
  {
    key: 'west-tokyo',
    title: '东京西郊夜鹿练马×立川线',
    artist: 'yorushika',
    duration: '一日',
    estimate: '约 6–8 小时 · 西武线＋多摩单轨＋步行',
    steps: [
      {
        site: 'nerima',
        mode: '电车＋步行',
        instruction: '从西武新宿站乘西武新宿线至上石神井，沿街区散步，再乘当地停靠列车前往武藏关。',
      },
      {
        site: 'higashifushimi',
        mode: '电车＋步行',
        instruction: '从武藏关乘车至东伏见，在开放的人行区域观察高架与铁路沿线。',
      },
      {
        site: 'showaKinen',
        mode: '电车＋步行',
        instruction: '由东伏见经小平转西武拜岛线至玉川上水，换多摩单轨至立川北，步行前往昭和纪念公园。',
      },
    ],
    tips: {
      winter: '先查昭和纪念公园的冬季闭园时间。若出发较晚，可反向安排，把公园放在上午。',
      summer: '午后高温时优先安排电车移动和室内休息，把步行留给清晨与傍晚。留意公园最后入园时间。',
    },
  },
  {
    key: 'odaiba',
    title: '台场可惜夜黄昏线',
    artist: 'atarayo',
    duration: '半日',
    estimate: '约 2–3 小时 · 百合海鸥线＋步行',
    steps: [
      {
        site: 'decks',
        mode: '电车＋步行',
        instruction: '从新桥乘百合海鸥线至台场海滨公园站，步行抵达 DECKS Tokyo Beach，先看 Mini Live 足迹。',
      },
      {
        site: 'odaiba',
        mode: '步行',
        instruction: '从商场海侧前往海滨公园，沿开放步道寻找面向彩虹大桥的休息处，在黄昏听完两首歌。',
      },
    ],
    tips: {
      winter: '按当天日落时间提前约一小时抵达海滨。海面风大，天黑后可回到 DECKS 休息。',
      summer: '建议在日落前约一个半小时抵达台场，避开最热时段，等海面和城市灯光一起变化。',
    },
  },
];

const YORUSHIKA_SONGS = Array.from(
  ARTISTS.yorushika.visits.reduce<Set<string>>((songs, visit) => {
    visit.songs?.forEach((song) => songs.add(song));
    return songs;
  }, new Set<string>()),
);

interface IndexedVisit {
  visit: MusicVisit;
  spot: Spot | undefined;
  searchText: string;
  ordinal: number;
}

type VisitIndex = Record<ArtistKey, IndexedVisit[]>;
type AddStatus = 'pending' | 'added' | 'failed';

function normalizeText(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (character) =>
      String.fromCharCode(character.charCodeAt(0) - 0x60),
    )
    .replace(/[\s、。・·,.!?！？「」『』《》【】()（）［］\[\]／\/:：&'“”"…_〜~—–-]+/g, '');
}

function getSearchTerms(value: string): string[] {
  return value
    .trim()
    .split(/\s+/)
    .map(normalizeText)
    .filter((term) => term.length > 0);
}

function matchesTerms(row: IndexedVisit, terms: readonly string[]): boolean {
  return terms.every((term) => row.searchText.includes(term));
}

function buildVisitIndex(allPois: Spot[]): VisitIndex {
  const spotsById = new Map<string, Spot>();

  for (const spot of allPois) {
    spotsById.set(spot.id, spot);
  }

  const index: VisitIndex = {
    kamitsubaki: [],
    albemuth: [],
    yorushika: [],
    atarayo: [],
  };

  for (const key of ARTIST_ORDER) {
    const artist = ARTISTS[key];

    index[key] = artist.visits.map((visit, ordinal) => {
      const site = SITES[visit.site];
      const spot = spotsById.get(site.id);
      const works = spot?.works
        ?.map((work) => `${work.titleZh} ${work.titleJa ?? ''}`)
        .join(' ');

      const searchText = normalizeText(
        [
          artist.label,
          artist.title,
          artist.subtitle,
          artist.aliases,
          site.name,
          site.area,
          site.mapQuery,
          visit.kind,
          visit.description,
          visit.keywords,
          visit.songs?.join(' '),
          visit.fit?.winter,
          visit.fit?.summer,
          spot?.nameZh,
          spot?.nameJa,
          spot?.city,
          spot?.prefecture,
          spot?.animeScene,
          spot?.access,
          works,
        ]
          .filter(Boolean)
          .join(' '),
      );

      return { visit, spot, searchText, ordinal };
    });
  }

  return index;
}

function padNumber(value: number): string {
  return String(value).padStart(2, '0');
}

function getCoordinates(spot: Spot | undefined): string | null {
  if (
    !spot ||
    !Number.isFinite(spot.lat) ||
    !Number.isFinite(spot.lng) ||
    Math.abs(spot.lat) > 90 ||
    Math.abs(spot.lng) > 180 ||
    (spot.lat === 0 && spot.lng === 0)
  ) {
    return null;
  }

  return `${spot.lat},${spot.lng}`;
}

interface MapDestination {
  href: string;
  isNameSearch: boolean;
}

function getMapDestination(siteKey: SiteKey, spot: Spot | undefined): MapDestination {
  const url = spot?.googleMapsUrl?.trim();

  if (
    url &&
    /^https?:\/\/(?:(?:www\.)?google\.(?:com|co\.jp|com\.hk|cn)\/maps(?:[/?#]|$)|maps\.google\.(?:com|co\.jp|com\.hk|cn)(?:[/?#]|$)|maps\.app\.goo\.gl\/|goo\.gl\/maps(?:[/?#]|$))/i.test(
      url,
    )
  ) {
    return {
      href: url.replace(/^http:\/\//i, 'https://'),
      isNameSearch: false,
    };
  }

  const coordinates = getCoordinates(spot);

  if (coordinates) {
    return {
      href: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        coordinates,
      )}`,
      isNameSearch: false,
    };
  }

  const site = SITES[siteKey];
  const nameQuery = spot?.nameJa?.trim()
    ? [spot.nameJa, spot.prefecture, spot.city].filter(Boolean).join(' ')
    : site.mapQuery;

  return {
    href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(nameQuery)}`,
    isNameSearch: true,
  };
}

function getListeningUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

const useBrowserLayoutEffect =
  typeof document === 'undefined' ? React.useEffect : React.useLayoutEffect;

function useDialogBehavior(
  dialogRef: React.RefObject<HTMLDialogElement>,
  closeButtonRef: React.RefObject<HTMLButtonElement>,
  onClose: () => void,
): void {
  const currentClose = React.useRef(onClose);

  useBrowserLayoutEffect(() => {
    currentClose.current = onClose;
  }, [onClose]);

  useBrowserLayoutEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    const owner = dialog.ownerDocument;
    const previouslyFocused = owner.activeElement;
    const body = owner.body;
    const root = owner.documentElement;
    const previousBodyOverflow = body.style.overflow;
    const previousRootOverflow = root.style.overflow;
    const nativeModal = typeof dialog.showModal === 'function' && dialog.isConnected;

    if (nativeModal) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      dialog.setAttribute('open', '');
    }

    body.style.overflow = 'hidden';
    root.style.overflow = 'hidden';
    closeButtonRef.current?.focus({ preventScroll: true });

    function handleKeyDown(event: KeyboardEvent): void {
      if (!dialog || event.defaultPrevented || event.isComposing) {
        return;
      }

      const target = event.target;

      if (target instanceof Element) {
        const containingDialog = target.closest('dialog[open]');
        if (containingDialog && containingDialog !== dialog) {
          return;
        }
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        currentClose.current();
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex="0"]',
        ),
      ).filter((element) => {
        if (
          element.tabIndex < 0 ||
          element.closest('[hidden]') ||
          element.closest('[inert]') ||
          element.getAttribute('aria-hidden') === 'true'
        ) {
          return false;
        }

        const closedDetails = element.closest('details:not([open])');

        return !closedDetails || element === closedDetails.querySelector('summary');
      });

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const current = owner.activeElement;

      if (!first || !last) {
        event.preventDefault();
        closeButtonRef.current?.focus({ preventScroll: true });
        return;
      }

      if (!current || !dialog.contains(current) || current === dialog) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      if (event.shiftKey && current === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function handleFocusIn(event: FocusEvent): void {
      if (
        !nativeModal &&
        dialog &&
        event.target instanceof Node &&
        !dialog.contains(event.target)
      ) {
        closeButtonRef.current?.focus({ preventScroll: true });
      }
    }

    owner.addEventListener('keydown', handleKeyDown);
    owner.addEventListener('focusin', handleFocusIn);

    return () => {
      owner.removeEventListener('keydown', handleKeyDown);
      owner.removeEventListener('focusin', handleFocusIn);

      if (dialog.open && nativeModal && typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }

      body.style.overflow = previousBodyOverflow;
      root.style.overflow = previousRootOverflow;

      if (
        previouslyFocused instanceof HTMLElement &&
        previouslyFocused.isConnected &&
        !dialog.contains(previouslyFocused)
      ) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [dialogRef, closeButtonRef]);
}

interface ArtistGuideProps {
  artistKey: ArtistKey;
}

function ArtistGuide({ artistKey }: ArtistGuideProps) {
  const artist = ARTISTS[artistKey];
  const hasStore = artistKey === 'kamitsubaki' || artistKey === 'albemuth';

  return (
    <section className="mpm-guide" aria-label={artist.guideTitle}>
      <div className="mpm-section-kicker">
        <span className="mpm-note-mark" aria-hidden="true">
          ♪
        </span>
        <span>巡礼笔记</span>
      </div>

      <h4>{artist.guideTitle}</h4>
      <p className="mpm-guide-text">{artist.guide}</p>

      {artist.tracks && (
        <div className="mpm-listening">
          <div className="mpm-listening-heading">
            <strong>听歌卡</strong>
            <span>在 YouTube 搜索曲目</span>
          </div>
          <div className="mpm-track-grid">
            {artist.tracks.map((track, index) => (
              <a
                key={track.title}
                className="mpm-track"
                href={getListeningUrl(track.search)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`在 YouTube 搜索《${track.title}》`}
              >
                <span className="mpm-track-number" aria-hidden="true">
                  {padNumber(index + 1)}
                </span>
                <span className="mpm-track-copy">
                  <strong lang="ja">《{track.title}》</strong>
                  <small>{track.caption}</small>
                </span>
                <span className="mpm-external" aria-hidden="true">
                  ↗
                </span>
              </a>
            ))}
          </div>
        </div>
      )}

      {hasStore && (
        <div className="mpm-resource-links">
          {artistKey === 'kamitsubaki' && (
            <React.Fragment>
              <a
                href="https://x.com/kamitsubaki_jp"
                target="_blank"
                rel="noopener noreferrer"
              >
                官方 X <span aria-hidden="true">↗</span>
              </a>
              <a
                href="https://kamitsubaki.jp/"
                target="_blank"
                rel="noopener noreferrer"
              >
                神椿官网 <span aria-hidden="true">↗</span>
              </a>
            </React.Fragment>
          )}
          <a href={STORE_URL} target="_blank" rel="noopener noreferrer">
            FINDME STORE by THINKR <span aria-hidden="true">↗</span>
          </a>
        </div>
      )}

      {artistKey === 'yorushika' && (
        <div className="mpm-guide-foot">
          <span>海岸与铁路</span>
          <span>动画与文学</span>
          <span>城市散步</span>
        </div>
      )}
    </section>
  );
}

interface RecommendedRoutesProps {
  artistKey: ArtistKey;
  season: Season;
  onVisit: (artistKey: ArtistKey, site: SiteKey) => void;
}

function RecommendedRoutes({
  artistKey,
  season,
  onVisit,
}: RecommendedRoutesProps) {
  const preferredArtist = artistKey === 'albemuth' ? 'kamitsubaki' : artistKey;
  const orderedRoutes = [
    ...ROUTES.filter((route) => route.artist === preferredArtist),
    ...ROUTES.filter((route) => route.artist !== preferredArtist),
  ];

  return (
    <section className="mpm-routes" aria-label="推荐半日与一日串联动线">
      <div className="mpm-routes-heading">
        <div>
          <div className="mpm-section-kicker">
            <span className="mpm-route-mark" aria-hidden="true">
              ●—●
            </span>
            <span>步行与电车</span>
          </div>
          <h4>推荐半日 / 一日动线</h4>
        </div>
        <span className="mpm-route-count">{padNumber(ROUTES.length)}</span>
      </div>

      <div className="mpm-route-list">
        {orderedRoutes.map((route) => (
          <details
            key={route.key}
            className="mpm-route"
            data-recommended={route.artist === preferredArtist}
          >
            <summary>
              <span className="mpm-route-duration">{route.duration}</span>
              <span className="mpm-route-title">{route.title}</span>
            </summary>

            <div className="mpm-route-content">
              <p className="mpm-route-estimate">{route.estimate}</p>
              <ol className="mpm-steps">
                {route.steps.map((step, index) => {
                  const belongsToCurrentArtist = ARTISTS[artistKey].visits.some(
                    (visit) => visit.site === step.site,
                  );
                  const destinationArtist = belongsToCurrentArtist
                    ? artistKey
                    : route.artist;

                  return (
                    <li key={step.site} className="mpm-step">
                      <span className="mpm-step-number" aria-hidden="true">
                        {padNumber(index + 1)}
                      </span>

                      <div className="mpm-step-body">
                        <div className="mpm-step-heading">
                          <button
                            type="button"
                            onClick={() => onVisit(destinationArtist, step.site)}
                            aria-label={`查看地点 ${SITES[step.site].name}`}
                          >
                            {SITES[step.site].name}
                            <span aria-hidden="true"> ↘</span>
                          </button>
                          <span className="mpm-step-mode">{step.mode}</span>
                        </div>
                        <p>{step.instruction}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>

              <p className="mpm-route-tip">
                <strong>{SEASON_LABELS[season]}提醒</strong>
                {route.tips[season]}
              </p>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

interface SpotDetailsProps {
  spot: Spot;
}

function SpotDetails({ spot }: SpotDetailsProps) {
  const coordinates = getCoordinates(spot);
  const duration =
    typeof spot.recommendedDurationMin === 'number' &&
    Number.isFinite(spot.recommendedDurationMin) &&
    spot.recommendedDurationMin > 0
      ? `约 ${spot.recommendedDurationMin} 分钟`
      : '';

  const cost =
    typeof spot.estimatedCostJpy === 'number' &&
    Number.isFinite(spot.estimatedCostJpy) &&
    spot.estimatedCostJpy >= 0
      ? spot.estimatedCostJpy === 0
        ? '免费'
        : `约 ¥${spot.estimatedCostJpy.toLocaleString('ja-JP')}`
      : '';

  const seasonSuggestion =
    spot.seasonSuitability && spot.seasonSuitability !== 'all'
      ? SEASON_LABELS[spot.seasonSuitability]
      : '';

  const items: Array<[string, string | undefined]> = [
    ['作品关联', spot.animeScene],
    ['交通', spot.access],
    ['最佳时段', spot.bestTime],
    ['开放时间', spot.openingHours],
    ['休息日', spot.closedDays],
    ['建议停留', duration],
    ['预计费用', cost],
    ['适合季节', seasonSuggestion],
    ['到访提示', spot.tips],
    ['备选安排', spot.planB],
    ['坐标', coordinates ? `${spot.lat.toFixed(6)}, ${spot.lng.toFixed(6)}` : ''],
  ];

  const visibleItems = items.filter(([, value]) => Boolean(value?.trim()));

  if (visibleItems.length === 0) {
    return null;
  }

  return (
    <details className="mpm-spot-details">
      <summary>
        <span>交通与到访信息</span>
        {duration && <span className="mpm-detail-duration">{duration}</span>}
      </summary>
      <dl>
        {visibleItems.map(([label, value]) => (
          <div className="mpm-detail-row" key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

interface MusicSpotCardProps {
  row: IndexedVisit;
  season: Season;
  cardId: string;
  collected: boolean;
  addStatus: AddStatus | undefined;
  onSelectPoi: MusicPilgrimageModalProps['onSelectPoi'];
  onAdd: MusicPilgrimageModalProps['onAddSpotToDay'];
  onClose: () => void;
}

function MusicSpotCard({
  row,
  season,
  cardId,
  collected,
  addStatus,
  onSelectPoi,
  onAdd,
  onClose,
}: MusicSpotCardProps) {
  const { visit, spot, ordinal } = row;
  const site = SITES[visit.site];
  const title = spot?.nameZh?.trim() || site.name;
  const area =
    Array.from(new Set([spot?.prefecture, spot?.city].filter(Boolean))).join(' · ') ||
    site.area;

  const alternativeNames = Array.from(
    new Set(
      [site.name, spot?.nameJa?.trim()].filter(
        (value): value is string => Boolean(value) && value !== title,
      ),
    ),
  );

  const destination = getMapDestination(visit.site, spot);
  const added = addStatus === 'added';
  const pending = addStatus === 'pending';
  const [locateError, setLocateError] = React.useState(false);

  function handleSelect(): void {
    if (!onSelectPoi) {
      return;
    }

    setLocateError(false);

    try {
      onSelectPoi(site.id);
    } catch {
      setLocateError(true);
      return;
    }

    onClose();
  }

  const addLabel = added
    ? '已加入'
    : pending
      ? '加入中'
      : addStatus === 'failed'
        ? '重新加入'
        : '加入当日行程';

  return (
    <article
      id={cardId}
      className="mpm-card"
      data-collected={collected}
      data-poi-id={site.id}
      tabIndex={-1}
      aria-labelledby={`${cardId}-title`}
    >
      <div className="mpm-card-top">
        <div className="mpm-card-index">
          <span className="mpm-card-number">{padNumber(ordinal + 1)}</span>
          <span className="mpm-kind">{visit.kind}</span>
        </div>
        <span className="mpm-stamp" data-collected={collected}>
          <span aria-hidden="true">{collected ? '✓' : '○'}</span>
          {collected ? '已打卡' : '未打卡'}
        </span>
      </div>

      <div className="mpm-place-heading">
        <p className="mpm-location">{area}</p>
        <h5 id={`${cardId}-title`}>{title}</h5>
        {alternativeNames.length > 0 && (
          <p className="mpm-alternative-name">{alternativeNames.join(' · ')}</p>
        )}
      </div>

      {visit.songs && visit.songs.length > 0 && (
        <div className="mpm-song-tags" aria-label="关联曲目">
          {visit.songs.map((song) => (
            <span key={song} lang="ja">
              《{song}》
            </span>
          ))}
        </div>
      )}

      <p className="mpm-card-description">{visit.description}</p>

      {visit.fit && (
        <div className="mpm-season-fit" aria-label="冬夏顺路度">
          {SEASONS.map((itemSeason) => (
            <span
              key={itemSeason}
              className="mpm-season-tag"
              data-current={itemSeason === season}
            >
              <b>{itemSeason === 'winter' ? '冬' : '夏'}</b>
              {visit.fit?.[itemSeason]}
            </span>
          ))}
        </div>
      )}

      <div className="mpm-card-bottom">
        {spot && <SpotDetails spot={spot} />}

        {!spot && (
          <p className="mpm-catalog-note">
            馆内巡礼资料 · Google Maps 按地名查找，出发前请核对地址。
          </p>
        )}

        {spot && destination.isNameSearch && (
          <p className="mpm-catalog-note">
            Google Maps 将按地点名称查找，请确认目的地后再导航。
          </p>
        )}

        <div className="mpm-actions">
          <button
            type="button"
            className="mpm-action mpm-locate"
            disabled={!onSelectPoi}
            onClick={handleSelect}
            aria-label={`在地图与行程中定位 ${title}`}
            title={onSelectPoi ? '在地图与行程中定位' : '当前页面未接入地图定位'}
          >
            <span aria-hidden="true">◎</span>
            定位
          </button>

          <button
            type="button"
            className="mpm-action mpm-add"
            data-added={added}
            disabled={!onAdd || added || pending}
            onClick={() => onAdd?.(site.id)}
            aria-label={`${addLabel} ${title}`}
            aria-busy={pending}
            title={onAdd ? addLabel : '当前页面未接入当日行程'}
          >
            <span aria-hidden="true">{added ? '✓' : pending ? '·' : '＋'}</span>
            {addLabel}
          </button>

          <a
            className="mpm-action mpm-maps"
            href={destination.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={
              destination.isNameSearch
                ? `在 Google Maps 搜索 ${title}`
                : `打开 Google Maps 导航至 ${title}`
            }
            title={destination.isNameSearch ? '在 Google Maps 搜索' : '打开 Google Maps 导航'}
          >
            Google Maps
            <span aria-hidden="true">↗</span>
          </a>
        </div>

        <div className="mpm-card-status" role="status" aria-live="polite">
          {added && <span className="mpm-success">✓ 已加入当日行程</span>}
          {pending && <span>正在加入当日行程</span>}
          {addStatus === 'failed' && (
            <span className="mpm-error">加入未成功，请确认当日行程后重试。</span>
          )}
          {locateError && (
            <span className="mpm-error">暂时无法定位，可通过 Google Maps 查看地点。</span>
          )}
        </div>
      </div>
    </article>
  );
}

interface ProgressMeterProps {
  name: string;
  collected: number;
  total: number;
}

function ProgressMeter({ name, collected, total }: ProgressMeterProps) {
  return (
    <div className="mpm-progress">
      <div className="mpm-progress-caption">
        <span>已打卡 · 双季累计</span>
        <strong>
          {collected}
          <span> / {total}</span>
        </strong>
      </div>
      <div
        className="mpm-progress-track"
        role="progressbar"
        aria-label={`${name}巡礼进度`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={collected}
        aria-valuetext={`已打卡 ${collected} 处，共 ${total} 处`}
      >
        {Array.from({ length: total }, (_, index) => (
          <span key={index} data-filled={index < collected} />
        ))}
      </div>
    </div>
  );
}

function MusicPilgrimageContent({
  onClose,
  season,
  allPois,
  collectedStamps,
  onSelectPoi,
  onAddSpotToDay,
}: MusicPilgrimageModalProps) {
  const start = useTravelStore((state) => state.tripStartDates[season]);
  const uid = React.useId();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const listHeadingRef = React.useRef<HTMLHeadingElement>(null);
  const pointerStartedOnBackdrop = React.useRef(false);
  const addLocks = React.useRef(new Set<string>());

  const [artistKey, setArtistKey] = React.useState<ArtistKey>('kamitsubaki');
  const [query, setQuery] = React.useState('');
  const [song, setSong] = React.useState('');
  const [unvisitedOnly, setUnvisitedOnly] = React.useState(false);
  const [addStates, setAddStates] = React.useState<
    Partial<Record<string, AddStatus>>
  >({});
  const [jumpRequest, setJumpRequest] = React.useState<{ site: SiteKey } | null>(null);

  useDialogBehavior(dialogRef, closeButtonRef, onClose);

  const visitIndex = React.useMemo(() => buildVisitIndex(allPois), [allPois]);
  const terms = React.useMemo(() => getSearchTerms(query), [query]);

  const stampedIds = React.useMemo(() => {
    const ids = new Set<string>();

    for (const [key, stamp] of Object.entries(collectedStamps)) {
      if (stamp) {
        ids.add(stamp.poiId || key);
      }
    }

    return ids;
  }, [collectedStamps]);

  const artist = ARTISTS[artistKey];
  const artistRows = visitIndex[artistKey];

  const total = artistRows.length;
  const collectedCount = artistRows.reduce(
    (count, row) => count + Number(stampedIds.has(SITES[row.visit.site].id)),
    0,
  );

  const matchingRows = artistRows.filter((row) => {
    if (!matchesTerms(row, terms)) {
      return false;
    }

    if (artistKey === 'yorushika' && song && !row.visit.songs?.includes(song)) {
      return false;
    }

    if (unvisitedOnly && stampedIds.has(SITES[row.visit.site].id)) {
      return false;
    }

    return true;
  });

  const hasFilters =
    terms.length > 0 || (artistKey === 'yorushika' && song.length > 0) || unvisitedOnly;

  const matchingCounts: Record<ArtistKey, number> = {
    kamitsubaki: 0,
    albemuth: 0,
    yorushika: 0,
    atarayo: 0,
  };

  for (const key of ARTIST_ORDER) {
    matchingCounts[key] = visitIndex[key].filter((row) => matchesTerms(row, terms)).length;
  }

  function moveToTop(): void {
    if (panelRef.current) {
      panelRef.current.scrollTop = 0;
    }
  }

  function focusInsidePanel(element: HTMLElement): void {
    const panel = panelRef.current;

    if (!panel || !panel.contains(element)) {
      return;
    }

    element.focus({ preventScroll: true });
    const panelRect = panel.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();

    panel.scrollTop = Math.max(
      0,
      panel.scrollTop + elementRect.top - panelRect.top - 14,
    );
  }

  useBrowserLayoutEffect(() => {
    if (!jumpRequest || !panelRef.current) {
      return;
    }

    const element = panelRef.current.ownerDocument.getElementById(
      `${uid}-site-${jumpRequest.site}`,
    );

    if (element) {
      focusInsidePanel(element);
    }
  }, [jumpRequest, uid]);

  function clearFilters(): void {
    setQuery('');
    setSong('');
    setUnvisitedOnly(false);
    moveToTop();
  }

  function selectArtist(next: ArtistKey): void {
    if (next !== artistKey) {
      setArtistKey(next);
      setSong('');
      setUnvisitedOnly(false);

      if (terms.length > 0 && matchingCounts[next] === 0) {
        setQuery('');
      }
    }

    moveToTop();
  }

  function handleTabKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ): void {
    let nextIndex: number;

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        nextIndex = (currentIndex + 1) % ARTIST_ORDER.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        nextIndex = (currentIndex + ARTIST_ORDER.length - 1) % ARTIST_ORDER.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = ARTIST_ORDER.length - 1;
        break;
      default:
        return;
    }

    const next = ARTIST_ORDER[nextIndex];

    if (!next) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    selectArtist(next);
    event.currentTarget.ownerDocument
      .getElementById(`${uid}-tab-${next}`)
      ?.focus({ preventScroll: true });
  }

  function updateQuery(value: string): void {
    const nextTerms = getSearchTerms(value);
    setQuery(value);

    if (
      nextTerms.length > 0 &&
      !visitIndex[artistKey].some((row) => matchesTerms(row, nextTerms))
    ) {
      const nextArtist = ARTIST_ORDER.find((key) =>
        visitIndex[key].some((row) => matchesTerms(row, nextTerms)),
      );

      if (nextArtist && nextArtist !== artistKey) {
        setArtistKey(nextArtist);
        setSong('');
        setUnvisitedOnly(false);
      }
    }

    moveToTop();
  }

  function jumpToVisit(nextArtist: ArtistKey, site: SiteKey): void {
    setQuery('');
    setSong('');
    setUnvisitedOnly(false);
    setArtistKey(nextArtist);
    setJumpRequest({ site });
  }

  function jumpToList(): void {
    if (listHeadingRef.current) {
      focusInsidePanel(listHeadingRef.current);
    }
  }

  function returnToTop(): void {
    moveToTop();
    dialogRef.current?.ownerDocument
      .getElementById(`${uid}-tab-${artistKey}`)
      ?.focus({ preventScroll: true });
  }

  // Props 没有日期标识，加入反馈只在本次打开期间按季节与地点保存。
  // 回调按稳定 POI ID 工作，即使完整地点资料尚未到达也可交给宿主处理。
  async function addSpot(poiId: string): Promise<void> {
    if (!onAddSpotToDay) {
      return;
    }

    const stateKey = `${season}:${poiId}`;

    if (addLocks.current.has(stateKey)) {
      return;
    }

    addLocks.current.add(stateKey);

    function updateStatus(status: AddStatus): void {
      setAddStates((previous) => ({
        ...previous,
        [stateKey]: status,
      }));
    }

    try {
      const result: unknown = onAddSpotToDay(poiId);

      if (result !== undefined) {
        updateStatus('pending');
        const outcome: unknown = await result;

        if (outcome === false) {
          addLocks.current.delete(stateKey);
          updateStatus('failed');
          return;
        }
      }

      updateStatus('added');
    } catch {
      addLocks.current.delete(stateKey);
      updateStatus('failed');
    }
  }

  function handleBackdropClick(event: React.MouseEvent<HTMLDialogElement>): void {
    event.stopPropagation();

    const shouldClose =
      event.target === event.currentTarget &&
      (pointerStartedOnBackdrop.current || event.detail === 0);

    pointerStartedOnBackdrop.current = false;

    if (shouldClose) {
      onClose();
    }
  }

  const otherMatches = ARTIST_ORDER.filter(
    (key) => key !== artistKey && matchingCounts[key] > 0,
  );

  return (
    <dialog
      ref={dialogRef}
      className="mpm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${uid}-brand ${uid}-title`}
      data-season={season}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        pointerStartedOnBackdrop.current = event.target === event.currentTarget;
      }}
      onPointerCancel={() => {
        pointerStartedOnBackdrop.current = false;
      }}
      onClick={handleBackdropClick}
    >
      <style>{MUSIC_PILGRIMAGE_STYLES}</style>

      <div className="mpm-shell">
        <header className="mpm-header">
          <div className="mpm-topbar">
            <div className="mpm-identity">
              <div className="mpm-disc" aria-hidden="true">
                <span />
              </div>

              <div className="mpm-title-block">
                <div className="mpm-eyebrow">
                  <span id={`${uid}-brand`}>神椿・夜鹿・可惜夜</span>
                  <span className="mpm-season">
                    {tripYearLabel(start)} {SEASON_LABELS[season]}
                  </span>
                </div>
                <h2 id={`${uid}-title`}>音乐圣地巡礼专馆</h2>
              </div>
            </div>

            <div className="mpm-search" role="search" aria-label="全馆地点搜索">
              <label htmlFor={`${uid}-search`}>
                <span className="mpm-magnifier" aria-hidden="true" />
                曲名 / 歌手 / 地名
              </label>

              <input
                ref={searchRef}
                id={`${uid}-search`}
                type="search"
                value={query}
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="search"
                aria-label="搜索曲名、歌手或地名"
                aria-controls={`${uid}-places`}
                onChange={(event) => updateQuery(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    jumpToList();
                  }
                }}
              />

              {query.length > 0 && (
                <button
                  type="button"
                  className="mpm-clear-search"
                  aria-label="清空搜索"
                  onClick={() => {
                    updateQuery('');
                    searchRef.current?.focus({ preventScroll: true });
                  }}
                >
                  ×
                </button>
              )}
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              className="mpm-close"
              aria-label="关闭音乐圣地巡礼专馆"
              title="关闭"
              onClick={onClose}
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>

          <div className="mpm-tabs" role="tablist" aria-label="选择音乐人">
            {ARTIST_ORDER.map((key, index) => (
              <button
                key={key}
                type="button"
                role="tab"
                id={`${uid}-tab-${key}`}
                aria-controls={`${uid}-panel-${key}`}
                aria-selected={artistKey === key}
                aria-label={ARTISTS[key].label}
                tabIndex={artistKey === key ? 0 : -1}
                onClick={() => selectArtist(key)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                <span className="mpm-tab-index" aria-hidden="true">
                  {padNumber(index + 1)}
                </span>
                <span className="mpm-tab-name">{ARTISTS[key].label}</span>
                <span className="mpm-tab-count" data-searching={terms.length > 0}>
                  {matchingCounts[key]}
                </span>
              </button>
            ))}
          </div>
        </header>

        {ARTIST_ORDER.filter((key) => key !== artistKey).map((key) => (
          <div
            key={key}
            id={`${uid}-panel-${key}`}
            role="tabpanel"
            aria-labelledby={`${uid}-tab-${key}`}
            hidden
          />
        ))}

        <div
          ref={panelRef}
          id={`${uid}-panel-${artistKey}`}
          className="mpm-panel"
          role="tabpanel"
          aria-labelledby={`${uid}-tab-${artistKey}`}
          tabIndex={0}
        >
          <div className="mpm-intro">
            <div className="mpm-artist-heading">
              <h3>{artist.title}</h3>
              <p lang="ja">{artist.subtitle}</p>
            </div>

            <ProgressMeter
              name={artist.title}
              collected={collectedCount}
              total={total}
            />

            <button
              type="button"
              className="mpm-jump"
              onClick={jumpToList}
              aria-label={`跳到地点清单，共 ${matchingRows.length} 处`}
            >
              地点清单
              <span>{matchingRows.length}</span>
              <span aria-hidden="true">↓</span>
            </button>
          </div>

          <div className="mpm-filterbar">
            {artistKey === 'yorushika' && (
              <div className="mpm-song-filter">
                <label htmlFor={`${uid}-song`}>按曲目筛选</label>
                <select
                  id={`${uid}-song`}
                  value={song}
                  onChange={(event) => {
                    setSong(event.currentTarget.value);
                    moveToTop();
                  }}
                  aria-controls={`${uid}-places`}
                >
                  <option value="">全部曲目</option>
                  {YORUSHIKA_SONGS.map((track) => (
                    <option key={track} value={track} lang="ja">
                      {track}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              className="mpm-unvisited-toggle"
              aria-pressed={unvisitedOnly}
              aria-controls={`${uid}-places`}
              onClick={() => {
                setUnvisitedOnly((previous) => !previous);
                moveToTop();
              }}
            >
              <span className="mpm-check" aria-hidden="true">
                {unvisitedOnly ? '✓' : ''}
              </span>
              仅看未打卡
            </button>

            {hasFilters && (
              <button
                type="button"
                className="mpm-reset"
                onClick={clearFilters}
              >
                清除筛选
              </button>
            )}

            {artistKey === 'kamitsubaki' && !hasFilters && (
              <span className="mpm-catalog-count">
                新收录 7 处 · 既有联动 5 处
              </span>
            )}
          </div>

          {!hasFilters && (
            <div className="mpm-feature-grid" key={artistKey}>
              <ArtistGuide artistKey={artistKey} />
              <RecommendedRoutes
                artistKey={artistKey}
                season={season}
                onVisit={jumpToVisit}
              />
            </div>
          )}

          <section
            className="mpm-places"
            id={`${uid}-places`}
            aria-labelledby={`${uid}-places-heading`}
          >
            <div className="mpm-places-heading">
              <h4
                ref={listHeadingRef}
                id={`${uid}-places-heading`}
                tabIndex={-1}
              >
                {hasFilters ? '筛选结果' : '巡礼地点'}
              </h4>
              <span
                className="mpm-results-count"
                role="status"
                aria-live="polite"
                aria-atomic="true"
              >
                {artist.label} · {matchingRows.length} / {total} 处
              </span>
            </div>

            {matchingRows.length > 0 ? (
              <div className="mpm-places-grid">
                {matchingRows.map((row) => {
                  const site = SITES[row.visit.site];
                  const stateKey = `${season}:${site.id}`;

                  return (
                    <MusicSpotCard
                      key={`${artistKey}-${site.id}`}
                      row={row}
                      season={season}
                      cardId={`${uid}-site-${row.visit.site}`}
                      collected={stampedIds.has(site.id)}
                      addStatus={addStates[stateKey]}
                      onSelectPoi={onSelectPoi}
                      onAdd={
                        onAddSpotToDay
                          ? (poiId) => {
                              void addSpot(poiId);
                            }
                          : undefined
                      }
                      onClose={onClose}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="mpm-empty">
                <span className="mpm-empty-symbol" aria-hidden="true">
                  ♪
                </span>
                <h5>
                  {unvisitedOnly && collectedCount === total
                    ? '这组地点已经全部打卡'
                    : '没有找到符合条件的地点'}
                </h5>
                <p>
                  {unvisitedOnly && collectedCount === total
                    ? '可以回看已到访地点，或前往其他音乐人分组。'
                    : '试试歌名中的几个字、歌手名或城市名，也可以清除当前筛选。'}
                </p>

                <div className="mpm-empty-actions">
                  <button type="button" onClick={clearFilters}>
                    查看全部地点
                  </button>

                  {terms.length > 0 &&
                    otherMatches.map((key) => (
                      <button
                        type="button"
                        key={key}
                        onClick={() => selectArtist(key)}
                      >
                        {ARTISTS[key].label} · {matchingCounts[key]} 处
                      </button>
                    ))}
                </div>
              </div>
            )}
          </section>

          <footer className="mpm-footer">
            <span>
              {SEASON_LABELS[season]}巡礼 · 开放时间与演出安排以出发前公告为准
            </span>
            <button type="button" onClick={returnToTop}>
              回到顶部 ↑
            </button>
          </footer>
        </div>
      </div>
    </dialog>
  );
}

export function MusicPilgrimageModal(props: MusicPilgrimageModalProps) {
  if (!props.isOpen) {
    return null;
  }

  return <MusicPilgrimageContent {...props} />;
}

const MUSIC_PILGRIMAGE_STYLES = `
dialog.mpm {
  --mpm-elevated: var(--bg-elevated, Canvas);
  --mpm-surface: var(--bg-surface, Canvas);
  --mpm-tint: var(--bg-tint, ButtonFace);
  --mpm-ink: var(--ink-primary, CanvasText);
  --mpm-secondary: var(--ink-secondary, GrayText);
  --mpm-accent: var(--accent-primary, Highlight);
  --mpm-line: var(--border-hairline, GrayText);
  --mpm-soft: var(--bg-tint, ButtonFace);
  --mpm-accent-line: var(--accent-primary, Highlight);
  --mpm-radius: 16px;
  --mpm-gutter: clamp(18px, 2.6vw, 32px);
  --mpm-numbers: ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace;

  position: fixed;
  inset: 0;
  z-index: 10000;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  max-width: none;
  max-height: none;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: clamp(12px, 2.8vw, 36px);
  border: 0;
  border-radius: 0;
  background: var(--overlay-backdrop, rgba(0, 0, 0, 0.58));
  color: var(--mpm-ink);
  font: inherit;
  line-height: 1.6;
  text-align: left;
  overflow: hidden;
  overscroll-behavior: contain;
  isolation: isolate;
  -webkit-text-size-adjust: 100%;
}

dialog.mpm:not([open]) {
  display: none;
}

dialog.mpm[open] {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  place-items: center;
}

dialog.mpm::backdrop {
  background: transparent;
}

@supports (color: color-mix(in srgb, red 10%, transparent)) {
  dialog.mpm {
    --mpm-soft: color-mix(in srgb, var(--mpm-accent) 8%, var(--mpm-surface));
    --mpm-accent-line: color-mix(in srgb, var(--mpm-accent) 40%, var(--mpm-line));
  }
}

.mpm,
.mpm *,
.mpm *::before,
.mpm *::after {
  box-sizing: border-box;
}

.mpm * {
  min-width: 0;
}

.mpm [hidden] {
  display: none !important;
}

.mpm :where(h2, h3, h4, h5, p, ul, ol, dl, dt, dd) {
  margin: 0;
}

.mpm :where(h2, h3, h4, h5, p, span, strong, small, a, button, dt, dd, label) {
  overflow-wrap: anywhere;
}

.mpm :where(h2, h3, h4, h5) {
  color: var(--mpm-ink);
  font-family: inherit;
  line-height: 1.35;
  letter-spacing: 0.01em;
}

.mpm :where(button, input, select) {
  margin: 0;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
}

.mpm :where(button, a, summary, select) {
  min-height: 44px;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}

.mpm :where(button, a, summary) {
  cursor: pointer;
}

.mpm button {
  appearance: none;
  border: 0;
  border-radius: 0;
  background: transparent;
  padding: 0;
  text-align: center;
}

.mpm button:disabled {
  cursor: not-allowed;
  opacity: 0.58;
}

.mpm a {
  color: var(--mpm-ink);
  text-decoration: none;
}

.mpm summary {
  list-style: none;
  user-select: none;
}

.mpm summary::-webkit-details-marker {
  display: none;
}

.mpm :where(button, a, summary, select, input, [tabindex]):focus-visible {
  outline: 2px solid var(--mpm-accent);
  outline-offset: 3px;
}

.mpm .mpm-shell {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 1120px;
  height: 100%;
  max-height: 920px;
  min-height: 0;
  margin: auto;
  overflow: hidden;
  color: var(--mpm-ink);
  background: var(--mpm-elevated);
  border: 1px solid var(--mpm-line);
  border-radius: 24px;
  box-shadow: var(--shadow-elevated, 0 24px 88px rgba(0, 0, 0, 0.3));
}

.mpm .mpm-header {
  flex: 0 0 auto;
  position: relative;
  z-index: 2;
  padding: 20px var(--mpm-gutter) 0;
  background: var(--mpm-elevated);
  border-bottom: 1px solid var(--mpm-line);
}

.mpm .mpm-topbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(245px, 35%) 44px;
  grid-template-areas: "identity search close";
  gap: 18px;
  align-items: center;
}

.mpm .mpm-identity {
  grid-area: identity;
  display: flex;
  align-items: center;
  gap: 14px;
}

.mpm .mpm-disc {
  position: relative;
  display: grid;
  flex: 0 0 50px;
  width: 50px;
  height: 50px;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--mpm-line);
  border-radius: 50%;
  background-color: var(--mpm-tint);
  background-image: repeating-radial-gradient(
    circle at center,
    transparent 0,
    transparent 2px,
    var(--mpm-line) 2px,
    var(--mpm-line) 3px
  );
}

.mpm .mpm-disc::before {
  content: "";
  position: absolute;
  inset: 6px;
  border: 1px solid var(--mpm-secondary);
  border-radius: 50%;
  opacity: 0.45;
}

.mpm .mpm-disc span {
  position: relative;
  display: block;
  width: 19px;
  height: 19px;
  border: 6px solid var(--mpm-accent);
  border-radius: 50%;
  background: var(--mpm-elevated);
}

.mpm .mpm-title-block {
  display: grid;
  gap: 3px;
}

.mpm .mpm-eyebrow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 10px;
  color: var(--mpm-secondary);
  font-size: 12px;
  font-weight: 550;
  line-height: 1.5;
  letter-spacing: 0.055em;
}

.mpm .mpm-season {
  padding: 2px 8px;
  color: var(--mpm-ink);
  background: var(--mpm-soft);
  border: 1px solid var(--mpm-accent-line);
  border-radius: 99px;
  font-size: 11px;
  font-weight: 650;
  letter-spacing: 0.035em;
  font-variant-numeric: tabular-nums;
}

.mpm .mpm-title-block h2 {
  font-size: clamp(21px, 2.3vw, 27px);
  font-weight: 750;
  letter-spacing: 0.025em;
}

.mpm .mpm-search {
  grid-area: search;
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 46px;
  padding: 0 3px 0 13px;
  border: 1px solid var(--mpm-line);
  border-radius: 12px;
  background: var(--mpm-surface);
}

.mpm .mpm-search:focus-within {
  border-color: var(--mpm-accent);
  box-shadow: 0 0 0 2px var(--mpm-soft);
}

.mpm .mpm-search label {
  display: flex;
  flex: 0 1 auto;
  align-items: center;
  gap: 8px;
  color: var(--mpm-secondary);
  font-size: 12px;
  font-weight: 550;
  line-height: 1.35;
  cursor: text;
}

.mpm .mpm-magnifier {
  position: relative;
  flex: 0 0 13px;
  width: 13px;
  height: 13px;
  margin-right: 2px;
  border: 1.7px solid currentColor;
  border-radius: 50%;
}

.mpm .mpm-magnifier::after {
  content: "";
  position: absolute;
  right: -5px;
  bottom: -2px;
  width: 6px;
  height: 1.7px;
  border-radius: 2px;
  background: currentColor;
  transform: rotate(45deg);
  transform-origin: center;
}

.mpm .mpm-search input {
  flex: 1 1 65px;
  width: 0;
  max-width: 100%;
  height: 44px;
  padding: 0 8px;
  border: 0;
  border-radius: 0;
  outline: 0;
  box-shadow: none;
  color: var(--mpm-ink);
  background: transparent;
  font-size: 16px;
  appearance: none;
  -webkit-appearance: none;
}

.mpm .mpm-search input:focus-visible {
  outline: none;
}

.mpm .mpm-search input::-webkit-search-cancel-button,
.mpm .mpm-search input::-webkit-search-decoration {
  -webkit-appearance: none;
}

.mpm .mpm-clear-search,
.mpm .mpm-close {
  display: inline-grid;
  flex: 0 0 auto;
  width: 44px;
  height: 44px;
  place-items: center;
  color: var(--mpm-secondary);
  font-size: 25px;
  font-weight: 350;
  line-height: 1;
  border-radius: 50%;
}

.mpm .mpm-clear-search {
  width: 40px;
  height: 40px;
  min-height: 40px;
  font-size: 22px;
}

.mpm .mpm-close {
  grid-area: close;
  border: 1px solid var(--mpm-line);
  background: var(--mpm-tint);
}

.mpm .mpm-tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
  width: 100%;
  margin-top: 18px;
}

.mpm .mpm-tabs button {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 50px;
  padding: 9px 8px 11px;
  border-radius: 11px 11px 0 0;
  color: var(--mpm-secondary);
  font-size: 14px;
  font-weight: 550;
  line-height: 1.4;
}

.mpm .mpm-tabs button[aria-selected="true"] {
  color: var(--mpm-ink);
  background: var(--mpm-soft);
  font-weight: 720;
  box-shadow: inset 0 -3px 0 var(--mpm-accent);
}

.mpm .mpm-tabs button:focus-visible {
  outline-offset: -3px;
}

.mpm .mpm-tab-index,
.mpm .mpm-tab-count,
.mpm .mpm-route-count,
.mpm .mpm-track-number,
.mpm .mpm-card-number,
.mpm .mpm-step-number {
  font-family: var(--mpm-numbers);
  font-variant-numeric: tabular-nums;
}

.mpm .mpm-tab-index {
  color: var(--mpm-secondary);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.035em;
}

.mpm .mpm-tab-count {
  display: inline-flex;
  flex: 0 0 auto;
  min-width: 23px;
  min-height: 21px;
  align-items: center;
  justify-content: center;
  padding: 2px 5px;
  color: var(--mpm-secondary);
  background: var(--mpm-tint);
  border-radius: 7px;
  font-size: 11px;
  line-height: 1.2;
}

.mpm .mpm-tabs button[aria-selected="true"] .mpm-tab-count {
  color: var(--mpm-ink);
  background: var(--mpm-elevated);
}

.mpm .mpm-panel {
  flex: 1 1 auto;
  width: 100%;
  min-height: 0;
  padding: 24px var(--mpm-gutter) 18px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--mpm-line) transparent;
  scroll-padding-block: 16px;
  -webkit-overflow-scrolling: touch;
}

.mpm .mpm-panel:focus-visible {
  outline-offset: -3px;
}

.mpm .mpm-panel::-webkit-scrollbar {
  width: 8px;
}

.mpm .mpm-panel::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: 8px;
  background: var(--mpm-line);
  background-clip: padding-box;
}

.mpm .mpm-intro {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(180px, 25%) auto;
  align-items: center;
  gap: 24px;
}

.mpm .mpm-artist-heading h3 {
  font-size: clamp(21px, 2.1vw, 26px);
  font-weight: 740;
}

.mpm .mpm-artist-heading p {
  margin-top: 4px;
  color: var(--mpm-secondary);
  font-size: 13px;
  line-height: 1.65;
}

.mpm .mpm-progress {
  display: grid;
  gap: 8px;
}

.mpm .mpm-progress-caption {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 10px;
  color: var(--mpm-secondary);
  font-size: 12px;
}

.mpm .mpm-progress-caption strong {
  color: var(--mpm-ink);
  font-family: var(--mpm-numbers);
  font-size: 23px;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.mpm .mpm-progress-caption strong span {
  color: var(--mpm-secondary);
  font-size: 14px;
  font-weight: 500;
}

.mpm .mpm-progress-track {
  display: flex;
  gap: 3px;
  width: 100%;
  height: 7px;
}

.mpm .mpm-progress-track span {
  flex: 1 1 0;
  border: 1px solid var(--mpm-line);
  border-radius: 4px;
  background: var(--mpm-tint);
}

.mpm .mpm-progress-track span[data-filled="true"] {
  border-color: var(--mpm-accent);
  background: var(--mpm-accent);
}

.mpm .mpm-jump,
.mpm .mpm-unvisited-toggle,
.mpm .mpm-reset,
.mpm .mpm-empty-actions button,
.mpm .mpm-footer button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 8px 13px;
  border: 1px solid var(--mpm-line);
  border-radius: 11px;
  color: var(--mpm-ink);
  background: var(--mpm-surface);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
}

.mpm .mpm-jump {
  border-color: var(--mpm-accent-line);
  background: var(--mpm-soft);
}

.mpm .mpm-jump span:first-child {
  font-family: var(--mpm-numbers);
  font-weight: 650;
}

.mpm .mpm-filterbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  margin: 16px 0 18px;
}

.mpm .mpm-song-filter {
  display: flex;
  flex: 0 1 355px;
  align-items: center;
  gap: 10px;
}

.mpm .mpm-song-filter label {
  flex: 0 0 auto;
  color: var(--mpm-secondary);
  font-size: 13px;
  font-weight: 600;
}

.mpm .mpm-song-filter select {
  flex: 1 1 auto;
  width: 100%;
  max-width: 100%;
  min-height: 44px;
  padding: 8px 10px;
  border: 1px solid var(--mpm-line);
  border-radius: 11px;
  color: var(--mpm-ink);
  background: var(--mpm-surface);
  font-size: 14px;
  line-height: 1.4;
  cursor: pointer;
}

.mpm .mpm-song-filter option {
  color: var(--mpm-ink);
  background: var(--mpm-surface);
}

.mpm .mpm-unvisited-toggle[aria-pressed="true"] {
  background: var(--mpm-soft);
  border-color: var(--mpm-accent-line);
}

.mpm .mpm-check {
  display: inline-grid;
  flex: 0 0 16px;
  width: 16px;
  height: 16px;
  place-items: center;
  border: 1px solid var(--mpm-secondary);
  border-radius: 5px;
  color: var(--mpm-ink);
  font-size: 12px;
  line-height: 1;
}

.mpm .mpm-unvisited-toggle[aria-pressed="true"] .mpm-check {
  border-color: var(--mpm-accent);
}

.mpm .mpm-reset {
  color: var(--mpm-secondary);
  background: transparent;
}

.mpm .mpm-catalog-count {
  margin-left: auto;
  color: var(--mpm-secondary);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.mpm .mpm-feature-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.04fr) minmax(0, 1fr);
  align-items: start;
  gap: 16px;
  margin-bottom: 26px;
}

.mpm .mpm-guide,
.mpm .mpm-routes {
  padding: 20px;
  overflow: hidden;
  border: 1px solid var(--mpm-line);
  border-radius: var(--mpm-radius);
  background: var(--mpm-surface);
}

.mpm .mpm-guide {
  position: relative;
  border-color: var(--mpm-accent-line);
  background: var(--mpm-soft);
}

.mpm .mpm-guide::before {
  content: "";
  position: absolute;
  top: 20px;
  bottom: 20px;
  left: 0;
  width: 3px;
  border-radius: 0 4px 4px 0;
  background: var(--mpm-accent);
}

.mpm .mpm-section-kicker {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 7px;
  color: var(--mpm-secondary);
  font-size: 11px;
  font-weight: 650;
  letter-spacing: 0.1em;
}

.mpm .mpm-note-mark,
.mpm .mpm-route-mark {
  color: var(--mpm-accent);
  font-size: 16px;
  font-weight: 750;
  line-height: 1;
  letter-spacing: 0;
}

.mpm .mpm-route-mark {
  font-size: 10px;
}

.mpm .mpm-guide h4,
.mpm .mpm-routes h4,
.mpm .mpm-places-heading h4 {
  font-size: 17px;
  font-weight: 720;
}

.mpm .mpm-guide-text {
  margin-top: 10px;
  color: var(--mpm-ink);
  font-size: 13px;
  line-height: 1.9;
}

.mpm .mpm-resource-links {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 15px;
}

.mpm .mpm-resource-links a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 42px;
  padding: 7px 11px;
  border: 1px solid var(--mpm-line);
  border-radius: 10px;
  background: var(--mpm-surface);
  font-size: 12px;
  font-weight: 650;
  line-height: 1.45;
}

.mpm .mpm-resource-links a span,
.mpm .mpm-external {
  flex: 0 0 auto;
  color: var(--mpm-secondary);
  font-size: 15px;
  line-height: 1;
}

.mpm .mpm-guide-foot {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 16px;
}

.mpm .mpm-guide-foot span {
  padding: 5px 9px;
  border: 1px solid var(--mpm-line);
  border-radius: 8px;
  color: var(--mpm-secondary);
  background: var(--mpm-surface);
  font-size: 12px;
}

.mpm .mpm-listening {
  margin-top: 17px;
}

.mpm .mpm-listening-heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 4px 10px;
  margin-bottom: 8px;
}

.mpm .mpm-listening-heading strong {
  font-size: 13px;
  font-weight: 700;
}

.mpm .mpm-listening-heading > span {
  color: var(--mpm-secondary);
  font-size: 11px;
}

.mpm .mpm-track-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

.mpm .mpm-track {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 10px;
  border: 1px solid var(--mpm-line);
  border-radius: 10px;
  background: var(--mpm-surface);
}

.mpm .mpm-track-number {
  flex: 0 0 auto;
  color: var(--mpm-secondary);
  font-size: 11px;
}

.mpm .mpm-track-copy {
  display: grid;
  flex: 1 1 auto;
  gap: 3px;
}

.mpm .mpm-track-copy strong {
  color: var(--mpm-ink);
  font-size: 12px;
  font-weight: 650;
  line-height: 1.5;
}

.mpm .mpm-track-copy small {
  color: var(--mpm-secondary);
  font-size: 11px;
  line-height: 1.45;
}

.mpm .mpm-routes-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.mpm .mpm-route-count {
  color: var(--mpm-secondary);
  font-size: 23px;
  font-weight: 450;
  line-height: 1;
}

.mpm .mpm-route-list {
  border-top: 1px solid var(--mpm-line);
}

.mpm .mpm-route {
  border-bottom: 1px solid var(--mpm-line);
}

.mpm .mpm-route:last-child {
  border-bottom: 0;
}

.mpm .mpm-route > summary {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) 18px;
  align-items: center;
  gap: 9px;
  min-height: 49px;
  padding: 9px 0;
  border-radius: 6px;
}

.mpm .mpm-route > summary::after,
.mpm .mpm-spot-details > summary::after {
  content: "+";
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--mpm-secondary);
  font-family: var(--mpm-numbers);
  font-size: 19px;
  font-weight: 400;
  line-height: 1;
}

.mpm .mpm-route[open] > summary::after,
.mpm .mpm-spot-details[open] > summary::after {
  content: "−";
  color: var(--mpm-accent);
}

.mpm .mpm-route-duration {
  display: inline-flex;
  justify-content: center;
  min-width: 39px;
  padding: 3px 7px;
  border: 1px solid var(--mpm-line);
  border-radius: 7px;
  color: var(--mpm-secondary);
  background: var(--mpm-tint);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.5;
}

.mpm .mpm-route[data-recommended="true"] .mpm-route-duration {
  border-color: var(--mpm-accent-line);
  color: var(--mpm-ink);
  background: var(--mpm-soft);
}

.mpm .mpm-route-title {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.6;
}

.mpm .mpm-route[open] .mpm-route-title {
  font-weight: 720;
}

.mpm .mpm-route-content {
  padding: 0 0 15px;
}

.mpm .mpm-route-estimate {
  margin-bottom: 10px;
  color: var(--mpm-secondary);
  font-size: 12px;
  line-height: 1.6;
}

.mpm .mpm-steps {
  display: grid;
  gap: 0;
  padding: 0;
  list-style: none;
}

.mpm .mpm-step {
  position: relative;
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr);
  align-items: start;
  gap: 10px;
  padding-bottom: 10px;
}

.mpm .mpm-step:not(:last-child)::before {
  content: "";
  position: absolute;
  top: 32px;
  bottom: -8px;
  left: 13px;
  width: 1px;
  background: var(--mpm-accent-line);
}

.mpm .mpm-step-number {
  position: relative;
  z-index: 1;
  display: grid;
  width: 28px;
  height: 28px;
  margin-top: 6px;
  place-items: center;
  border: 1px solid var(--mpm-accent-line);
  border-radius: 50%;
  color: var(--mpm-ink);
  background: var(--mpm-soft);
  font-size: 11px;
}

.mpm .mpm-step-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 2px 8px;
}

.mpm .mpm-step-heading button {
  min-height: 40px;
  padding: 5px 0;
  border-radius: 5px;
  color: var(--mpm-ink);
  font-size: 13px;
  font-weight: 700;
  line-height: 1.55;
  text-align: left;
}

.mpm .mpm-step-heading button span {
  color: var(--mpm-accent);
}

.mpm .mpm-step-mode {
  padding: 2px 6px;
  border-radius: 6px;
  color: var(--mpm-secondary);
  background: var(--mpm-tint);
  font-size: 11px;
  font-weight: 550;
}

.mpm .mpm-step-body p {
  color: var(--mpm-secondary);
  font-size: 12px;
  line-height: 1.75;
}

.mpm .mpm-route-tip {
  margin-top: 4px;
  padding: 11px 12px;
  border-radius: 10px;
  color: var(--mpm-secondary);
  background: var(--mpm-tint);
  font-size: 12px;
  line-height: 1.75;
}

.mpm .mpm-route-tip strong {
  display: block;
  margin-bottom: 3px;
  color: var(--mpm-ink);
  font-weight: 650;
}

.mpm .mpm-places-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 5px 12px;
  margin-bottom: 13px;
}

.mpm .mpm-places-heading h4 {
  border-radius: 4px;
}

.mpm .mpm-results-count {
  color: var(--mpm-secondary);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.mpm .mpm-places-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: stretch;
  gap: 16px;
}

.mpm .mpm-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 11px;
  width: 100%;
  padding: 19px;
  border: 1px solid var(--mpm-line);
  border-radius: var(--mpm-radius);
  color: var(--mpm-ink);
  background: var(--mpm-surface);
  scroll-margin-block: 14px;
}

.mpm .mpm-card:focus {
  outline: 2px solid var(--mpm-accent);
  outline-offset: 3px;
}

.mpm .mpm-card[data-collected="true"] {
  border-color: var(--mpm-accent-line);
}

.mpm .mpm-card-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 7px 10px;
}

.mpm .mpm-card-index {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 9px;
}

.mpm .mpm-card-number {
  flex: 0 0 auto;
  color: var(--mpm-secondary);
  font-size: 12px;
  line-height: 1;
}

.mpm .mpm-kind {
  padding-left: 9px;
  border-left: 1px solid var(--mpm-line);
  color: var(--mpm-secondary);
  font-size: 12px;
  font-weight: 550;
  line-height: 1.4;
}

.mpm .mpm-stamp {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border: 1px solid var(--mpm-line);
  border-radius: 99px;
  color: var(--mpm-secondary);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.4;
}

.mpm .mpm-stamp[data-collected="true"] {
  border-color: var(--mpm-accent-line);
  color: var(--mpm-ink);
  background: var(--mpm-soft);
}

.mpm .mpm-stamp[data-collected="true"] > span {
  color: var(--mpm-accent);
  font-weight: 750;
}

.mpm .mpm-place-heading {
  display: grid;
  gap: 4px;
}

.mpm .mpm-location,
.mpm .mpm-alternative-name {
  color: var(--mpm-secondary);
  font-size: 12px;
  line-height: 1.55;
}

.mpm .mpm-location {
  font-weight: 550;
  letter-spacing: 0.025em;
}

.mpm .mpm-place-heading h5 {
  font-size: 19px;
  font-weight: 720;
  line-height: 1.45;
}

.mpm .mpm-song-tags,
.mpm .mpm-season-fit {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.mpm .mpm-song-tags > span {
  max-width: 100%;
  padding: 5px 8px;
  border-radius: 8px;
  color: var(--mpm-ink);
  background: var(--mpm-soft);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.55;
}

.mpm .mpm-card-description {
  color: var(--mpm-secondary);
  font-size: 13px;
  line-height: 1.85;
}

.mpm .mpm-season-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  padding: 5px 8px;
  border: 1px solid var(--mpm-line);
  border-radius: 8px;
  color: var(--mpm-secondary);
  background: var(--mpm-surface);
  font-size: 11px;
  line-height: 1.5;
}

.mpm .mpm-season-tag b {
  font-size: 12px;
  font-weight: 700;
}

.mpm .mpm-season-tag[data-current="true"] {
  color: var(--mpm-ink);
  border-color: var(--mpm-accent-line);
  background: var(--mpm-soft);
  font-weight: 600;
}

.mpm .mpm-season-tag[data-current="true"] b {
  color: var(--mpm-accent);
}

.mpm .mpm-card-bottom {
  display: grid;
  gap: 10px;
  margin-top: auto;
  padding-top: 3px;
}

.mpm .mpm-spot-details {
  border-top: 1px solid var(--mpm-line);
}

.mpm .mpm-spot-details > summary {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 8px 1px;
  border-radius: 5px;
  color: var(--mpm-secondary);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
}

.mpm .mpm-spot-details > summary::after {
  flex: 0 0 18px;
  margin-left: auto;
}

.mpm .mpm-detail-duration {
  color: var(--mpm-secondary);
  font-size: 11px;
  font-weight: 450;
  font-variant-numeric: tabular-nums;
}

.mpm .mpm-spot-details dl {
  display: grid;
  gap: 9px;
  padding: 12px;
  border-radius: 10px;
  background: var(--mpm-tint);
}

.mpm .mpm-detail-row {
  display: grid;
  grid-template-columns: 62px minmax(0, 1fr);
  gap: 8px;
  font-size: 12px;
  line-height: 1.75;
}

.mpm .mpm-detail-row dt {
  color: var(--mpm-secondary);
  font-weight: 600;
}

.mpm .mpm-detail-row dd {
  color: var(--mpm-ink);
  white-space: pre-line;
  font-variant-numeric: tabular-nums;
}

.mpm .mpm-catalog-note {
  padding: 10px 0 0;
  border-top: 1px solid var(--mpm-line);
  color: var(--mpm-secondary);
  font-size: 11px;
  line-height: 1.7;
}

.mpm .mpm-actions {
  display: grid;
  grid-template-columns: minmax(0, 0.7fr) minmax(0, 1.15fr) minmax(0, 1.05fr);
  gap: 7px;
  width: 100%;
}

.mpm .mpm-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  width: 100%;
  min-height: 44px;
  padding: 9px 6px;
  border: 1px solid var(--mpm-line);
  border-radius: 10px;
  color: var(--mpm-ink);
  background: var(--mpm-elevated);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  text-align: center;
}

.mpm .mpm-action > span {
  flex: 0 0 auto;
  font-size: 15px;
  font-weight: 550;
  line-height: 1;
}

.mpm .mpm-add {
  border-color: var(--mpm-accent-line);
  background: var(--mpm-soft);
}

.mpm .mpm-add[data-added="true"] {
  color: var(--mpm-ink);
  border-color: var(--mpm-accent-line);
  background: var(--mpm-soft);
  opacity: 1;
  cursor: default;
}

.mpm .mpm-add[data-added="true"] span {
  color: var(--mpm-accent);
  font-weight: 750;
}

.mpm .mpm-card-status {
  display: grid;
  gap: 4px;
  color: var(--mpm-secondary);
  font-size: 12px;
  line-height: 1.55;
}

.mpm .mpm-card-status:empty {
  display: none;
}

.mpm .mpm-success {
  color: var(--mpm-ink);
  font-weight: 600;
}

.mpm .mpm-error {
  color: var(--ink-danger, var(--mpm-ink));
  font-weight: 550;
}

.mpm .mpm-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: clamp(28px, 5vw, 58px) 20px;
  border: 1px dashed var(--mpm-line);
  border-radius: var(--mpm-radius);
  background: var(--mpm-surface);
  text-align: center;
}

.mpm .mpm-empty-symbol {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border: 1px solid var(--mpm-accent-line);
  border-radius: 50%;
  color: var(--mpm-accent);
  background: var(--mpm-soft);
  font-size: 23px;
  line-height: 1;
}

.mpm .mpm-empty h5 {
  font-size: 17px;
  font-weight: 700;
}

.mpm .mpm-empty p {
  max-width: 440px;
  color: var(--mpm-secondary);
  font-size: 13px;
  line-height: 1.8;
}

.mpm .mpm-empty-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 6px;
}

.mpm .mpm-empty-actions button:first-child {
  border-color: var(--mpm-accent-line);
  background: var(--mpm-soft);
}

.mpm .mpm-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
  margin-top: 24px;
  padding-top: 13px;
  border-top: 1px solid var(--mpm-line);
  color: var(--mpm-secondary);
  font-size: 12px;
  line-height: 1.7;
}

.mpm .mpm-footer button {
  flex: 0 0 auto;
  padding-inline: 10px;
  color: var(--mpm-secondary);
  background: transparent;
}

@media (hover: hover) and (pointer: fine) {
  .mpm .mpm-close:hover,
  .mpm .mpm-clear-search:hover,
  .mpm .mpm-tabs button:not([aria-selected="true"]):hover,
  .mpm .mpm-route > summary:hover,
  .mpm .mpm-spot-details > summary:hover {
    color: var(--mpm-ink);
    background: var(--mpm-tint);
  }

  .mpm .mpm-action:not(:disabled):hover,
  .mpm .mpm-resource-links a:hover,
  .mpm .mpm-track:hover,
  .mpm .mpm-jump:hover,
  .mpm .mpm-unvisited-toggle:hover,
  .mpm .mpm-reset:hover,
  .mpm .mpm-empty-actions button:hover,
  .mpm .mpm-footer button:hover {
    color: var(--mpm-ink);
    border-color: var(--mpm-accent);
    background: var(--mpm-soft);
  }

  .mpm .mpm-card:hover {
    border-color: var(--mpm-accent-line);
  }

  .mpm .mpm-step-heading button:hover {
    text-decoration: underline;
    text-decoration-color: var(--mpm-accent);
    text-underline-offset: 4px;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .mpm .mpm-shell {
    animation: mpm-enter 180ms ease-out both;
  }

  .mpm :where(button, a, summary),
  .mpm .mpm-card,
  .mpm .mpm-progress-track span {
    transition:
      background-color 150ms ease,
      border-color 150ms ease,
      color 150ms ease,
      box-shadow 150ms ease,
      opacity 150ms ease;
  }

  .mpm .mpm-action:not(:disabled):active,
  .mpm .mpm-resource-links a:active,
  .mpm .mpm-track:active {
    opacity: 0.78;
  }

  @keyframes mpm-enter {
    from {
      opacity: 0;
      transform: translateY(7px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
}

@media (min-width: 769px) and (max-width: 970px) {
  dialog.mpm {
    --mpm-gutter: 20px;
    padding: 15px;
  }

  .mpm .mpm-topbar {
    grid-template-columns: minmax(0, 1fr) minmax(225px, 35%) 44px;
    gap: 12px;
  }

  .mpm .mpm-identity {
    gap: 10px;
  }

  .mpm .mpm-disc {
    flex-basis: 43px;
    width: 43px;
    height: 43px;
  }

  .mpm .mpm-eyebrow {
    gap: 4px 7px;
    font-size: 11px;
  }

  .mpm .mpm-tabs button {
    gap: 6px;
    font-size: 13px;
  }

  .mpm .mpm-intro {
    gap: 16px;
  }

  .mpm .mpm-feature-grid,
  .mpm .mpm-places-grid {
    gap: 12px;
  }

  .mpm .mpm-guide,
  .mpm .mpm-routes,
  .mpm .mpm-card {
    padding: 15px;
  }

  .mpm .mpm-track-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .mpm .mpm-actions {
    gap: 5px;
    grid-template-columns: minmax(0, 0.65fr) minmax(0, 1.16fr) minmax(0, 1.1fr);
  }

  .mpm .mpm-action {
    gap: 3px;
    padding-inline: 4px;
    font-size: 12px;
  }

  .mpm .mpm-action > span {
    font-size: 13px;
  }
}

@media (max-width: 768px) {
  dialog.mpm {
    --mpm-gutter: clamp(13px, 4vw, 22px);
    --mpm-radius: 14px;
    padding: 0;
  }

  .mpm .mpm-shell {
    width: 100%;
    max-width: none;
    height: 100%;
    max-height: none;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }

  .mpm .mpm-header {
    padding-top: calc(12px + env(safe-area-inset-top, 0px));
    padding-right: max(var(--mpm-gutter), env(safe-area-inset-right, 0px));
    padding-left: max(var(--mpm-gutter), env(safe-area-inset-left, 0px));
  }

  .mpm .mpm-topbar {
    grid-template-columns: minmax(0, 1fr) 44px;
    grid-template-areas:
      "identity close"
      "search search";
    gap: 12px;
  }

  .mpm .mpm-identity {
    gap: 10px;
  }

  .mpm .mpm-disc {
    flex-basis: 42px;
    width: 42px;
    height: 42px;
  }

  .mpm .mpm-disc span {
    width: 17px;
    height: 17px;
    border-width: 5px;
  }

  .mpm .mpm-eyebrow {
    gap: 3px 7px;
    font-size: 11px;
    letter-spacing: 0.015em;
  }

  .mpm .mpm-season {
    padding: 1px 6px;
    font-size: 10px;
  }

  .mpm .mpm-title-block h2 {
    font-size: 20px;
  }

  .mpm .mpm-search {
    min-height: 44px;
    border-radius: 11px;
  }

  .mpm .mpm-search input {
    height: 42px;
    font-size: 16px;
  }

  .mpm .mpm-tabs {
    gap: 3px;
    margin-top: 10px;
  }

  .mpm .mpm-tabs button {
    gap: 5px;
    min-height: 46px;
    padding: 8px 4px 10px;
    font-size: 13px;
  }

  .mpm .mpm-tab-index {
    display: none;
  }

  .mpm .mpm-panel {
    padding-top: 18px;
    padding-right: max(var(--mpm-gutter), env(safe-area-inset-right, 0px));
    padding-bottom: calc(16px + env(safe-area-inset-bottom, 0px));
    padding-left: max(var(--mpm-gutter), env(safe-area-inset-left, 0px));
  }

  .mpm .mpm-intro {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "artist jump"
      "progress progress";
    gap: 15px 10px;
  }

  .mpm .mpm-artist-heading {
    grid-area: artist;
  }

  .mpm .mpm-artist-heading h3 {
    font-size: 21px;
  }

  .mpm .mpm-artist-heading p {
    font-size: 12px;
    line-height: 1.65;
  }

  .mpm .mpm-progress {
    grid-area: progress;
    gap: 6px;
  }

  .mpm .mpm-progress-caption strong {
    font-size: 20px;
  }

  .mpm .mpm-progress-track {
    height: 6px;
  }

  .mpm .mpm-jump {
    grid-area: jump;
    gap: 5px;
    padding-inline: 10px;
    font-size: 12px;
  }

  .mpm .mpm-filterbar {
    gap: 8px;
    margin: 14px 0 16px;
  }

  .mpm .mpm-song-filter {
    flex: 1 1 100%;
    width: 100%;
  }

  .mpm .mpm-song-filter select {
    font-size: 16px;
  }

  .mpm .mpm-catalog-count {
    font-size: 11px;
  }

  .mpm .mpm-unvisited-toggle,
  .mpm .mpm-reset {
    min-height: 44px;
    padding-inline: 11px;
    font-size: 12px;
  }

  .mpm .mpm-feature-grid,
  .mpm .mpm-places-grid,
  .mpm .mpm-track-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .mpm .mpm-feature-grid {
    gap: 12px;
    margin-bottom: 22px;
  }

  .mpm .mpm-places-grid {
    gap: 13px;
  }

  .mpm .mpm-guide,
  .mpm .mpm-routes,
  .mpm .mpm-card {
    width: 100%;
    padding: 16px;
  }

  .mpm .mpm-guide::before {
    top: 16px;
    bottom: 16px;
  }

  .mpm .mpm-guide h4,
  .mpm .mpm-routes h4,
  .mpm .mpm-places-heading h4 {
    font-size: 16px;
  }

  .mpm .mpm-guide-text {
    font-size: 13px;
    line-height: 1.85;
  }

  .mpm .mpm-resource-links a {
    min-height: 44px;
  }

  .mpm .mpm-track {
    min-height: 56px;
    gap: 11px;
    padding: 10px 12px;
  }

  .mpm .mpm-track-copy strong {
    font-size: 13px;
  }

  .mpm .mpm-route > summary {
    min-height: 50px;
    gap: 8px;
  }

  .mpm .mpm-route-title {
    font-size: 13px;
  }

  .mpm .mpm-step-heading button {
    min-height: 44px;
  }

  .mpm .mpm-step-body p,
  .mpm .mpm-route-tip {
    font-size: 13px;
  }

  .mpm .mpm-card {
    gap: 11px;
  }

  .mpm .mpm-place-heading h5 {
    font-size: 18px;
  }

  .mpm .mpm-card-description {
    font-size: 14px;
    line-height: 1.8;
  }

  .mpm .mpm-spot-details > summary {
    min-height: 46px;
    font-size: 13px;
  }

  .mpm .mpm-detail-row {
    grid-template-columns: 66px minmax(0, 1fr);
    font-size: 13px;
  }

  .mpm .mpm-action {
    min-height: 46px;
    padding-block: 10px;
  }

  .mpm .mpm-footer {
    margin-top: 20px;
    font-size: 11px;
  }

  .mpm .mpm-footer button {
    min-height: 44px;
    font-size: 12px;
  }
}

@media (max-width: 540px) {
  .mpm .mpm-tab-count {
    display: none;
  }

  .mpm .mpm-tabs button {
    font-size: 13px;
    letter-spacing: 0;
  }

  .mpm .mpm-results-count {
    font-size: 11px;
  }

  .mpm .mpm-actions {
    grid-template-columns: minmax(0, 0.7fr) minmax(0, 1.13fr) minmax(0, 1.1fr);
    gap: 6px;
  }

  .mpm .mpm-action {
    gap: 4px;
    padding-inline: 5px;
  }
}

@media (max-width: 400px) {
  .mpm .mpm-disc {
    flex-basis: 37px;
    width: 37px;
    height: 37px;
  }

  .mpm .mpm-disc::before {
    inset: 5px;
  }

  .mpm .mpm-title-block h2 {
    font-size: 19px;
  }

  .mpm .mpm-eyebrow {
    font-size: 10px;
  }

  .mpm .mpm-tabs button {
    padding-inline: 2px;
    font-size: 12px;
  }

  .mpm .mpm-guide,
  .mpm .mpm-routes,
  .mpm .mpm-card {
    padding: 14px;
  }

  .mpm .mpm-actions {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .mpm .mpm-maps {
    grid-column: 1 / -1;
  }

  .mpm .mpm-action {
    font-size: 13px;
  }

  .mpm .mpm-catalog-count {
    margin-left: 0;
  }

  .mpm .mpm-kind {
    font-size: 11px;
  }
}

@media (max-width: 345px) {
  .mpm .mpm-identity {
    gap: 7px;
  }

  .mpm .mpm-disc {
    display: none;
  }

  .mpm .mpm-intro {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      "artist"
      "progress"
      "jump";
    gap: 12px;
  }

  .mpm .mpm-jump {
    width: 100%;
  }

  .mpm .mpm-song-filter {
    flex-wrap: wrap;
    gap: 6px;
  }

  .mpm .mpm-song-filter select {
    flex-basis: 100%;
  }

  .mpm .mpm-resource-links a {
    flex: 1 1 auto;
  }

  .mpm .mpm-detail-row {
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
  }

  .mpm .mpm-route > summary {
    gap: 6px;
  }

  .mpm .mpm-route-duration {
    min-width: 34px;
    padding-inline: 5px;
  }
}

@media (max-width: 310px) {
  .mpm .mpm-tabs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .mpm .mpm-tabs button {
    border-radius: 8px;
  }

  .mpm .mpm-search label {
    font-size: 11px;
  }

  .mpm .mpm-magnifier {
    display: none;
  }

  .mpm .mpm-actions {
    grid-template-columns: minmax(0, 1fr);
  }

  .mpm .mpm-maps {
    grid-column: auto;
  }
}

@media (max-height: 520px) {
  dialog.mpm {
    padding-block: 0;
  }

  .mpm .mpm-shell {
    max-height: none;
  }

  .mpm .mpm-header {
    flex: 0 1 auto;
    max-height: 48%;
    padding-top: calc(8px + env(safe-area-inset-top, 0px));
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .mpm .mpm-disc {
    display: none;
  }

  .mpm .mpm-eyebrow {
    font-size: 10px;
  }

  .mpm .mpm-title-block h2 {
    font-size: 18px;
  }

  .mpm .mpm-tabs {
    margin-top: 7px;
  }

  .mpm .mpm-tabs button {
    min-height: 44px;
  }

  .mpm .mpm-panel {
    padding-top: 14px;
  }
}

@media (min-width: 570px) and (max-width: 768px) and (max-height: 520px) {
  .mpm .mpm-topbar {
    grid-template-columns: minmax(0, 1fr) minmax(200px, 38%) 44px;
    grid-template-areas: "identity search close";
    gap: 10px;
  }
}

@media (forced-colors: active) {
  .mpm .mpm-tabs button[aria-selected="true"],
  .mpm .mpm-unvisited-toggle[aria-pressed="true"],
  .mpm .mpm-add[data-added="true"],
  .mpm .mpm-season-tag[data-current="true"],
  .mpm .mpm-stamp[data-collected="true"] {
    border: 2px solid Highlight;
  }

  .mpm .mpm-progress-track span[data-filled="true"] {
    forced-color-adjust: none;
    border-color: Highlight;
    background: Highlight;
  }

  .mpm .mpm-disc {
    border: 2px solid CanvasText;
  }

  .mpm .mpm-guide::before {
    background: Highlight;
  }
}
`;
