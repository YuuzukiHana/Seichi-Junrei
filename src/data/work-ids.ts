import type { WorkTag, WorkTier } from '@/types/travel';

export interface CanonicalWorkDef {
  id: string;
  titleZh: string;
  titleJa: string;
  tier: WorkTier;
  tags: WorkTag[];
}

/**
 * Locked Wave 0 canonical Work IDs across all 5 tiers (83 entries: T1=15, T2=12, T3=23, T4=20, T5=13).
 * All Wave 1-3 modules MUST reference these exact `id` values.
 */
export const CANONICAL_WORKS: Record<string, CanonicalWorkDef> = {
  // === TIER 1: Core Pilgrimage Mainline ===
  'mygo': { id: 'mygo', titleZh: 'BanG Dream! It\'s MyGO!!!!!', titleJa: 'BanG Dream! It\'s MyGO!!!!!', tier: 1, tags: ['band', 'music', 'yuri'] },
  'adachi-shimamura': { id: 'adachi-shimamura', titleZh: '安达与岛村', titleJa: '安達としまむら', tier: 1, tags: ['yuri', 'romance'] },
  'bocchi-the-rock': { id: 'bocchi-the-rock', titleZh: '孤独摇滚！', titleJa: 'ぼっち・ざ・ろっく！', tier: 1, tags: ['band', 'music'] },
  'liz-bluebird': { id: 'liz-bluebird', titleZh: '利兹与青鸟', titleJa: 'リズと青い鳥', tier: 1, tags: ['kyoani', 'kyoto', 'yuri', 'music', 'cinema'] },
  'kamiina-botan': { id: 'kamiina-botan', titleZh: '上伊那牡丹', titleJa: '上伊那ぼたん、酔へる姿は百合の花', tier: 1, tags: ['yuri', 'gourmet'] },
  'suzuran': { id: 'suzuran', titleZh: '铃兰盛放于余白', titleJa: '余白に咲くスズラン', tier: 1, tags: ['suzuran', 'yuri', 'literature', 'scenic'] },
  'yagakimi': { id: 'yagakimi', titleZh: '终将成为你', titleJa: 'やがて君になる', tier: 1, tags: ['yuri', 'romance'] },
  'kimi-no-na-wa': { id: 'kimi-no-na-wa', titleZh: '你的名字。', titleJa: '君の名は。', tier: 1, tags: ['cinema', 'romance', 'scenic'] },
  'tsuki-ga-kirei': { id: 'tsuki-ga-kirei', titleZh: '月色真美', titleJa: '月がきれい', tier: 1, tags: ['romance'] },
  'wata-tabe': { id: 'wata-tabe', titleZh: '对我垂涎欲滴的非人少女', titleJa: '私を喰べたい、ひとでなし', tier: 1, tags: ['yuri', 'scenic'] },
  'cho-kaguyahime': { id: 'cho-kaguyahime', titleZh: '超时空辉夜姬', titleJa: '超かぐや姫！', tier: 1, tags: ['cinema', 'music'] },
  'kokosake': { id: 'kokosake', titleZh: '心灵想要大声呼喊', titleJa: '心が叫びたがってるんだ。', tier: 1, tags: ['cinema', 'music', 'scenic'] },
  'koe-no-katachi': { id: 'koe-no-katachi', titleZh: '声之形', titleJa: '聲の形', tier: 1, tags: ['kyoani', 'cinema'] },
  'kimi-no-iro': { id: 'kimi-no-iro', titleZh: '你的颜色', titleJa: 'きみの色', tier: 1, tags: ['cinema', 'music', 'scenic'] },
  'iroduku': { id: 'iroduku', titleZh: '来自多彩世界的明天', titleJa: '色づく世界の明日から', tier: 1, tags: ['scenic', 'romance'] },

  // === TIER 2: High Priority (Sweets / Gourmet / Kyoto / Yuri / Band) ===
  'shoshimin': { id: 'shoshimin', titleZh: '小市民系列 1+2', titleJa: '小市民シリーズ', tier: 2, tags: ['sweets', 'mystery'] },
  'hibimeshi': { id: 'hibimeshi', titleZh: '时光饭', titleJa: '日々は過ぎれど飯うまし', tier: 2, tags: ['gourmet', 'sweets'] },
  'hachimoku-seasons': { id: 'hachimoku-seasons', titleZh: '八目迷「时与四季」系列', titleJa: '夏へのトンネル、さよならの出口 ほか四季シリーズ', tier: 2, tags: ['literature', 'scenic', 'cinema'] },
  'yuru-camp': { id: 'yuru-camp', titleZh: '摇曳露营△系列', titleJa: 'ゆるキャン△', tier: 2, tags: ['camping', 'gourmet', 'scenic'] },
  'kimi-tsuzuru': { id: 'kimi-tsuzuru', titleZh: '与你编缀的泡沫', titleJa: '君と綴るうたかた', tier: 2, tags: ['yuri', 'scenic'] },
  'girls-band-cry': { id: 'girls-band-cry', titleZh: 'Girls Band Cry', titleJa: 'ガールズバンドクライ', tier: 2, tags: ['band', 'music'] },
  'tamako-market': { id: 'tamako-market', titleZh: '玉子市场', titleJa: 'たまこまーけっと', tier: 2, tags: ['kyoani', 'kyoto', 'sweets'] },
  'tatami-galaxy': { id: 'tatami-galaxy', titleZh: '四叠半神话大系', titleJa: '四畳半神話大系', tier: 2, tags: ['kyoto', 'literature'] },
  'sasakoi': { id: 'sasakoi', titleZh: '恋语轻唱', titleJa: 'ささやくように恋を唄う', tier: 2, tags: ['yuri', 'band', 'music'] },
  'summer-pockets': { id: 'summer-pockets', titleZh: 'Summer Pockets', titleJa: 'Summer Pockets', tier: 2, tags: ['galgame', 'island', 'scenic'] },
  'kase-san': { id: 'kase-san', titleZh: '牵牛花与加濑同学', titleJa: 'あさがおと加瀬さん。', tier: 2, tags: ['yuri', 'romance'] },
  'mono-girls': { id: 'mono-girls', titleZh: 'mono女孩', titleJa: 'mono', tier: 2, tags: ['camping', 'gourmet', 'scenic'] },

  // === TIER 3: Scenic Route + Full Easter Egg Library ===
  'sankarea': { id: 'sankarea', titleZh: '散华礼弥', titleJa: 'さんかれあ', tier: 3, tags: ['romance', 'scenic'] },
  'akebi-sailor': { id: 'akebi-sailor', titleZh: '明日酱的水手服', titleJa: '明日ちゃんのセーラー服', tier: 3, tags: ['scenic'] },
  'tenki-no-ko': { id: 'tenki-no-ko', titleZh: '天气之子', titleJa: '天気の子', tier: 3, tags: ['cinema', 'scenic'] },
  'suzume': { id: 'suzume', titleZh: '铃芽之旅', titleJa: 'すずめの戸締まり', tier: 3, tags: ['cinema', 'scenic'] },
  'chuunibyou': { id: 'chuunibyou', titleZh: '中二病也要谈恋爱', titleJa: '中二病でも恋がしたい！', tier: 3, tags: ['kyoani', 'romance'] },
  'summer-ghost': { id: 'summer-ghost', titleZh: '夏日幻魂', titleJa: 'サマーゴースト', tier: 3, tags: ['cinema', 'scenic'] },
  'horimiya': { id: 'horimiya', titleZh: '堀与宫村', titleJa: 'ホリミヤ', tier: 3, tags: ['romance'] },
  'k-on': { id: 'k-on', titleZh: '轻音少女', titleJa: 'けいおん！', tier: 3, tags: ['kyoani', 'kyoto', 'band', 'music', 'sweets'] },
  'lycoris-recoil': { id: 'lycoris-recoil', titleZh: '莉可丽丝', titleJa: 'リコリス・リコイル', tier: 3, tags: ['sweets', 'yuri'] },
  'awajima-hyakkei': { id: 'awajima-hyakkei', titleZh: '淡岛百景', titleJa: '淡島百景', tier: 3, tags: ['island', 'music'] },
  'hibike-euphonium': { id: 'hibike-euphonium', titleZh: '吹响！上低音号', titleJa: '響け！ユーフォニアム', tier: 3, tags: ['kyoani', 'kyoto', 'music'] },
  'anohana': { id: 'anohana', titleZh: '未闻花名', titleJa: 'あの日見た花の名前を僕達はまだ知らない。', tier: 3, tags: ['scenic', 'romance'] },
  'sora-no-aosa': { id: 'sora-no-aosa', titleZh: '知晓天空之蓝的人啊', titleJa: '空の青さを知る人よ', tier: 3, tags: ['cinema', 'music', 'scenic'] },
  'aobuta': { id: 'aobuta', titleZh: '青春猪头少年系列', titleJa: '青春ブタ野郎シリーズ', tier: 3, tags: ['romance', 'scenic'] },
  'byousoku-5cm': { id: 'byousoku-5cm', titleZh: '秒速五厘米', titleJa: '秒速5センチメートル', tier: 3, tags: ['cinema', 'romance'] },
  'hanasaku-iroha': { id: 'hanasaku-iroha', titleZh: '花开伊吕波', titleJa: '花咲くいろは', tier: 3, tags: ['scenic'] },
  'hasunosora': { id: 'hasunosora', titleZh: 'Love Live! 莲之空女学院学园偶像俱乐部', titleJa: '蓮ノ空女学院スクールアイドルクラブ', tier: 3, tags: ['music', 'scenic'] },
  'flying-witch': { id: 'flying-witch', titleZh: '飞翔的魔女', titleJa: 'ふらいんぐうぃっち', tier: 3, tags: ['scenic', 'sweets'] },
  'kumo-no-mukou': { id: 'kumo-no-mukou', titleZh: '云之彼端，约定的地方', titleJa: '雲のむこう、約束の場所', tier: 3, tags: ['cinema', 'scenic'] },
  'shigatsu': { id: 'shigatsu', titleZh: '四月是你的谎言', titleJa: '四月は君の嘘', tier: 3, tags: ['music', 'romance'] },
  'nakitai-watashi': { id: 'nakitai-watashi', titleZh: '想哭的我戴上了猫的面具', titleJa: '泣きたい私は猫をかぶる', tier: 3, tags: ['cinema', 'scenic'] },
  'kimisui': { id: 'kimisui', titleZh: '我想吃掉你的胰脏', titleJa: '君の膵臓をたべたい', tier: 3, tags: ['literature', 'cinema', 'kyoto'] },
  'haruhi': { id: 'haruhi', titleZh: '凉宫春日的忧郁', titleJa: '涼宮ハルヒの憂鬱', tier: 3, tags: ['kyoani', 'mystery'] },

  // === TIER 4: Optional En-Route & Map Easter Egg Library ===
  'oregairu': { id: 'oregairu', titleZh: '我的青春恋爱物语果然有问题', titleJa: 'やはり俺の青春ラブコメはまちがっている。', tier: 4, tags: ['romance'] },
  'saekano': { id: 'saekano', titleZh: '路人女主的养成方法', titleJa: '冴えない彼女の育てかた', tier: 4, tags: ['romance'] },
  'hyouka': { id: 'hyouka', titleZh: '冰菓', titleJa: '氷菓', tier: 4, tags: ['kyoani', 'mystery', 'scenic'] },
  'kotonoha-no-niwa': { id: 'kotonoha-no-niwa', titleZh: '言叶之庭', titleJa: '言の葉の庭', tier: 4, tags: ['cinema', 'scenic'] },
  'yuru-yuri': { id: 'yuru-yuri', titleZh: '摇曳百合', titleJa: 'ゆるゆり', tier: 4, tags: ['yuri'] },
  'mikkakan-no-koufuku': { id: 'mikkakan-no-koufuku', titleZh: '三日间的幸福', titleJa: '三日間の幸福', tier: 4, tags: ['literature', 'romance'] },
  'kimi-no-hanashi': { id: 'kimi-no-hanashi', titleZh: '义忆（你的故事）', titleJa: '君の話', tier: 4, tags: ['literature', 'romance'] },
  'citrus': { id: 'citrus', titleZh: '柑橘味香气', titleJa: 'citrus', tier: 4, tags: ['yuri'] },
  'hoshikuzu-telepath': { id: 'hoshikuzu-telepath', titleZh: '星灵感应', titleJa: '星屑テレパス', tier: 4, tags: ['yuri', 'scenic'] },
  'koisuru-asteroid': { id: 'koisuru-asteroid', titleZh: '恋爱小行星', titleJa: '恋する小惑星', tier: 4, tags: ['yuri', 'scenic'] },
  'saki': { id: 'saki', titleZh: '天才麻将少女', titleJa: '咲-Saki-', tier: 4, tags: ['yuri', 'scenic'] },
  'machikado-mazoku': { id: 'machikado-mazoku', titleZh: '街角魔族', titleJa: 'まちカドまぞく', tier: 4, tags: ['yuri'] },
  'mimi-wo-sumaseba': { id: 'mimi-wo-sumaseba', titleZh: '侧耳倾听', titleJa: '耳をすませば', tier: 4, tags: ['cinema', 'romance'] },
  'natsume-yuujinchou': { id: 'natsume-yuujinchou', titleZh: '夏目友人帐', titleJa: '夏目友人帳', tier: 4, tags: ['scenic'] },
  'higurashi': { id: 'higurashi', titleZh: '寒蝉鸣泣之时', titleJa: 'ひぐらしのなく頃に', tier: 4, tags: ['galgame', 'mystery', 'scenic'] },
  'shirobako': { id: 'shirobako', titleZh: '白箱', titleJa: 'SHIROBAKO', tier: 4, tags: ['gourmet'] },
  'kyoukai-no-kanata': { id: 'kyoukai-no-kanata', titleZh: '境界的彼方', titleJa: '境界の彼方', tier: 4, tags: ['kyoani'] },
  'summertime-render': { id: 'summertime-render', titleZh: '夏日重现', titleJa: 'サマータイムレンダ', tier: 4, tags: ['island', 'mystery', 'scenic'] },
  'spirited-away': { id: 'spirited-away', titleZh: '千与千寻', titleJa: '千と千尋の神隠し', tier: 4, tags: ['cinema', 'scenic'] },
  'zombieland-saga': { id: 'zombieland-saga', titleZh: '佐贺偶像是传奇', titleJa: 'ゾンビランドサガ', tier: 4, tags: ['music', 'gourmet'] },

  // === TIER 5: Easter Egg Library & Japanese Literature Rail ===
  'kyokou-suiri': { id: 'kyokou-suiri', titleZh: '虚构推理', titleJa: '虚構推理', tier: 5, tags: ['mystery'] },
  'ave-mujica': { id: 'ave-mujica', titleZh: 'BanG Dream! Ave Mujica', titleJa: 'BanG Dream! Ave Mujica', tier: 5, tags: ['band', 'music'] },
  'toradora': { id: 'toradora', titleZh: '龙与虎', titleJa: 'とらドラ！', tier: 5, tags: ['romance'] },
  'mimosa-no-kokuhaku': { id: 'mimosa-no-kokuhaku', titleZh: '八目迷《含羞草的告白》', titleJa: 'ミモザの告白', tier: 5, tags: ['literature', 'romance'] },
  'sakura-no-shiro': { id: 'sakura-no-shiro', titleZh: '樱花之城', titleJa: '桜の城', tier: 5, tags: ['literature', 'scenic'] },
  'yorukura': { id: 'yorukura', titleZh: '夜晚的水母不会游泳', titleJa: '夜のクラゲは泳げない', tier: 5, tags: ['yuri', 'music'] },
  'revue-starlight': { id: 'revue-starlight', titleZh: '少女☆歌剧 Revue Starlight', titleJa: '少女☆歌劇 レヴュースタァライト', tier: 5, tags: ['yuri', 'music'] },
  'white-album-2': { id: 'white-album-2', titleZh: '白色相簿2', titleJa: 'WHITE ALBUM2', tier: 5, tags: ['galgame', 'music', 'romance'] },
  'umineko': { id: 'umineko', titleZh: '海猫鸣泣之时', titleJa: 'うみねこのなく頃に', tier: 5, tags: ['galgame', 'mystery'] },
  'project-sekai': { id: 'project-sekai', titleZh: '世界计划 Project SEKAI', titleJa: 'プロジェクトセカイ', tier: 5, tags: ['music'] },
  'dazai-shayokan': { id: 'dazai-shayokan', titleZh: '太宰治《斜阳馆》文学线', titleJa: '太宰治記念館「斜陽館」', tier: 5, tags: ['literature', 'scenic'] },
  'miyazawa-ginga': { id: 'miyazawa-ginga', titleZh: '宫泽贤治《银河铁道之夜》文学线', titleJa: '宮沢賢治・銀河鉄道の夜', tier: 5, tags: ['literature', 'scenic'] },
  'kawabata-yukiguni': { id: 'kawabata-yukiguni', titleZh: '川端康成《雪国》文学线', titleJa: '川端康成『雪国』', tier: 5, tags: ['literature', 'scenic'] },

  // === MUSIC & ARTIST PILGRIMAGE EXPANSION (6 entries, total 89 works) ===
  'kamitsubaki-studio': { id: 'kamitsubaki-studio', titleZh: '神椿工作室（花谱・理芽・ヰ世界情緒・V.W.P）', titleJa: 'KAMITSUBAKI STUDIO', tier: 2, tags: ['music', 'scenic'] },
  'kamitsubaki-city': { id: 'kamitsubaki-city', titleZh: '神椿市建设中。', titleJa: '神椿市建設中。', tier: 2, tags: ['music', 'mystery', 'scenic'] },
  'albemuth-sinsekai': { id: 'albemuth-sinsekai', titleZh: '明透・存流（Albemuth / SINSEKAI）', titleJa: 'Albemuth（明透・存流）', tier: 3, tags: ['music'] },
  'yorushika': { id: 'yorushika', titleZh: '夜鹿（Yorushika）', titleJa: 'ヨルシカ', tier: 2, tags: ['music', 'literature', 'scenic'] },
  'atarayo': { id: 'atarayo', titleZh: '可惜夜（Atarayo）', titleJa: 'あたらよ', tier: 3, tags: ['music', 'romance'] },
  'bokuyaba': { id: 'bokuyaba', titleZh: '我心里危险的东西（《僕は…》联动）', titleJa: '僕の心のヤバイやつ', tier: 3, tags: ['romance', 'music'] },
};

export const CANONICAL_WORK_LIST: CanonicalWorkDef[] = Object.values(CANONICAL_WORKS);
