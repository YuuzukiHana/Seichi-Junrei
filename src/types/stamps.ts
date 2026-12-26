import type { RegionId, Season } from './travel';

export type StampDesignId =
  | 'tokyo-shimokita'
  | 'chichibu-bridge'
  | 'uji-byodoin'
  | 'gifu-sweets'
  | 'dogo-onsen'
  | 'nagasaki-tram'
  | 'aomori-ferry'
  | 'sapporo-noria'
  | 'otaru-canal'
  | 'suzuran-soya';

export interface StampDesignMeta {
  id: StampDesignId;
  nameZh: string;
  nameJa: string;
  region: RegionId;
  inkColor: string;
  tagline: string;
  motifDescription: string;
}

export interface CollectedStamp {
  poiId: string;
  stampDesignId: StampDesignId;
  collectedAt: string;
  season: Season;
  diaryNote: string;
  weatherTag?: string;
}

export const STAMP_DESIGN_CATALOG: Record<StampDesignId, StampDesignMeta> = {
  'tokyo-shimokita': {
    id: 'tokyo-shimokita',
    nameZh: '东京 · 铁塔与下北泽吉他印',
    nameJa: '東京・下北沢＆タワー記念印',
    region: 'kanto',
    inkColor: '#b93848',
    tagline: '夜色乐队与高架铁道的余响',
    motifDescription: '东京铁塔剪影与电吉他弦交织的圆环车站朱印',
  },
  'chichibu-bridge': {
    id: 'chichibu-bridge',
    nameZh: '秩父 · 旧秩父桥山风印',
    nameJa: '秩父・旧秩父橋記念印',
    region: 'kanto',
    inkColor: '#3a668c',
    tagline: '云海、铁桥与未说出口的约定',
    motifDescription: '拱桥弧线、武甲山麓与飘散白花的经典横椭圆章',
  },
  'uji-byodoin': {
    id: 'uji-byodoin',
    nameZh: '宇治 · 平等院与宇治川抹茶印',
    nameJa: '宇治・宇治川＆鳳凰堂記念印',
    region: 'kansai',
    inkColor: '#336b4d',
    tagline: '青鸟飞过清晨雾气的宇治川',
    motifDescription: '平等院屋檐剪影、川流波纹与青鸟羽翼的八角朱印',
  },
  'gifu-sweets': {
    id: 'gifu-sweets',
    nameZh: '岐阜 · 川原町甜品与樽见铁道印',
    nameJa: '岐阜・川原町＆樽見鉄道印',
    region: 'chubu',
    inkColor: '#9c5a3c',
    tagline: '小市民的午后栗子甜点与单节铁道',
    motifDescription: '复古木格子町家、蒙布朗甜点与单节柴油列车的方圆章',
  },
  'dogo-onsen': {
    id: 'dogo-onsen',
    nameZh: '爱媛 · 道后温泉白鹭汤印',
    nameJa: '愛媛・道後温泉記念印',
    region: 'chugoku-shikoku',
    inkColor: '#8d3f52',
    tagline: '濑户内海暮色与三千年汤烟',
    motifDescription: '振鹭阁屋顶轮廓、温泉汤气与橘子叶纹的古雅朱印',
  },
  'nagasaki-tram': {
    id: 'nagasaki-tram',
    nameZh: '长崎 · 教会尖顶与路面电车印',
    nameJa: '長崎・教会＆路面電車記念印',
    region: 'kyushu',
    inkColor: '#2d5c78',
    tagline: '坡道海港、彩绘玻璃与稻佐山星火',
    motifDescription: '哥特尖顶、花窗菱格与叮当路面电车的海港印章',
  },
  'aomori-ferry': {
    id: 'aomori-ferry',
    nameZh: '青森 · 苹果与青函渡轮海峡印',
    nameJa: '青森・青函フェリー記念印',
    region: 'tohoku',
    inkColor: '#a83c3c',
    tagline: '津轻海峡的橙黄岸灯与暖炉蒸汽',
    motifDescription: '青函巨轮方窗船影、海浪波纹与津轻苹果轮廓的航路章',
  },
  'sapporo-noria': {
    id: 'sapporo-noria',
    nameZh: '札幌 · 薄野摩天轮与六角雪印',
    nameJa: '札幌・観覧車＆雪結晶記念印',
    region: 'hokkaido',
    inkColor: '#475796',
    tagline: '屋顶红色七号座舱与深夜芭菲星光',
    motifDescription: '十六辐条摩天轮与六角雪结晶叠加的剧场纪念印',
  },
  'otaru-canal': {
    id: 'otaru-canal',
    nameZh: '小樽 · 运河煤气灯与硝子印',
    nameJa: '小樽・運河＆硝子工房記念印',
    region: 'hokkaido',
    inkColor: '#2c6c82',
    tagline: '石造仓库、雪桥与窗边玻璃铃兰',
    motifDescription: '运河石桥倒影、复古煤气灯与透明玻璃鸟纹饰印',
  },
  'suzuran-soya': {
    id: 'suzuran-soya',
    nameZh: '宗谷 · 铃兰盛放于余白终章印',
    nameJa: '宗谷岬・余白に咲くスズラン印',
    region: 'hokkaido',
    inkColor: '#2c4c6e',
    tagline: '北纬45度31分，海风与留白草坡',
    motifDescription: '日本最北端白色三角碑、七朵铃兰花枝与小燕子的珍藏特印',
  },
};

export const STAMP_DESIGN_LIST: StampDesignMeta[] = Object.values(STAMP_DESIGN_CATALOG);
