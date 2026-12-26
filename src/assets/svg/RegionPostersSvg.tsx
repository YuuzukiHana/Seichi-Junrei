import * as React from 'react';
import { REGION_META } from '../../types/travel';
import type { RegionId, Season } from '../../types/travel';
import { resolveThemeVariant } from '../../types/theme';
import type { ThemeVariant, TimeOfDay } from '../../types/theme';

export interface RegionPosterSvgProps {
  region: RegionId;
  season: Season;
  timeOfDay: TimeOfDay;
  className?: string;
  showTitleOverlay?: boolean;
}

export interface RegionPosterMeta {
  nameZh: string;
  nameJa: string;
  titleZh: string;
  titleJa: string;
  roman: string;
  winterLine: string;
  summerLine: string;
  description: string;
}

function posterMeta(
  region: RegionId,
  roman: string,
  titleZh: string,
  titleJa: string,
  winterLine: string,
  summerLine: string,
  description: string,
): RegionPosterMeta {
  const { nameZh, nameJa } = REGION_META[region];
  return { nameZh, nameJa, titleZh, titleJa, roman, winterLine, summerLine, description };
}

export const REGION_POSTER_META: Record<RegionId, RegionPosterMeta> = {
  hokkaido: posterMeta(
    'hokkaido',
    'HOKKAIDO',
    '北纬四十五度的来信',
    '北緯四十五度の手紙',
    '雪落进围巾里，等我走到海边，已经化了。',
    '草坡上的铃兰低着头，风从更北的地方来。',
    '支笏湖与樽前山倒影、薄野屋顶摩天轮、宗谷岬白色三角碑和铃兰草坡',
  ),
  tohoku: posterMeta(
    'tohoku',
    'TOHOKU',
    '海峡另一边的炉火',
    '海峡の向こうの灯',
    '车厢里的炉子烧得正旺，玻璃上有一小块看得见海。',
    '苹果还没有熟，渡轮的汽笛已经响了两声。',
    '青函巨轮驶过津轻海峡，弘前城、暖炉列车与垂入画面的苹果枝',
  ),
  kanto: posterMeta(
    'kanto',
    'KANTO',
    '等下一班海风',
    '次の潮風を待って',
    '栏杆升起来的时候，富士山还在海的另一头。',
    '绿电车经过以后，整条街突然都是海的颜色。',
    '江之电海滨平交道、富士山雪冠、东京铁塔与横滨港摩天轮',
  ),
  chubu: posterMeta(
    'chubu',
    'CHUBU / HOKURIKU',
    '山谷慢车',
    '谷あいの各駅停車',
    '屋顶积了厚厚的雪，只有二楼的窗子还亮着。',
    '过了红桥，单节列车从树影里探出头来。',
    '白川乡合掌造村落、飞驒红栏杆木桥、溪谷与樽见铁道单节列车',
  ),
  kansai: posterMeta(
    'kansai',
    'KANSAI',
    '青鸟飞过宇治川',
    '青い鳥と宇治川',
    '桥上的霜还没化，河心先亮起了一道光。',
    '茶碗贴着手心。桥下，那只青鸟又折了回来。',
    '朝雾中的宇治川朱桥、平等院凤凰堂、鸭川水纹与振翅的青鸟',
  ),
  'chugoku-shikoku': posterMeta(
    'chugoku-shikoku',
    'CHUGOKU / SHIKOKU',
    '岛屿之间的晚钟',
    '島々のあいだの鐘',
    '温泉街的木屐声停了，远处有船靠岸。',
    '船尾的白浪慢慢散开，露出下一座岛。',
    '道后温泉本馆振鹭阁、白鹭与汤烟、濑户内海多岛和艺术离岛渡轮',
  ),
  kyushu: posterMeta(
    'kyushu',
    'KYUSHU',
    '沿着灯火下坡',
    '灯の坂を下って',
    '电车转过街角，教堂的花窗照亮了半面石墙。',
    '下坡的时候，港湾的灯一盏一盏地亮了。',
    '长崎山坡哥特教会、复古路面电车、稻佐山与港湾灯火',
  ),
};

type SkyStops = readonly [string, string, string];

type Lighting = Record<ThemeVariant, SkyStops> & {
  sun: readonly [number, number, number];
  horizon: number;
};

const LIGHTING: Record<RegionId, Lighting> = {
  hokkaido: {
    sun: [247, 47, 17],
    horizon: 148,
    'winter-day': ['#568bc0', '#a7d4e9', '#ffe7d5'],
    'summer-day': ['#207bac', '#70c8df', '#fff2ce'],
    'winter-night': ['#101c47', '#285783', '#bb91a7'],
    'summer-night': ['#102849', '#206386', '#d29d99'],
  },
  tohoku: {
    sun: [241, 62, 22],
    horizon: 133,
    'winter-day': ['#7088af', '#c1cbdc', '#ffd4ac'],
    'summer-day': ['#337fa7', '#8ecacf', '#ffe0ad'],
    'winter-night': ['#191d43', '#414978', '#d67f72'],
    'summer-night': ['#122847', '#325779', '#d98475'],
  },
  kanto: {
    sun: [260, 37, 14],
    horizon: 143,
    'winter-day': ['#4e87bf', '#a6d1e6', '#fff1dd'],
    'summer-day': ['#146dad', '#4ebce0', '#ffedbd'],
    'winter-night': ['#111c44', '#354b80', '#b4779a'],
    'summer-night': ['#101d42', '#2f5b91', '#e7808f'],
  },
  chubu: {
    sun: [250, 46, 16],
    horizon: 158,
    'winter-day': ['#788eb7', '#c1d5e4', '#ffe0bd'],
    'summer-day': ['#438da8', '#9bd2c7', '#ffedbe'],
    'winter-night': ['#1a2242', '#42527a', '#b4828c'],
    'summer-night': ['#112b42', '#2f6171', '#d39b7b'],
  },
  kansai: {
    sun: [311, 65, 28],
    horizon: 149,
    'winter-day': ['#827fae', '#d2b4c7', '#ffe7c9'],
    'summer-day': ['#749fbd', '#e9bdaf', '#ffebc5'],
    'winter-night': ['#251e48', '#5b4978', '#ce8b92'],
    'summer-night': ['#1b2a49', '#525780', '#da9187'],
  },
  'chugoku-shikoku': {
    sun: [333, 69, 25],
    horizon: 140,
    'winter-day': ['#6d89ad', '#edb7a3', '#ffdcad'],
    'summer-day': ['#398aa9', '#e8bc97', '#ffe1a3'],
    'winter-night': ['#201d43', '#66486e', '#dc8266'],
    'summer-night': ['#112849', '#435d7b', '#db876e'],
  },
  kyushu: {
    sun: [235, 53, 21],
    horizon: 148,
    'winter-day': ['#657da7', '#b6b4c9', '#f6bd9f'],
    'summer-day': ['#36799b', '#91b9c5', '#f8ca9c'],
    'winter-night': ['#171a3c', '#4b416b', '#c26b83'],
    'summer-night': ['#101d3b', '#294b75', '#c77579'],
  },
};

function times<T>(count: number, draw: (i: number) => T): T[] {
  return Array.from({ length: count }, (_, i) => draw(i));
}

function marks(count: number, draw: (i: number) => string): string {
  return times(count, draw).join(' ');
}

// 固定采样让每张画的星点、雪花与水纹在重绘时保持原位。
function scatter(index: number, seed: number, span: number): number {
  let value = Math.imul(index + 17, 1597334677) ^ Math.imul(seed + 43, 3812015801);
  value = Math.imul(value ^ (value >>> 16), 2246822507);
  value = Math.imul(value ^ (value >>> 13), 3266489909);
  return Math.floor((((value ^ (value >>> 16)) >>> 0) / 4294967296) * span);
}

function windows(x: number, y: number, count: number, width: number, height: number, gap: number): string {
  return marks(count, i => `M${x + i * (width + gap)} ${y}h${width}v${height}h-${width}Z`);
}

function makePaint(region: RegionId, season: Season, timeOfDay: TimeOfDay, id: string) {
  const winter = season === 'winter';
  const night = timeOfDay === 'night';
  const lighting = LIGHTING[region];
  const [top, middle, horizon] = lighting[resolveThemeVariant(season, timeOfDay)];
  const [sx, sy, sr] = lighting.sun;
  const url = (key: string) => `url(#${id}-${key})`;

  return {
    id,
    url,
    region,
    winter,
    night,
    sx,
    sy,
    sr,
    line: lighting.horizon,
    top,
    middle,
    horizon,
    ink: night ? '#0b162e' : '#173349',
    far: night ? '#505781' : winter ? '#9cacc9' : '#79a7b5',
    ridge: night ? '#343f66' : winter ? '#738fac' : '#478695',
    forest: night ? '#1c3350' : winter ? '#486781' : '#27686a',
    pine: night ? '#12293d' : winter ? '#2b5067' : '#15534d',
    leaf: night ? '#31576a' : winter ? '#8da9bc' : '#559242',
    grass: night ? '#416a68' : winter ? '#e9f2fa' : '#92b957',
    ground: night ? (winter ? '#7995b2' : '#254f50') : winter ? '#eff6fa' : '#82aa4c',
    snow: night ? '#d2e4f5' : '#fffdf7',
    frost: night ? '#8da9c9' : '#c4dce9',
    cloud: night ? '#a8b1d0' : winter ? '#f4f3f3' : '#fff9e9',
    cloudShade: night ? '#657ba3' : winter ? '#c1d3e4' : '#b5dbe0',
    sea: night ? '#38577f' : winter ? '#739db9' : '#3296ac',
    deep: night ? '#101f40' : winter ? '#336283' : '#11627e',
    glint: night ? '#a5d7ed' : '#f9fff4',
    roof: night ? '#162039' : '#334c61',
    tile: night ? '#3c4d68' : '#60798a',
    wall: night ? '#a6acbb' : '#fff4db',
    wood: night ? '#603f42' : '#97583c',
    darkWood: night ? '#30263a' : '#593c36',
    red: night ? '#b94d40' : '#e15636',
    redDark: night ? '#662e3a' : '#9d352b',
    gold: night ? '#ffd17d' : '#f4bf68',
    pane: night ? '#ffce7d' : '#315872',
    glass: night ? '#6d95ad' : '#94c8d5',
    sun: night ? '#fff2d6' : '#fff8d8',
    light: night ? '#ffb66b' : '#fff2bc',
    white: night ? '#c8dbe5' : '#fffdf1',
  };
}

type Paint = ReturnType<typeof makePaint>;
type Painted = { p: Paint };

function Background({ p }: Painted) {
  const { id, sx, sy, sr, night, winter } = p;
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={p.line}>
          <stop stopColor={p.top} />
          <stop offset=".59" stopColor={p.middle} />
          <stop offset="1" stopColor={p.horizon} />
        </linearGradient>
        <linearGradient id={`${id}-water`} gradientUnits="userSpaceOnUse" x1="0" y1={p.line - 12} x2="0" y2="280">
          <stop stopColor={p.horizon} />
          <stop offset=".16" stopColor={p.sea} />
          <stop offset="1" stopColor={p.deep} />
        </linearGradient>
        <linearGradient id={`${id}-snow`} x1="0" y1="0" x2=".4" y2="1">
          <stop stopColor={p.snow} />
          <stop offset="1" stopColor={p.frost} />
        </linearGradient>
        <linearGradient id={`${id}-mist`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={p.horizon} stopOpacity="0" />
          <stop offset=".58" stopColor={p.horizon} stopOpacity={night ? '.27' : '.58'} />
          <stop offset="1" stopColor={p.horizon} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-title`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#06152b" stopOpacity="0" />
          <stop offset="1" stopColor="#061328" stopOpacity=".94" />
        </linearGradient>
        <radialGradient id={`${id}-sunburst`}>
          <stop stopColor={p.sun} stopOpacity={night ? '.53' : '.8'} />
          <stop offset=".4" stopColor={night ? '#b7d9fc' : '#fff2c0'} stopOpacity=".25" />
          <stop offset="1" stopColor={p.sun} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-lamp`}>
          <stop stopColor="#fff6b4" stopOpacity="1" />
          <stop offset=".24" stopColor="#ffc374" stopOpacity=".65" />
          <stop offset="1" stopColor="#ff9949" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-edge`} cx=".5" cy=".46" r=".72">
          <stop offset=".57" stopColor="#07162e" stopOpacity="0" />
          <stop offset="1" stopColor="#07162e" stopOpacity={night ? '.32' : '.18'} />
        </radialGradient>
        <pattern id={`${id}-paper`} width="47" height="41" patternUnits="userSpaceOnUse">
          <path
            d={marks(38, i => `M${scatter(i, 17, 47)} ${scatter(i, 19, 41)}h.7`)}
            stroke="#fff9e1"
            strokeWidth=".5"
            strokeLinecap="round"
            opacity=".5"
          />
          <path
            d={marks(31, i => `M${scatter(i, 27, 47)} ${scatter(i, 29, 41)}h1`)}
            stroke="#12263f"
            strokeWidth=".4"
            opacity=".42"
          />
        </pattern>
        <g id={`${id}-fir`}>
          <path d="M-1 0v-10h2V0Z" fill={p.darkWood} />
          <path d="M0-37-7-21-4-22-11-10-7-11-14-2Q0 1 14-2L7-12 11-10 4-23 7-21Z" fill={p.pine} />
          <path d="M0-36-1-19-5-16-1-16-7-7 0-9 0-2 13-3 6-12 9-11 3-23 6-22Z" fill={p.forest} />
          {winter && (
            <path d="M0-37-6-23-2-25 0-23 5-24ZM-4-21-10-11-4-14-1-13 4-16ZM-7-10-13-3-6-5-2-4 4-7 10-5 6-12 0-8Z" fill={p.snow} opacity=".88" />
          )}
        </g>
      </defs>
      <rect width="480" height="280" fill={p.url('sky')} />
      {night && (
        <g fill="#fffce7">
          {times(99, i => (
            <circle
              key={i}
              cx={scatter(i, 1, 480)}
              cy={scatter(i, 3, p.line - 9)}
              r={i % 13 === 0 ? 1.05 : i % 4 === 0 ? .72 : .4}
              opacity={.32 + scatter(i, 6, 63) / 100}
            />
          ))}
          <path
            d={marks(9, i => `M${scatter(i, 7, 460) + 10} ${scatter(i, 11, 83) + 5}l.6 2.6 2.6.6-2.6.6-.6 2.6-.6-2.6-2.6-.6 2.6-.6Z`)}
            opacity=".84"
          />
        </g>
      )}
      <circle cx={sx} cy={sy} r={sr * 4.7} fill={p.url('sunburst')} />
      <circle cx={sx} cy={sy} r={sr} fill={p.sun} opacity=".97" />
      {night && (
        <g fill="#d3d6dc" opacity=".37">
          <circle cx={sx - sr * .35} cy={sy - sr * .24} r={sr * .25} />
          <circle cx={sx + sr * .43} cy={sy + sr * .2} r={sr * .17} />
          <circle cx={sx - sr * .1} cy={sy + sr * .47} r={sr * .13} />
        </g>
      )}
    </>
  );
}

function Cloud({ p, x, y, scale = 1, thin = false }: Painted & {
  x: number;
  y: number;
  scale?: number;
  thin?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale} ${scale * (thin ? .38 : 1)})`} opacity={p.night ? .28 : .88}>
      <path d="M-12 0Q3-5 13-4 18-12 29-10 34-23 51-21 56-34 73-31 87-29 89-18 104-22 111-10 122-12 128-6 143-6 160 0Z" fill={p.cloudShade} />
      <path d="M-16-1Q0-5 14-5 21-14 32-12 39-25 53-22 60-36 76-32 86-30 90-19 101-23 110-12 123-13 130-6L146-4 116-4Q101-7 87-5 80-12 68-9 57-15 45-9 33-11 28-6Z" fill={p.cloud} />
      <path d="M28 3h88m-94 3h42m26-9h56" fill="none" stroke={p.cloud} strokeWidth="1.2" strokeLinecap="round" opacity=".75" />
    </g>
  );
}

function Glow({ p, x, y, r = 7, color }: Painted & {
  x: number;
  y: number;
  r?: number;
  color?: string;
}) {
  return (
    <g>
      {p.night && <circle cx={x} cy={y} r={r} fill={p.url('lamp')} />}
      <circle cx={x} cy={y} r={Math.max(.8, r * .17)} fill={color ?? p.light} />
    </g>
  );
}

function Water({ p, y, bottom = 280 }: Painted & { y: number; bottom?: number }) {
  return <rect x="0" y={y} width="480" height={bottom - y} fill={p.url('water')} />;
}

function Ripples({ p, y, depth, x = p.sx }: Painted & { y: number; depth: number; x?: number }) {
  const span = Math.max(1, Math.floor(depth));
  return (
    <g fill="none" strokeLinecap="round">
      <path
        d={marks(102, i => {
          const py = scatter(i, 62, span);
          return `M${scatter(i, 61, 480)} ${y + py}h${3 + scatter(i, 63, 13 + Math.floor(py / 4))}`;
        })}
        stroke={p.glint}
        strokeWidth=".65"
        opacity=".32"
      />
      <path
        d={marks(45, i => `M${scatter(i, 65, 480)} ${y + scatter(i, 67, span)}h${5 + scatter(i, 69, 46)}`)}
        stroke={p.deep}
        strokeWidth="1.2"
        opacity=".35"
      />
      <path
        d={marks(48, i => {
          const py = scatter(i, 74, span);
          const width = 7 + Math.floor(py * .45);
          return `M${x + scatter(i, 72, width * 2) - width} ${y + py}h${2 + scatter(i, 73, 14)}`;
        })}
        stroke={p.night ? p.gold : p.sun}
        strokeWidth="1.15"
        opacity=".82"
      />
    </g>
  );
}

function Pines({ p, x, y, width, count, height, rise = 0 }: Painted & {
  x: number;
  y: number;
  width: number;
  count: number;
  height: number;
  rise?: number;
}) {
  return (
    <g>
      {times(count, i => {
        const position = i / Math.max(1, count - 1);
        const size = height * (.61 + scatter(i, count + 12, 47) / 100) / 37;
        return (
          <use
            key={i}
            href={`#${p.id}-fir`}
            transform={`translate(${x + position * width} ${y + rise * position}) scale(${size})`}
          />
        );
      })}
    </g>
  );
}

function Skyline({ p, x, y, count, step, seed = 1 }: Painted & {
  x: number;
  y: number;
  count: number;
  step: number;
  seed?: number;
}) {
  return (
    <g>
      {times(count, i => {
        const h = 7 + scatter(i, seed, 20);
        const w = step + 1;
        const rows = Math.max(1, Math.floor((h - 3) / 5));
        return (
          <g key={i} transform={`translate(${x + i * step} ${y - h})`}>
            <rect width={w} height={h} fill={i % 3 === 0 ? p.forest : p.ridge} />
            <rect width={w * .28} height={h} fill={p.ink} opacity=".28" />
            {i % 4 === 0 && <path d="M2 0v-4h4v4" fill={p.forest} />}
            <path
              d={marks(rows, j => windows(2, 2 + j * 5, Math.max(1, Math.floor((w - 2) / 4)), 2, 2, 2))}
              fill={p.night ? p.gold : p.glass}
              opacity={i % 3 === 1 ? .85 : .48}
            />
          </g>
        );
      })}
    </g>
  );
}

function Gulls({ p, x, y, scale = 1 }: Painted & { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill="none" stroke={p.night ? p.white : p.ink} strokeLinecap="round" opacity=".8">
      <path d="M0 0q6-3 10 3 4-7 12-7M28 12q5-3 8 1 4-5 10-5M-18 11q4-2 7 2 3-5 8-5" strokeWidth="1.5" />
    </g>
  );
}

function Wheel({ p, x, y, radius, harbor = false }: Painted & {
  x: number;
  y: number;
  radius: number;
  harbor?: boolean;
}) {
  const spokeCount = harbor ? 24 : 16;
  const rim = p.night ? (harbor ? '#72deef' : '#ff8a88') : harbor ? '#e2e9df' : '#793e54';
  return (
    <g transform={`translate(${x} ${y}) scale(${radius / 40})`}>
      <path d="M-22 49 0 0 22 49M-16 49 0 5 16 49M-14 31H14" stroke={p.ink} strokeWidth="2.6" fill="none" />
      <path d="M-22 49 0 0 22 49" stroke={p.tile} strokeWidth="1" fill="none" />
      <g stroke={rim} fill="none">
        <circle r="40" strokeWidth="1.65" />
        <circle r="36.7" strokeWidth=".85" />
        <circle r="25" strokeWidth=".6" opacity=".7" />
        {p.night && <circle r="38.4" strokeWidth="1.2" strokeDasharray="1 2" stroke="#fff2c2" />}
      </g>
      {times(spokeCount, i => {
        const angle = i * 360 / spokeCount;
        const cabin = harbor
          ? (i % 3 === 0 ? '#ed8053' : i % 3 === 1 ? '#4fb8bd' : '#e8cc72')
          : (i === 6 ? '#ff504d' : '#9f3949');
        return (
          <g key={i} transform={`rotate(${angle})`}>
            <path d="M0-4V-40M0-25 9-36" fill="none" stroke={rim} strokeWidth=".65" opacity=".88" />
            <g transform={`translate(0 -40) rotate(${-angle})`}>
              <path d="M0 0v2" stroke={p.ink} strokeWidth=".9" />
              <rect x="-2.4" y="1.8" width="4.8" height="4.4" rx="1.5" fill={cabin} stroke={p.ink} strokeWidth=".45" />
              <rect x="-1.65" y="2.6" width="3.3" height="1.65" rx=".6" fill={p.night ? p.gold : p.glass} />
            </g>
          </g>
        );
      })}
      <circle r={harbor ? 6 : 4.8} fill={harbor ? p.ink : p.red} stroke={rim} strokeWidth="1.3" />
      {harbor ? (
        <path d="M0-4V0L3 1" stroke={p.white} strokeWidth="1" fill="none" strokeLinecap="round" />
      ) : (
        <path d="m0-3 .8 2 2.2.2-1.7 1.4.6 2.3L0 1.6l-1.9 1.3.6-2.3L-3-.8l2.2-.2Z" fill={p.gold} />
      )}
    </g>
  );
}

function Hokkaido({ p }: Painted) {
  return (
    <>
      {p.night && (
        <g fill="none" strokeLinecap="round">
          <path d="M-26 49Q65-9 157 32T335 15Q411-9 505 26" stroke="#7fefe0" strokeWidth="12" opacity=".08" />
          <path d="M-15 40Q75-7 158 29T335 12Q405-8 505 20" stroke="#bcfff0" strokeWidth="2" opacity=".24" />
          <path d="M-10 57Q69 7 146 39T329 20" stroke="#a1c9ed" strokeWidth="4" opacity=".15" />
        </g>
      )}
      <Cloud p={p} x={-9} y={46} scale={.86} thin={p.winter} />
      <Cloud p={p} x={303} y={53} scale={1.12} thin={p.winter} />
      {!p.winter && <Cloud p={p} x={90} y={76} scale={.47} />}
      <path d="M0 124 24 113 48 116 84 93 107 99 125 87 153 93 178 80 195 84 214 78 242 87 266 80 293 99 307 94 345 113 379 97 418 102 456 80 480 88V153H0Z" fill={p.far} />
      <Water p={p} y={145} />
      <g id={`${p.id}-tarumae`}>
        <path d="M0 143 37 125 72 127 107 113 133 109 151 100 173 86 190 85 197 80 220 81 233 89 250 94 262 104 289 111 304 121 346 124 386 110 410 117 451 110 480 121V146H0Z" fill={p.ridge} />
        <path d="M98 124 155 100 177 88 194 87 179 101 168 102 149 117 163 114 180 103 199 89 196 101 184 109 222 89 247 104 275 113 247 111 227 103 217 108 229 117 204 109 186 118 150 126Z" fill={p.winter ? p.frost : p.far} />
        <path d="M146 103 174 86 190 85 197 80 220 81 234 90 249 94 260 103 238 97 225 91 211 92 205 89 196 95 181 94 169 100 167 96 154 104Z" fill={p.winter ? p.snow : p.cloudShade} opacity={p.winter ? .96 : .53} />
        <path d="M0 139Q52 119 93 129T177 131L207 125 251 132 289 126 323 132 369 116 411 124 443 119 480 129V146H0Z" fill={p.forest} />
        <path d="M0 141Q79 138 154 141T279 139Q373 144 480 137V146H0Z" fill={p.pine} />
      </g>
      <use href={`#${p.id}-tarumae`} transform="translate(0 146) scale(1 -.61) translate(0 -146)" opacity=".43" />
      <Ripples p={p} y={147} depth={103} />
      <path d="M0 149H337M122 154h81m-35 9h70m52 1h42" stroke={p.glint} strokeWidth=".7" opacity=".65" />
      <Wheel p={p} x={78} y={79} radius={42} />
      <Skyline p={p} x={-3} y={145} count={12} step={12} seed={87} />
      <g>
        <path d="M27 119h98v26H27Z" fill={p.ink} />
        <path d="M23 118h107v4H23Z" fill={p.winter ? p.snow : p.tile} />
        <path d={windows(32, 126, 10, 6, 5, 3)} fill={p.pane} />
        <path d="M30 136h91M30 139h91" stroke={p.red} strokeWidth="1.5" />
        {p.night && <path d={windows(30, 149, 9, 3, 6, 8)} fill={p.gold} opacity=".46" />}
      </g>
      <path d="M0 146Q36 143 79 147T157 146L121 153 81 154 48 157 0 156Z" fill={p.winter ? p.snow : p.pine} />
      <Gulls p={p} x={167} y={54} scale={.71} />
      <path d="M236 213Q296 178 365 176 429 161 480 143V280H0V268Q151 254 236 213Z" fill={p.winter ? p.frost : p.forest} />
      <path d="M0 273Q116 249 183 231 249 208 302 198 375 179 480 173V280H0Z" fill={p.ground} />
      <path d="M113 273Q235 234 324 222 395 214 480 193V216Q397 220 319 235 241 245 190 280H113Z" fill={p.winter ? p.snow : p.grass} opacity=".9" />
      <path d="M316 219 410 207 462 213 371 228 289 223Z" fill={p.winter ? p.ridge : p.pine} opacity=".35" />
      <g>
        <path d="M284 207 405 201 426 207 423 216 286 220 278 215Z" fill={p.tile} />
        <path d="M278 208 408 203 426 207 294 213Z" fill={p.snow} />
        <path d="M294 213 426 207 423 216 295 221Z" fill={p.frost} />
        <path d="M351 59 419 201 410 207 348 81Z" fill={p.tile} />
        <path d="M351 59 410 207 286 211Z" fill={p.url('snow')} />
        <path d="M351 59 352 191 286 211Z" fill={p.snow} />
        <path d="M351 93 393 193 307 196Z" fill={p.frost} opacity=".7" />
        <path d="M351 94 351 190 307 196Z" fill={p.white} />
        <path d="M351 118 357 137 377 137 361 149 367 168 351 156 334 168 341 149 325 137 345 137Z" fill={p.deep} />
        <path d="M351 118 351 156 334 168 341 149 325 137 345 137Z" fill={p.ridge} />
        <path d="M319 180 383 178 388 194 313 196Z" fill={p.ink} />
        <text x="350" y="190" textAnchor="middle" fill={p.gold} fontSize="6" fontFamily="serif" letterSpacing=".6">日本最北端の地</text>
        <path d="M351 59 286 211M351 59 410 207" fill="none" stroke={p.white} strokeWidth="1.7" />
        <path d="M295 221 423 216" stroke={p.ink} strokeWidth="1" opacity=".5" />
      </g>
      {p.winter ? (
        <g fill={p.ridge} opacity=".5">
          {times(7, i => (
            <g key={i} transform={`translate(${176 + i * 15} ${272 - i * 6}) rotate(54) scale(${1 - i * .055})`}>
              <ellipse rx="2.3" ry="5.4" />
              <ellipse cx="7" cy="-7" rx="2" ry="4" />
            </g>
          ))}
          <path d="M0 260Q50 245 95 251T166 247L125 266 56 277 0 276Z" fill={p.snow} />
        </g>
      ) : (
        <g>
          <path d={marks(74, i => {
            const x = scatter(i, 103, 480);
            const y = 282 - Math.floor(x * .12) + scatter(i, 105, 21);
            return `M${x} ${y}q-3-10 ${scatter(i, 108, 12) - 5}-${8 + scatter(i, 111, 13)}`;
          })} fill="none" stroke={p.pine} strokeWidth="1.2" opacity=".7" />
          <path d="M8 280Q4 231 40 219 40 257 18 280M40 280Q65 236 94 244 68 270 49 280M58 280Q32 250 41 223 62 241 64 280" fill={p.pine} />
          <path d="M42 282Q32 226 56 216T89 239" stroke={p.leaf} strokeWidth="2" fill="none" />
          {times(7, i => {
            const x = 54 + i * 5.8;
            const y = 217 + (i - 1) * (i - 1) * .74;
            return (
              <g key={i} transform={`translate(${x} ${y}) rotate(${i * 5 - 17})`}>
                <path d="M0 0v5" stroke={p.leaf} strokeWidth="1.1" />
                <path d="M0 4Q-5 4-5 11L-7 13Q-4 16-2 13 0 16 2 13 5 16 7 13L5 11Q5 4 0 4Z" fill={p.white} />
                <path d="M-4 10Q-1 12 4 10" fill="none" stroke={p.frost} strokeWidth="1" />
              </g>
            );
          })}
          <path d={marks(28, i => `M${105 + scatter(i, 33, 375)} ${241 + scatter(i, 38, 39)}h2`)} stroke={p.gold} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
    </>
  );
}

function Tohoku({ p }: Painted) {
  return (
    <>
      <Cloud p={p} x={90} y={47} scale={.94} thin />
      <Cloud p={p} x={265} y={36} scale={.82} thin={p.winter} />
      <path d="M0 101 50 85 84 91 113 79 139 92 170 83 209 97 252 87 279 103 316 98 356 77 407 87 438 73 480 79V144H0Z" fill={p.far} />
      <path d="M0 114 48 106 91 115 131 109 183 116 243 111 281 116 323 103 363 98 433 97 480 83V136H0Z" fill={p.ridge} />
      <Water p={p} y={126} />
      <Ripples p={p} y={128} depth={91} />
      <path d="M276 139 303 119 330 114 351 95 389 99 434 89 480 88V149L456 154 390 148 349 147Z" fill={p.forest} />
      <Pines p={p} x={311} y={123} width={174} count={17} height={30} rise={-13} />
      <g transform="translate(390 0)">
        <path d="M-55 139-45 109H44L61 140Z" fill={p.tile} />
        <path d="M-53 136H56M-48 127H52M-47 118H47M-34 110l-4 8m14 0-4 9m15 0-3 9M0 110v8m12 0 2 9m12 0 3 9m6-26 4 8" stroke={p.ink} strokeWidth="1" opacity=".55" />
        {times(3, i => (
          <g key={i} transform={`translate(0 ${112 - i * 22}) scale(${1 - i * .16} 1)`}>
            <path d="M-32 0v-23h64V0Z" fill={p.wall} />
            <path d="M18-23H32V0H18Z" fill={p.frost} />
            <path d={windows(-25, -16, 5, 6, 9, 5)} fill={p.pane} />
            <path d="M-32-3H32M-30-20H29M-19-17v11M3-17v11M25-17v11" stroke={p.darkWood} strokeWidth="1.5" />
            <path d="M-46-23Q-28-22-14-32L0-36 15-32Q29-22 46-23L40-19H-40Z" fill={p.roof} />
            <path d="M-46-24Q-25-22-14-33L0-37 15-33Q27-23 46-24" stroke={p.winter ? p.snow : p.tile} strokeWidth={p.winter ? 3 : 1.5} fill="none" />
            <path d="M-17-21 0-34 17-21Z" fill={p.wall} stroke={p.ink} strokeWidth="1.5" />
            <path d="M-7-23 0-30 7-23Z" fill={p.pane} />
          </g>
        ))}
        <path d="M-12 31q-6 1-7-5 7 4 8 0M12 31q6 1 7-5-7 4-8 0" fill="none" stroke={p.gold} strokeWidth="2" />
      </g>
      <Pines p={p} x={299} y={146} width={68} count={8} height={27} />
      <path d="M285 149Q367 142 480 151L480 157Q391 151 285 153Z" fill={p.winter ? p.snow : p.leaf} />
      <Gulls p={p} x={262} y={82} scale={.73} />
      <g>
        <path d="M0 185Q103 175 210 179L310 169 269 188 154 195 71 193 0 201Z" fill={p.glint} opacity=".55" />
        <path d="M0 191 83 185 170 188 287 179M0 199 80 192 189 195M45 203h119" stroke={p.white} strokeWidth="1.4" fill="none" opacity=".75" />
        <path d="M47 151H262L307 138Q303 168 275 182H79Q56 179 47 151Z" fill={p.ink} />
        <path d="M53 158 288 155 303 146 297 160 277 170H64Z" fill={p.night ? '#265574' : '#247494'} />
        <path d="M71 175H283L275 182H79Z" fill={p.red} />
        <path d="M54 152V130H75V115H119V101H217V110H247L264 132H297L307 138 281 151Z" fill={p.white} />
        <path d="M54 146H274L299 140 285 148 272 154H54Z" fill={p.ridge} />
        <path d="M77 132H264M120 114H245M107 125H253" fill="none" stroke={p.tile} strokeWidth="1.1" />
        <path d={windows(83, 118, 15, 7, 6, 4)} fill={p.pane} />
        <path d={windows(65, 135, 18, 7, 7, 4)} fill={p.pane} />
        <path d={windows(127, 104, 8, 7, 5, 4)} fill={p.pane} />
        <path d="M219 112h25l8 10h-33Z" fill={p.ink} />
        <path d="M223 113v8m8-8v8m8-8v8" stroke={p.white} strokeWidth="1" />
        <path d="M130 101 126 81H146L155 101Z" fill={p.red} />
        <path d="M124 81h24l1 5h-24Z" fill={p.ink} />
        <path d="M132 93h17" stroke={p.white} strokeWidth="3" />
        <path d="M193 101V69M187 78H203M180 88H207M193 71 164 101M193 71 218 101" stroke={p.ink} strokeWidth="1.2" fill="none" />
        <path d="M193 69 207 73 193 77Z" fill={p.red} />
        <path d="M63 129v-9m5 8v-8m-12 0h19M264 132v-8h29v8m-22-8v8m8-8v8m8-8v8" fill="none" stroke={p.tile} strokeWidth=".9" />
        <path d="M87 159h65m-56 5h45" stroke={p.white} strokeWidth="1.7" opacity=".7" />
        <circle cx="270" cy="143" r="3.4" fill="none" stroke={p.red} strokeWidth="1.5" />
        <path d="M270 139v8m-4-4h8" stroke={p.red} strokeWidth="1.1" />
        <Glow p={p} x={194} y={69} r={6} />
        <Glow p={p} x={297} y={136} r={6} />
        <path d="M129 76Q109 80 94 73 77 69 60 73 82 61 101 66 124 58 129 76Z" fill={p.cloud} opacity=".44" />
        <path d="M271 184Q290 170 301 175L315 169 307 179 324 179 300 185Z" fill={p.glint} opacity=".87" />
      </g>
      <path d="M0 234Q113 218 221 213 314 208 480 181V280H0Z" fill={p.ground} />
      <path d="M0 244 480 204V280H0Z" fill={p.winter ? p.frost : p.pine} />
      <g transform="translate(84 213) rotate(-4)">
        <path d="M-100 45H415V57H-100Z" fill={p.ink} />
        <path d={marks(31, i => `M${i * 17 - 98} 47l11 8`)} stroke={p.wood} strokeWidth="3" />
        <path d="M-100 46H415M-100 53H415" stroke={p.tile} strokeWidth="2.2" fill="none" />
        {times(3, i => (
          <g key={i} transform={`translate(${i * 132} 0)`}>
            <path d="M1 8Q1 1 10 1H118Q127 1 128 8V40H1Z" fill={i === 0 ? p.darkWood : p.ink} />
            <path d="M-1 8Q0 0 10 0H119Q129 1 130 8Z" fill={p.roof} />
            <path d="M3 9H126V29H3Z" fill={p.winter ? '#986142' : '#81483e'} />
            <path d={windows(10, 12, 8, 10, 13, 4)} fill={p.night || p.winter ? p.gold : p.glass} />
            <path d="M1 30H127M1 34H127" stroke={p.gold} strokeWidth="1.3" />
            <path d="M7 9V38H22V9M108 9V38H123V9" fill="none" stroke={p.darkWood} strokeWidth="1.2" />
            <path d="M19 40h30m39 0h23" stroke={p.ink} strokeWidth="5" />
            {[26, 43, 88, 107].map(cx => <circle key={cx} cx={cx} cy="42" r="4" fill={p.ink} />)}
            {p.winter && <path d="M3 3Q29 0 56 2T125 3" fill="none" stroke={p.snow} strokeWidth="2.1" />}
          </g>
        ))}
        <path d="M75 1v-11h7V1m-9-11h11v-3H73Z" fill={p.ink} />
        <path d="M78-14Q65-20 74-26T68-36Q90-35 85-25T96-14Q82-19 78-14Z" fill={p.cloud} opacity=".67" />
        <Glow p={p} x={3} y={32} r={10} />
      </g>
      <path d="M0 260 154 262 232 250 312 255 410 246 480 245V280H0Z" fill={p.winter ? p.snow : p.forest} />
      <g>
        <path d="M-9-6Q19 20 60 22T152 9M42 19Q50 37 42 51M75 20Q103 32 111 47M107 16Q138 15 152 28" fill="none" stroke={p.darkWood} strokeLinecap="round" strokeWidth="5" />
        <path d="M-8 0Q46 30 107 18" stroke={p.winter ? p.snow : p.leaf} strokeWidth="2.3" fill="none" />
        <path d="M40 42Q15 43 13 24 32 25 40 42M50 39Q52 18 72 26 68 42 50 39M104 39Q91 13 77 26 84 42 104 39M112 41Q139 23 144 39 130 49 112 41" fill={p.winter ? p.forest : p.leaf} />
        {[[42, 58, 1], [112, 54, .8], [155, 33, .53]].map(([x, y, size], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${size})`}>
            <path d="M0-11Q-17-21-21-6-25 8-13 20-5 25 0 20 8 26 16 17 27 2 19-10 12-19 0-11Z" fill={p.night ? '#943d4b' : '#c5433c'} />
            <path d="M-17-8Q-10-15-6-6L-10 1Q-16 5-17-8Z" fill="#ffa785" opacity=".7" />
            <path d="M0-11Q-5-16 0-22" stroke={p.darkWood} strokeWidth="2.8" fill="none" />
            {p.winter && <path d="M-20-6Q-17-20-3-14 6-17 13-13L19-8Q10-10 4-8-4-13-10-8Z" fill={p.snow} />}
          </g>
        ))}
      </g>
    </>
  );
}

function Kanto({ p }: Painted) {
  return (
    <>
      <Cloud p={p} x={-22} y={81} scale={1.26} />
      <Cloud p={p} x={317} y={63} scale={1.16} thin={p.winter} />
      <Cloud p={p} x={117} y={31} scale={.63} thin />
      <path d="M0 114 32 101 77 112 120 103 165 118 202 108 268 104 289 113 327 102 384 107 437 94 480 101V148H0Z" fill={p.far} />
      <g>
        <path d="M52 137Q114 115 156 84L192 48 212 48 239 79Q265 108 336 135Z" fill={p.ridge} />
        <path d="M52 137Q116 113 155 83L192 48 203 48 182 85 188 81 169 103 162 103 132 124Z" fill={p.far} />
        <path d="M154 86 192 48 212 48 239 79 256 97 231 84 220 87 211 70 203 79 196 67 180 91 180 79 166 92Z" fill={p.snow} />
        <path d="M193 49 204 50 179 78 184 65M215 55 223 78 238 82 225 69M201 54 192 72 205 65Z" fill={p.frost} />
        <path d="M119 116 164 91 146 110M233 87 228 102 270 118 254 103Z" fill={p.forest} opacity=".45" />
        <path d="M0 134Q77 110 125 124T227 123Q278 111 321 129L409 119 480 127V150H0Z" fill={p.forest} />
      </g>
      <Water p={p} y={138} />
      <Ripples p={p} y={140} depth={70} x={250} />
      <g transform="translate(311 0)">
        <path d="M-24 139Q-8 104-6 70L0 24 6 70Q8 104 24 139H15L0 106-15 139Z" fill="none" stroke={p.red} strokeWidth="3" />
        <path d="M-18 133 11 113-8 93 6 77-4 57 0 24 4 57-6 77 8 93-11 113 18 133M-15 125H15M-11 110H11M-7 94H7M-5 76H5" fill="none" stroke={p.red} strokeWidth="1.25" />
        <path d="M0 23V9M-5 61H5M-7 81H7M-11 99H11" stroke={p.white} strokeWidth="3" />
        <path d="M0 9v8m0 6v9" stroke={p.red} strokeWidth="2" />
        <path d="M-13 85H13L10 92H-10ZM-6 54H6V59H-6Z" fill={p.red} stroke={p.ink} strokeWidth=".65" />
        <path d="M-10 87H10M-4 56H4" stroke={p.night ? p.gold : p.white} strokeWidth="2" />
        <Glow p={p} x={0} y={8} r={6} color="#ff5f59" />
      </g>
      <Wheel p={p} x={406} y={100} radius={34} harbor />
      <g>
        <path d="M337 140V82H345V76H352V82H361V140Z" fill={p.tile} />
        <path d="M341 88h16m-16 5h16m-16 5h16m-16 5h16m-16 5h16m-16 5h16m-16 5h16" fill="none" stroke={p.pane} strokeWidth="2" />
        <path d="M364 138Q362 113 382 105L382 138Z" fill={p.white} />
        <path d="M368 135Q371 117 380 112V135Z" fill={p.glass} />
      </g>
      <Skyline p={p} x={281} y={143} count={20} step={10} seed={23} />
      <path d="M274 144H480" stroke={p.ink} strokeWidth="3" />
      {p.night && (
        <path d={marks(25, i => `M${290 + i * 8} 147v${4 + scatter(i, 116, 19)}`)} stroke={p.gold} strokeWidth="1.2" opacity=".52" />
      )}
      <path d="M197 176Q238 165 284 180T387 177Q436 174 489 181M211 187Q255 182 303 191T398 187" fill="none" stroke={p.glint} strokeWidth="2.2" opacity=".76" />
      <path d="M0 206 480 185V280H0Z" fill={p.night ? '#29374c' : '#8e9e9e'} />
      <path d="M0 236 480 210M0 246 480 219" stroke={p.ink} strokeWidth="4.4" />
      <path d="M0 234 480 208M0 244 480 217" stroke={p.white} strokeWidth="1.2" />
      <path d="M226 235 276 280H348L274 232Z" fill={p.night ? '#414860' : '#b0b4a9'} />
      <path d="M221 241 258 280M297 232 372 280" stroke={p.gold} strokeWidth="3" opacity=".8" />
      <path d="M253 239 280 237 288 243 260 245ZM267 250 297 248 308 255 275 257ZM282 264 318 260 331 269 290 273Z" fill={p.white} opacity=".78" />
      <path d="M193 194 478 182M193 201 480 189" fill="none" stroke={p.white} strokeWidth="2" />
      <path d={marks(12, i => `M${210 + i * 25} ${191 - i}v17`)} stroke={p.tile} strokeWidth="2.6" />
      <g fill="none" stroke={p.ink} strokeLinecap="round">
        <path d="M33-4V184M27 2V178M19 21H61M23 28H48M16 84H58" strokeWidth="3.1" />
        <path d="M-10 9Q98 48 220 43T490 11M-10 22Q134 71 257 56T490 28M-5 52Q170 88 330 62T495 44M39 21 478 101M0 91 465 60" strokeWidth="1.05" />
        <path d="M19 21 34 39 55 21M18 84 33 99 50 84M62 26v17m95 0v13m92-16V57m112-33v18" strokeWidth="1.1" />
      </g>
      <g>
        <path d="M-5 126 116 114 150 120 151 219-5 239Z" fill={p.night ? '#164540' : '#23755a'} />
        <path d="M-5 132 116 120V174L-5 186Z" fill={p.wall} />
        <path d="M-5 125Q-2 116 8 115L113 105 160 111 188 119 115 120Z" fill={p.roof} />
        <path d="M74 110 58 94 97 78 118 92 91 108M58 94H118M79 79H108" fill="none" stroke={p.ink} strokeWidth="2" />
        <path d="M0 190 125 178M0 222 131 209" stroke={p.gold} strokeWidth="2.3" />
        {times(5, i => (
          <g key={i} transform={`translate(${i * 24 - 3} ${137 - i * 2.4})`}>
            <rect width="19" height="31" rx="2" fill={p.ink} />
            <rect x="2" y="2" width="15" height="27" rx="1" fill={p.night ? '#ffdc91' : '#82bdc8'} />
            <path d="M2 12H17M10 2V29" stroke={p.tile} strokeWidth="1" />
            <path d="M4 24 14 5" stroke={p.white} strokeWidth="1.7" opacity=".45" />
          </g>
        ))}
        <path d="M115 121Q118 112 130 111L192 114Q205 114 208 128L210 208 199 220H126L114 210Z" fill={p.night ? '#1b5149' : '#177457'} stroke={p.ink} strokeWidth="1.8" />
        <path d="M117 124Q120 116 131 116H190Q201 116 204 128L206 177H117Z" fill={p.wall} />
        <rect x="142" y="117" width="40" height="10" rx="2" fill={p.ink} />
        <text x="162" y="124.5" fill={p.gold} fontSize="6.2" fontFamily="serif" textAnchor="middle" letterSpacing="1.5">鎌倉</text>
        {[122, 151, 180].map((x, i) => (
          <g key={x}>
            <rect x={x} y="132" width={i === 1 ? 24 : 20} height="37" rx="3" fill={p.ink} />
            <rect x={x + 2} y="134" width={i === 1 ? 20 : 16} height="32" rx="2" fill={p.night ? '#a6a487' : '#639bad'} />
            <path d={`M${x + 3} 157l13-18m-13 10 10-13`} stroke={p.white} strokeWidth="1.6" opacity=".42" />
          </g>
        ))}
        <path d="M118 179H207M119 201H208" stroke={p.gold} strokeWidth="2" />
        <path d="M149 129V201H177V129" stroke={p.ink} strokeWidth="1.5" fill="none" />
        <path d="M128 214h65v9h-65Z" fill={p.ink} />
        <circle cx="131" cy="190" r="6" fill={p.ink} />
        <circle cx="193" cy="190" r="6" fill={p.ink} />
        <Glow p={p} x={131} y={190} r={17} />
        <Glow p={p} x={193} y={190} r={17} />
        <text x="162" y="196" textAnchor="middle" fill={p.white} fontSize="7.5" fontFamily="monospace">305</text>
        <path d="M141 224H91M78 230H24" stroke={p.ink} strokeWidth="8" strokeLinecap="round" />
      </g>
      <g>
        <path d="M369 88V269" stroke={p.ink} strokeWidth="9.2" />
        <path d="M369 88V269" stroke="#f2be42" strokeWidth="7.5" strokeDasharray="11 11" />
        <path d="M348 89 390 127M390 89 348 127" stroke={p.ink} strokeWidth="10" />
        <path d="M348 89 390 127M390 89 348 127" stroke="#ffcd48" strokeWidth="7" strokeDasharray="11 8" />
        <rect x="341" y="131" width="56" height="23" rx="4" fill={p.ink} />
        <circle cx="354" cy="142.5" r="9" fill="#631f32" stroke="#293748" strokeWidth="2" />
        <circle cx="384" cy="142.5" r="9" fill="#262739" stroke="#293748" strokeWidth="2" />
        <circle cx="354" cy="142.5" r="6.6" fill="#fa4542" />
        <circle cx="352" cy="140" r="2.5" fill="#ffad83" />
        {p.night && <circle cx="354" cy="142.5" r="23" fill={p.url('lamp')} opacity=".42" />}
        <path d="M343 132q11-10 22 0m8 0q11-10 22 0" fill={p.roof} stroke={p.ink} strokeWidth="2" />
        <rect x="350" y="162" width="38" height="14" rx="1" fill={p.gold} stroke={p.ink} strokeWidth="1" />
        <text x="369" y="172" textAnchor="middle" fill={p.ink} fontSize="7" fontWeight="700" fontFamily="sans-serif">踏切注意</text>
        <path d="M365 265 373 248 392 250 396 272H354Z" fill={p.ink} />
        <path d="M371 225 173 263" stroke={p.ink} strokeWidth="8" strokeLinecap="round" />
        <path d="M371 225 173 263" stroke="#ffcb45" strokeWidth="6" strokeDasharray="16 12" />
        <rect x="358" y="215" width="25" height="27" rx="4" fill="#dfa338" stroke={p.ink} strokeWidth="2" />
        <circle cx="370" cy="227" r="5" fill={p.ink} />
      </g>
      <path d="M0 251Q42 240 80 255L129 280H0ZM404 280Q423 233 447 247L466 222 480 226V280Z" fill={p.pine} />
      <path d="M0 248Q29 238 55 253L71 257 24 257ZM415 267Q453 230 480 229V253L457 247Z" fill={p.winter ? p.snow : p.leaf} />
      {!p.winter && (
        <g fill="#e4a6cc">
          {times(16, i => <circle key={i} cx={424 + scatter(i, 211, 56)} cy={248 + scatter(i, 213, 32)} r={2 + i % 3} />)}
        </g>
      )}
    </>
  );
}

function GasshoHouse({ p, x, y, scale = 1 }: Painted & { x: number; y: number; scale?: number }) {
  const thatch = p.night ? '#5e4a43' : '#916b43';
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M4 99 59 3 117 99V148H4Z" fill={p.wood} />
      <path d="M117 99 165 90V139L117 148Z" fill={p.darkWood} />
      <path d="M59 3 107 0 169 91 116 101Z" fill={thatch} />
      <path
        d={marks(12, i => `M${62 + i * 3.8} 4l59 92`)}
        stroke={p.darkWood}
        strokeWidth="1.1"
        opacity=".57"
      />
      <path d="M64 15 112 12M79 39 128 36M94 63 143 58M108 86 158 81" fill="none" stroke={p.darkWood} strokeWidth="2.6" opacity=".72" />
      <path d="M-6 100 58-2 67-1 125 100 114 106 58 15 5 106Z" fill={thatch} />
      <path d="M8 99 59 14 111 99Z" fill={p.darkWood} />
      <path d="M18 96 59 27 101 96Z" fill={p.wood} />
      <path d="M19 94H100M32 74H87M44 53H74M59 24V97M26 84 47 96M92 84 72 96" stroke={p.darkWood} strokeWidth="3.2" fill="none" />
      <path d={windows(42, 59, 3, 9, 12, 3)} fill={p.pane} />
      <path d={windows(30, 79, 5, 9, 12, 3)} fill={p.pane} />
      <path d="M14 104h93v44H14Z" fill={p.darkWood} />
      <path d={windows(19, 110, 6, 10, 25, 4)} fill={p.night ? '#f5b463' : p.glass} />
      <path d={marks(10, i => `M${17 + i * 9} 106v36`)} stroke={p.darkWood} strokeWidth="1.5" />
      <path d="M15 120h90m-90 9h90M119 108l41-8m-40 28 40-7" stroke={p.wood} strokeWidth="2" />
      <path d="M121 108 158 101V124L121 132Z" fill={p.pane} opacity=".65" />
      <path d="M126 108v21m9-23v22m9-24v22m9-24v22" stroke={p.darkWood} strokeWidth="2.1" />
      <path d="M0 144H119L165 136V144L118 153H0Z" fill={p.ink} />
      <path d="M-6 99 58-2 107-4 171 91 164 94 106 4 63 6 1 105Z" fill={p.winter ? p.snow : p.grass} />
      {p.winter && (
        <>
          <path d="M60 1 108-4Q118 3 125 19L155 63 171 90 153 92 143 89 138 94 125 92 118 101 100 72 82 42Z" fill={p.url('snow')} />
          <path d="M-4 103 58 0 118 102" stroke={p.snow} strokeWidth="7" fill="none" strokeLinejoin="round" />
          <path d="M118 99v11m8-14v9m17-13v6m10-7v10" stroke={p.white} strokeWidth="1.5" />
        </>
      )}
      {p.night && (
        <>
          <circle cx="60" cy="81" r="27" fill={p.url('lamp')} opacity=".29" />
          <circle cx="56" cy="120" r="35" fill={p.url('lamp')} opacity=".28" />
        </>
      )}
    </g>
  );
}

function Chubu({ p }: Painted) {
  return (
    <>
      <Cloud p={p} x={126} y={39} scale={.67} thin />
      <Cloud p={p} x={289} y={65} scale={.88} thin={p.winter} />
      <path d="M0 68 46 38 76 44 114 25 149 62 171 51 197 77 223 56 239 67 270 44 288 58 314 43 341 63 381 34 420 60 454 27 480 31V159H0Z" fill={p.far} />
      <path d="M65 52 114 25 150 63 121 47 115 52 100 40 88 52ZM194 81 223 56 239 67 270 44 288 58 314 43 342 65 313 54 306 62 290 58 281 65 270 52 255 73 235 75 222 65Z" fill={p.winter ? p.snow : p.cloudShade} opacity={p.winter ? .96 : .55} />
      <path d="M0 30 31 46 58 49 100 74 139 78 158 92 193 100 220 120 243 130 272 113 300 87 336 78 374 55 410 66 458 42 480 46V168H0Z" fill={p.ridge} />
      <path d="M0 67 64 82 128 94 155 114 206 126 249 155 281 124 320 107 375 90 439 72 480 84V174H0Z" fill={p.forest} />
      <path d="M188 89 207 100 224 124 243 140 262 132 282 113 314 103 287 130 257 150 236 155Z" fill={p.horizon} opacity=".3" />
      <Pines p={p} x={-10} y={132} width={229} count={24} height={56} rise={12} />
      <Pines p={p} x={310} y={128} width={175} count={23} height={49} rise={-24} />
      <path d="M0 152Q100 133 199 148L245 162 284 149Q355 139 480 128V280H0Z" fill={p.ground} />
      <path d="M258 154Q297 172 298 188T238 221Q209 237 205 280H352Q382 249 330 218T306 177L277 154Z" fill={p.url('water')} />
      <path d="M264 160Q298 175 296 185T253 212Q206 229 216 277M294 159Q319 173 313 190T309 211Q365 239 341 275" fill="none" stroke={p.winter ? p.snow : p.glint} strokeWidth="3" opacity=".75" />
      <path d="M252 222h45m-66 15h43m-38 8h79m-60 12h52m-39-63h33m-52 19h41m-8-34h19" stroke={p.glint} strokeWidth="1.4" opacity=".78" />
      <g>
        <path d="M187 142 442 123 449 132 182 152Z" fill={p.ink} />
        <path d="M204 151v20h9v-21m63-5v22h9v-23m67-5v24h9v-25m62-5v19h9v-20" fill={p.tile} />
        <path d="M189 151 212 161 238 147 258 157 283 143 305 154 332 140 353 151 380 136 403 143 426 132" stroke={p.ink} strokeWidth="2" fill="none" />
        <g transform="translate(221 110) rotate(-4)">
          <path d="M4 0H114Q121 1 122 7V28H1V7Q1 2 4 0Z" fill={p.wall} stroke={p.ink} strokeWidth="1.2" />
          <path d="M0 3Q3-3 10-3H112Q119-3 123 3Z" fill={p.roof} />
          <path d="M2 19H121V25H2Z" fill={p.red} />
          <path d="M2 24H121V27H2Z" fill={p.deep} />
          <path d={windows(9, 6, 7, 10, 10, 5)} fill={p.pane} />
          <path d="M104 5H117V17H104ZM3 5H8V17H3Z" fill={p.ink} />
          <path d="M19 5V26M94 5V26M27 5V25M101 5V25" stroke={p.tile} strokeWidth="1" />
          <path d="M14 29h26m44 0h25" stroke={p.ink} strokeWidth="4" />
          {[17, 33, 87, 104].map(v => <circle key={v} cx={v} cy="30" r="3.3" fill={p.ink} />)}
          <rect x="41" y="-6" width="28" height="4" rx="1" fill={p.tile} />
          <Glow p={p} x={119} y={21} r={9} />
        </g>
      </g>
      <Pines p={p} x={-8} y={188} width={90} count={8} height={75} />
      <GasshoHouse p={p} x={103} y={95} scale={.64} />
      <GasshoHouse p={p} x={350} y={104} scale={.67} />
      <GasshoHouse p={p} x={9} y={62} scale={1.08} />
      <path d="M0 225Q68 213 113 225T206 213L237 225 223 247 192 274 0 280Z" fill={p.winter ? p.snow : p.grass} />
      <Pines p={p} x={428} y={221} width={54} count={6} height={92} rise={-23} />
      <g transform="translate(-14 253) rotate(-7)">
        <path d="M0 2H504V20H0Z" fill={p.darkWood} />
        <path d="M0 0H504L484 10H-13Z" fill={p.wood} />
        <path d={marks(27, i => `M${i * 19} 1l-9 9`)} stroke={p.darkWood} strokeWidth="1.8" />
        <path d="M0 18H503M0 10H503" stroke={p.ink} strokeWidth="3.2" />
        <path d="M0-15H510M0-5H510" stroke={p.redDark} strokeWidth="4.4" />
        <path d="M0-17H510" stroke={p.winter ? p.snow : p.red} strokeWidth="2.5" />
        {times(18, i => (
          <g key={i} transform={`translate(${i * 30} 0)`}>
            <path d="M-2-17H2V4H-2Z" fill={p.red} />
            {i % 3 === 0 && (
              <>
                <rect x="-4" y="-25" width="8" height="34" rx="1" fill={p.red} />
                <path d="M-6-24 0-30 6-24V-21H-6Z" fill={p.roof} />
                <path d="M-4-21H4M-4 5H4" stroke={p.gold} strokeWidth="1.6" />
              </>
            )}
          </g>
        ))}
        <path d="M0 6H510M0-1H510" stroke={p.red} strokeWidth="2.1" />
      </g>
      <path d="M0 278Q73 255 125 280ZM382 280Q409 253 440 257L480 241V280Z" fill={p.pine} />
      <path d="M396 278Q421 257 447 261L466 248 480 250V263L450 269Z" fill={p.winter ? p.snow : p.leaf} />
      {!p.winter && (
        <g fill={p.leaf}>
          <path d="M0 0H91Q76 26 52 18 39 35 21 24 15 42 0 44ZM416 0H480V53Q458 50 461 37 437 42 441 21 420 23 416 0Z" />
          <path d="M0 4Q42 11 60 24M480 5Q451 18 426 40" fill="none" stroke={p.pine} strokeWidth="3.3" />
          <path d={marks(19, i => `M${scatter(i, 333, 465)} ${scatter(i, 335, 48)}l6-4-1 6-5 3Z`)} opacity=".85" />
        </g>
      )}
    </>
  );
}

function PhoenixHall({ p }: Painted) {
  return (
    <g>
      <path d="M22 143H288V150H22Z" fill={p.darkWood} />
      <path d="M25 146H285" stroke={p.gold} strokeWidth="1.2" />
      {[-1, 1].map(direction => (
        <g key={direction} transform={`translate(154 0) scale(${direction} 1)`}>
          <path d="M39 112H125V143H39Z" fill={p.wall} />
          <path d={windows(43, 119, 8, 6.5, 19, 3.5)} fill={p.pane} />
          <path d={marks(9, i => `M${42 + i * 10} 110v34`)} stroke={p.redDark} strokeWidth="2.7" />
          <path d="M27 112Q49 111 63 103H109Q121 110 139 106L133 115H34Z" fill={p.roof} />
          <path d="M27 111Q48 110 63 102H109Q122 109 139 105" fill="none" stroke={p.winter ? p.snow : p.tile} strokeWidth="2" />
          <path d="M95 105V90H124V106Z" fill={p.redDark} />
          <path d="M100 93H119V103H100Z" fill={p.pane} />
          <path d="M109 93v11" stroke={p.darkWood} strokeWidth="1.6" />
          <path d="M84 91Q102 89 109 79 116 89 135 90L129 94H90Z" fill={p.roof} />
          <path d="M84 91Q103 88 109 79 117 89 135 90" fill="none" stroke={p.winter ? p.white : p.tile} strokeWidth="1.7" />
          <path d="M109 79V72" stroke={p.gold} strokeWidth="1.6" />
          <path d="M43 138H127M43 127H127" stroke={p.red} strokeWidth="1.5" />
        </g>
      ))}
      <path d="M115 99H193V144H115Z" fill={p.redDark} />
      <path d={windows(121, 105, 5, 10, 32, 4)} fill={p.pane} />
      <path d={marks(6, i => `M${118 + i * 14} 96v48`)} stroke={p.red} strokeWidth="3.3" />
      <path d="M119 117H190M119 129H190" stroke={p.darkWood} strokeWidth="1.5" />
      <path d="M96 97Q121 98 133 81L154 75 175 81Q187 98 212 97L204 104H104Z" fill={p.roof} />
      <path d="M96 96Q120 97 133 80L154 74 175 80Q188 97 212 96" fill="none" stroke={p.winter ? p.snow : p.tile} strokeWidth="2.5" />
      <path d="M129 83V65H179V83Z" fill={p.redDark} />
      <path d={windows(134, 68, 4, 7.5, 11, 3.5)} fill={p.pane} />
      <path d="M111 66Q125 68 139 54H169Q184 68 197 66L191 71H117Z" fill={p.roof} />
      <path d="M111 65Q126 67 139 53H169Q184 67 197 65" stroke={p.winter ? p.white : p.tile} strokeWidth="2" fill="none" />
      <path d="M132 53H176" stroke={p.darkWood} strokeWidth="3.2" />
      {[-1, 1].map(direction => (
        <g key={direction} transform={`translate(${154 + direction * 19} 52) scale(${direction} 1)`} fill={p.gold}>
          <path d="M0 0Q-5-6 0-10L4-8 2-6Q7-4 12-12 12-4 8-2L14 0H6L3-2 3 1Z" />
          <path d="M0-1 2 3M6-2 6 3" stroke={p.gold} strokeWidth=".9" />
        </g>
      ))}
      <path d="M107 142H201L211 149H97Z" fill={p.tile} />
      <path d="M139 142H169L176 149H132Z" fill={p.wall} />
      <path d="M135 147H173M137 145H171" stroke={p.wood} strokeWidth=".7" />
      <circle cx="154" cy="95" r="3.4" fill={p.gold} />
    </g>
  );
}

function BlueBird({ p, x, y, scale = 1 }: Painted & { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-3 1Q-24-8-57-43L-45-40-50-49Q-15-42 1-10L7 0Z" fill={p.night ? '#347baf' : '#177bb7'} />
      <path d="M-6-5Q-22-21-43-38L-25-32-35-42Q-13-36 0-10Z" fill="#66c9e1" />
      <path d="M-8-3Q-28-12-47-31L-34-26-50-40-16-20Z" fill="#144a83" />
      <path d="M-2 4Q-4 23-38 33L-27 24-42 26Q-20 8-15 1Z" fill="#13558d" />
      <path d="M-2 7Q-8 22-30 28L-15 15-27 18Z" fill="#50b8d5" />
      <path d="M-13 7-46 17-34 7-55 5-15-3Z" fill="#123e70" />
      <path d="M-21 2Q-10-11 4-10 16-22 24-11L26-6Q19 7 4 9L-12 10Z" fill="#1a75b0" />
      <path d="M-13 8Q7 5 14-8L24-7Q19 6 6 9L-7 11Z" fill={p.white} />
      <path d="M-14 2Q-1-6 13-7L8-2-9 5Z" fill="#82e1e4" />
      <path d="M23-11 41-8 24-6Z" fill={p.ink} />
      <circle cx="18" cy="-11" r="2.4" fill={p.ink} />
      <circle cx="18.8" cy="-12" r=".9" fill="#fff" />
      <path d="M7-13Q14-20 22-14" stroke="#8cdfe7" strokeWidth="1.3" fill="none" />
    </g>
  );
}

function Kansai({ p }: Painted) {
  return (
    <>
      <Cloud p={p} x={32} y={47} scale={.8} thin />
      <Cloud p={p} x={325} y={83} scale={1.09} thin />
      <path d="M0 93Q35 69 72 77T147 74Q186 56 217 78T269 83Q306 89 338 69T403 70Q445 54 480 66V155H0Z" fill={p.far} opacity=".78" />
      <path d="M0 110Q33 85 62 93T121 95Q163 73 201 92T252 103Q310 75 351 93T418 87Q458 71 480 78V156H0Z" fill={p.ridge} />
      <path d="M0 124Q34 94 62 113T114 110Q154 99 187 116T249 112Q300 118 326 97L352 110 383 105 399 112 424 99 447 101 477 93 480 149H0Z" fill={p.forest} />
      <path d="M0 115Q80 109 129 120T257 119Q370 106 480 111V148H0Z" fill={p.url('mist')} />
      <Water p={p} y={147} />
      <g id={`${p.id}-phoenix`}>
        <PhoenixHall p={p} />
      </g>
      <use href={`#${p.id}-phoenix`} transform="translate(0 148) scale(1 -.38) translate(0 -148)" opacity=".27" />
      <path d="M0 145Q65 144 104 148T213 148Q290 141 345 143T480 136" stroke={p.pine} strokeWidth="5" fill="none" />
      <path d="M0 135Q69 125 134 136T292 130Q384 119 480 134V153H0Z" fill={p.url('mist')} />
      <Ripples p={p} y={151} depth={129} x={307} />
      <path d="M154 207Q328 91 502 160L501 186Q319 125 159 225Z" fill={p.redDark} />
      <path d="M156 219Q327 111 501 178" stroke={p.ink} strokeWidth="5" fill="none" />
      <path d="M154 207Q328 91 502 160" stroke={p.gold} strokeWidth="3" fill="none" />
      <path d="M160 211Q329 101 498 166" stroke={p.red} strokeWidth="7" fill="none" />
      <path d="M152 192Q328 76 502 145M153 200Q328 84 502 153" fill="none" stroke={p.red} strokeWidth="3.4" />
      {times(19, i => {
        const t = i / 18;
        const x = 154 + t * 348;
        const y = 207 * (1 - t) ** 2 + 182 * t * (1 - t) + 160 * t ** 2;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d="M0 2V-17" stroke={p.redDark} strokeWidth="2.8" />
            {i % 3 === 0 && (
              <>
                <path d="M-3 5V-25H3V5Z" fill={p.red} />
                <path d="M-5-25 0-31 5-25V-23H-5Z" fill={p.roof} />
                <path d="M-3-22H3" stroke={p.gold} strokeWidth="2" />
              </>
            )}
          </g>
        );
      })}
      <path d="M179 211V247H187V206M303 165V213H315V164M437 161V200H449V160" fill={p.redDark} />
      <path d="M181 226 216 201M311 191 341 164M439 188 412 162" stroke={p.ink} strokeWidth="4" fill="none" />
      <path d="M157 226Q330 265 465 201M197 225Q303 250 414 215" fill="none" stroke={p.red} strokeWidth="3" opacity=".24" />
      {p.winter && <path d="M152 190Q328 74 502 143" stroke={p.snow} strokeWidth="2.2" fill="none" />}
      <g fill="none" stroke={p.glint} opacity=".75">
        <ellipse cx="85" cy="216" rx="29" ry="4" />
        <ellipse cx="85" cy="216" rx="19" ry="2" />
        <ellipse cx="265" cy="246" rx="34" ry="5" />
        <ellipse cx="265" cy="246" rx="22" ry="2.2" />
        <path d="M10 225q30 6 57 1m72 18q26 8 78 0m114-17q44 6 90-2" />
      </g>
      <g>
        {times(6, i => {
          const x = 25 + i * 54;
          const y = 266 - i * 7;
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <path d="M-16 0 6-5 21-2 20 5 8 9-16 6Z" fill={p.ink} />
              <path d="M-16 0-5-5 9-7 21-2 8 3Z" fill={p.winter ? p.snow : p.tile} />
              <path d="M-26 8Q-7 14 30 7" fill="none" stroke={p.glint} opacity=".66" />
            </g>
          );
        })}
      </g>
      <BlueBird p={p} x={104} y={186} scale={.92} />
      <BlueBird p={p} x={259} y={55} scale={.29} />
      <g>
        <path d="M-8-5Q45 7 98 0M6 3Q25 27 24 48M22 8Q49 13 64 30" fill="none" stroke={p.darkWood} strokeWidth="5" />
        {times(12, i => {
          const x = i * 7 + 2;
          const h = 29 + scatter(i, 155, 63);
          return (
            <g key={i} transform={`translate(${x} 0)`}>
              <path d={`M0 0Q${i % 2 === 0 ? 8 : -6} 25 2 ${h}`} stroke={p.pine} strokeWidth="1.1" fill="none" />
              {!p.winter && (
                <path
                  d={marks(5, j => {
                    const y = 9 + j * (h - 13) / 5;
                    return `M2 ${y}q-6 4-5 11 5-3 5-11m1 7q7 5 5 11-5-3-5-11`;
                  })}
                  fill={i % 3 === 0 ? p.leaf : p.pine}
                />
              )}
            </g>
          );
        })}
        <path d="M371 280Q384 247 412 253 420 228 442 237 455 218 480 229V280Z" fill={p.pine} />
        <path d="M389 266Q398 243 419 251 431 226 450 240 465 221 480 231V249Q449 242 434 258 415 254 389 266Z" fill={p.winter ? p.snow : p.leaf} />
      </g>
    </>
  );
}

function ChugokuShikoku({ p }: Painted) {
  return (
    <>
      <Cloud p={p} x={208} y={52} scale={.84} thin />
      <Cloud p={p} x={353} y={82} scale={1.02} thin />
      <path d="M0 123Q79 89 139 110T228 112Q254 87 286 105T345 109Q365 94 382 98T410 105Q446 79 480 92V149H0Z" fill={p.far} />
      <Water p={p} y={130} />
      <path d="M161 132Q181 117 209 119 225 104 244 112L265 124 290 133Z" fill={p.ridge} />
      <path d="M312 134Q338 126 350 113 372 99 390 112L406 123 427 131Z" fill={p.ridge} />
      <path d="M392 139Q409 127 420 129 442 100 458 113L480 111V142Z" fill={p.forest} />
      <path d="M219 146Q253 133 275 138L290 145 305 147ZM326 151Q339 138 363 143L377 151Z" fill={p.forest} />
      <path d="M420 158Q439 133 462 144L480 140V162Z" fill={p.pine} />
      <path d="M216 132h79m16 3h110m-205 13h87m17 5h61m38 7h61" stroke={p.glint} strokeWidth=".9" opacity=".75" />
      <Ripples p={p} y={135} depth={126} x={334} />
      <Gulls p={p} x={267} y={85} scale={.75} />
      <g>
        <path d="M282 204Q328 199 370 201L434 191Q422 211 394 214L305 215 251 224 276 213 237 212Z" fill={p.glint} opacity=".57" />
        <path d="M288 191H429L438 184 431 202 419 207H299Z" fill={p.ink} />
        <path d="M290 194H433L427 201H298Z" fill={p.red} />
        <path d="M298 190V171H317V160H394L407 173H424V191Z" fill={p.white} />
        <path d="M319 161V155H396V162ZM295 170H426V173H295Z" fill={p.tile} />
        <path d={windows(322, 163, 7, 7, 6, 3)} fill={p.pane} />
        <path d={windows(303, 175, 10, 8, 5, 4)} fill={p.pane} />
        {times(10, i => (
          <circle key={i} cx={305 + i * 12} cy={186} r={i % 3 === 0 ? 3.1 : 2.3} fill={p.red} />
        ))}
        <path d="M342 155V142M337 145H349M365 155V143H379V155" fill="none" stroke={p.ink} strokeWidth="1.6" />
        <rect x="366" y="143" width="12" height="11" fill={p.red} />
        <path d="M368 146H377" stroke={p.white} strokeWidth="2" />
        <Glow p={p} x={342} y={142} r={5} />
        <Glow p={p} x={428} y={188} r={6} />
        <path d="M296 208Q277 200 266 208T225 207M301 215Q263 211 227 224M332 218h54" stroke={p.white} strokeWidth="1.7" fill="none" opacity=".8" />
      </g>
      <g>
        <path d="M0 138 123 105 217 143 249 194 257 280H0Z" fill={p.darkWood} />
        <path d="M22 118H191V164H22Z" fill={p.wall} />
        <path d="M32 121H181V157H32Z" fill={p.wood} />
        <path d={windows(38, 126, 12, 8, 23, 4)} fill={p.pane} />
        <path d={marks(23, i => `M${35 + i * 6.5} 120v35`)} stroke={p.darkWood} strokeWidth="1.5" />
        <path d="M34 137H181M35 147H181" stroke={p.darkWood} strokeWidth="1.4" />
        <path d="M-17 122Q15 119 57 87L111 83 158 88Q191 112 228 122L213 128H-2Z" fill={p.roof} />
        <path d="M-17 121Q21 117 57 86L111 82 158 87Q190 110 228 121" stroke={p.winter ? p.snow : p.tile} strokeWidth="3.2" fill="none" />
        <path d={marks(15, i => `M${57 + i * 7} 89Q${39 + i * 10} 111 ${i * 14} 122`)} stroke={p.tile} opacity=".55" strokeWidth="1" fill="none" />
        <path d="M45 119 108 75 172 119Z" fill={p.wall} stroke={p.darkWood} strokeWidth="3" />
        <path d="M63 115 108 84 153 115Z" fill={p.wood} />
        <path d="M86 112 108 94 130 112Z" fill={p.pane} />
        <path d="M108 83V115M76 109H140" stroke={p.darkWood} strokeWidth="3" />
        <path d="M0 158H205L246 180 241 188H0Z" fill={p.roof} />
        <path d="M0 159H205L246 180" fill="none" stroke={p.winter ? p.snow : p.tile} strokeWidth="3" />
        <path d="M0 180H235V269H0Z" fill={p.wood} />
        <path d="M0 226H234V273H0Z" fill={p.darkWood} />
        <path d={windows(6, 187, 13, 12, 30, 5)} fill={p.pane} />
        <path d={marks(28, i => `M${6 + i * 8} 183v40`)} stroke={p.darkWood} strokeWidth="1.8" />
        <path d="M0 197H235M0 207H235M0 217H235" stroke={p.darkWood} strokeWidth="1.6" />
        <path d="M0 221H235M0 227H235" stroke={p.wood} strokeWidth="3.2" />
        <path d={windows(11, 234, 11, 13, 29, 7)} fill={p.pane} opacity=".74" />
        <path d="M3 171H233M3 178H239" stroke={p.tile} strokeWidth="1" />
        {times(5, i => (
          <g key={i} transform={`translate(${20 + i * 44} 179)`}>
            <path d="M0 0v9" stroke={p.ink} strokeWidth="1.6" />
            <rect x="-5" y="8" width="10" height="16" rx="4" fill={p.red} stroke={p.darkWood} strokeWidth="1" />
            <path d="M-5 12H5M-5 16H5M-5 20H5" stroke={p.gold} strokeWidth=".7" />
            {p.night && <circle cy="16" r="15" fill={p.url('lamp')} opacity=".48" />}
          </g>
        ))}
        <path d="M64 81H150V93H64Z" fill={p.darkWood} />
        <path d="M72 51H142V86H72Z" fill={p.redDark} />
        <path d={windows(78, 56, 5, 9, 23, 3)} fill={p.night ? '#ffad62' : '#cd6346'} />
        <path d={marks(6, i => `M${75 + i * 12} 51v34`)} stroke={p.darkWood} strokeWidth="2" />
        <path d="M72 60H143M72 69H143M72 78H143" stroke={p.red} strokeWidth="1.2" />
        <path d="M52 49Q72 53 96 34H118Q140 52 163 49L151 56H63Z" fill={p.roof} />
        <path d="M52 49Q72 51 96 33H118Q140 51 163 49" fill="none" stroke={p.winter ? p.snow : p.tile} strokeWidth="2.8" />
        <path d="M91 33H124" stroke={p.ink} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M105 33V26M110 33V26" stroke={p.ink} strokeWidth="1" />
        <path d="M107 27Q92 25 92 15 100 21 106 20 113 19 111 14 108 8 114 6L124 9 115 11Q113 15 118 20 117 28 107 27Z" fill={p.white} />
        <path d="M114 7 127 10 116 11Z" fill={p.gold} />
        <path d="M99 19 88 9 90 18 84 16 94 25 106 25Z" fill={p.frost} />
        <circle cx="114" cy="8.5" r=".8" fill={p.ink} />
        {p.night && <circle cx="107" cy="66" r="37" fill={p.url('lamp')} opacity=".32" />}
        <g transform="translate(178 112)">
          <rect width="18" height="63" rx="2" fill={p.ink} stroke={p.gold} strokeWidth=".8" />
          {['道', '後', '温', '泉'].map((letter, i) => (
            <text key={letter} x="9" y={14 + i * 13} fill={p.gold} fontSize="10" fontFamily="serif" textAnchor="middle">{letter}</text>
          ))}
        </g>
      </g>
      <g fill="none" stroke={p.cloud} strokeLinecap="round">
        <path d="M206 245Q244 223 224 204T228 169Q256 144 237 120T246 88" strokeWidth="10" opacity=".19" />
        <path d="M225 258Q262 230 245 215T252 183Q268 169 260 148" strokeWidth="5" opacity=".32" />
        <path d="M200 241Q229 218 211 200T215 166" strokeWidth="3.5" opacity=".47" />
      </g>
      <path d="M0 273 105 266 205 270 260 249 343 261 435 227 480 234V280H0Z" fill={p.pine} />
      <path d="M266 276Q297 247 334 258L369 239 421 245 480 217V280Z" fill={p.winter ? p.frost : p.leaf} />
      <path d="M480 204Q446 243 391 257T330 286" fill="none" stroke={p.darkWood} strokeWidth="5" />
      {times(8, i => {
        const x = 360 + i * 17;
        const y = 269 - i * 6;
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${i * 23})`}>
            <path d="M0 0Q-20-3-18-17-3-14 0 0M1 0Q4-18 16-18 17-3 1 0Z" fill={i % 2 === 0 ? p.pine : p.forest} />
            <circle cy="6" r={5 + i % 4} fill={p.night ? '#c1773c' : '#f4a83b'} />
            <circle cx="-2" cy="4" r="1.8" fill={p.sun} opacity=".74" />
          </g>
        );
      })}
    </>
  );
}

function Kyushu({ p }: Painted) {
  return (
    <>
      <Cloud p={p} x={122} y={42} scale={.71} thin />
      <Cloud p={p} x={320} y={50} scale={1.04} thin />
      <path d="M0 114 63 93 121 99 177 107 214 99 251 105 278 96 315 89 350 66 386 78 416 64 445 80 480 73V159H0Z" fill={p.far} />
      <path d="M138 127 168 110 202 116 236 107 270 111 305 86 320 84 340 69 361 77 390 93 412 84 439 97 480 83V154H138Z" fill={p.ridge} />
      <path d="M178 136 203 128 220 131 245 117 280 112 303 97 325 94 348 83 369 95 399 102 431 91 447 99 480 92V157H178Z" fill={p.forest} />
      <g stroke={p.ink} fill="none" strokeWidth="1.1">
        <path d="M332 87 337 56 342 87M334 72H340M335 65H339M351 86 355 46 360 89M352 69H358M354 56H357M365 94 369 66 373 94" />
        <path d="M337 56v-8m18-2V34m14 32V54" stroke={p.red} strokeWidth="1.7" />
      </g>
      {[337, 355, 369].map((x, i) => <Glow key={x} p={p} x={x} y={i === 1 ? 34 : i === 0 ? 48 : 54} r={5} color="#ff7766" />)}
      <path d="M209 139Q263 133 289 111T335 99Q368 97 407 124T480 119" stroke={p.night ? p.gold : p.tile} strokeWidth="1" fill="none" opacity=".65" />
      <g>
        {times(123, i => {
          const x = 205 + scatter(i, 410, 275);
          const minY = 100 + Math.floor(Math.abs(x - 350) * .16);
          const y = minY + scatter(i, 411, Math.max(1, 146 - minY));
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={i % 7 === 0 ? 3 : 1.5}
              height={i % 5 === 0 ? 2.4 : 1.5}
              fill={p.night ? (i % 5 === 0 ? '#9ee8ff' : i % 3 === 0 ? '#ff9f6f' : '#ffe5a0') : p.wall}
              opacity={.45 + scatter(i, 415, 54) / 100}
            />
          );
        })}
      </g>
      <Water p={p} y={148} bottom={225} />
      <Skyline p={p} x={179} y={151} count={28} step={11} seed={14} />
      <Ripples p={p} y={153} depth={50} x={228} />
      {p.night && (
        <g>
          {times(21, i => {
            const x = 217 + i * 13;
            return (
              <path
                key={i}
                d={`M${x} 153v${6 + scatter(i, 440, 26)}m-2 3h4`}
                stroke={i % 4 === 0 ? '#7fc7e8' : p.gold}
                strokeWidth={i % 3 === 0 ? 2 : 1}
                strokeDasharray="2 2 4 2"
                opacity=".73"
              />
            );
          })}
        </g>
      )}
      <path d="M372 184H425L434 175 427 189H382Z" fill={p.ink} />
      <path d="M385 181V173H416V181M395 173V164L404 166 405 173" fill={p.wall} />
      <path d="M389 176h23" stroke={p.pane} strokeWidth="2.6" strokeDasharray="3 2" />
      <path d="M0 146Q73 149 140 169L197 178 259 196 304 201 395 189 480 176V280H0Z" fill={p.night ? '#27354d' : '#8a9297'} />
      <path d="M0 173 115 187 191 197 268 210 341 226 480 224V280H0Z" fill={p.night ? '#31384e' : '#aaaba7'} />
      <path d={marks(13, i => `M${i * 39 - 60} 206l72 74`)} fill="none" stroke={p.ink} strokeWidth=".75" opacity=".21" />
      <path d="M0 204Q182 211 267 234T480 266M0 224Q165 225 250 247T400 280M74 254 224 269 270 280" fill="none" stroke={p.ink} strokeWidth="1" opacity=".3" />
      <g>
        <path d="M0 130 49 77 105 71 163 121V204L0 193Z" fill={p.tile} />
        <path d="M19 107 81 46 148 111V201L19 193Z" fill={p.wall} />
        <path d="M19 111 81 46 148 111" stroke={p.roof} strokeWidth="6" fill="none" strokeLinejoin="round" />
        <path d="M27 110 81 55 140 111" stroke={p.white} strokeWidth="2" fill="none" />
        <path d="M64 83V39L81 3 99 39V84Z" fill={p.wall} />
        <path d="M56 44 81 5 106 44 94 40 81 34 68 40Z" fill={p.roof} />
        <path d="M81 5 69 40 81 34Z" fill={p.forest} />
        <path d="M81 0V13M75 5H87" stroke={p.gold} strokeWidth="2" />
        <path d="M70 65V47Q81 31 92 47V65Z" fill={p.ink} />
        <path d="M75 63V48Q81 39 87 48V63Z" fill={p.pane} />
        <path d="M81 40V65M70 56H92" stroke={p.tile} strokeWidth="1.6" />
        {[25, 137].map(x => (
          <g key={x} transform={`translate(${x} 0)`}>
            <rect x="-9" y="102" width="18" height="94" fill={p.frost} />
            <path d="M-13 108 0 70 13 108Z" fill={p.roof} />
            <path d="M0 62V79M-5 68H5" stroke={p.gold} strokeWidth="1.3" />
            <path d="M-5 143V119Q0 110 5 119V143Z" fill={p.pane} />
            <path d="M0 117V143" stroke={p.tile} strokeWidth="1.4" />
          </g>
        ))}
        <circle cx="81" cy="104" r="23" fill={p.tile} />
        <circle cx="81" cy="104" r="19" fill={p.night ? '#d7896a' : '#5683a4'} stroke={p.white} strokeWidth="1.5" />
        {times(10, i => (
          <g key={i} transform={`rotate(${i * 36} 81 104)`}>
            <path d="M81 104Q71 96 81 86 91 96 81 104Z" fill={i % 2 === 0 ? p.gold : '#79b5c5'} stroke={p.roof} strokeWidth="1" />
          </g>
        ))}
        <circle cx="81" cy="104" r="5" fill={p.white} stroke={p.roof} strokeWidth="1.5" />
        {[45, 115].map(x => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d="M-7 178V140Q0 126 7 140V178Z" fill={p.pane} stroke={p.tile} strokeWidth="2" />
            <path d="M0 133V178M-7 152H7M-7 165H7" stroke={p.tile} strokeWidth="1.5" />
          </g>
        ))}
        <path d="M61 195V158Q81 126 101 158V198Z" fill={p.darkWood} stroke={p.tile} strokeWidth="4" />
        <path d="M66 192V160Q81 136 96 160V194ZM81 146V194" fill="none" stroke={p.gold} strokeWidth="1.2" />
        <path d="M0 191 159 202 164 211 0 201Z" fill={p.ink} />
        <path d="M0 193 160 204" stroke={p.winter ? p.snow : p.wall} strokeWidth="2" />
      </g>
      <path d="M0 200 109 211 164 229 199 239 247 280H0Z" fill={p.ink} />
      <path d="M0 202Q82 215 107 219L166 237 179 251 0 230Z" fill={p.tile} />
      <path d="M0 215 108 231 132 238M0 225 81 235 140 252M0 238 117 258 137 271" fill="none" stroke={p.roof} strokeWidth="2" />
      <path d="M212 184Q298 207 338 230T416 280M229 184Q329 208 375 229T470 280" stroke={p.ink} strokeWidth="4.5" fill="none" />
      <path d="M212 182Q298 205 338 228T416 278M229 182Q329 206 375 227T470 278" stroke={p.night ? p.gold : p.white} strokeWidth="1.3" fill="none" />
      <g fill="none" stroke={p.ink}>
        <path d="M455-5V224M449-5V224M419 28H474M432 36H462M446 28 455 43 466 28" strokeWidth="3" />
        <path d="M134-5Q307 42 480 24M-10 25Q202 49 455 35M-10 0 449 86M170-8 324 124M475 2 259 120M449 72 295 104" strokeWidth="1.15" />
      </g>
      <g>
        <path d="M212 145 304 121 350 132 351 222 285 229 212 192Z" fill={p.night ? '#184541' : '#216963'} stroke={p.ink} strokeWidth="1.8" />
        <path d="M209 142 308 115 353 126 358 137 290 135Z" fill={p.roof} />
        <path d="M232 134 304 117 344 126 286 133Z" fill={p.tile} />
        <path d="M257 127 245 112 282 89 312 104 288 119M245 112 312 104M267 91 297 86" fill="none" stroke={p.ink} strokeWidth="2" />
        <path d="M214 149 286 135V183L214 173Z" fill={p.wall} />
        {times(5, i => {
          const x = 217 + i * 13.5;
          return (
            <path
              key={i}
              d={`M${x} ${151 - i * 2.5}l10-2v${21 + i * 2}l-10-1Z`}
              fill={p.night ? '#efbc7b' : p.glass}
              stroke={p.ink}
              strokeWidth="1.2"
            />
          );
        })}
        <path d="M213 178 286 190M213 188 286 213" stroke={p.gold} strokeWidth="2" />
        <path d="M283 137Q285 128 294 127H344Q354 129 356 138L364 211Q365 224 351 228H298Q283 228 282 218Z" fill={p.night ? '#225852' : '#267365'} stroke={p.ink} strokeWidth="2" />
        <path d="M286 138Q286 131 295 131H344Q352 131 353 140L357 181H286Z" fill={p.wall} />
        <rect x="298" y="133" width="43" height="11" rx="2" fill={p.ink} />
        <text x="319.5" y="141" textAnchor="middle" fontFamily="serif" fontSize="6.4" letterSpacing=".8" fill={p.gold}>長崎駅前</text>
        <path d="M290 147H315V177H290ZM322 147H348L351 177H322Z" fill={p.night ? '#d6b686' : '#6899ac'} stroke={p.ink} strokeWidth="2.2" />
        <path d="M295 169 309 151M325 168 340 151M329 171 345 153" stroke={p.white} opacity=".45" strokeWidth="2" />
        <path d="M287 184H359M287 211H360" stroke={p.gold} strokeWidth="2.5" />
        <path d="M291 218H357V230H291Z" fill={p.ink} />
        <path d="M295 221H356" stroke={p.tile} strokeWidth="3" />
        <circle cx="322" cy="196" r="10" fill={p.ink} />
        <circle cx="322" cy="196" r="7" fill={p.gold} />
        <Glow p={p} x={322} y={196} r={24} />
        <Glow p={p} x={293} y={203} r={7} />
        <Glow p={p} x={351} y={203} r={7} />
        <text x="322" y="217" textAnchor="middle" fontFamily="monospace" fontSize="6.7" fill={p.white}>168</text>
        <path d="M221 196 244 207M255 214 276 224" stroke={p.ink} strokeWidth="7" strokeLinecap="round" />
      </g>
      <path d="M0 280V231Q25 223 47 240 74 229 93 245 112 240 128 253 154 246 172 280Z" fill={p.pine} />
      {times(17, i => {
        const x = scatter(i, 505, 143);
        const y = 248 + scatter(i, 507, 34);
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d="M0 0Q-18-5-12-15 0-13 0 0M0 0Q3-15 14-10 12 0 0 0Z" fill={p.leaf} />
            <circle r={5 + i % 4} fill={p.winter ? p.snow : i % 2 === 0 ? '#8899d2' : '#b790c1'} />
            <circle cx="-2" cy="-2" r="2" fill={p.white} opacity=".52" />
          </g>
        );
      })}
      <path d="M446 226V94Q445 83 431 84H423" stroke={p.ink} strokeWidth="3.3" fill="none" />
      <path d="M413 91 422 82 433 91Z" fill={p.ink} />
      <path d="M416 91H430L426 102H420Z" fill={p.gold} stroke={p.ink} strokeWidth="1.3" />
      <Glow p={p} x={423} y={96} r={20} />
    </>
  );
}

const SCENES: Record<RegionId, React.ComponentType<Painted>> = {
  hokkaido: Hokkaido,
  tohoku: Tohoku,
  kanto: Kanto,
  chubu: Chubu,
  kansai: Kansai,
  'chugoku-shikoku': ChugokuShikoku,
  kyushu: Kyushu,
};

const SNOW_DENSITY: Record<RegionId, number> = {
  hokkaido: 91,
  tohoku: 64,
  kanto: 18,
  chubu: 85,
  kansai: 34,
  'chugoku-shikoku': 15,
  kyushu: 20,
};

function Atmosphere({ p }: Painted) {
  const density = SNOW_DENSITY[p.region];
  return (
    <>
      {p.winter ? (
        <g fill={p.snow}>
          {times(density, i => (
            <circle
              key={i}
              cx={scatter(i, 600 + density, 480)}
              cy={scatter(i, 611 + density, 280)}
              r={i % 15 === 0 ? 1.7 : i % 5 === 0 ? 1.1 : .62}
              opacity={.35 + scatter(i, 617, 63) / 100}
            />
          ))}
          <path d={marks(Math.floor(density / 6), i => `M${scatter(i, 621, 480)} ${scatter(i, 623, 280)}l-1.1 2.2`)} stroke={p.snow} strokeWidth=".8" opacity=".58" />
        </g>
      ) : p.night ? (
        <g>
          {times(13, i => {
            const x = scatter(i, 661, 480);
            const y = 165 + scatter(i, 665, 111);
            return (
              <g key={i}>
                <circle cx={x} cy={y} r={3 + i % 4} fill={p.url('lamp')} opacity=".38" />
                <circle cx={x} cy={y} r=".91" fill="#fff3a9" />
              </g>
            );
          })}
        </g>
      ) : null}
      <rect width="480" height="280" fill={p.url('paper')} opacity=".2" />
      <rect width="480" height="280" fill={p.url('edge')} />
    </>
  );
}

function PosterTitle({ p, meta }: Painted & { meta: RegionPosterMeta }) {
  return (
    <g>
      <rect y="194" width="480" height="86" fill={p.url('title')} />
      <path d="M21 237H43M21 269H459" stroke="#f8e3b4" strokeWidth=".7" opacity=".8" />
      <text x="50" y="239" fontFamily="Georgia, serif" fontSize="7.4" letterSpacing="2.3" fill="#f9e3b9">{meta.roman}</text>
      <text x="20" y="261" fontFamily="'Yu Mincho','Hiragino Mincho ProN','Songti SC',serif" fontSize="19" letterSpacing="2" fill="#fffdf3">{meta.nameJa}</text>
      <text x="459" y="241" textAnchor="end" fontFamily="'Yu Mincho','Hiragino Mincho ProN',serif" fontSize="10.2" letterSpacing="1.25" fill="#fff2d5">{meta.titleJa}</text>
      <text x="459" y="260" textAnchor="end" fontFamily="'Songti SC','SimSun',serif" fontSize="8.4" letterSpacing=".5" fill="#f5f3e8">{p.winter ? meta.winterLine : meta.summerLine}</text>
      <path d="M12 24V12H24M456 12H468V24" fill="none" stroke="#fff9dd" strokeWidth="1" opacity=".65" />
      <text x="458" y="26" textAnchor="end" fill="#fff9dd" fontFamily="Georgia, serif" fontSize="7.4" letterSpacing="1.4">
        {p.winter ? 'WINTER' : 'SUMMER'} / {p.night ? 'NIGHT' : 'DAY'}
      </text>
    </g>
  );
}

export const RegionPosterSvg = React.memo(function RegionPosterSvg({
  region,
  season,
  timeOfDay,
  className,
  showTitleOverlay = true,
}: RegionPosterSvgProps) {
  const instance = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = `travel-poster-${region}-${instance}`;
  const p = makePaint(region, season, timeOfDay, id);
  const Scene = SCENES[region];
  const meta = REGION_POSTER_META[region];

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 480 280"
      width="100%"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role="img"
      aria-labelledby={`${id}-title-text`}
      aria-describedby={`${id}-description`}
      data-region={region}
      data-season={season}
      data-time-of-day={timeOfDay}
      focusable="false"
      style={{ display: 'block', overflow: 'hidden' }}
    >
      <title id={`${id}-title-text`}>{meta.nameZh} · {meta.titleZh}</title>
      <desc id={`${id}-description`}>
        {season === 'winter' ? '冬季' : '夏季'}{timeOfDay === 'night' ? '夜景' : '日景'}。{meta.description}。
      </desc>
      <Background p={p} />
      <Scene p={p} />
      <Atmosphere p={p} />
      {showTitleOverlay && <PosterTitle p={p} meta={meta} />}
    </svg>
  );
});
