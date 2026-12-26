import type { Season } from './travel';

export type TimeOfDay = 'day' | 'night';

export type ThemeVariant =
  | 'winter-day'
  | 'summer-day'
  | 'winter-night'
  | 'summer-night';

export type TransitionKind =
  | 'winter-to-summer'
  | 'summer-to-winter'
  | 'day-to-night'
  | 'night-to-day';

export interface ThemePaletteMeta {
  variant: ThemeVariant;
  season: Season;
  timeOfDay: TimeOfDay;
  labelZh: string;
  labelJa: string;
  poemLine: string;
}

export const THEME_PALETTE_META: Record<ThemeVariant, ThemePaletteMeta> = {
  'winter-day': {
    variant: 'winter-day',
    season: 'winter',
    timeOfDay: 'day',
    labelZh: '冬 · 雪日和纸',
    labelJa: '冬・雪明かり',
    poemLine: '雪止放晴的铁道车窗外，冰雾浅蓝映着远山的霜线。',
  },
  'summer-day': {
    variant: 'summer-day',
    season: 'summer',
    timeOfDay: 'day',
    labelZh: '夏 · 晴空新绿',
    labelJa: '夏・梅雨明け',
    poemLine: '宇治川风拂过抹茶色叶影，离岛渡轮划开透明的蓝海。',
  },
  'winter-night': {
    variant: 'winter-night',
    season: 'winter',
    timeOfDay: 'night',
    labelZh: '冬 · 星空摩天轮',
    labelJa: '冬・夜空観覧車',
    poemLine: '深蓝星空与雪夜霓虹交错，摩天轮七号座舱缓缓升空。',
  },
  'summer-night': {
    variant: 'summer-night',
    season: 'summer',
    timeOfDay: 'night',
    labelZh: '夏 · 花火夜航',
    labelJa: '夏・夜風と星屑',
    poemLine: '鸭川晚风与海港散景光晕，萤火虫浮过夏夜的铁桥。',
  },
};

export function resolveThemeVariant(season: Season, timeOfDay: TimeOfDay): ThemeVariant {
  return `${season}-${timeOfDay}` as ThemeVariant;
}
