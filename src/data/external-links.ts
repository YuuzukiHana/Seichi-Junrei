import type { Spot, WorkCatalogEntry } from '../types/travel';

export interface ExternalLinkItem {
  label: string;
  platform:
    | 'google-maps'
    | 'x'
    | 'youtube'
    | 'instagram'
    | 'tabelog'
    | 'official'
    | 'pilgrimage-db';
  url: string;
  note?: string;
}

interface WorkOfficialLinks {
  officialUrl?: string;
  officialXUrl?: string;
  pilgrimageGuideUrl?: string;
  note?: string;
}

/**
 * 2026-12-26 核对的地方政府、观光协会、铁路公司及作品方巡礼资料。
 * 作品资料和门户共用地址，避免同一专题在两个入口出现不同版本。
 */
const GUIDES = {
  mygo: 'https://www.city.toshima.lg.jp/424/2602191600.html',
  chichibu: 'https://navi.city.chichibu.lg.jp/anime/2023/04/2586/',
  chichibuOne: 'https://www.pref.saitama.lg.jp/b0112/kanko-tiiki-info/bus1.html',
  chichibuTwo: 'https://www.pref.saitama.lg.jp/b0112/kanko-tiiki-info/bus2.html',
  uji: 'https://www.keihan.co.jp/euphonium/',
  ujiMap: 'https://www.keihan.co.jp/euphonium/assets/img/pamphlet.pdf#page=2',
  gifu: 'https://www.city.gifu.lg.jp/kankoubunka/kankou/1013482/1013505/1033938.html',
  ogaki: 'https://www.kankou-gifu.jp/blog/detail_132.html',
  hida: 'https://www.hida-kankou.jp/courses/73',
  takayama: 'https://www.hidatakayama.or.jp/modelCourse/detail_35.html',
  yamanashi: 'https://www.yamanashi-kankou.jp/special/sp_yurucamp_map/',
  nagasaki: 'https://www.at-nagasaki.jp/course/iroduku',
  kiminoiro: 'https://www.at-nagasaki.jp/feature/autumn_kozonekendo',
  iyo: 'https://www.city.iyo.lg.jp/keizaikoyou/kanko/takarakuzi-animekorabo.html',
  matsuyama: 'https://matsuyama-sightseeing.com/topics/6-2/',
  summerPockets: 'https://jp.pokke.in/takamatsu_guide/',
  ogijima: 'https://www.my-kagawa.jp/shimatabi/feature/shimatabi/ogijima',
  kawasaki: 'https://www.city.kawasaki.jp/250/cmsfiles/contents/0000035/35618/location_guide_2026.pdf#page=5',
  wakayama: 'https://www.wakayama-kanko.or.jp/features/detail_127.html',
  kumamoto: 'https://kumamoto.guide/natsume-yujincho/',
  saga: 'https://www.asobo-saga.jp/articles/detail/0b788afa-a904-4ada-baa4-bb46f6b1ec05',
  hakodate: 'https://www.hakobura.jp/features/170',
  otaru: 'https://otaru.gr.jp/project/otarutsu202412-locamap',
  wakkanai: 'https://www.city.wakkanai.hokkaido.jp/sangyo/kanko/wfc/canary.html',
  soya: 'https://www.north-hokkaido.com/spot/detail_1018.html',
  dazai: 'https://www.city.goshogawara.lg.jp/tourism/view/shayoukan.html',
  kenji: 'https://www.city.hanamaki.iwate.jp/miyazawakenji/kinenkan/index.html',
} as const;

/**
 * ID 与 work-ids.ts 一致。kimishinu 是独立参考条目，不加入作品目录。
 *
 * 官网和官方账号按制作方、发行方、出版社及作品网站公布的信息整理。
 * 部分社交平台需要登录。账号地址与实时检索地址分别维护。
 *
 * [上伊那牡丹发行方资料](https://www.aniplex.co.jp/lineup/kamiinabotan/)
 * [超かぐや姫制作方资料](https://colorido.co.jp/press/3122/)
 * [MyGO 作品网站](https://anime.bang-dream.com/mygo/)
 * [孤独摇滚发行方资料](https://www.aniplex.co.jp/lineup/bocchi/)
 * [樱花之城日文出版资料](https://www.j-n.co.jp/books/978-4-408-53866-2/)
 */
export const CURATED_WORK_OFFICIAL_LINKS: Record<string, WorkOfficialLinks> = {
  // 第一档
  'mygo': {
    officialUrl: 'https://anime.bang-dream.com/mygo/',
    officialXUrl: 'https://x.com/bang_dream_mygo',
    pilgrimageGuideUrl: GUIDES.mygo,
    note: '动画官网及 MyGO!!!!! 官方账号，丰岛区另有高松灯主题井盖位置。',
  },
  'adachi-shimamura': {
    officialUrl: 'https://www.tbs.co.jp/anime/adashima/',
    officialXUrl: 'https://x.com/adashima_staff',
    note: 'TBS 电视动画官方网站。',
  },
  'bocchi-the-rock': {
    officialUrl: 'https://bocchi.rocks/',
    officialXUrl: 'https://x.com/BTR_anime',
    note: '动画系列官方网站。',
  },
  'liz-bluebird': {
    officialUrl: 'https://liz-bluebird.com/',
    officialXUrl: 'https://x.com/liz_bluebird',
    pilgrimageGuideUrl: GUIDES.uji,
    note: '电影官方网站，宇治地区可参考京阪电车的系列舞台地图。',
  },
  'kamiina-botan': {
    officialUrl: 'https://kamiina-botan.com/',
    officialXUrl: 'https://x.com/kamiina_anime',
    pilgrimageGuideUrl: GUIDES.chichibu,
    note: 'Aniplex 公布的动画官方网站，域名包含连字符。',
  },
  'suzuran': {
    pilgrimageGuideUrl: GUIDES.soya,
    note: '站内文学专题。宗谷岬链接由北北海道官方观光网站提供。',
  },
  'yagakimi': {
    officialUrl: 'https://yagakimi.com/',
    officialXUrl: 'https://x.com/yagakimi',
    note: '电视动画官方网站。',
  },
  'kimi-no-na-wa': {
    officialUrl: 'https://www.kiminona.com/',
    officialXUrl: 'https://x.com/kiminona_movie',
    pilgrimageGuideUrl: GUIDES.hida,
    note: '电影官方网站及飞驒市官方取景地路线。',
  },
  'tsuki-ga-kirei': {
    officialUrl: 'https://tsukigakirei.jp/',
    officialXUrl: 'https://x.com/tsukigakirei_tv',
    note: '电视动画官方网站。',
  },
  'wata-tabe': {
    officialUrl: 'https://wata-tabe.com/',
    officialXUrl: 'https://x.com/wttb_tv',
    pilgrimageGuideUrl: GUIDES.iyo,
    note: '伊予市提供巡礼地图及当地活动信息。',
  },
  'cho-kaguyahime': {
    officialUrl: 'https://www.cho-kaguyahime.com/',
    officialXUrl: 'https://x.com/Cho_KaguyaHime',
    note: 'Netflix 动画电影官方网站。',
  },
  'kokosake': {
    officialUrl: 'https://www.kokosake.jp/',
    officialXUrl: 'https://x.com/kokosakeproject',
    pilgrimageGuideUrl: GUIDES.chichibuTwo,
    note: '电影官方网站及埼玉县秩父巡礼路线。',
  },
  'koe-no-katachi': {
    officialUrl: 'https://koenokatachi-movie.com/',
    officialXUrl: 'https://x.com/koenokatachi_M',
    pilgrimageGuideUrl: GUIDES.ogaki,
    note: '电影官方网站及岐阜县大垣取景地介绍。',
  },
  'kimi-no-iro': {
    officialUrl: 'https://kiminoiro.jp/',
    officialXUrl: 'https://x.com/kiminoiro_movie',
    pilgrimageGuideUrl: GUIDES.kiminoiro,
    note: '电影官方网站及长崎市小曾根乾堂通专题。',
  },
  'iroduku': {
    officialUrl: 'https://www.pa-works.jp/works/iroduku/',
    officialXUrl: 'https://x.com/iroduku_anime',
    pilgrimageGuideUrl: GUIDES.nagasaki,
    note: 'P.A.WORKS 制作方作品页及长崎市官方巡礼路线。',
  },

  // 第二档
  'shoshimin': {
    officialUrl: 'https://shoshimin-anime.com/',
    officialXUrl: 'https://x.com/shoshimin_pr',
    pilgrimageGuideUrl: GUIDES.gifu,
    note: '动画官方网站及岐阜市官方原型地点地图。',
  },
  'hibimeshi': {
    officialUrl: 'https://hibimeshi.com/',
    officialXUrl: 'https://x.com/hibimeshi_anime',
    note: '电视动画官方网站。',
  },
  'hachimoku-seasons': {
    officialUrl: 'https://natsuton.com/',
    officialXUrl: 'https://x.com/natsuton_anime',
    note: '系列代表作《通往夏天的隧道，再见的出口》电影官网。',
  },
  'yuru-camp': {
    officialUrl: 'https://yurucamp.jp/',
    officialXUrl: 'https://x.com/yurucamp_anime',
    pilgrimageGuideUrl: GUIDES.yamanashi,
    note: '动画系列门户及山梨县全域原型地点地图。',
  },
  'kimi-tsuzuru': {
    officialUrl: 'https://www.ichijinsha.co.jp/yurihime/title/%E3%82%86%E3%81%82%E3%81%BE/%E5%90%9B%E3%81%A8%E7%B6%B4%E3%82%8B%E3%81%86%E3%81%9F%E3%81%8B%E3%81%9F/',
    note: '一迅社《コミック百合姫》原作作品页。',
  },
  'girls-band-cry': {
    officialUrl: 'https://girls-band-cry.com/',
    officialXUrl: 'https://x.com/girlsbandcry',
    pilgrimageGuideUrl: GUIDES.kawasaki,
    note: '动画系列官方网站，川崎市取景地图收录南河原公园。',
  },
  'tamako-market': {
    officialUrl: 'https://tamakomarket.com/',
    officialXUrl: 'https://x.com/tamakomarket',
    note: '京都动画电视动画官方网站。',
  },
  'tatami-galaxy': {
    officialUrl: 'https://yojouhan.noitamina.tv/',
    note: '富士电视台 noitaminA 动画官方网站。',
  },
  'sasakoi': {
    officialUrl: 'https://sasakoi-anime.com/',
    officialXUrl: 'https://x.com/sasakoi_anime',
    note: '电视动画官方网站。',
  },
  'summer-pockets': {
    officialUrl: 'https://summerpockets-anime.jp/',
    officialXUrl: 'https://x.com/samapoke_anime',
    pilgrimageGuideUrl: GUIDES.summerPockets,
    note: '电视动画官方网站及高松市合作的男木岛、女木岛语音导览。',
  },
  'kase-san': {
    officialUrl: 'https://asagao-anime.com/',
    officialXUrl: 'https://x.com/asagao_anime',
    note: '《あさがおと加瀬さん。》动画官方网站。',
  },
  'mono-girls': {
    officialUrl: 'https://mono-weekend.photo/',
    officialXUrl: 'https://x.com/mono_weekend',
    note: '电视动画官方网站。',
  },

  // 第三档
  'sankarea': {
    officialUrl: 'https://www.tbs.co.jp/anime/sankarea/',
    officialXUrl: 'https://x.com/anime_sankarea',
  },
  'akebi-sailor': {
    officialUrl: 'https://akebi-chan.jp/',
    officialXUrl: 'https://x.com/akebi_chan',
  },
  'tenki-no-ko': {
    officialUrl: 'https://www.tenkinoko.com/',
  },
  'suzume': {
    officialUrl: 'https://suzume-tojimari-movie.jp/',
  },
  'chuunibyou': {
    officialUrl: 'https://www.anime-chu-2.com/',
    note: '京都动画系列电影《Take On Me》官方网站。',
  },
  'summer-ghost': {
    officialUrl: 'https://summerghost.jp/',
  },
  'horimiya': {
    officialUrl: 'https://horimiya-anime.com/',
    officialXUrl: 'https://x.com/horimiya_anime',
  },
  'k-on': {
    officialUrl: 'https://www.tbs.co.jp/anime/k-on/',
  },
  'lycoris-recoil': {
    officialUrl: 'https://lycoris-recoil.com/',
    officialXUrl: 'https://x.com/lycoris_recoil',
  },
  'awajima-hyakkei': {
    officialUrl: 'https://awajima-anime.com/',
  },
  'hibike-euphonium': {
    officialUrl: 'https://anime-eupho.com/',
    officialXUrl: 'https://x.com/anime_eupho',
    pilgrimageGuideUrl: GUIDES.uji,
    note: '动画系列官方网站及京阪电车宇治舞台探访地图。',
  },
  'anohana': {
    officialUrl: 'https://www.anohana.jp/',
    pilgrimageGuideUrl: GUIDES.chichibuOne,
  },
  'sora-no-aosa': {
    officialUrl: 'https://soraaoproject.jp/',
    officialXUrl: 'https://x.com/soraaoproject',
    pilgrimageGuideUrl: GUIDES.chichibu,
  },
  'aobuta': {
    officialUrl: 'https://ao-buta.com/index.html',
    officialXUrl: 'https://x.com/aobuta_anime',
  },
  'byousoku-5cm': {
    officialUrl: 'https://www.cwfilms.jp/5cm/',
    note: 'CoMix Wave Films 动画电影作品页。',
  },
  'hanasaku-iroha': {
    officialUrl: 'https://www.pa-works.jp/works/hanairo/',
    note: 'P.A.WORKS 制作方作品页。',
  },
  'hasunosora': {
    officialUrl: 'https://www.lovelive-anime.jp/hasunosora/',
  },
  'flying-witch': {
    officialUrl: 'https://www.vap.co.jp/flyingwitch/index.html',
  },
  'kumo-no-mukou': {
    officialUrl: 'https://www.cwfilms.jp/kumonomukou/',
    note: 'CoMix Wave Films 动画电影作品页。',
  },
  'shigatsu': {
    officialUrl: 'https://www.kimiuso.jp/',
    officialXUrl: 'https://x.com/shigatsuhakimi',
  },
  'nakitai-watashi': {
    officialUrl: 'https://nakineko-movie.com/',
  },
  'kimisui': {
    officialUrl: 'https://kimisui-anime.com/',
  },
  'haruhi': {
    officialUrl: 'https://www.haruhi.tv/',
  },

  // 第四档
  'oregairu': {
    officialUrl: 'https://www.tbs.co.jp/anime/oregairu/',
  },
  'saekano': {
    officialUrl: 'https://www.saenai.tv/',
  },
  'hyouka': {
    officialUrl: 'https://www.kyotoanimation.co.jp/kotenbu/',
    pilgrimageGuideUrl: GUIDES.takayama,
    note: '京都动画作品页及飞驒高山官方两日巡礼路线。',
  },
  'kotonoha-no-niwa': {
    officialUrl: 'https://kotonohanoniwa.jp/',
  },
  'yuru-yuri': {
    officialUrl: 'https://yuruyuri.com/10th/',
    note: '动画十周年官方网站。',
  },
  'mikkakan-no-koufuku': {
    officialUrl: 'https://www.kadokawa.co.jp/product/311978700000/',
    note: 'KADOKAWA メディアワークス文庫原作书页。',
  },
  'kimi-no-hanashi': {
    officialUrl: 'https://www.hayakawa-online.co.jp/shop/g/g0000613865/',
    note: '早川书房原作书页。',
  },
  'citrus': {
    officialUrl: 'https://www.ichijinsha.co.jp/yurihime/title/%E3%82%B5%E3%83%96%E3%83%AD%E3%82%A6%E3%82%BF/citrus/',
    note: '一迅社《コミック百合姫》原作作品页。',
  },
  'hoshikuzu-telepath': {
    officialUrl: 'https://hoshitele-anime.com/',
    officialXUrl: 'https://x.com/hoshitele_anime',
  },
  'koisuru-asteroid': {
    officialUrl: 'https://koiastv.com/',
    officialXUrl: 'https://x.com/koiastv',
  },
  'saki': {
    officialUrl: 'https://www.saki-anime.com/',
  },
  'machikado-mazoku': {
    officialUrl: 'https://www.tbs.co.jp/anime/machikado/',
    officialXUrl: 'https://x.com/machikado_staff',
  },
  'mimi-wo-sumaseba': {
    officialUrl: 'https://www.ghibli.jp/works/mimi/',
    note: '吉卜力工作室电影资料页。',
  },
  'natsume-yuujinchou': {
    officialUrl: 'https://www.natsume-anime.jp/',
    pilgrimageGuideUrl: GUIDES.kumamoto,
    note: '动画系列门户及熊本县官方联动专题。',
  },
  'higurashi': {
    officialUrl: 'https://higurashianime.com/',
  },
  'shirobako': {
    officialUrl: 'https://www.shirobako-anime.com/index.html',
  },
  'kyoukai-no-kanata': {
    officialUrl: 'https://anime-kyokai.com/',
  },
  'summertime-render': {
    officialUrl: 'https://summertime-anime.com/',
    pilgrimageGuideUrl: GUIDES.wakayama,
    note: '动画官方网站及和歌山县友之岛巡礼专题。',
  },
  'spirited-away': {
    officialUrl: 'https://www.ghibli.jp/works/chihiro/',
    note: '吉卜力工作室电影资料页。',
  },
  'zombieland-saga': {
    officialUrl: 'https://zombielandsaga.com/',
    pilgrimageGuideUrl: GUIDES.saga,
    note: '动画官方网站及佐贺县主题井盖巡游路线。',
  },

  // 第五档
  'kyokou-suiri': {
    officialUrl: 'https://kyokousuiri.jp/',
    officialXUrl: 'https://x.com/kyokou_suiri',
  },
  'ave-mujica': {
    officialUrl: 'https://anime.bang-dream.com/avemujica/',
  },
  'toradora': {
    officialUrl: 'https://www.tv-tokyo.co.jp/anime/toradora/',
    note: '东京电视台动画官方网站。',
  },
  'mimosa-no-kokuhaku': {
    officialUrl: 'https://www.shogakukan.co.jp/books/09453018',
    note: '小学馆原作书页。',
  },
  'sakura-no-shiro': {
    officialUrl: 'https://www.j-n.co.jp/books/978-4-408-53866-2/',
    note: '三秋縋《樱花之城》，实业之日本社出版书名为《さくらのまち》。',
  },
  'yorukura': {
    officialUrl: 'https://yorukura-anime.com/',
    officialXUrl: 'https://x.com/yorukura_anime',
  },
  'revue-starlight': {
    officialUrl: 'https://revuestarlight.com/',
  },
  'white-album-2': {
    officialUrl: 'https://whitealbum2.jp/',
    note: '电视动画官方网站。',
  },
  'umineko': {
    officialUrl: 'https://07th-expansion.net/umi_gensaku',
    note: '07th Expansion 原作官方网站。',
  },
  'project-sekai': {
    officialUrl: 'https://pjsekai.sega.jp/',
    note: 'SEGA 日服游戏官方网站。',
  },
  'dazai-shayokan': {
    officialUrl: GUIDES.dazai,
    note: '五所川原市太宰治纪念馆「斜阳馆」官方资料。',
  },
  'miyazawa-ginga': {
    officialUrl: 'https://www.shinchosha.co.jp/book/109205/',
    pilgrimageGuideUrl: GUIDES.kenji,
    note: '新潮社《新編 銀河鉄道の夜》书页及花卷市宫泽贤治纪念馆。',
  },
  'kawabata-yukiguni': {
    officialUrl: 'https://www.shinchosha.co.jp/book/100244/',
    note: '新潮社川端康成《雪国》原作书页。',
  },

  // 独立参考动画
  'kimishinu': {
    officialUrl: 'https://kimishinu-anime.com/',
    officialXUrl: 'https://x.com/anime_kimishinu',
    note: '电视动画《きみが死ぬまで恋をしたい》官方网站。',
  },
};

/**
 * [原运营方发布的舞台めぐり服务终止公告](https://www.s-kessai.jp/admin/member/payback_update/images/20231003145244%E6%8E%B2%E7%A4%BA%E7%89%A920231002%28%E3%82%BD%E3%83%8B%E3%83%BC%29.pdf#page=1)
 *
 * 服务已于 2023-10-02 结束，原域名现已变更用途。
 * 保留运营方公告入口，并提供当前可查询的全国巡礼地图。
 */
export const CURATED_PILGRIMAGE_PORTALS: ExternalLinkItem[] = [
  {
    label: '日本动画圣地 88',
    platform: 'pilgrimage-db',
    url: 'https://animetourism88.com/animespot88/',
    note: 'アニメツーリズム協会 · 日本全国年度入选圣地',
  },
  {
    label: 'Anime Tourism 全国巡礼地图',
    platform: 'pilgrimage-db',
    url: 'https://anime-tourism.jp/r/all/',
    note: '聖地巡礼 DB · 按作品与地区浏览 Google Maps 地点',
  },
  {
    label: '巡礼帖 · 取景地检索',
    platform: 'pilgrimage-db',
    url: 'https://junreicho.com/',
    note: '动画、电影与电视剧取景地地图',
  },
  {
    label: 'JR 东日本 · 运行情报',
    platform: 'official',
    url: 'https://traininfo.jreast.co.jp/train_info/',
    note: 'JR東日本 · 新干线、关东、东北地区列车停运与延误',
  },
  {
    label: 'JR 西日本 · 运行情报',
    platform: 'official',
    url: 'https://trafficinfo.westjr.co.jp/',
    note: 'JR西日本 · 关西、北陆、中国地区列车运行状况',
  },
  {
    label: 'JR 北海道 · 运行情报',
    platform: 'official',
    url: 'https://www3.jrhokkaido.co.jp/webunkou/',
    note: 'JR北海道 · 特急、普通列车及北海道新干线',
  },
  {
    label: 'JR 北海道 · 列车位置',
    platform: 'official',
    url: 'https://www3.jrhokkaido.co.jp/trainlocation/',
    note: '列車走行位置 · 查看线路上的列车位置',
  },
  {
    label: 'JR 东海 · 运行状况',
    platform: 'official',
    url: 'https://jr-central.co.jp/',
    note: 'JR東海 · 东海道新干线与在来线运行入口',
  },
  {
    label: 'JR 四国 · 运行情报',
    platform: 'official',
    url: 'https://www.jr-shikoku.co.jp/info/',
    note: 'JR四国 · 高松、松山、高知、德岛方向',
  },
  {
    label: 'JR 九州 · 运行情报',
    platform: 'official',
    url: 'https://www.jrkyushu.co.jp/trains/info/',
    note: 'JR九州 · 新干线、特急与在来线',
  },
  {
    label: '青函渡轮 · 运航公告',
    platform: 'official',
    url: 'https://www.seikan-ferry.co.jp/',
    note: '青函フェリー · 青森至函馆，首页显示当前运航状态',
  },
  {
    label: '青函渡轮 · 时刻表',
    platform: 'official',
    url: 'https://www.seikan-ferry.co.jp/schedule/',
    note: '青森港、函馆港双向航班时间',
  },
  {
    label: 'Heartland Ferry · 运航实况',
    platform: 'official',
    url: 'https://heartlandferry.jp/status/',
    note: 'ハートランドフェリー · 稚内、利尻岛、礼文岛及奥尻岛',
  },
  {
    label: '津轻海峡渡轮',
    platform: 'official',
    url: 'https://www.tsugarukaikyo.co.jp/',
    note: '津軽海峡フェリー · 青森、函馆、室兰、大间航线',
  },
  {
    label: '男木岛与女木岛渡轮',
    platform: 'official',
    url: 'https://meon.co.jp/access',
    note: '雌雄島海運 · 高松港出发的时刻表与票价',
  },
  {
    label: '京阪电车 · 运行情报',
    platform: 'official',
    url: 'https://www.keihan.co.jp/traffic/information/',
    note: '京阪電車 · 京都、宇治及大阪方向',
  },
  {
    label: '江之电 · 运行信息',
    platform: 'official',
    url: 'https://www.enoden.co.jp/train/',
    note: '江ノ島電鉄 · 藤泽、江之岛、镰仓海岸线',
  },
  {
    label: '樽见铁道 · 运行状况',
    platform: 'official',
    url: 'https://tarumi-railway.com/status/',
    note: '樽見鉄道 · 大垣至樽见',
  },
  {
    label: '津轻铁道 · 暖炉列车',
    platform: 'official',
    url: 'https://tsutetsu.com/stove',
    note: '津軽鉄道 · ストーブ列車季节与乘车信息',
  },
  {
    label: '长崎路面电车',
    platform: 'official',
    url: 'https://www.naga-den.com/',
    note: '長崎電気軌道 · 路线、时刻与运营公告',
  },
  {
    label: '函馆山缆车 · 夜景实况',
    platform: 'official',
    url: 'https://334.co.jp/',
    note: '函館山ロープウェイ · 缆车运行及夜景时间',
  },
  {
    label: '池袋 · MyGO!!!!!',
    platform: 'pilgrimage-db',
    url: GUIDES.mygo,
    note: '丰岛区 · 高松灯主题井盖与池袋西口位置',
  },
  {
    label: '秩父 · 动画圣地专题',
    platform: 'pilgrimage-db',
    url: GUIDES.chichibu,
    note: '秩父観光なび · 未闻花名、心叫、天空之蓝、上伊那牡丹',
  },
  {
    label: '秩父 · 未闻花名巡礼线',
    platform: 'pilgrimage-db',
    url: GUIDES.chichibuOne,
    note: '埼玉县 · あの花、ここさけ巡礼路线第一篇',
  },
  {
    label: '秩父 · 心叫巡礼线',
    platform: 'pilgrimage-db',
    url: GUIDES.chichibuTwo,
    note: '埼玉县 · あの花、ここさけ巡礼路线第二篇',
  },
  {
    label: '宇治 · 吹响！上低音号',
    platform: 'pilgrimage-db',
    url: GUIDES.uji,
    note: '京阪電車 × 響け！ユーフォニアム · 舞台探访',
  },
  {
    label: '宇治 · 舞台探访地图 PDF',
    platform: 'pilgrimage-db',
    url: GUIDES.ujiMap,
    note: '京阪电车官方地图 · 宇治与周边车站',
  },
  {
    label: '岐阜 · 小市民系列',
    platform: 'pilgrimage-db',
    url: GUIDES.gifu,
    note: '岐阜市官方モデル地 MAP · 甜品与街景',
  },
  {
    label: '大垣 · 声之形',
    platform: 'pilgrimage-db',
    url: GUIDES.ogaki,
    note: '岐阜县官方观光 · 水门川、美登鲤桥、大垣站',
  },
  {
    label: '飞驒 · 你的名字。',
    platform: 'pilgrimage-db',
    url: GUIDES.hida,
    note: '飞驒市官方观光 · 原型小镇巡礼路线',
  },
  {
    label: '高山 · 冰菓',
    platform: 'pilgrimage-db',
    url: GUIDES.takayama,
    note: '飞驒高山官方观光 · 两天一夜舞台探访',
  },
  {
    label: '山梨 · 摇曳露营△',
    platform: 'pilgrimage-db',
    url: GUIDES.yamanashi,
    note: '山梨县官方观光 · 全县系列原型地点地图',
  },
  {
    label: '川崎 · Girls Band Cry',
    platform: 'pilgrimage-db',
    url: GUIDES.kawasaki,
    note: '川崎市取景地图 PDF · 南河原公园',
  },
  {
    label: '长崎 · 来自多彩世界的明天',
    platform: 'pilgrimage-db',
    url: GUIDES.nagasaki,
    note: '长崎市官方观光 · 色づく世界の明日から巡礼路线',
  },
  {
    label: '长崎 · 你的颜色',
    platform: 'pilgrimage-db',
    url: GUIDES.kiminoiro,
    note: '长崎市官方观光 · 小曽根乾堂通り与电影场景',
  },
  {
    label: '伊予 · 私を喰べたい、ひとでなし',
    platform: 'pilgrimage-db',
    url: GUIDES.iyo,
    note: '伊予市 · 对我垂涎欲滴的非人少女巡礼地图及活动',
  },
  {
    label: '松山 · 爱媛取景地',
    platform: 'pilgrimage-db',
    url: GUIDES.matsuyama,
    note: '松山市官方观光 · 道后温泉、梅津寺站与文学影视场景',
  },
  {
    label: '濑户内海 · Summer Pockets',
    platform: 'pilgrimage-db',
    url: GUIDES.summerPockets,
    note: '高松市合作导览 · 男木岛、女木岛角色语音巡礼',
  },
  {
    label: '男木岛 · 岛旅与交通',
    platform: 'official',
    url: GUIDES.ogijima,
    note: '香川县观光协会 · 岛内景点与登岛信息',
  },
  {
    label: '和歌山 · 夏日重现',
    platform: 'pilgrimage-db',
    url: GUIDES.wakayama,
    note: '和歌山县官方观光 · 友之岛与日都岛原型',
  },
  {
    label: '熊本 · 夏目友人帐',
    platform: 'pilgrimage-db',
    url: GUIDES.kumamoto,
    note: '熊本县官方专题 · 人吉、球磨地区巡礼',
  },
  {
    label: '佐贺 · 佐贺偶像是传奇',
    platform: 'pilgrimage-db',
    url: GUIDES.saga,
    note: '佐贺县官方观光 · 主题井盖与巡游路线',
  },
  {
    label: '函馆 · Love Live! Sunshine!!',
    platform: 'pilgrimage-db',
    url: GUIDES.hakodate,
    note: '函馆市官方观光 · 函馆篇取景地指南',
  },
  {
    label: '小樽 · 影视取景地图',
    platform: 'pilgrimage-db',
    url: GUIDES.otaru,
    note: '小樽观光协会 · 海の沈黙、さよならのつづき',
  },
  {
    label: '稚内 · 北方的金丝雀',
    platform: 'pilgrimage-db',
    url: GUIDES.wakkanai,
    note: '稚内市电影委员会 · 稚内、利尻岛、礼文岛拍摄地点',
  },
  {
    label: '宗谷岬 · 日本最北端',
    platform: 'official',
    url: GUIDES.soya,
    note: '北北海道官方观光 · 稚内与铃兰文学线终章',
  },
  {
    label: '五所川原 · 太宰治斜阳馆',
    platform: 'official',
    url: GUIDES.dazai,
    note: '五所川原市 · 太宰治纪念馆开放与交通资料',
  },
  {
    label: '花卷 · 宫泽贤治纪念馆',
    platform: 'official',
    url: GUIDES.kenji,
    note: '花卷市 · 银河铁道之夜文学巡游',
  },
  {
    label: 'きみが死ぬまで恋をしたい',
    platform: 'official',
    url: 'https://kimishinu-anime.com/',
    note: '参考动画官网 · 直到你死去为止都想和你谈恋爱 · kimishinu',
  },
  {
    label: '舞台めぐり · 服务终止公告',
    platform: 'official',
    url: 'https://www.s-kessai.jp/admin/member/payback_update/images/20231003145244%E6%8E%B2%E7%A4%BA%E7%89%A920231002%28%E3%82%BD%E3%83%8B%E3%83%BC%29.pdf#page=1',
    note: 'Sony Music Solutions · 2023 年 10 月 2 日停服，现可使用全国巡礼地图',
  },
];

function getOfficialLinks(workId: string): WorkOfficialLinks | undefined {
  return Object.prototype.hasOwnProperty.call(CURATED_WORK_OFFICIAL_LINKS, workId)
    ? CURATED_WORK_OFFICIAL_LINKS[workId]
    : undefined;
}

function encodeQuery(value: string): string {
  return encodeURIComponent(value);
}

function buildPilgrimageSearchLinks(name: string): ExternalLinkItem[] {
  const query = encodeQuery(`${name} 聖地巡礼`);

  return [
    {
      label: 'X 实拍',
      platform: 'x',
      url: `https://x.com/search?q=${query}&f=live`,
      note: '按最新时间查看日文圣地巡礼帖子与现场照片。',
    },
    {
      label: 'YouTube',
      platform: 'youtube',
      url: `https://www.youtube.com/results?search_query=${query}`,
      note: '搜索巡礼 Vlog、4K 步行影像与取景地记录。',
    },
  ];
}

function prefersTabelog(spot: Spot): boolean {
  return (
    spot.category === 'sweets' ||
    spot.category === 'private-onsen' ||
    spot.secondaryCategories?.includes('sweets') === true ||
    spot.secondaryCategories?.includes('private-onsen') === true ||
    spot.specialThemes?.includes('sweets-parfait') === true ||
    spot.specialThemes?.includes('private-onsen') === true ||
    spot.sweetsMeta !== undefined ||
    spot.onsenMeta !== undefined
  );
}

function buildLocalDiscoveryLink(spot: Spot, name: string): ExternalLinkItem {
  if (prefersTabelog(spot)) {
    return {
      label: '食べログ',
      platform: 'tabelog',
      url: `https://tabelog.com/rstLst/?vs=1&sa=&sk=${encodeQuery(name)}`,
      note: '用日文名称检索店铺、餐饮评分、营业时间及旅馆料理。',
    };
  }

  const tag =
    name.normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}_]/gu, '') ||
    spot.city.normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}_]/gu, '') ||
    '聖地巡礼';

  return {
    label: 'Instagram',
    platform: 'instagram',
    url: `https://www.instagram.com/explore/tags/${encodeQuery(tag)}/`,
    note: `浏览 #${tag} 的实景照片，部分内容需要登录。`,
  };
}

function getMapsUrl(spot: Spot): string {
  const original = spot.googleMapsUrl.trim();

  if (/^https?:\/\/[^\s]+$/i.test(original)) {
    return original;
  }

  const query =
    Number.isFinite(spot.lat) && Number.isFinite(spot.lng)
      ? `${spot.lat},${spot.lng}`
      : `${spot.prefecture} ${spot.city} ${spot.nameJa || spot.nameZh}`;

  return `https://www.google.com/maps/search/?api=1&query=${encodeQuery(query)}`;
}

/**
 * 每个地点固定提供四个基础入口。
 * 多作品地点按原始关联顺序附上第一部拥有公开官网的作品。
 */
export function buildSpotExternalLinks(spot: Spot): ExternalLinkItem[] {
  const name = spot.nameJa.trim() ? spot.nameJa : spot.nameZh;

  const links: ExternalLinkItem[] = [
    {
      label: 'Google Maps',
      platform: 'google-maps',
      url: getMapsUrl(spot),
      note: `在 Google Maps 中打开${spot.nameZh}。`,
    },
    ...buildPilgrimageSearchLinks(name),
    buildLocalDiscoveryLink(spot, name),
  ];

  for (const work of spot.works) {
    const official = getOfficialLinks(work.workId);

    if (official?.officialUrl) {
      links.push({
        label: '作品官网',
        platform: 'official',
        url: official.officialUrl,
        note: `${work.titleZh} · ${official.note ?? '作品官方网站'}`,
      });
      break;
    }
  }

  return links;
}

type WorkLinkIdentity = Pick<WorkCatalogEntry, 'id' | 'titleZh' | 'titleJa'>;

/**
 * 同时接受完整目录对象和已锁定的作品身份字段。
 * 其余作品元数据不参与 URL 拼接。
 */
export function buildWorkExternalLinks(work: WorkCatalogEntry): ExternalLinkItem[];
export function buildWorkExternalLinks(work: WorkLinkIdentity): ExternalLinkItem[];
export function buildWorkExternalLinks(work: WorkLinkIdentity): ExternalLinkItem[] {
  const official = getOfficialLinks(work.id);
  const name = work.titleJa.trim() ? work.titleJa : work.titleZh;
  const links: ExternalLinkItem[] = [];

  if (official?.officialUrl) {
    links.push({
      label: '官网',
      platform: 'official',
      url: official.officialUrl,
      note: official.note ?? `${work.titleZh} 官方网站。`,
    });
  }

  if (work.id === 'suzuran' && official?.pilgrimageGuideUrl) {
    links.push({
      label: '宗谷岬官网',
      platform: 'official',
      url: official.pilgrimageGuideUrl,
      note: official.note ?? '北北海道官方观光网站的宗谷岬资料。',
    });
  }

  links.push(...buildPilgrimageSearchLinks(name));

  if (official?.officialXUrl) {
    links.push({
      label: '官方 X',
      platform: 'x',
      url: official.officialXUrl,
      note: `${work.titleZh} 官方账号，部分内容需要登录。`,
    });
  }

  if (official?.pilgrimageGuideUrl && work.id !== 'suzuran') {
    links.push({
      label: '巡礼指南',
      platform: 'pilgrimage-db',
      url: official.pilgrimageGuideUrl,
      note: official.note ?? `${work.titleZh} 关联取景地与巡礼路线。`,
    });
  }

  return links;
}
