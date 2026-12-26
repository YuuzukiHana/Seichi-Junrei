import * as React from 'react';
import { PHOTO_GUIDES } from '../../data/photo-guides';
import type { PhotoGuideEntry } from '../../data/photo-guides';
import { REGION_META, REGION_ORDER } from '../../types/travel';

export interface CameraLensOverlayProps {
  open: boolean;
  initialPoiId?: string | null;
  onClose: () => void;
  onJumpToSpot?: (poiId: string) => void;
}

const WIDTH = 1200;
const HEIGHT = 800;
const PHI = (1 + Math.sqrt(5)) / 2;

const FORMATS = [
  { name: '2.39:1 电影宽银幕', short: '2.39:1', ratio: 2.39 },
  { name: '16:9 TV动画', short: '16:9', ratio: 16 / 9 },
  { name: '3:2 35mm全画幅', short: '3:2', ratio: 3 / 2 },
  { name: '4:5 竖版明信片', short: '4:5', ratio: 4 / 5 },
] as const;

const GUIDES = [
  { name: '三分法' },
  { name: '黄金螺旋' },
  { name: '对角线' },
  { name: '无' },
] as const;

const FILMS = [
  {
    name: 'Classic Chrome',
    color: '#91B7BB',
    matrix:
      '0.80 0.13 0.05 0 0.018  0.06 0.84 0.08 0 0.026  0.04 0.14 0.80 0 0.050  0 0 0 1 0',
  },
  {
    name: 'Portra 400',
    color: '#E9B39A',
    matrix:
      '0.98 0.075 0.025 0 0.035  0.035 0.91 0.025 0 0.045  0.02 0.07 0.82 0 0.065  0 0 0 1 0',
  },
  {
    name: 'CineStill 800T',
    color: '#EF7B73',
    matrix:
      '1.04 -0.035 0.005 0 0.002  -0.025 0.99 0.045 0 0.018  -0.025 0.09 1.03 0 0.055  0 0 0 1 0',
  },
  {
    name: '冬日雪明かり',
    color: '#C3E4F7',
    matrix:
      '0.83 0.09 0.06 0 0.045  0.04 0.91 0.07 0 0.043  0.025 0.075 0.96 0 0.060  0 0 0 1 0',
  },
  {
    name: '盛夏新绿',
    color: '#98C89A',
    matrix:
      '1.035 -0.035 -0.015 0 0.012  -0.045 1.105 -0.035 0 0.018  -0.045 0.11 0.94 0 0.012  0 0 0 1 0',
  },
] as const;

type Format = (typeof FORMATS)[number];
type GuideLines = (typeof GUIDES)[number];
type Film = (typeof FILMS)[number];

interface SceneProps {
  guide: PhotoGuideEntry;
  uid: string;
}

interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Choice {
  name: string;
  short?: string;
  color?: string;
}

const NIGHT_SCENES = new Set([
  'otaru',
  'hakodate',
  'noria',
  'shimokita',
  'yokohama',
  'daikichi',
  'maya',
  'inasa',
]);

function formatNumber(value: number): string {
  return String(value).padStart(2, '0');
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s·・「」『』《》！!，,。()（）\-_/]/g, '');
}

const CATALOG = PHOTO_GUIDES.map((guide, index) => ({
  guide,
  number: formatNumber(index + 1),
  search: normalizeSearch(
    [
      guide.titleZh,
      guide.titleJa,
      guide.workLabel,
      guide.poiId,
      guide.focalLengthMm,
      guide.standingSpot,
      REGION_META[guide.region].nameZh,
      REGION_META[guide.region].nameJa,
      guide.season === 'winter' ? '冬季冬天冬景雪' : '夏季夏天夏景',
    ].join(' '),
  ),
}));

function many(
  count: number,
  render: (index: number) => React.ReactNode,
): React.ReactElement[] {
  return Array.from({ length: count }, (_, index) => (
    <React.Fragment key={index}>{render(index)}</React.Fragment>
  ));
}

/** 使用固定种子，使同一机位切换画幅和色调时保留每一处细节。 */
function noise(index: number): number {
  let n = Math.imul((index + 1711) | 0, 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function paint(uid: string, name: string): string {
  return `url(#${uid}-${name})`;
}

function link(uid: string, name: string): string {
  return `#${uid}-${name}`;
}

function cropFor(guide: PhotoGuideEntry, format: Format): CropRect {
  const width = Math.min(WIDTH, HEIGHT * format.ratio);
  const height = Math.min(HEIGHT, WIDTH / format.ratio);
  return {
    x: (WIDTH - width) * guide.goldenPoint[0],
    y: (HEIGHT - height) * guide.goldenPoint[1],
    width,
    height,
  };
}

const ICON_PATHS = {
  close: 'M5 5 19 19M19 5 5 19',
  left: 'm15 5-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  down: 'm5 9 7 7 7-7',
  search: 'M16 16 21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z',
  arrow: 'M6 18 18 6M7 6h11v11',
  location:
    'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  sun:
    'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',
  alert: 'M12 3 1.8 21h20.4L12 3ZM12 9v5m0 3v.2',
  frame: 'M8 4H3v5m13-5h5v5M3 15v5h5m8 0h5v-5M7 8h10v8H7Z',
  grid: 'M3 3h18v18H3ZM9 3v18m6-18v18M3 9h18M3 15h18',
  film:
    'M3 4h18v16H3ZM7 4v16M17 4v16M3 9h4m10 0h4M3 15h4m10 0h4M7 12h10',
  aperture:
    'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM14.3 2.4 8.5 12.5M21.7 9H10M18.7 19.4 13 9.5M9.7 21.6l5.8-10.1M2.3 15H14M5.3 4.6 11 14.5',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  palette:
    'M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.4-3.4l-.4-.4a2 2 0 0 1 1.4-3.4H18A4 4 0 0 0 22 10C22 6 17.5 3 12 3ZM7 10h.1M11 7h.1M16 8h.1M7 15h.1',
} as const;

function Icon({
  name,
  size = 18,
}: {
  name: keyof typeof ICON_PATHS;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

function SceneDefinitions({ guide, uid }: SceneProps) {
  const [ink, sky, light] = guide.paletteHex;
  const night = NIGHT_SCENES.has(guide.id);
  const sunset = ['soya', 'baishinji', 'kinenzaka'].includes(guide.id);
  const winter = guide.season === 'winter';

  return (
    <defs>
      <linearGradient
        id={`${uid}-sky`}
        x1="0"
        y1="0"
        x2="0"
        y2="510"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0" stopColor={night ? ink : sky} />
        <stop
          offset=".52"
          stopColor={night ? sky : winter ? '#C7DFEC' : '#A0DCE5'}
        />
        <stop
          offset=".84"
          stopColor={
            night
              ? guide.id === 'daikichi'
                ? '#E8A78E'
                : '#8892BB'
              : sunset
                ? '#FFE3AF'
                : '#E5F4E9'
          }
        />
        <stop
          offset="1"
          stopColor={night ? light : sunset ? '#FFC286' : '#FFF7D7'}
        />
      </linearGradient>

      <linearGradient id={`${uid}-water`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={sky} />
        <stop offset=".46" stopColor={night ? '#344D73' : sky} />
        <stop offset="1" stopColor={ink} />
      </linearGradient>

      <linearGradient id={`${uid}-snow`} x1="0" y1="0" x2=".2" y2="1">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#B7D0E3" />
      </linearGradient>

      <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2=".8" y2="1">
        <stop offset="0" stopColor="#273F52" />
        <stop offset=".55" stopColor="#6C9CAE" />
        <stop offset="1" stopColor="#CADFE0" />
      </linearGradient>

      <linearGradient id={`${uid}-road`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={night ? '#65708B' : '#AAA89B'} />
        <stop offset="1" stopColor={night ? '#1B2943' : '#787E7E'} />
      </linearGradient>

      <radialGradient id={`${uid}-sun`}>
        <stop offset="0" stopColor="#FFFDE7" stopOpacity=".98" />
        <stop offset=".24" stopColor="#FFF2C1" stopOpacity=".65" />
        <stop offset="1" stopColor="#FFE6A1" stopOpacity="0" />
      </radialGradient>

      <radialGradient id={`${uid}-glow`}>
        <stop offset="0" stopColor="#FFF9D0" stopOpacity=".96" />
        <stop offset=".25" stopColor={light} stopOpacity=".65" />
        <stop offset="1" stopColor={light} stopOpacity="0" />
      </radialGradient>

      <radialGradient id={`${uid}-pond`} cx=".39" cy=".43" r=".69">
        <stop offset="0" stopColor="#43D8EA" />
        <stop offset=".27" stopColor="#117DB5" />
        <stop offset=".65" stopColor="#0C537F" />
        <stop offset="1" stopColor="#113D4A" />
      </radialGradient>

      <radialGradient id={`${uid}-vignette`} cx=".5" cy=".45" r=".73">
        <stop offset=".43" stopColor="#071421" stopOpacity="0" />
        <stop offset="1" stopColor="#071421" stopOpacity=".32" />
      </radialGradient>

      <pattern
        id={`${uid}-windows`}
        width="25"
        height="30"
        patternUnits="userSpaceOnUse"
      >
        <rect x="4" y="5" width="13" height="16" rx="1" fill="#D1E7E9" opacity=".48" />
        <path d="M5 21V5H17M11 5V21" stroke="#374D5B" strokeWidth="1.4" fill="none" />
      </pattern>

      <pattern
        id={`${uid}-night-windows`}
        width="54"
        height="52"
        patternUnits="userSpaceOnUse"
      >
        {many(12, (i) => (
          <rect
            x={3 + (i % 3) * 18}
            y={3 + Math.floor(i / 3) * 13}
            width={9 + noise(i) * 3}
            height="6"
            rx=".8"
            fill={
              i % 5 === 0
                ? '#B9E5FF'
                : i % 3 === 0
                  ? '#FFC794'
                  : '#FFF1C6'
            }
            opacity={0.13 + noise(i + 74) * 0.8}
          />
        ))}
      </pattern>

      <pattern
        id={`${uid}-town-lights`}
        width="151"
        height="97"
        patternUnits="userSpaceOnUse"
        patternTransform="skewX(-12)"
      >
        {many(72, (i) => (
          <rect
            x={noise(i + 200) * 149}
            y={noise(i + 380) * 95}
            width={1.2 + noise(i + 530) * 4}
            height={1 + noise(i + 690) * 2.6}
            rx=".6"
            fill={
              i % 7 === 0
                ? '#93D2EE'
                : i % 4 === 0
                  ? '#F99073'
                  : i % 3 === 0
                    ? '#F5B970'
                    : '#FFE4B1'
            }
            opacity={0.4 + noise(i + 28) * 0.6}
          />
        ))}
        <path
          d="M-5 17 30 25 69 23 112 40 157 43M15 96 41 78 92 71 143 54"
          stroke="#FFC47C"
          strokeWidth="1.4"
          strokeDasharray="1.7 3.2"
          fill="none"
          opacity=".75"
        />
      </pattern>

      <pattern
        id={`${uid}-stone`}
        width="53"
        height="29"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M0 0H53M0 14H53M0 29H53M15 0V14M40 14V29"
          fill="none"
          stroke="#20394B"
          strokeOpacity=".25"
          strokeWidth="1.4"
        />
        <path d="M2 3H13M18 17H34" stroke="#FAEEE2" opacity=".2" />
      </pattern>

      <pattern
        id={`${uid}-lattice`}
        width="13"
        height="35"
        patternUnits="userSpaceOnUse"
      >
        <rect width="13" height="35" fill="#493934" />
        <path d="M3 0V35M0 3H13" stroke="#97765D" strokeWidth="3.2" />
        <path d="M5 0V35" stroke="#C19B71" strokeWidth=".8" opacity=".5" />
      </pattern>

      <pattern
        id={`${uid}-dots`}
        width="36"
        height="35"
        patternUnits="userSpaceOnUse"
      >
        <circle cx="8" cy="8" r="6.5" fill="#16262A" />
        <circle cx="27" cy="25" r="5.4" fill="#16262A" />
      </pattern>

      <g id={`${uid}-pine`}>
        <path d="M-3 0V-55H3V0Z" fill="#4A524F" />
        <path
          d="M0-121-19-79-10-82-30-52-17-56-39-20-20-26-43-7H42L21-26 38-20 17-55 30-50 9-82 18-77Z"
          fill="currentColor"
        />
        <path
          d="M0-119-7-80 1-85-12-52 1-59-15-22 1-31 0-6 39-8 17-27 37-21 14-57 28-52 7-84 17-80Z"
          fill="#0C263C"
          opacity=".22"
        />
        {winter && (
          <path
            d="M0-121-17-82-7-87 0-101 10-87 17-80ZM-8-78-26-53-13-57-1-66 12-56 26-52 13-68 4-70ZM-13-48-36-21-21-25-4-36 14-25 31-23 15-42 4-40Z"
            fill="#ECF5FA"
            opacity=".9"
          />
        )}
      </g>

      <g id={`${uid}-bush`}>
        <path
          d="M-81 0Q-94-26-69-34Q-70-59-43-54Q-27-86-5-67Q14-88 31-60Q63-67 66-36Q95-27 78 0Z"
          fill="currentColor"
        />
        <path
          d="M-78-25Q-82-49-57-42Q-53-65-35-56Q-18-78-3-65Q19-81 30-57Q48-63 60-43Q31-49 16-37Q-18-57-37-37Q-61-45-78-25Z"
          fill="#DBE9B2"
          opacity=".22"
        />
        {many(9, (i) => (
          <ellipse
            cx={-62 + i * 15}
            cy={-16 - noise(i + 5) * 34}
            rx={3 + noise(i + 10) * 5}
            ry="2.5"
            fill="#D7E5B5"
            opacity=".18"
            transform={`rotate(${i % 2 === 0 ? 18 : -23} ${-62 + i * 15} -35)`}
          />
        ))}
      </g>

      <g id={`${uid}-cloud`}>
        <path
          d="M0 45Q30 27 62 31Q73 4 105 16Q127-9 159 7Q190-3 208 25Q238 13 258 35Q291 30 322 45Q262 53 205 50Q138 57 84 49Z"
          fill="#FFFCF0"
        />
        <path
          d="M9 45Q51 41 68 42Q101 28 123 40Q161 29 186 41Q226 37 249 45L315 45Q243 55 178 50Q85 55 9 45Z"
          fill="#81A7BE"
          opacity=".34"
        />
        <path
          d="M62 31Q83 8 104 20M112 12Q136-7 158 9M213 27Q231 20 247 34"
          stroke="#FFFFFF"
          strokeWidth="3"
          fill="none"
          opacity=".7"
        />
      </g>

      <g id={`${uid}-bird`} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d="M-22-5Q-7-9 0 2Q9-11 24-8" />
      </g>

      <g id={`${uid}-boat`}>
        <path d="M-47-3H48L34 9H-31Z" fill="#F4F0DA" />
        <path d="M-33 9H33L24 14H-23Z" fill="#B75047" />
        <path d="M-25-4V-18H23V-4ZM-7-18V-27H13V-18Z" fill="#E7F2EB" />
        <path d="M-20-14H19M-20-9H19" stroke="#3B6775" strokeWidth="3" strokeDasharray="5 3" />
        <path d="M1-26V-38M-8-32H10" stroke="#445D69" strokeWidth="1.8" />
        <path d="M-60 16H48M-75 20H-13" stroke="#F6FCF5" strokeWidth="2" opacity=".72" />
      </g>

      <g id={`${uid}-lamp`}>
        <path
          d="M-18 0V-8H-12L-9-25H-5V-216H5V-25H9L12-8H18V0ZM-10-214V-226H10V-214Z"
          fill="#253B48"
        />
        <path d="M-2-206V-25" stroke="#9AB1B6" strokeWidth="1.8" />
        <circle cy="-253" r="65" fill={paint(uid, 'glow')} opacity=".74" />
        <path d="M-22-272H22L14-230H-14Z" fill="#FFDC9A" stroke="#273946" strokeWidth="4" />
        <path d="M-28-272Q-13-281 0-293Q13-281 28-272ZM-5-296H5V-284H-5Z" fill="#263844" />
        <path d="M0-271V-231M-16-251H16" stroke="#794F36" strokeWidth="2" />
        <path d="M-25-273Q0-281 25-273" stroke="#EAF2F9" strokeWidth="5" fill="none" />
      </g>

      <filter
        id={`${uid}-grain-filter`}
        x="0"
        y="0"
        width="100%"
        height="100%"
        colorInterpolationFilters="sRGB"
      >
        <feTurbulence type="fractalNoise" baseFrequency=".78" numOctaves="2" seed="12" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <pattern id={`${uid}-grain`} width="120" height="120" patternUnits="userSpaceOnUse">
        <rect width="120" height="120" filter={paint(uid, 'grain-filter')} opacity=".13" />
      </pattern>
    </defs>
  );
}

function Sky({ guide, uid }: SceneProps) {
  const night = NIGHT_SCENES.has(guide.id);
  const warm = ['soya', 'baishinji', 'kinenzaka', 'daikichi'].includes(guide.id);
  const sunX = guide.id === 'baishinji' ? 256 : guide.id === 'soya' ? 854 : 862;
  const sunY = guide.id === 'baishinji' ? 326 : warm ? 284 : 192;

  return (
    <g>
      <rect width={WIDTH} height={HEIGHT} fill={paint(uid, 'sky')} />
      {night ? (
        <g>
          {many(68, (i) => (
            <circle
              cx={noise(786 + i) * 1200}
              cy={noise(897 + i) * 322}
              r={0.45 + noise(93 + i) * 1.1}
              fill="#FAFBF2"
              opacity={0.2 + noise(341 + i) * 0.62}
            />
          ))}
          <path
            d="M-20 242Q197 209 428 237T902 231Q1040 217 1230 245L1230 264Q967 247 718 260T210 256Z"
            fill="#C5B4DB"
            opacity=".13"
          />
          <use href={link(uid, 'cloud')} transform="translate(68 235) scale(1.1 .58)" opacity=".14" />
          <use href={link(uid, 'cloud')} transform="translate(721 155) scale(1.52 .62)" opacity=".12" />
        </g>
      ) : (
        <g>
          <circle cx={sunX} cy={sunY} r={warm ? 209 : 136} fill={paint(uid, 'sun')} opacity={warm ? 0.9 : 0.55} />
          {warm && <circle cx={sunX} cy={sunY} r="34" fill="#FFF8DA" opacity=".94" />}
          <use href={link(uid, 'cloud')} transform="translate(-74 127) scale(1.57 1.12)" opacity=".85" />
          <use href={link(uid, 'cloud')} transform="translate(365 88) scale(.83 .7)" opacity=".62" />
          <use href={link(uid, 'cloud')} transform="translate(810 167) scale(1.45 1.12)" opacity=".82" />
          <use href={link(uid, 'cloud')} transform="translate(266 240) scale(.94 .46)" opacity=".56" />
          <path
            d="M-10 286Q219 296 415 280M523 237Q790 251 997 229M890 277Q1040 263 1222 284"
            stroke="#FDFEF4"
            strokeWidth="3"
            fill="none"
            opacity=".65"
          />
          <path d="M545 151 765 114" stroke="#FFF9ED" strokeWidth="2" opacity=".6" />
        </g>
      )}
    </g>
  );
}

function Water({
  uid,
  y,
  shine = 743,
  night = false,
}: {
  uid: string;
  y: number;
  shine?: number;
  night?: boolean;
}) {
  return (
    <g>
      <rect y={y} width="1200" height={800 - y} fill={paint(uid, 'water')} />
      <path d={`M0 ${y}H1200`} stroke="#E5F4E9" strokeWidth="2.5" opacity=".72" />
      {many(82, (i) => {
        const height = noise(i + 402);
        const x = noise(i + 312) * 1200;
        const lineY = y + 4 + height * (790 - y);
        const length = 7 + noise(i + 921) * (27 + height * 78);
        return (
          <path
            d={`M${x} ${lineY}q${length * 0.42} ${-1 - height * 3} ${length} 0`}
            fill="none"
            stroke={i % 4 === 0 ? '#193D58' : '#E1F8F3'}
            strokeWidth={0.8 + height * 2}
            strokeLinecap="round"
            opacity={night ? 0.15 + noise(i) * 0.19 : 0.2 + noise(i) * 0.46}
          />
        );
      })}
      {many(42, (i) => {
        const distance = noise(i + 559);
        const spread = (noise(i + 150) - 0.5) * (40 + distance * 190);
        const lineY = y + 3 + distance * (788 - y);
        return (
          <path
            d={`M${shine + spread} ${lineY}h${3 + noise(i + 86) * 38}`}
            stroke={night ? '#FFCC8D' : '#FFF9CF'}
            strokeWidth={1 + noise(i + 196) * 3}
            strokeLinecap="round"
            opacity={0.25 + noise(i + 46) * 0.64}
          />
        );
      })}
    </g>
  );
}

function Birds({ uid, x, y }: { uid: string; x: number; y: number }) {
  return (
    <g color="#395969" opacity=".86">
      <use href={link(uid, 'bird')} transform={`translate(${x} ${y}) scale(.9)`} />
      <use href={link(uid, 'bird')} transform={`translate(${x + 58} ${y - 29}) scale(.65)`} />
      <use href={link(uid, 'bird')} transform={`translate(${x + 97} ${y + 13}) scale(.45)`} />
    </g>
  );
}

function Snowfall({ amount = 75 }: { amount?: number }) {
  return (
    <g fill="#F6FBFF">
      {many(amount, (i) => (
        <ellipse
          cx={noise(i + 301) * 1200}
          cy={noise(i + 190) * 800}
          rx={0.8 + noise(i + 1901) * 2.3}
          ry={1.1 + noise(i + 1901) * 3}
          opacity={0.3 + noise(i + 874) * 0.64}
        />
      ))}
    </g>
  );
}

function Ridges({
  uid,
  snowy = false,
  bottom = 460,
}: {
  uid: string;
  snowy?: boolean;
  bottom?: number;
}) {
  return (
    <g transform={`translate(0 ${bottom - 460})`}>
      <path
        d="M0 308 95 253 188 283 276 230 342 271 418 244 501 289 626 226 695 253 792 212 905 271 1006 246 1127 287 1200 250V470H0Z"
        fill={snowy ? '#9DB9CC' : '#80A7A0'}
        opacity=".72"
      />
      <path
        d="M0 390 60 358 145 346 233 302 299 328 353 301 440 345 514 318 590 351 666 324 742 264 795 284 850 323 902 341 963 313 1040 337 1129 299 1200 330V470H0Z"
        fill={snowy ? '#6387A5' : '#4C817A'}
      />
      <path
        d="M742 264 773 320 838 359 784 339 749 355 707 318 672 362 637 350 592 370 666 324Z"
        fill={snowy ? '#EAF4FB' : '#8EAD81'}
      />
      <path
        d="M742 264 728 305 745 329 764 335 786 350 821 352 844 360 795 284Z"
        fill={snowy ? '#ABC6D7' : '#608A78'}
      />
      {snowy && (
        <g fill="#E8F2F8" opacity=".84">
          <path d="M145 346 233 302 299 328 259 323 233 332 218 320 188 347Z" />
          <path d="M299 328 353 301 418 333 370 322 347 337 340 321Z" />
          <path d="M990 322 1129 299 1200 330 1142 318 1116 331 1078 321Z" />
        </g>
      )}
      <path
        d="M0 412Q110 352 226 384T441 394Q542 360 657 399T881 393Q1032 349 1200 389V472H0Z"
        fill={snowy ? '#496E80' : '#305F59'}
      />
      {many(24, (i) => (
        <use
          href={link(uid, 'pine')}
          transform={`translate(${i * 54 - 14} ${447 + noise(i + 55) * 18}) scale(${0.38 + noise(i + 664) * 0.42})`}
          color={snowy ? '#3D6173' : '#2C6253'}
        />
      ))}
    </g>
  );
}

function Skyline({
  uid,
  base,
  night,
  start = 0,
  count = 24,
  scale = 1,
}: {
  uid: string;
  base: number;
  night: boolean;
  start?: number;
  count?: number;
  scale?: number;
}) {
  return (
    <g>
      {many(count, (i) => {
        const x = start + i * 52;
        const height = (34 + noise(i + 600) * 125) * scale;
        const width = 46 + noise(i + 900) * 37;
        const y = base - height;
        return (
          <g>
            <rect
              x={x}
              y={y}
              width={width}
              height={height + 1}
              fill={
                night
                  ? i % 3 === 0
                    ? '#263851'
                    : '#304460'
                  : i % 3 === 0
                    ? '#9BABB5'
                    : '#B7C5C7'
              }
            />
            <rect
              x={x + 3}
              y={y + 4}
              width={width - 7}
              height={Math.max(2, height - 5)}
              fill={paint(uid, night ? 'night-windows' : 'windows')}
              opacity={night ? 0.83 : 0.58}
            />
            <path
              d={`M${x} ${y}h${width}v${height}h-8V${y + 3}H${x}Z`}
              fill="#1A344B"
              opacity=".35"
            />
            {i % 4 === 0 && (
              <g>
                <rect x={x + 12} y={y - 10} width="19" height="10" fill={night ? '#293A56' : '#8399A5'} />
                <path d={`M${x + 19} ${y - 10}v-21`} stroke={night ? '#233546' : '#637E89'} strokeWidth="2" />
                {night && <circle cx={x + 19} cy={y - 31} r="2" fill="#EF7568" />}
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

function CoastIslands({ y = 390 }: { y?: number }) {
  return (
    <g transform={`translate(0 ${y - 390})`}>
      <path
        d="M0 388Q72 354 119 363L168 329 231 345 270 361 325 366 373 390ZM578 390 642 373 692 377 721 357 753 363 809 386ZM811 390 864 363 923 348 968 352 1018 322 1051 325 1106 346 1151 351 1200 363V390Z"
        fill="#527F91"
        opacity=".69"
      />
      <path d="M0 390 81 371 143 376 218 386 301 390ZM931 390 1017 370 1102 357 1200 369V390Z" fill="#385F6D" />
    </g>
  );
}

function RailCar({ kind }: { kind: string }) {
  const old = kind === 'tsugaru';
  const orange = kind === 'baishinji';
  const tarumi = kind === 'tarumi';
  const body = old ? '#754B37' : orange ? '#E87535' : tarumi ? '#E4EBE9' : '#236B58';
  const stripe = old ? '#D1A66D' : orange ? '#FFF0CE' : tarumi ? '#418EB2' : '#F6E6B9';
  const roof = old ? '#4B4541' : '#B8C7C8';
  const sideWidth = old ? 460 : 407;

  return (
    <g strokeLinejoin="round">
      <rect x="5" y="-34" width="449" height="23" rx="6" fill="#263A43" />
      {[53, 92, 347, 386].map((x) => (
        <g key={x}>
          <circle cx={x} cy="-14" r="14" fill="#182B35" />
          <circle cx={x} cy="-14" r="7" fill="#62737A" />
          <circle cx={x} cy="-14" r="3" fill="#A5AFB0" />
        </g>
      ))}
      <path d="M16-40H435L456-25H6Z" fill="#293A43" />
      <path
        d={`M0-43V-148Q0-166 18-166H${sideWidth - 15}Q${sideWidth}-166 ${sideWidth}-150V-38Z`}
        fill={body}
        stroke="#273C44"
        strokeWidth="2.5"
      />
      <path
        d={`M-3-151Q-2-171 17-174H${sideWidth - 7}L${sideWidth + 10}-158H-3Z`}
        fill={roof}
        stroke="#465762"
        strokeWidth="2"
      />
      <rect x="50" y="-183" width="103" height="10" rx="4" fill={roof} />
      <rect x="245" y="-183" width="110" height="10" rx="4" fill={roof} />
      <rect x="3" y="-143" width={sideWidth - 5} height={old ? 68 : 74} fill={stripe} />
      <path d={`M1-61H${sideWidth}M1-46H${sideWidth}`} stroke="#DDE6D4" strokeWidth="2" opacity=".58" />
      {many(old ? 8 : 7, (i) => {
        const x = 14 + i * (old ? 56 : 55);
        const door = !old && (i === 1 || i === 5);
        return (
          <g>
            {door && <rect x={x - 4} y="-149" width="50" height="105" rx="2" fill={body} stroke="#526A6B" strokeWidth="2" />}
            <rect
              x={x}
              y="-136"
              width="42"
              height={door ? 49 : 51}
              rx={old ? 2 : 5}
              fill={old ? '#FFE1A1' : paintGlassFallback(kind)}
              stroke={old ? '#62452F' : '#314C52'}
              strokeWidth="3"
            />
            <path
              d={`M${x + 5}-132h32l-24 42h-8Z`}
              fill={old ? '#FFF4CF' : '#DDF6F5'}
              opacity={old ? 0.48 : 0.25}
            />
            <path d={`M${x + 21}-136v51M${x}-119h42`} stroke={old ? '#7F5B3D' : '#425D60'} strokeWidth="2" opacity=".8" />
            {door && <path d={`M${x + 21}-84v39M${x + 5}-66h4`} stroke="#D5E1D8" strokeWidth="2" />}
          </g>
        );
      })}
      {tarumi && (
        <g>
          <rect x="2" y="-69" width="405" height="9" fill="#D25452" />
          <path d="M20-43 61-69H96L55-43Z" fill="#438BA9" />
        </g>
      )}
      {old ? (
        <g>
          <rect x="210" y="-207" width="13" height="35" rx="2" fill="#303D40" />
          <rect x="206" y="-210" width="21" height="6" rx="2" fill="#384749" />
          <path d="M0-70H459" stroke="#EEC387" strokeWidth="3" />
          <rect x="201" y="-62" width="64" height="16" rx="2" fill="#EBE3C9" />
          <text x="233" y="-50" textAnchor="middle" fill="#614331" fontSize="10" fontWeight="700">津軽鉄道</text>
        </g>
      ) : (
        <g>
          <path
            d="M401-158Q406-171 422-170H454Q472-164 473-145V-51Q472-34 457-32H405Z"
            fill={body}
            stroke="#263E46"
            strokeWidth="2.5"
          />
          <path d="M404-144H470V-79H404Z" fill={stripe} />
          <rect x="410" y="-137" width="54" height="48" rx="7" fill="#294A52" />
          <path d="M414-132H459L424-96H414Z" fill="#90C3CB" opacity=".58" />
          <path d="M437-136V-90" stroke="#92ABB0" strokeWidth="2.5" />
          <rect x="420" y="-159" width="34" height="12" rx="2" fill="#223943" />
          <path d="M424-153H450" stroke="#F5E0AC" strokeWidth="2" strokeDasharray="3 2" />
          <circle cx="416" cy="-66" r="6" fill="#FFF0B0" stroke="#5A6255" strokeWidth="2" />
          <circle cx="458" cy="-66" r="6" fill="#FFF0B0" stroke="#5A6255" strokeWidth="2" />
          <rect x="420" y="-49" width="35" height="10" rx="2" fill="#334B54" />
          <path d="M438-32V-20H458" stroke="#233843" strokeWidth="7" fill="none" />
          {tarumi && <rect x="404" y="-78" width="67" height="8" fill="#D25452" />}
        </g>
      )}
    </g>
  );
}

function paintGlassFallback(kind: string): string {
  return kind === 'baishinji' ? '#506C73' : kind === 'tarumi' ? '#5A7E90' : '#456F75';
}

function CrossingSignal({ uid }: { uid: string }) {
  return (
    <g transform="translate(385 337)">
      <path d="M-8 0V390H8V0Z" fill="#273535" />
      {many(9, (i) => (
        <path d={`M-8 ${i * 43 + 12}l16-10v22l-16 10Z`} fill="#E8B642" />
      ))}
      <g transform="rotate(-35)">
        <rect x="-71" y="-9" width="142" height="18" rx="2" fill="#F0C34C" stroke="#253038" strokeWidth="2" />
        {many(4, (i) => <rect x={-65 + i * 37} y="-8" width="17" height="16" fill="#30383B" />)}
      </g>
      <g transform="rotate(35)">
        <rect x="-71" y="-9" width="142" height="18" rx="2" fill="#F0C34C" stroke="#253038" strokeWidth="2" />
        {many(4, (i) => <rect x={-65 + i * 37} y="-8" width="17" height="16" fill="#30383B" />)}
      </g>
      <rect x="-53" y="46" width="106" height="41" rx="17" fill="#253239" />
      <circle cx="-27" cy="66" r="15" fill="#EA5143" />
      <circle cx="27" cy="66" r="15" fill="#532F31" />
      <circle cx="-27" cy="66" r="30" fill={paint(uid, 'glow')} opacity=".35" />
      <path d="M-43 54Q-27 40-11 54M10 54Q27 40 43 54" fill="none" stroke="#182629" strokeWidth="7" />
      <rect x="-20" y="298" width="40" height="75" rx="4" fill="#4C5555" />
    </g>
  );
}

function CoastalRail({ guide, uid }: SceneProps) {
  const kind = guide.id;
  const inland = kind === 'tarumi' || kind === 'tsugaru';
  const orange = kind === 'baishinji';
  const old = kind === 'tsugaru';

  return (
    <g>
      {inland ? (
        <>
          <Ridges uid={uid} snowy bottom={448} />
          <path d="M0 427Q223 413 425 440T828 432Q1011 403 1200 433V800H0Z" fill={paint(uid, 'snow')} />
          <path d="M0 476Q259 454 451 471T867 459L1200 482" stroke="#A4C2D4" strokeWidth="7" fill="none" />
          {many(9, (i) => (
            <use
              href={link(uid, 'pine')}
              transform={`translate(${i * 159 - 7} ${455 + noise(57 + i) * 39}) scale(${0.68 + noise(19 + i) * 0.68})`}
              color="#426978"
            />
          ))}
          <g transform="translate(0 18)">
            <path d="M0 338H264L310 364H0Z" fill="#5F7883" />
            <path d="M0 324H255L304 351H0Z" fill="#F2F7FB" />
            <path d="M38 361V516M245 361V514" stroke="#587380" strokeWidth="11" />
            <path d="M0 399H245V493H0Z" fill="#B2C6CC" />
            <rect x="18" y="410" width="180" height="53" fill={paint(uid, 'windows')} />
          </g>
        </>
      ) : (
        <>
          <CoastIslands y={368} />
          <Water uid={uid} y={368} shine={orange ? 257 : 801} />
          <use href={link(uid, 'boat')} transform={`translate(${orange ? 302 : 925} 394) scale(.63)`} />
          <Birds uid={uid} x={orange ? 570 : 660} y={242} />
          <path
            d={orange ? 'M0 579 195 546 1200 503V800H0Z' : 'M0 532Q270 513 620 529L1200 512V800H0Z'}
            fill="#7B908B"
          />
          <path d="M0 544 1200 524" stroke="#D3D7BC" strokeWidth="11" />
          <path d="M-20 237Q512 312 1230 226M-20 265Q550 327 1230 257" fill="none" stroke="#344E58" strokeWidth="2.6" />
          <path d="M100 139V595M1050 125V571" stroke="#536C73" strokeWidth="11" />
          <path d="M70 220H232L105 267M934 229H1103L1050 274" stroke="#425C65" strokeWidth="5" fill="none" />
          <path d="M213 230V264M949 234V270" stroke="#374F58" strokeWidth="2" />
        </>
      )}

      <path d="M0 574H1200V635H0Z" fill="#596263" />
      {many(39, (i) => (
        <path
          d={`M${i * 33 - 23} 568l20 70`}
          stroke={i % 3 === 0 ? '#5A5148' : '#403E3C'}
          strokeWidth="14"
        />
      ))}
      <path d="M0 582H1200M0 609H1200" stroke="#232F34" strokeWidth="10" />
      <path d="M0 578H1200M0 605H1200" stroke="#BAC4C0" strokeWidth="3.3" />

      {!inland && (
        <g fill="none" stroke="#3A515A" strokeWidth="4">
          <path d={orange ? 'M725 404 682 358 751 309 800 357 758 404' : 'M506 405 463 356 534 308 584 357 540 405'} />
          <path d={orange ? 'M716 308H786' : 'M499 307H569'} />
        </g>
      )}

      {old ? (
        <>
          <g transform="translate(236 578)"><RailCar kind={kind} /></g>
          <g transform="translate(708 578)"><RailCar kind={kind} /></g>
          <g transform="translate(-236 578)"><RailCar kind={kind} /></g>
          <path
            d="M452 371Q424 356 444 334T432 290Q401 266 418 239Q478 251 465 285T476 338Z"
            fill="#F3F3EB"
            opacity=".67"
          />
          <path d="M451 370Q471 341 452 310T457 262" fill="none" stroke="#F8FBF7" strokeWidth="9" opacity=".4" />
        </>
      ) : orange ? (
        <>
          <g transform="translate(896 578) scale(-1 1)"><RailCar kind={kind} /></g>
          <g transform="translate(1373 578) scale(-1 1)"><RailCar kind={kind} /></g>
        </>
      ) : (
        <>
          <g transform="translate(306 578)"><RailCar kind={kind} /></g>
          {!inland && <g transform="translate(-172 578)"><RailCar kind={kind} /></g>}
        </>
      )}

      {inland ? (
        <>
          <path d="M0 623Q333 596 615 626T1200 608V800H0Z" fill={paint(uid, 'snow')} />
          <path d="M0 681Q237 663 479 680T899 661L1200 675" stroke="#A5BDCF" strokeWidth="6" fill="none" />
          <g transform={`translate(${old ? 213 : 345} 447)`}>
            <path d="M-66 0V235M66 0V235" stroke="#657E8A" strokeWidth="7" />
            <rect x="-92" y="-58" width="184" height="77" rx="3" fill="#F4F4E8" stroke="#446376" strokeWidth="4" />
            <path d="M-90 1H90" stroke={old ? '#956746' : '#3C8AB4'} strokeWidth="12" />
            <text x="0" y="-18" textAnchor="middle" fill="#344F5F" fontSize={old ? 21 : 29} fontWeight="700">
              {old ? '津軽五所川原' : '樽 見'}
            </text>
          </g>
          <Snowfall amount={55} />
        </>
      ) : (
        <>
          <path d="M0 633H1200V800H0Z" fill="#9AA5A1" />
          <path d="M0 664H1200M0 710H1200" stroke="#D2D5C4" strokeWidth="4" />
          {orange ? (
            <g>
              <path d="M0 606 385 613 864 800H0Z" fill="#E7CAA0" />
              <path d="M0 646Q125 623 245 679T602 800H0Z" fill="#6DA9B1" />
              <path d="M0 648Q121 625 245 681T602 800" fill="none" stroke="#F6EED7" strokeWidth="12" opacity=".9" />
              <path d="M810 626 1200 659V800H945Z" fill="#526D71" />
              <path d="M810 626 1200 659" stroke="#D8D7C5" strokeWidth="12" />
            </g>
          ) : (
            <g>
              <path d="M695 633 1020 800H303L520 633Z" fill="#5E7176" />
              <path d="M527 640 329 800M711 639 989 800" stroke="#F1EBD1" strokeWidth="8" />
              <path d="M589 665 553 726M646 751 671 799" stroke="#F6E8AC" strokeWidth="5" />
              <CrossingSignal uid={uid} />
              <path d="M381 671 902 645" stroke="#31383A" strokeWidth="16" />
              <path d="M381 671 902 645" stroke="#F0C64E" strokeWidth="13" strokeDasharray="38 33" />
              <path d="M1112 577V736M1130 569V725" stroke="#536D73" strokeWidth="7" />
            </g>
          )}
        </>
      )}
    </g>
  );
}

function Birch({ x, scale }: { x: number; scale: number }) {
  return (
    <g transform={`translate(${x} 800) scale(${scale})`}>
      <path
        d="M-27 0Q-12-180-22-311T-4-604L-11-824 19-824 21-586Q9-418 17-283T32 0Z"
        fill="#E4E8E3"
        stroke="#577382"
        strokeWidth="3"
      />
      <path d="M14-7Q-2-248 10-411T11-808L21-808Q8-474 20-279L32-6Z" fill="#9BAFB7" />
      <path
        d="M-5-405Q-67-472-88-557L-175-658M6-509Q69-548 96-653L148-708M-8-594-73-706-119-734"
        fill="none"
        stroke="#657985"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M-6-410Q-66-474-88-557M8-506Q69-548 96-653"
        fill="none"
        stroke="#E8EAE1"
        strokeWidth="4"
      />
      {many(21, (i) => {
        const y = -20 - i * 37;
        return (
          <path
            d={`M${i % 2 === 0 ? -15 : 0} ${y}l${7 + noise(i) * 12} ${noise(i + 45) * 5}m-9 8h${4 + noise(i + 58) * 10}`}
            stroke="#536B78"
            strokeWidth={1.5 + noise(i + 35) * 3}
            strokeLinecap="round"
            fill="none"
          />
        );
      })}
    </g>
  );
}

function ForestPond({ uid }: { uid: string }) {
  return (
    <g>
      <rect width="1200" height="800" fill="#245A51" />
      <path d="M0 236Q119 182 308 255T650 223Q846 175 1200 274V498H0Z" fill="#39775F" />
      {many(25, (i) => {
        const x = i * 51 - 6;
        const top = 245 + noise(i + 900) * 100;
        return (
          <g>
            <path d={`M${x} -30Q${x - 31} 135 ${x + 3} ${top}`} fill="none" stroke="#294B42" strokeWidth={9 + noise(i) * 18} />
            <path d={`M${x + 2} -30Q${x - 23} 135 ${x + 7} ${top}`} fill="none" stroke="#748C6A" strokeWidth="4" opacity=".68" />
          </g>
        );
      })}
      {many(20, (i) => (
        <use
          href={link(uid, 'bush')}
          transform={`translate(${i * 67 - 21} ${229 + noise(i + 55) * 120}) scale(${0.7 + noise(i + 78) * 0.65})`}
          color={i % 3 === 0 ? '#699A60' : '#3C8054'}
        />
      ))}
      <path d="M0 315Q148 299 296 338T587 320Q774 276 923 321T1200 307V800H0Z" fill={paint(uid, 'pond')} />
      <path d="M0 315Q148 299 296 338T587 320Q774 276 923 321T1200 307" stroke="#8DB695" strokeWidth="7" fill="none" opacity=".55" />
      <g opacity=".26" fill="#8EC6C0">
        {many(14, (i) => {
          const x = i * 90;
          return <path d={`M${x} 325l${noise(i) * 60 - 30} ${90 + noise(i + 30) * 190} 14-7L${x + 15} 324Z`} />;
        })}
      </g>
      <g fill="none" strokeLinecap="round">
        <path d="M33 742Q223 638 458 494L676 424M290 585 268 457 230 399M428 517 512 546 705 513" stroke="#15475A" strokeWidth="27" opacity=".82" />
        <path d="M36 733Q223 630 458 487L674 419M293 580 269 455 230 399M432 511 512 540 706 507" stroke="#78B2A6" strokeWidth="7" opacity=".77" />
        <path d="M716 741 817 576 1011 496M811 585 788 488" stroke="#32696D" strokeWidth="18" />
        <path d="M716 736 817 570 1011 491" stroke="#9BC3A3" strokeWidth="4" />
      </g>
      <path d="M376-20H558L323 629 204 680ZM638-20H735L543 603 466 636Z" fill="#EAF9D1" opacity=".12" />
      {many(48, (i) => (
        <ellipse
          cx={noise(i + 809) * 1200}
          cy={340 + noise(i + 220) * 421}
          rx={4 + noise(i + 72) * 19}
          ry={1.2 + noise(i + 302) * 2}
          fill={i % 4 === 0 ? '#C3DB78' : '#B4EFE7'}
          opacity={0.15 + noise(i + 159) * 0.56}
        />
      ))}
      {many(12, (i) => (
        <use
          href={link(uid, 'bush')}
          transform={`translate(${i * 115 - 55} ${85 + noise(i + 29) * 91}) scale(1.5 1.4)`}
          color={i % 3 === 0 ? '#367047' : '#315F43'}
        />
      ))}
      <path d="M0 0H105Q81 225 169 447L240 800H0Z" fill="#153D39" />
      <path d="M0 750Q132 674 287 754T644 787L1200 726V800H0Z" fill="#23564C" />
      {many(8, (i) => (
        <use
          href={link(uid, 'bush')}
          transform={`translate(${i * 188 - 29} ${837 + noise(i) * 27}) scale(1.45)`}
          color="#24644C"
        />
      ))}
    </g>
  );
}

function CityPanorama({ guide, uid }: SceneProps) {
  const uji = guide.id === 'daikichi';
  const kobe = guide.id === 'maya';
  const [ink, , light] = guide.paletteHex;

  const skyline = uji
    ? 'M0 356Q153 271 303 335T611 317Q795 261 929 302T1200 284V800H0Z'
    : kobe
      ? 'M0 372Q178 325 372 361T705 353Q900 331 1200 337V800H0Z'
      : 'M0 295 129 274 203 318 291 307 395 357 520 330 623 364 739 309 851 333 958 286 1094 315 1200 268V800H0Z';

  const city = uji
    ? 'M0 430Q244 358 390 407T725 396Q990 354 1200 414V800H0Z'
    : kobe
      ? 'M0 413 166 376 326 401 550 381 800 394 1020 368 1200 392V800H0Z'
      : 'M0 363 114 338 245 381 329 362 519 419 710 350 805 394 961 344 1090 365 1200 314V800H0Z';

  const waterPath = uji
    ? 'M-10 629Q260 580 452 586Q675 595 741 494Q823 421 1210 443L1210 471Q881 454 792 514Q674 642 453 628Q190 621-10 684Z'
    : kobe
      ? 'M0 396 223 409 355 430 472 429 510 449 671 440 719 422 896 427 1002 412 1200 433V529L986 512 926 529 863 501 761 509 725 492 603 508 532 488 458 495 386 472 276 476 183 453 0 445Z'
      : 'M83 800Q87 662 261 622Q429 573 458 494Q494 433 635 423L726 432Q620 449 586 487Q550 538 557 567Q567 628 711 800Z';

  return (
    <g>
      {uji && <circle cx="419" cy="330" r="121" fill={paint(uid, 'sun')} opacity=".65" />}
      <path d={skyline} fill={uji ? '#617B83' : '#344B71'} />
      <path d={city} fill={uji ? '#596B68' : '#273D5A'} />
      <path d={city} fill={paint(uid, 'town-lights')} opacity={uji ? 0.55 : 0.94} />
      <path d={waterPath} fill={uji ? '#B89C95' : '#193855'} />
      <path d={waterPath} stroke={light} strokeWidth="2.2" strokeDasharray="3 5" fill="none" opacity=".82" />

      {kobe && (
        <g>
          <path d="M327 448 424 446 465 459 456 475 387 470ZM589 465 712 454 768 469 700 481 609 480Z" fill="#304863" stroke="#EAB977" strokeWidth="2" />
          <path d="M327 448 424 446 465 459 456 475 387 470ZM589 465 712 454 768 469 700 481 609 480Z" fill={paint(uid, 'town-lights')} />
          <path d="M353 492 401 465M774 489 718 469" stroke="#F3A866" strokeWidth="4" />
          <path d="M79 587Q287 557 487 567T965 537L1196 564" stroke="#F9C77B" strokeWidth="3" fill="none" opacity=".88" />
          <path d="M127 608 356 533 644 566 863 516 1160 537" stroke="#FBDFAB" strokeWidth="4" strokeDasharray="2 5" fill="none" />
          <path d="M925 371H1134M37 406H151" stroke="#C9E6EE" strokeWidth="1.3" opacity=".6" />
          <use href={link(uid, 'boat')} transform="translate(830 459) scale(.34)" />
        </g>
      )}

      {uji && (
        <g>
          <path d="M675 451 802 557" stroke="#354B53" strokeWidth="15" />
          <path d="M675 446 802 552" stroke="#D88B6A" strokeWidth="7" />
          {many(10, (i) => (
            <circle cx={681 + i * 12} cy={451 + i * 10} r="2.5" fill="#FFF0AD" />
          ))}
          <path d="M42 519 206 484 374 499 599 448M853 623 1055 529 1198 516" stroke="#F4CB9B" strokeWidth="3" strokeDasharray="2 6" fill="none" />
          <path d="M310 622 317 566" stroke="#D2A570" strokeWidth="6" />
        </g>
      )}

      {!uji && !kobe && (
        <g>
          <path d="M228 661 267 649 316 670 297 701 252 698ZM490 565 524 561 547 615 512 631Z" fill="#334963" stroke="#D9AC75" strokeWidth="2" />
          <path d="M171 611Q239 559 280 579L403 523M591 548Q724 530 851 454T1095 432" stroke="#F4B570" strokeWidth="4" strokeDasharray="2 5" fill="none" />
          <path d="M437 491 506 467" stroke="#FFDE92" strokeWidth="3" />
          <use href={link(uid, 'boat')} transform="translate(380 647) scale(.45)" />
          {many(33, (i) => (
            <path
              d={`M${307 + noise(i + 77) * 147} ${580 + noise(i + 8) * 181}h${3 + noise(i + 900) * 14}`}
              stroke={i % 3 === 0 ? '#F8A476' : '#F3D99B'}
              strokeWidth="1.8"
              opacity={0.3 + noise(i + 76) * 0.5}
            />
          ))}
        </g>
      )}

      {many(37, (i) => {
        const x = noise(i + 907) * 1200;
        const y = 393 + noise(i + 831) * 154;
        const buildingAllowed = uji
          ? y < 434 || x < 585
          : kobe
            ? y > 526 || y < 401
            : x > 692 || x < 244;
        if (!buildingAllowed) return null;
        const height = 8 + noise(i + 555) * 36;
        return (
          <g>
            <rect x={x} y={y - height} width="12" height={height} fill="#28415A" />
            <path d={`M${x + 3} ${y - height + 3}v${height - 4}`} stroke="#F9E3A7" strokeWidth="4" strokeDasharray="2 4" />
          </g>
        );
      })}

      <path d="M0 669Q154 604 319 688T718 719Q966 629 1200 671V800H0Z" fill={ink} />
      {many(15, (i) => (
        <use
          href={link(uid, 'bush')}
          transform={`translate(${i * 95 - 53} ${716 + noise(i + 23) * 60}) scale(${0.95 + noise(i + 938) * 0.8})`}
          color={ink}
        />
      ))}
      {uji && (
        <g>
          <path d="M32 0Q77 225 104 477L56 800H-10V0Z" fill="#233D3D" />
          <path d="M69 172Q178 49 411 83M59 259Q149 205 211 158" stroke="#2D4642" strokeWidth="18" fill="none" />
          {many(8, (i) => (
            <use href={link(uid, 'bush')} transform={`translate(${i * 77 - 64} ${118 + noise(i) * 52}) scale(1.1)`} color="#2B5045" />
          ))}
        </g>
      )}
      <path d="M0 755 1200 731" stroke="#243643" strokeWidth="18" />
      <path d="M0 745 1200 721" stroke="#6A7E85" strokeWidth="3" opacity=".8" />
      {many(9, (i) => <path d={`M${i * 155} ${751 - i * 3}v55`} stroke="#263944" strokeWidth="12" />)}
    </g>
  );
}

function MountainLake({ guide, uid }: SceneProps) {
  if (guide.id === 'aoike') return <ForestPond uid={uid} />;
  if (guide.id === 'daikichi' || guide.id === 'maya' || guide.id === 'inasa') {
    return <CityPanorama guide={guide} uid={uid} />;
  }

  return (
    <g>
      <Ridges uid={uid} snowy bottom={455} />
      <Water uid={uid} y={455} shine={711} />
      <path
        d="M0 460 161 474 228 499 330 486 451 513 560 482 681 533 742 598 811 539 945 487 1107 503 1200 485V455H0Z"
        fill="#BCDDE9"
        opacity=".25"
      />
      <path
        d="M584 509 665 527 740 594 779 548 839 531 786 562 740 584 706 564Z"
        fill="#E7EEF4"
        opacity=".25"
      />
      {many(18, (i) => (
        <path
          d={`M${465 + noise(i + 13) * 410} ${461 + i * 9}h${14 + noise(i + 84) * 84}`}
          stroke="#DEEDF0"
          strokeWidth="2.4"
          opacity=".38"
        />
      ))}
      <path d="M0 595Q127 583 243 664Q354 728 495 743L716 800H0Z" fill={paint(uid, 'snow')} />
      <path d="M0 634Q135 621 227 677T481 759" stroke="#91ADC5" strokeWidth="5" opacity=".6" fill="none" />
      <path d="M875 800Q1038 708 1200 671V800Z" fill={paint(uid, 'snow')} />
      <Birch x={112} scale={1.04} />
      <Birch x={277} scale={0.81} />
      <Birch x={1130} scale={0.81} />
      <path d="M0 737Q181 661 320 761T666 796V800H0Z" fill="#EEF6F8" />
      <path d="M68 755Q113 733 158 752M239 752Q293 725 335 767" stroke="#B6CCDC" strokeWidth="6" fill="none" />
      <Birds uid={uid} x={495} y={198} />
      <Snowfall amount={24} />
    </g>
  );
}

function Steps({
  uid,
  center = 600,
  top = 408,
}: {
  uid: string;
  center?: number;
  top?: number;
}) {
  return (
    <g>
      {many(20, (i) => {
        const t = Math.pow(i / 20, 1.55);
        const next = Math.pow((i + 1) / 20, 1.55);
        const y = top + (800 - top) * t;
        const y2 = top + (800 - top) * next;
        const half = 121 + 341 * t;
        const half2 = 121 + 341 * next;
        const middle = center + (600 - center) * t;
        const middle2 = center + (600 - center) * next;
        return (
          <g>
            <path
              d={`M${middle - half} ${y}H${middle + half}L${middle2 + half2} ${y2}H${middle2 - half2}Z`}
              fill={i % 3 === 0 ? '#A4A8A0' : '#B9B9AA'}
              stroke="#667680"
              strokeWidth="1.2"
            />
            <path
              d={`M${middle - half} ${y + 1}H${middle + half}`}
              stroke="#EAE6CF"
              strokeWidth={1.6 + t * 2}
            />
            <path
              d={`M${middle2 - half2} ${y2 - 2}H${middle2 + half2}`}
              stroke="#58666D"
              strokeWidth={1.7 + t * 3}
              opacity=".78"
            />
            <path
              d={`M${middle + (i % 2 === 0 ? 0.2 : -0.32) * half} ${y}l${i % 2 === 0 ? 2 : -3} ${y2 - y}`}
              stroke="#757F7E"
              strokeWidth="1.1"
              opacity=".65"
            />
          </g>
        );
      })}
      <path d={`M${center - 120} ${top} 140 800H0V${top}Z`} fill={paint(uid, 'stone')} opacity=".6" />
      <path d={`M${center + 120} ${top} 1060 800H1200V${top}Z`} fill={paint(uid, 'stone')} opacity=".55" />
    </g>
  );
}

function RedRail({ right = false }: { right?: boolean }) {
  return (
    <g transform={right ? 'translate(1200 0) scale(-1 1)' : undefined}>
      {many(7, (i) => {
        const t = Math.pow(i / 6, 1.45);
        const x = 458 - t * 346;
        const y = 308 + t * 338;
        const width = 5 + t * 5;
        return (
          <g>
            <path d={`M${x} ${y}v${98 + t * 60}`} stroke="#783C37" strokeWidth={width + 3} />
            <path d={`M${x - 1} ${y}v${98 + t * 60}`} stroke="#D95343" strokeWidth={width} />
            <ellipse cx={x} cy={y + 98 + t * 60} rx={8 + t * 8} ry="4.5" fill="#596862" />
          </g>
        );
      })}
      <path d="M72 727 112 646 458 308 471 303H501" stroke="#743E39" strokeWidth="17" fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M72 724 112 643 458 305 471 300H501" stroke="#E4614B" strokeWidth="12" fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M73 720 111 642 458 303 471 298H501" stroke="#FFB188" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M114 713 458 351" stroke="#AF493D" strokeWidth="5" fill="none" />
    </g>
  );
}

function ShrineStairs({ guide, uid }: SceneProps) {
  const island = guide.id === 'toyotama';
  return (
    <g>
      {island ? (
        <>
          <CoastIslands y={317} />
          <Water uid={uid} y={317} shine={558} />
          <use href={link(uid, 'boat')} transform="translate(525 374) scale(.63)" />
          <path d="M0 416 235 380 461 430 707 399 914 421 1200 367V800H0Z" fill="#668878" />
          {many(12, (i) => {
            const x = i * 110 - 45;
            const y = 400 + noise(i + 600) * 65;
            return (
              <g transform={`translate(${x} ${y})`}>
                <rect x="-45" width="100" height="52" fill={i % 2 ? '#E2DABD' : '#E2E5D9'} />
                <path d="M-58 0-17-30H31L68 0Z" fill={i % 3 === 0 ? '#8E6046' : '#4B6570'} />
                <path d="M-57-2H66M-44-9H57" stroke="#A9B4B0" strokeWidth="2" />
                <rect x="-28" y="8" width="19" height="18" fill="#597E88" />
                <rect x="1" y="8" width="29" height="21" fill="#526F78" />
              </g>
            );
          })}
        </>
      ) : (
        <>
          <path d="M0 311Q238 260 443 308T880 276L1200 282V502H0Z" fill="#97B3B5" />
          <Skyline uid={uid} base={389} night={false} scale={0.84} />
          <path d="M0 368 310 350 494 397 751 378 982 346 1200 369V800H0Z" fill="#718D88" />
          <g>
            <path d="M0 338 180 251 341 318 327 526H0Z" fill="#E7D9BD" />
            <path d="M-29 339 176 228 379 320 348 338 174 262 0 357Z" fill="#516C78" />
            <path d="M20 363H299V482H20Z" fill={paint(uid, 'windows')} />
            <path d="M1200 285 1022 238 852 302 864 498H1200Z" fill="#E4E7D8" />
            <path d="M839 310 1017 221 1220 271V310L1024 247 856 330Z" fill="#627784" />
            <rect x="906" y="344" width="237" height="111" fill={paint(uid, 'windows')} />
          </g>
          <path d="M348 169V464M835 165V447" stroke="#4F6570" strokeWidth="9" />
          <path d="M297 206H409M791 201H886" stroke="#435C67" strokeWidth="6" />
          <path d="M-5 119Q201 211 348 202Q621 284 835 197Q1025 214 1205 159M-7 154Q217 229 348 225Q643 301 835 223Q1090 246 1208 187" stroke="#3B5865" strokeWidth="2.2" fill="none" />
        </>
      )}

      <path d="M0 408 468 386 135 800H0ZM1200 409 727 386 1065 800H1200Z" fill="#77857E" />
      <path d="M0 408 468 386 135 800H0ZM1200 409 727 386 1065 800H1200Z" fill={paint(uid, 'stone')} />
      <Steps uid={uid} center={600} top={416} />

      {island ? (
        <g>
          <path d="M479 475 488 292H520L532 475ZM769 475 779 292H811L822 475Z" fill="#A5ABA0" stroke="#657B79" strokeWidth="3" />
          <path d="M487 310V460M787 310V459" stroke="#E3DFCD" strokeWidth="5" />
          <path d="M446 334H851V351H446Z" fill="#A9B3AB" stroke="#68817E" strokeWidth="3" />
          <path d="M424 280Q646 301 875 280L860 303Q644 324 439 303Z" fill="#B8BEB0" stroke="#526D70" strokeWidth="3" />
          <path d="M420 274Q646 295 879 274L873 283Q645 306 424 283Z" fill="#657B76" />
          <path d="M629 302H665V346H629Z" fill="#657B77" stroke="#D7D1B9" strokeWidth="4" />
          <path d="M472 466H537V480H472ZM764 466H829V480H764Z" fill="#7A8980" />
          <path d="M453 466 170 800M840 465 1050 800" stroke="#D5D2BD" strokeWidth="18" />
          <path d="M453 472 173 800M840 471 1049 800" stroke="#748781" strokeWidth="6" />
          <Birds uid={uid} x={524} y={194} />
        </g>
      ) : (
        <>
          <RedRail />
          <RedRail right />
        </>
      )}

      {many(8, (i) => (
        <use
          href={link(uid, 'bush')}
          transform={`translate(${i % 2 === 0 ? 24 + noise(i + 4) * 148 : 1048 + noise(i + 5) * 143} ${403 + i * 54}) scale(${1.05 + noise(i + 800) * 0.9})`}
          color={island ? '#336B51' : '#355F4D'}
        />
      ))}
      {island && (
        <g transform="translate(255 514)">
          <path d="M-15 137-10 45H10L15 137ZM-32 137H32V150H-32Z" fill="#AAB6A3" stroke="#526E68" strokeWidth="2" />
          <rect x="-23" y="1" width="46" height="44" fill="#D5D6B9" stroke="#61786E" strokeWidth="3" />
          <rect x="-11" y="12" width="22" height="22" fill="#526E68" />
          <path d="M-40 2 0-24 40 2Z" fill="#7B9081" />
          <circle cy="-28" r="6" fill="#9EAFA1" />
        </g>
      )}
    </g>
  );
}

function Warehouse({ uid }: { uid: string }) {
  return (
    <g>
      <path d="M0 0V-125L70-171 143-124V0Z" fill="#9C8B7D" stroke="#4F5962" strokeWidth="2.5" />
      <path d="M143 0V-124L292-151V-24Z" fill="#7F786F" />
      <path d="M0 0V-125L70-171 143-124V0Z" fill={paint(uid, 'stone')} />
      <path d="M143 0V-124L292-151V-24Z" fill={paint(uid, 'stone')} />
      <path d="M-10-125 70-179 153-124 293-153 210-195 70-179Z" fill="#4D6274" />
      <path d="M-9-132 70-186 153-130 294-159 210-202 70-186Z" fill="#E6F2F5" />
      <path d="M-7-129 70-180 149-127" stroke="#FAF9ED" strokeWidth="7" fill="none" />
      <rect x="55" y="-144" width="27" height="22" rx="2" fill="#46586A" />
      <path d="M68-144V-123M55-134H82" stroke="#B9C5C4" strokeWidth="2" />
      {many(3, (i) => (
        <g transform={`translate(${16 + i * 40} -104)`}>
          <rect width="27" height="45" fill="#473F3E" stroke="#DAB18B" strokeWidth="2" />
          <rect x="3" y="3" width="21" height="38" fill={i === 1 ? '#F5B268' : '#FFDD96'} />
          <path d="M13 1V44M1 18H26" stroke="#74523F" strokeWidth="2.5" />
        </g>
      ))}
      <rect x="54" y="-45" width="35" height="45" fill="#544E49" />
      {many(4, (i) => (
        <path d={`M${156 + i * 34} ${-103 - i * 6}v47l22-4v-47Z`} fill="#EDB878" stroke="#524C46" strokeWidth="3" />
      ))}
      <path d="M0-6H145L292-29" stroke="#D3E3E9" strokeWidth="7" fill="none" />
      <path d="M0 0H143L292-24" stroke="#344D61" strokeWidth="6" fill="none" />
    </g>
  );
}

function GasshoHouse({ uid }: { uid: string }) {
  return (
    <g strokeLinejoin="round">
      <path d="M-52 0V-47L0-126 52-47V0Z" fill="#6B4D3E" stroke="#403D3D" strokeWidth="2.7" />
      <path d="M52 0V-47L117-67V-15Z" fill="#866A53" />
      <path d="M-64-43 0-139 67-43 126-64 60-158 0-139Z" fill="#5B5D5A" />
      <path d="M-65-51 0-145 66-51 126-71 60-165 0-145Z" fill={paint(uid, 'snow')} />
      <path d="M0-145 66-51 126-71 60-165Z" fill="#BCD2E4" />
      <path d="M-63-50 0-143 65-50" stroke="#F8FCFF" strokeWidth="9" fill="none" />
      <path d="M-37-48 0-109 38-48ZM0-108V-45M-23-72H23M-40-43H42" stroke="#BD966B" strokeWidth="4" fill="none" />
      <rect x="-11" y="-84" width="22" height="19" fill="#F5CC85" />
      {many(4, (i) => (
        <rect x={-41 + i * 23} y="-34" width="14" height="22" fill={i === 1 ? '#EEBA72' : '#B1B9AC'} stroke="#4C483E" strokeWidth="2" />
      ))}
      <path d="M-53-4H53L118-19" stroke="#EAF4F7" strokeWidth="7" fill="none" />
      <path d="M-61 2Q-7 11 62 3L136-13" stroke="#A9C2D5" strokeWidth="5" fill="none" opacity=".8" />
    </g>
  );
}

function SnowVillage({ uid }: { uid: string }) {
  const houses = [
    [185, 415, 0.45], [354, 408, 0.45], [507, 426, 0.52],
    [680, 399, 0.45], [846, 416, 0.5], [1014, 425, 0.53],
    [274, 501, 0.64], [441, 488, 0.55], [617, 497, 0.57],
    [942, 509, 0.71], [1091, 575, 0.76], [398, 602, 0.81],
    [743, 597, 0.99], [561, 679, 0.92], [928, 722, 1.05],
    [199, 746, 1.22], [739, 804, 1.07],
  ] as const;
  return (
    <g>
      <Ridges uid={uid} snowy bottom={368} />
      <path d="M0 358Q253 371 468 357T883 364L1200 349V800H0Z" fill={paint(uid, 'snow')} />
      <path d="M-20 385Q198 409 194 501Q175 563 308 626Q435 709 414 820" fill="none" stroke="#9FB9CA" strokeWidth="70" />
      <path d="M-20 385Q198 409 194 501Q175 563 308 626Q435 709 414 820" fill="none" stroke="#58869E" strokeWidth="43" />
      <path d="M-20 385Q198 409 194 501Q175 563 308 626Q435 709 414 820" fill="none" stroke="#B3D5DE" strokeWidth="3" strokeDasharray="25 18" />
      <path d="M223 407 521 519 632 586 687 800M480 372 656 417 1200 494M882 382 871 576 969 800" stroke="#B5C7CD" strokeWidth="14" fill="none" />
      <path d="M221 407 521 519 632 586 687 800M480 372 656 417 1200 494M882 382 871 576 969 800" stroke="#F5F4EB" strokeWidth="7" fill="none" />
      {many(22, (i) => (
        <use
          href={link(uid, 'pine')}
          transform={`translate(${noise(i + 320) * 1200} ${370 + noise(i + 275) * 341}) scale(${0.3 + noise(i + 191) * 0.54})`}
          color="#456574"
        />
      ))}
      {houses.map(([x, y, scale], index) => (
        <g key={index} transform={`translate(${x} ${y}) scale(${scale})`}>
          <ellipse cx="26" cy="2" rx="107" ry="14" fill="#7D9BB1" opacity=".28" />
          <GasshoHouse uid={uid} />
        </g>
      ))}
      <path d="M88 576 265 529" stroke="#675E53" strokeWidth="14" />
      <path d="M88 570 265 523" stroke="#F0F6F6" strokeWidth="6" />
      {many(8, (i) => (
        <use
          href={link(uid, 'pine')}
          transform={`translate(${i * 184 - 9} ${812 + noise(i) * 50}) scale(${1 + noise(i + 8) * 0.85})`}
          color="#385862"
        />
      ))}
      <Snowfall amount={42} />
    </g>
  );
}

function CanalSnow({ guide, uid }: SceneProps) {
  if (guide.id === 'shirakawa') return <SnowVillage uid={uid} />;

  return (
    <g>
      <path d="M0 325Q166 278 325 325T650 306Q859 270 1200 312V489H0Z" fill="#4B6382" />
      <Skyline uid={uid} base={425} night scale={0.72} />
      <Water uid={uid} y={428} shine={617} night />
      <path d="M640 428 848 479 1200 586V800H872Q794 643 640 428Z" fill="#988277" opacity=".33" />
      {many(31, (i) => {
        const t = i / 31;
        return (
          <path
            d={`M${659 + t * 521} ${445 + t * 140}l${12 + t * 27} ${27 + noise(i + 301) * 137}`}
            stroke={i % 3 === 0 ? '#F7CB83' : '#A87F62'}
            strokeWidth={2 + t * 5}
            opacity={0.2 + noise(i) * 0.46}
          />
        );
      })}
      <g transform="translate(630 431) scale(.26)"><Warehouse uid={uid} /></g>
      <g transform="translate(688 451) scale(.46)"><Warehouse uid={uid} /></g>
      <g transform="translate(776 480) scale(.69)"><Warehouse uid={uid} /></g>
      <g transform="translate(916 526) scale(1.01)"><Warehouse uid={uid} /></g>
      <g transform="translate(1104 579) scale(1.3)"><Warehouse uid={uid} /></g>

      <path d="M0 407Q307 397 622 430Q518 511 428 636Q368 727 355 800H0Z" fill="#8DA8BE" />
      <path d="M0 409Q305 397 610 429Q487 525 395 654L327 800H0Z" fill={paint(uid, 'snow')} />
      <path d="M625 428Q488 531 427 643T367 800" stroke="#344D61" strokeWidth="30" fill="none" />
      <path d="M619 428Q482 527 418 641T358 800" stroke="#CADBE6" strokeWidth="12" fill="none" />
      <path d="M616 427Q478 523 412 638T350 800" stroke="#F8F8F0" strokeWidth="7" fill="none" />

      <path d="M0 408Q265 412 471 436Q355 561 260 800" stroke="#93AABD" strokeWidth="5" fill="none" opacity=".8" />
      <path d="M0 674Q131 623 289 623M0 532Q199 488 388 503" stroke="#D5E3EB" strokeWidth="4" fill="none" />
      <g>
        {[
          [604, 438, 0.22],
          [574, 463, 0.32],
          [542, 492, 0.45],
          [505, 543, 0.67],
          [458, 623, 1.24],
          [287, 786, 1.72],
        ].map(([x, y, scale], i) => (
          <use key={i} href={link(uid, 'lamp')} transform={`translate(${x} ${y}) scale(${scale})`} />
        ))}
      </g>
      <path d="M0 424H255L408 437" stroke="#324A5F" strokeWidth="9" fill="none" />
      {many(6, (i) => (
        <use href={link(uid, 'pine')} transform={`translate(${i * 69 - 17} ${424 + noise(i) * 11}) scale(${0.74 + noise(i + 19) * 0.6})`} color="#304F61" />
      ))}
      {many(19, (i) => (
        <path
          d={`M${468 + noise(i + 74) * 45} ${629 + noise(i + 68) * 168}h${5 + noise(i + 98) * 29}`}
          stroke="#FFD18A"
          strokeWidth="3"
          opacity={0.23 + noise(i + 407) * 0.65}
        />
      ))}
      <Snowfall amount={114} />
    </g>
  );
}

function Wheel({
  uid,
  x,
  y,
  radius,
  rooftop,
  accent,
}: {
  uid: string;
  x: number;
  y: number;
  radius: number;
  rooftop: boolean;
  accent: string;
}) {
  const count = rooftop ? 32 : 60;
  const circumference = 2 * Math.PI * radius;

  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={radius * 1.19} fill={paint(uid, 'glow')} opacity=".19" />
      <path d={`M-91 ${radius + 39} 0 0 91 ${radius + 39}M-107 ${radius + 39} 0 0 107 ${radius + 39}`} fill="none" stroke="#293B50" strokeWidth="12" />
      <path d={`M-91 ${radius + 39} 0 0 91 ${radius + 39}`} fill="none" stroke="#D1D8D1" strokeWidth="7" />
      <path d={`M-70 ${radius - 8}H70M-43 ${radius * 0.55}H43`} stroke="#D4CEBA" strokeWidth="4" />
      <circle r={radius} fill="none" stroke={accent} strokeWidth="14" opacity=".19" />
      <circle r={radius} fill="none" stroke="#F4D8CD" strokeWidth="3.5" />
      <circle r={radius - 15} fill="none" stroke={accent} strokeWidth="4.5" />
      <circle r={radius - 32} fill="none" stroke="#ACCCE3" strokeWidth="1.8" opacity=".8" />
      <circle r={radius * 0.47} fill="none" stroke="#E4A8CD" strokeWidth="2" opacity=".7" />
      {many(count, (i) => {
        const angle = (2 * Math.PI * i) / count;
        const next = (2 * Math.PI * (i + 1)) / count;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        const innerX = Math.cos(next) * (radius - 16);
        const innerY = Math.sin(next) * (radius - 16);
        const cabin = rooftop ? 15 : 10.4;
        const color = i % 4 === 0 ? '#9BEAF2' : i % 3 === 0 ? '#FFCE8C' : accent;
        return (
          <g>
            <path d={`M0 0 ${px} ${py} ${innerX} ${innerY}`} stroke={color} strokeWidth={i % 3 === 0 ? 1.8 : 1.05} fill="none" opacity=".87" />
            <path d={`M${px} ${py}v5`} stroke="#E3DCDC" strokeWidth="1.6" />
            <rect x={px - cabin / 2} y={py + 3} width={cabin} height={cabin * 0.96} rx={cabin * 0.27} fill={rooftop && i === 7 ? '#F8C45C' : color} stroke="#FBDFCE" strokeWidth="1" />
            <rect x={px - cabin * 0.31} y={py + 5} width={cabin * 0.62} height={cabin * 0.39} rx="1.6" fill="#294865" />
          </g>
        );
      })}
      <circle
        r={radius - 7}
        fill="none"
        stroke="#FFF5D7"
        strokeWidth="3"
        strokeDasharray={`2 ${circumference / (count * 2) - 2}`}
        opacity=".9"
      />
      <circle r="28" fill="#364764" stroke="#E2C5D4" strokeWidth="4" />
      {rooftop ? (
        <>
          <circle r="18" fill={accent} />
          <circle r="9" fill="#FFE6B7" />
          <circle r="4" fill="#F5AC9F" />
        </>
      ) : (
        <>
          <rect x="-38" y="-15" width="76" height="30" rx="4" fill="#182D3E" stroke="#9CD6DC" strokeWidth="2" />
          <text y="7" textAnchor="middle" fill="#C1F5DE" fontSize="19" fontFamily="monospace" fontWeight="700">17:18</text>
        </>
      )}
    </g>
  );
}

function FerrisNight({ guide, uid }: SceneProps) {
  const rooftop = guide.id === 'noria';
  const accent = guide.paletteHex[2];

  return (
    <g>
      <Skyline uid={uid} base={493} night scale={0.96} />
      {!rooftop && (
        <g>
          <path d="M739 443Q718 249 848 172Q923 308 901 448Z" fill="#ABC4D4" stroke="#E3E8ED" strokeWidth="3" />
          <path d="M849 175Q838 322 883 441H900Q918 310 849 175Z" fill="#667FA2" />
          {many(15, (i) => {
            const y = 217 + i * 14;
            const start = 813 - Math.sin((i / 15) * Math.PI * 0.65) * 70;
            return <path d={`M${start} ${y}Q820 ${y + 6} ${868 + i * 2} ${y + 3}`} stroke="#526E90" strokeWidth="2.8" fill="none" />;
          })}
          <path d="M755 443H923V478H755Z" fill="#55708D" />
          <rect x="745" y="445" width="176" height="28" fill={paint(uid, 'night-windows')} />
          <rect x="113" y="248" width="99" height="231" fill="#37516A" />
          <rect x="119" y="255" width="87" height="213" fill={paint(uid, 'night-windows')} />
          <path d="M111 248 135 228H191L216 248ZM146 228V181H177V228Z" fill="#58768D" />
        </g>
      )}
      <Wheel
        uid={uid}
        x={rooftop ? 742 : 458}
        y={306}
        radius={rooftop ? 163 : 157}
        rooftop={rooftop}
        accent={accent}
      />
      {rooftop ? (
        <g>
          <path d="M383 488 995 488 1094 800H353Z" fill="#252E48" />
          <path d="M353 489H1016L1048 515H330Z" fill="#4F5271" stroke="#A3A9C3" strokeWidth="3" />
          <rect x="383" y="519" width="615" height="281" fill={paint(uid, 'night-windows')} />
          <path d="M375 538H1018M373 622H1031M370 708H1050" stroke="#263249" strokeWidth="11" />
          <rect x="538" y="527" width="363" height="81" rx="5" fill="#302D4D" stroke="#F09CA0" strokeWidth="3" />
          <text x="718" y="582" fontSize="50" textAnchor="middle" fill="#FFD0BF" letterSpacing="10" fontWeight="700">nORIA</text>
          <path d="M0 318 245 357 310 800H0ZM1200 333 1095 374 1018 800H1200Z" fill="#242E47" />
          <path d="M0 318 245 357 310 800H0ZM1200 333 1095 374 1018 800H1200Z" fill={paint(uid, 'night-windows')} opacity=".8" />
          <g transform="translate(243 363) rotate(4)">
            <rect width="67" height="207" rx="5" fill="#752F58" stroke="#FF8FA2" strokeWidth="4" />
            <path d="M8 9H59V198H8Z" fill="none" stroke="#F7ADAF" strokeWidth="2" />
            {['す', 'す', 'き', 'の'].map((char, i) => (
              <text key={i} x="33" y={47 + i * 43} textAnchor="middle" fill="#FFDEB8" fontSize="29" fontWeight="700">{char}</text>
            ))}
          </g>
          <rect x="80" y="544" width="109" height="65" rx="4" fill="#285B77" stroke="#84E4E8" strokeWidth="3" />
          <text x="134" y="585" fill="#BDEFFC" fontSize="19" textAnchor="middle" letterSpacing="3">NIGHT</text>
          <path d="M0 236Q502 305 1200 228M0 255Q458 321 1200 247" stroke="#202A42" strokeWidth="2.7" fill="none" />
          <path d="M0 742 1200 712V800H0Z" fill="#162638" opacity=".78" />
          <Snowfall amount={47} />
        </g>
      ) : (
        <g>
          <path d="M0 479H1200V507H0Z" fill="#283C55" />
          <path d="M0 482H1200" stroke="#FFE4AB" strokeWidth="4" strokeDasharray="5 8" />
          <Water uid={uid} y={506} shine={456} night />
          {many(44, (i) => {
            const x = 291 + noise(i + 760) * 344;
            const y = 514 + noise(i + 145) * 220;
            return <path d={`M${x} ${y}h${7 + noise(i + 64) * 33}`} stroke={i % 3 === 0 ? '#84D8E1' : '#F08DAA'} strokeWidth={2 + noise(i) * 4} opacity=".69" />;
          })}
          <use href={link(uid, 'boat')} transform="translate(915 581) scale(.88)" />
          <path d="M0 740Q343 709 607 746T1200 728V800H0Z" fill="#172A40" />
          <path d="M0 731Q343 700 607 737T1200 719" stroke="#718596" strokeWidth="5" fill="none" />
        </g>
      )}
    </g>
  );
}

function CoastalFlowers({ dense = false }: { dense?: boolean }) {
  return (
    <g>
      {many(dense ? 78 : 42, (i) => {
        const x = noise(i + 102) * 1200;
        const y = 696 + noise(i + 112) * 132;
        const h = 22 + noise(i + 807) * (dense ? 99 : 63);
        const lean = 9 + noise(i + 888) * 29;
        const flower = i % 3 === 0;
        return (
          <g>
            <path
              d={`M${x} ${y}q${-lean * 0.4} ${-h * 0.65} ${-lean} ${-h}`}
              stroke={i % 3 === 0 ? '#789F58' : '#477B4F'}
              strokeWidth={1 + noise(i) * 2.5}
              fill="none"
              strokeLinecap="round"
            />
            <path d={`M${x - lean * 0.3} ${y - h * 0.5}q-15 1-19-13q15 1 19 13Z`} fill="#89AD5D" />
            {flower && (
              <g transform={`translate(${x - lean} ${y - h}) scale(${0.6 + noise(i + 68) * 0.65})`}>
                {many(5, (j) => (
                  <ellipse
                    cy="-5"
                    rx="3.1"
                    ry="5.5"
                    transform={`rotate(${j * 72})`}
                    fill={i % 4 === 0 ? '#D5B9E2' : i % 5 === 0 ? '#F7C757' : '#FFF6D8'}
                  />
                ))}
                <circle r="3.1" fill="#D7A348" />
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

function SoyaMonument() {
  return (
    <g transform="translate(458 0)">
      <ellipse cx="41" cy="581" rx="222" ry="25" fill="#455E65" opacity=".33" />
      <path d="M-189 542H162L205 571H-218Z" fill="#526165" />
      <path d="M-218 571H205V584H-218Z" fill="#354B53" />
      <path d="M-170 527H147L174 546H-189Z" fill="#B2B5A8" />
      <path d="M-189 546H174V559H-189Z" fill="#697981" />
      <path d="M-138 526 0 168 142 526Z" fill="#C8D2D2" stroke="#526C75" strokeWidth="3" />
      <path d="M0 168 142 526 40 526Z" fill="#7B9099" />
      <path d="M0 168-138 526-92 526Z" fill="#E0E7E0" />
      <path d="M0 188 11 505H-91Z" fill="#AABCC1" />
      <path d="M-86 503-4 227 34 503Z" fill="#BBCAD0" />
      <path d="M0 170 3 502" stroke="#DDE9E6" strokeWidth="4" />
      <path d="M0 278 7 298 28 298 11 311 17 332 0 319-17 332-11 311-28 298-7 298Z" fill="#425B67" stroke="#F0F0DD" strokeWidth="2" />
      <path d="M0 281V317L-16 330-9 310-25 299H-6Z" fill="#E8DEAA" />
      <path d="M-74 431H79L91 490H-91Z" fill="#405A62" opacity=".95" />
      <text x="0" y="460" textAnchor="middle" fontSize="15.5" fontWeight="600" letterSpacing="1.5" fill="#F1E9CD">日本最北端の地</text>
      <text x="0" y="479" textAnchor="middle" fontSize="10.5" letterSpacing="2.4" fill="#DAE5DD">宗 谷 岬</text>
      <path d="M-137 526H141" stroke="#F5EEDB" strokeWidth="3" />
    </g>
  );
}

function Pumpkin({ uid }: { uid: string }) {
  const path = 'M0-107Q-32-131-64-104Q-100-113-125-74Q-153-36-141 16Q-133 59-97 77Q-61 99-25 84Q7 98 37 84Q87 98 113 67Q145 49 145-2Q143-53 116-78Q94-109 60-104Q32-123 0-107Z';
  return (
    <g transform="translate(742 500)">
      <ellipse cx="22" cy="86" rx="173" ry="24" fill="#385F66" opacity=".49" />
      <path d="M-15-99Q-24-128-13-151L12-177 31-169Q4-130 23-100Z" fill="#D5942F" stroke="#4F5130" strokeWidth="4" />
      <path d="M-8-106Q-15-128 6-148L18-166" stroke="#293A31" strokeWidth="7" fill="none" />
      <path d={path} fill="#F7C632" stroke="#7D672F" strokeWidth="3.5" />
      <path d="M-127-67Q-158 6-109 57Q-82 92-48 79Q-131 33-95-87ZM71-96Q140-70 144-4Q150 48 111 69Q84 93 50 81Q111 24 71-96Z" fill="#CC8F1D" opacity=".74" />
      <path d="M-62-103Q-104-9-64 77M-24-108Q-49 1-24 84M20-109Q48-1 27 86M63-104Q105-11 70 81" fill="none" stroke="#BE851B" strokeWidth="6" opacity=".68" />
      <path d={path} fill={paint(uid, 'dots')} />
      <path d="M-1-102Q-31-30-6 75M47-98Q76-36 52 74M-49-93Q-73-9-53 58" stroke="#191F24" strokeWidth="5.2" strokeDasharray="2 12" strokeLinecap="round" fill="none" />
      <path d="M-99-78Q-118-36-109-13M-39-91Q-45-59-43-42M38-98Q51-70 52-55" stroke="#FFF2A0" strokeWidth="5" strokeLinecap="round" opacity=".7" fill="none" />
    </g>
  );
}

function IslandCape({ guide, uid }: SceneProps) {
  const soya = guide.id === 'soya';
  const rebun = guide.id === 'rebun';
  const seaY = soya ? 377 : rebun ? 342 : 366;

  return (
    <g>
      {!soya && <CoastIslands y={seaY} />}
      {soya && (
        <path d="M690 378Q776 366 849 372L920 363 1001 370 1065 363 1200 373V379Z" fill="#608B9A" opacity=".46" />
      )}
      <Water uid={uid} y={seaY} shine={soya ? 854 : 362} />
      <use
        href={link(uid, 'boat')}
        transform={soya ? 'translate(946 415) scale(.64)' : rebun ? 'translate(300 444) scale(.53)' : 'translate(372 409) scale(.75)'}
      />
      <Birds uid={uid} x={soya ? 697 : 433} y={soya ? 211 : 205} />

      {soya ? (
        <>
          <path d="M0 510Q256 498 548 522T1200 506V800H0Z" fill="#B7BBAA" />
          <path d="M0 534Q256 520 548 543T1200 528" stroke="#DDE1CE" strokeWidth="13" fill="none" />
          <path d="M0 593H1200V800H0Z" fill="#C9C6AD" />
          {many(8, (i) => <path d={`M${i * 198 - 109} 800 580 530`} stroke="#8F9D91" strokeWidth="1.7" opacity=".68" />)}
          <path d="M0 630H1200M0 707H1200M0 786H1200" stroke="#939E91" strokeWidth="2" opacity=".6" />
          <SoyaMonument />
          <path d="M0 688Q157 639 299 702T631 737Q916 624 1200 623V800H0Z" fill="#5A865C" />
          <path d="M0 690Q174 638 302 704M635 737Q916 624 1200 623" stroke="#A6B671" strokeWidth="7" fill="none" />
          <CoastalFlowers />
        </>
      ) : rebun ? (
        <>
          <path d="M1200 309Q1012 357 946 430L859 503 674 550 632 690 1200 800Z" fill="#4C746D" />
          <path
            d="M475 609 524 532 570 493 610 404 637 359Q675 300 709 294Q742 273 766 297Q805 294 832 342L873 414 919 462 944 550 820 619 640 652Z"
            fill="#916E5A"
            stroke="#4C6663"
            strokeWidth="3"
          />
          <path d="M742 285Q785 284 813 325L831 396 884 469 910 547 800 587 787 451 753 400Z" fill="#5A6258" />
          <path d="M607 411 636 358 692 308 739 290 759 342 732 384 708 455 649 508 590 554Z" fill="#B08A6E" />
          <path d="M572 493 630 389 679 371 703 326 730 311 717 363 664 407 652 462 617 476Z" fill="#D0A477" opacity=".67" />
          <path
            d="M495 574Q550 519 579 483L617 390Q657 314 698 300Q735 277 764 290Q806 289 836 337L859 398 817 377 781 345 742 335 713 359 661 365 641 401 617 439 592 519Z"
            fill="#5F8E4D"
          />
          <path d="M642 367Q695 300 742 299Q787 292 820 336M588 473Q608 412 641 379" stroke="#9AB96A" strokeWidth="9" fill="none" />
          <path d="M0 593Q185 583 361 513Q433 489 540 553Q646 626 737 576Q897 511 1200 492V800H0Z" fill="#467C51" />
          <path d="M0 623Q152 584 334 555T652 619Q747 599 887 562T1200 531V800H0Z" fill="#6E9C56" />
          <path d="M-15 701Q230 630 404 645T807 611Q1000 560 1200 586" stroke="#A3BC68" strokeWidth="24" fill="none" opacity=".8" />
          <path d="M36 801Q374 685 537 700T836 627L1024 597" fill="none" stroke="#D2B67B" strokeWidth="16" />
          <CoastalFlowers dense />
        </>
      ) : (
        <>
          <path d="M-10 800 554 530 870 530 1168 800Z" fill="#B8B2A0" />
          <path d="M-10 800 554 530 870 530 1168 800Z" fill={paint(uid, 'stone')} opacity=".38" />
          <path d="M0 800 554 530H870L1168 800" stroke="#E7DFC7" strokeWidth="8" fill="none" />
          <path d="M286 800 649 530M928 800 813 530M241 681H1038M444 590H937M143 753H1113" stroke="#8B9185" strokeWidth="2.7" fill="none" />
          <path d="M0 800H1168L1183 814H0Z" fill="#526D73" />
          <Pumpkin uid={uid} />
          <path d="M0 767Q83 733 166 757L246 800H0ZM1085 800 1120 742 1200 710V800Z" fill="#637E72" />
        </>
      )}
    </g>
  );
}

function RiverBridge({ guide, uid }: SceneProps) {
  const uji = guide.id === 'asagiri';

  return (
    <g>
      <Ridges uid={uid} bottom={412} />
      <Water uid={uid} y={421} shine={uji ? 780 : 451} />
      <path d="M0 407Q297 391 540 425T1200 399V446Q900 430 663 447T0 438Z" fill="#38705E" />
      {many(18, (i) => (
        <use
          href={link(uid, 'bush')}
          transform={`translate(${i * 76 - 30} ${431 + noise(i + 68) * 15}) scale(${0.6 + noise(i + 35) * 0.72})`}
          color={i % 3 === 0 ? '#477F54' : '#367150'}
        />
      ))}
      {uji ? (
        <g>
          <path d="M0 525Q485 486 1200 383L1200 421Q479 524 0 566Z" fill="#70453A" />
          <path d="M0 524Q485 485 1200 382" stroke="#F2A17B" strokeWidth="11" fill="none" />
          {[119, 413, 742, 1033].map((x, i) => {
            const y = 541 - 0.112 * x;
            return (
              <g key={x}>
                <path d={`M${x - 18} ${y}v${88 - i * 13}h38V${y - 3}Z`} fill="#9B9D86" stroke="#576C68" strokeWidth="2" />
                <path d={`M${x - 25} ${y + 76 - i * 13}h52`} stroke="#B5C5AA" strokeWidth="11" />
                <path d={`M${x} ${y}v-91`} stroke="#923D33" strokeWidth="14" />
                <path d={`M${x - 2} ${y}v-92`} stroke="#D7533C" strokeWidth="8" />
                <circle cx={x} cy={y - 94} r="9" fill="#685F4B" />
                <path d={`M${x - 7} ${y - 97}q8-8 13 0`} stroke="#E3C173" strokeWidth="2.5" fill="none" />
              </g>
            );
          })}
          {many(28, (i) => {
            const x = i * 46 - 3;
            const y = 526 - 0.112 * x;
            return <path d={`M${x} ${y}v-61`} stroke="#BF4D37" strokeWidth="5.5" />;
          })}
          <path d="M-20 464Q507 409 1220 320M-20 494Q507 440 1220 350M-20 523Q507 469 1220 379" stroke="#A94235" strokeWidth="9" fill="none" />
          <path d="M-20 460Q507 405 1220 316M-20 490Q507 436 1220 346" stroke="#F8855D" strokeWidth="3" fill="none" />
          {many(28, (i) => {
            const x = noise(i + 631) * 1180;
            return <path d={`M${x} ${577 + noise(i + 75) * 87 - 0.066 * x}h${10 + noise(i + 98) * 49}`} stroke="#D57D55" strokeWidth="3.2" opacity=".44" />;
          })}
          <g transform="translate(393 637)">
            <path d="M0 0Q20-8 38 0Q18 13 0 0ZM31 3Q45-12 35-27Q47-36 55-27" stroke="#F7F0D9" strokeWidth="5" strokeLinecap="round" fill="#FAF6E8" />
            <path d="M54-27 73-24 55-22Z" fill="#CD9B53" />
            <path d="M11 6V30M25 6V31" stroke="#3C5E5B" strokeWidth="2" />
          </g>
        </g>
      ) : (
        <g>
          <path d="M836 400 850 184 866 184 886 405" stroke="#E3ECE6" strokeWidth="14" fill="none" />
          <path d="M0 397 1200 362" stroke="#D1D9CF" strokeWidth="11" />
          {many(8, (i) => (
            <path d={`M856 ${193 + i * 10}  ${473 + i * 46} ${382 - i * 1.5}M859 ${193 + i * 10} ${1150 - i * 33} 365`} stroke="#E7E9D9" strokeWidth="2" fill="none" />
          ))}
          <path d="M0 408H1200V442H0Z" fill="#919E9A" />
          <path d="M0 416H1200" stroke="#D2D3BD" strokeWidth="10" />
          {[-100, 279, 658, 1037].map((x) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <path d="M0 622V444H379V622H345Q330 481 190 481Q49 481 34 622Z" fill="#A6ADA0" />
              <path d="M34 620Q49 481 190 481Q330 481 345 620" stroke="#657E7D" strokeWidth="14" fill="none" />
              <path d="M28 620Q45 473 190 473Q334 473 351 620" stroke="#DBD6BB" strokeWidth="7" fill="none" />
              <path d="M0 439V609M379 439V609" stroke="#737F7A" strokeWidth="9" />
              {many(8, (i) => {
                const xx = 37 + i * 43;
                const end = 479 + Math.pow((xx - 189) / 156, 2) * 99;
                return <path d={`M${xx} 444V${end}`} stroke="#7C8B83" strokeWidth="6" />;
              })}
              <path d="M-17 610H24V627H-17ZM356 610H396V627H356Z" fill="#778D85" />
              <path d="M12 636Q190 689 367 636" stroke="#CED1B2" strokeWidth="10" fill="none" opacity=".34" />
            </g>
          ))}
          <path d="M0 385H1200M0 399H1200" stroke="#667C7A" strokeWidth="4" />
          {many(41, (i) => <path d={`M${i * 30} 384V414`} stroke="#6D827D" strokeWidth="3.5" />)}
          <path d="M0 382H1200" stroke="#E5D9B3" strokeWidth="4" />
        </g>
      )}
      <path d="M0 666Q116 590 252 682L412 800H0ZM1200 604Q1074 609 978 696L877 800H1200Z" fill="#3F7856" />
      {many(9, (i) => (
        <use
          href={link(uid, 'bush')}
          transform={`translate(${i < 5 ? i * 68 - 33 : 1006 + (i - 5) * 70} ${735 + noise(i + 116) * 88}) scale(${0.8 + noise(i + 520)})`}
          color={i % 2 === 0 ? '#487A46' : '#5D8E50'}
        />
      ))}
      <Birds uid={uid} x={245} y={199} />
    </g>
  );
}

function StreetFacade({
  uid,
  right = false,
  modern = false,
}: {
  uid: string;
  right?: boolean;
  modern?: boolean;
}) {
  return (
    <g transform={right ? 'translate(1200 0) scale(-1 1)' : undefined}>
      <path d="M0 75 492 305 502 480 0 740Z" fill={modern ? '#46536E' : '#A88460'} />
      <path d="M0 75 492 305 502 480 0 740Z" fill={paint(uid, modern ? 'night-windows' : 'lattice')} opacity={modern ? 0.88 : 0.78} />
      <path d="M0 270 484 339 495 468 0 692Z" fill={modern ? '#303A54' : '#6B503E'} />
      <path d="M0 281 484 347 496 458 0 682Z" fill={paint(uid, modern ? 'night-windows' : 'lattice')} />
      <path d="M0 257 503 329 483 355 0 310Z" fill={modern ? '#8C6576' : '#444D4E'} />
      <path d="M0 250 506 324 483 338 0 286Z" fill={modern ? '#D99A90' : '#79807A'} />
      {many(12, (i) => {
        const t = i / 12;
        const x = 15 + t * 486;
        return (
          <path
            d={`M${x} ${257 + t * 67}l${-9 + t * 5} ${30 - t * 18}`}
            stroke={modern ? '#71617A' : '#3E5051'}
            strokeWidth={5 - t * 2.8}
          />
        );
      })}
      {many(6, (i) => {
        const t = i / 6;
        const x = 35 + 505 * t;
        return (
          <g>
            <path
              d={`M${x} ${288 + t * 61}V${693 - t * 233}`}
              stroke={modern ? '#222E47' : '#493B31'}
              strokeWidth={17 - t * 10}
            />
            <path d={`M${x + 4} ${291 + t * 61}V${692 - t * 233}`} stroke={modern ? '#8A92A5' : '#C0A17A'} strokeWidth="2" opacity=".64" />
          </g>
        );
      })}
      <path d="M0 684 501 458 498 480 0 729Z" fill={modern ? '#657185' : '#ABA491'} />
      {!modern && (
        <g>
          <path d="M40 335 187 341 191 455 119 471 112 350 107 476 36 490Z" fill={right ? '#515E67' : '#8D4741'} />
          <path d="M43 338 189 345" stroke="#D2B681" strokeWidth="6" />
          <circle cx="77" cy="392" r="19" stroke="#F3E6BF" strokeWidth="3" fill="none" />
          <path d="M68 392H86M77 383V401" stroke="#E9D8A8" strokeWidth="2" />
        </g>
      )}
    </g>
  );
}

function StoneChurch({ uid }: { uid: string }) {
  return (
    <g>
      <path d="M149 483V320L278 227 443 304 488 466Z" fill="#E9E6D5" stroke="#728885" strokeWidth="2.5" />
      <path d="M135 325 271 211 459 300 440 315 277 243 153 342Z" fill="#4E7980" />
      <path d="M336 454V270L385 215 431 272V452Z" fill="#F4ECD8" stroke="#8E9E91" strokeWidth="2" />
      <path d="M339 269 385 173 431 269Z" fill="#507A80" />
      <path d="M385 171V145M374 156H396" stroke="#6A6760" strokeWidth="4" />
      <path d="M413 474V310L457 261 502 310V467Z" fill="#F8F1DB" stroke="#718880" strokeWidth="3" />
      <path d="M409 311 458 210 506 311Z" fill="#436F78" />
      <path d="M458 213V184M446 194H470" stroke="#705F4E" strokeWidth="4" />
      <path d="M431 326Q458 281 485 326V395H431Z" fill="#5A8891" stroke="#D6C9A5" strokeWidth="5" />
      <path d="M458 305V393M431 346H484" stroke="#CFDCBA" strokeWidth="3" />
      <path d="M427 467V421Q458 386 490 421V467Z" fill="#856A51" />
      {many(4, (i) => (
        <path
          d={`M${169 + i * 41} 393v-44q13-27 26 0v44Z`}
          fill={paint(uid, 'glass')}
          stroke="#C5CFB8"
          strokeWidth="3"
        />
      ))}
      <path d="M147 414H409M337 293H431" stroke="#BAC7AC" strokeWidth="6" />
    </g>
  );
}

function HistoricSlope({ guide, uid }: SceneProps) {
  const hakodate = guide.id === 'hakodate';
  const modern = guide.id === 'shimokita';
  const church = guide.id === 'kinenzaka';

  if (church) {
    return (
      <g>
        <CoastIslands y={348} />
        <Water uid={uid} y={348} shine={724} />
        <use href={link(uid, 'boat')} transform="translate(755 395) scale(.58)" />
        <Skyline uid={uid} base={468} night={false} scale={0.39} />
        <StoneChurch uid={uid} />
        <path d="M0 378 422 473 512 800H0ZM1200 311 792 441 741 800H1200Z" fill="#727E72" />
        <path d="M0 378 422 473 512 800H0ZM1200 311 792 441 741 800H1200Z" fill={paint(uid, 'stone')} />
        <Steps uid={uid} center={641} top={461} />
        <path d="M0 391 509 470 170 800M1200 320 784 458 1075 800" stroke="#C5BDA4" strokeWidth="16" fill="none" />
        <path d="M20 397 508 475M1180 329 788 460" stroke="#E7D5A9" strokeWidth="4" fill="none" />
        <path d="M794 311 1000 192 1200 209V390L816 444Z" fill="#C78C68" />
        <path d="M760 319 997 171 1200 198V227L1004 204 802 337Z" fill="#526E71" />
        <path d="M836 340 1165 266V346L837 411Z" fill={paint(uid, 'windows')} />
        <path d="M0 0H109Q73 218 186 356L90 436H0Z" fill="#345C4B" />
        {many(13, (i) => (
          <use
            href={link(uid, 'bush')}
            transform={`translate(${i % 2 === 0 ? noise(i) * 262 : 961 + noise(i + 41) * 250} ${242 + noise(i + 33) * 440}) scale(${0.9 + noise(i + 510) * 0.89})`}
            color={i % 3 === 0 ? '#699951' : '#396E4D'}
          />
        ))}
        <path d="M400 0Q623 159 1200 123M545 0Q807 121 1200 92" stroke="#4B6260" strokeWidth="2" fill="none" />
        <Birds uid={uid} x={688} y={230} />
      </g>
    );
  }

  if (hakodate) {
    return (
      <g>
        <path d="M0 293Q211 248 395 285T721 270Q953 236 1200 292V371H0Z" fill="#435F7D" />
        <Water uid={uid} y={297} shine={475} night />
        <use href={link(uid, 'boat')} transform="translate(458 326) scale(1.67)" />
        <path d="M0 355 453 354 756 350 1200 336V800H0Z" fill="#5D7184" />
        <Skyline uid={uid} base={404} night scale={0.39} />
        <path d="M510 374 701 374 1116 800H84Z" fill={paint(uid, 'road')} />
        <path d="M508 376 93 800M703 376 1110 800" stroke="#DDE9EC" strokeWidth="22" />
        <path d="M510 381 138 800M699 381 1064 800" stroke="#9EAAB1" strokeWidth="4" />
        <path d="M605 394 609 800" stroke="#E6DCC1" strokeWidth="4" strokeDasharray="20 28" opacity=".84" />
        <path d="M0 309 338 344 490 401 89 800H0ZM1200 285 899 329 715 397 1117 800H1200Z" fill="#344C65" />
        <path d="M0 309 338 344 490 401 89 800H0ZM1200 285 899 329 715 397 1117 800H1200Z" fill={paint(uid, 'night-windows')} />
        <path d="M0 568 466 391M1200 550 728 388" stroke="#E1ECF2" strokeWidth="32" />
        {[false, true].map((right) => (
          <g key={String(right)} transform={right ? 'translate(1200 0) scale(-1 1)' : undefined}>
            {many(7, (i) => {
              const t = Math.pow(i / 6, 1.45);
              const x = 486 - t * 469;
              const y = 393 + t * 346;
              const s = 0.33 + t * 0.95;
              return (
                <g transform={`translate(${x} ${y}) scale(${s})`}>
                  <path d="M0 0Q-11-109 3-220L-5-351M0-142-69-228-77-305M0-215 66-281 73-327M-1-254-43-297-45-343" stroke="#243D50" strokeWidth="12" fill="none" strokeLinecap="round" />
                  <path d="M-2-4Q-9-105 2-216L-6-348M-3-144-71-226M-2-214 62-279" stroke="#C5D8E6" strokeWidth="3" fill="none" />
                  <path d="M-34-309Q21-274-30-243T11-177Q34-136-16-108" stroke="#E8B779" strokeWidth="1.7" fill="none" />
                  {many(20, (j) => (
                    <circle
                      cx={(noise(j + 700) - 0.5) * (46 + j * 2)}
                      cy={-111 - j * 10}
                      r={2 + noise(j) * 2}
                      fill={j % 4 === 0 ? '#E9F7FF' : '#FFD790'}
                    />
                  ))}
                </g>
              );
            })}
          </g>
        ))}
        <path d="M310 667H421M481 667H557M645 667H734M797 667H890" stroke="#D4DCE0" strokeWidth="13" opacity=".8" />
        <Snowfall amount={73} />
      </g>
    );
  }

  return (
    <g>
      {modern ? (
        <Skyline uid={uid} base={426} night scale={1.03} />
      ) : (
        <Ridges uid={uid} bottom={405} />
      )}
      <path d="M0 775 516 407 686 407 1200 767V800H0Z" fill={paint(uid, 'road')} />
      <StreetFacade uid={uid} modern={modern} />
      <StreetFacade uid={uid} right modern={modern} />
      <path d="M0 738 502 463M1200 738 698 463" stroke={modern ? '#ACACB0' : '#D1C6AD'} strokeWidth="6" />
      <path d="M0 773 516 462M1200 773 680 462" stroke="#516665" strokeWidth="3" opacity=".65" />
      {many(9, (i) => {
        const t = Math.pow(i / 9, 1.8);
        const y = 477 + t * 339;
        return <path d={`M${462 - t * 479} ${y}H${747 + t * 480}`} stroke={modern ? '#8C7C86' : '#736F60'} strokeWidth="1.6" opacity=".49" />;
      })}
      {modern ? (
        <g>
          <path d="M279 542V279M900 537V279" stroke="#273B50" strokeWidth="21" />
          <path d="M286 538V280M893 536V280" stroke="#98A6AE" strokeWidth="5" />
          <path d="M251 291Q594 225 934 291L915 350Q587 305 265 350Z" fill="#863E57" stroke="#E3B6A5" strokeWidth="6" />
          <path d="M267 294Q587 242 920 294M274 338Q590 301 911 338" stroke="#F7D2AA" strokeWidth="3" fill="none" />
          <text x="593" y="307" textAnchor="middle" fontSize="37" fontWeight="700" letterSpacing="11" fill="#FFE9C6">下北沢一番街</text>
          <path d="M0 112 292 213 614 207 928 181 1200 105M0 145Q468 296 1200 115M219 116Q657 175 961 127" stroke="#202F43" strokeWidth="3.2" fill="none" />
          <path d="M220 0V452M958 0V435" stroke="#394660" strokeWidth="9" />
          <rect x="104" y="335" width="120" height="110" rx="6" fill="#39496A" stroke="#92D7D7" strokeWidth="4" />
          <circle cx="164" cy="390" r="36" fill="#263345" stroke="#EDC1A9" strokeWidth="4" />
          <circle cx="164" cy="390" r="23" fill="none" stroke="#A1929D" strokeWidth="2" />
          <circle cx="164" cy="390" r="11" fill="#EF967F" />
          <rect x="972" y="294" width="74" height="213" rx="4" fill="#7B425F" stroke="#FDB39B" strokeWidth="3" />
          {['音', '楽', '堂'].map((char, i) => (
            <text x="1009" y={345 + i * 58} key={char} textAnchor="middle" fontSize="34" fill="#FFDFB8">{char}</text>
          ))}
          <rect x="347" y="358" width="98" height="65" rx="3" fill="#364F6B" stroke="#A1E2DE" strokeWidth="2.5" />
          <text x="396" y="398" fontSize="19" fontWeight="700" fill="#C2EFF0" textAnchor="middle">LIVE</text>
          {many(24, (i) => {
            const x = 225 + noise(i + 812) * 750;
            return (
              <path
                d={`M${x} ${555 + noise(i + 72) * 216}l${(x - 600) * 0.07} ${11 + noise(i + 79) * 50}`}
                stroke={i % 3 === 0 ? '#84C6CD' : '#EA997D'}
                strokeWidth={2.5 + noise(i) * 6}
                opacity=".26"
              />
            );
          })}
        </g>
      ) : (
        <g>
          <path d="M372 351V227H462V258" stroke="#4F4539" strokeWidth="7" fill="none" />
          <path d="M458 246V264" stroke="#56452D" strokeWidth="3" />
          <ellipse cx="458" cy="306" rx="31" ry="48" fill="#B6533C" stroke="#6C4032" strokeWidth="3" />
          <rect x="441" y="256" width="34" height="8" rx="3" fill="#493B2D" />
          <rect x="442" y="350" width="32" height="8" rx="3" fill="#493B2D" />
          {many(7, (i) => (
            <path d={`M${431 + Math.abs(3 - i) * 3} ${275 + i * 10}h${54 - Math.abs(3 - i) * 6}`} stroke="#E9A772" strokeWidth="1.6" opacity=".75" />
          ))}
          <text x="458" y="316" fill="#FFEBC1" fontSize="25" textAnchor="middle" fontWeight="700">茶</text>
          <g transform="translate(817 334)">
            <path d="M-52 0H57V125L7 133V8H-1V136L-52 142Z" fill="#364F56" />
            <path d="M-51 8H57" stroke="#E7D8B2" strokeWidth="6" />
            <circle cx="-25" cy="48" r="13" fill="none" stroke="#DAC99E" strokeWidth="2.4" />
          </g>
          <path d="M75 0Q61 118 164 243M1150 0Q1086 124 1034 203" stroke="#4C6553" strokeWidth="17" fill="none" />
          {many(10, (i) => (
            <use href={link(uid, 'bush')} transform={`translate(${i < 5 ? 44 + i * 63 : 894 + (i - 5) * 83} ${126 + noise(i) * 92}) scale(1.22)`} color={i % 3 === 0 ? '#7D9C58' : '#4A7947'} />
          ))}
          <path d="M320 650 464 558 590 540 536 600ZM870 630 999 697 775 700Z" fill="#F1D495" opacity=".25" />
          <path d="M0 173Q427 253 1200 189" stroke="#54645E" strokeWidth="2" fill="none" />
        </g>
      )}
    </g>
  );
}

function SceneSubject({ guide, uid }: SceneProps) {
  switch (guide.svgSceneType) {
    case 'coastal-rail':
      return <CoastalRail guide={guide} uid={uid} />;
    case 'mountain-lake':
      return <MountainLake guide={guide} uid={uid} />;
    case 'shrine-stairs':
      return <ShrineStairs guide={guide} uid={uid} />;
    case 'canal-snow':
      return <CanalSnow guide={guide} uid={uid} />;
    case 'ferris-night':
      return <FerrisNight guide={guide} uid={uid} />;
    case 'island-cape':
      return <IslandCape guide={guide} uid={uid} />;
    case 'river-bridge':
      return <RiverBridge guide={guide} uid={uid} />;
    case 'historic-slope':
      return <HistoricSlope guide={guide} uid={uid} />;
  }
}

const SceneArtwork = React.memo(function SceneArtwork({ guide, uid }: SceneProps) {
  return (
    <>
      <SceneDefinitions guide={guide} uid={uid} />
      <g clipPath={paint(uid, 'art-boundary')} filter={paint(uid, 'film')}>
        <Sky guide={guide} uid={uid} />
        <SceneSubject guide={guide} uid={uid} />
        <rect width="1200" height="800" fill={paint(uid, 'vignette')} />
        <rect width="1200" height="800" fill={paint(uid, 'grain')} opacity=".6" />
      </g>
    </>
  );
});

function FilmFilter({ uid, film }: { uid: string; film: Film }) {
  return (
    <filter
      id={`${uid}-film`}
      x="0"
      y="0"
      width="1200"
      height="800"
      filterUnits="userSpaceOnUse"
      colorInterpolationFilters="sRGB"
    >
      <feColorMatrix in="SourceGraphic" type="matrix" values={film.matrix} result="graded" />
      {film.name === 'CineStill 800T' && (
        <>
          <feColorMatrix
            in="graded"
            type="matrix"
            values="0 0 0 0 1  0 0 0 0 0.15  0 0 0 0 0.045  0.65 1.55 0.35 0 -2.16"
            result="highlight"
          />
          <feGaussianBlur in="highlight" stdDeviation="6.5" result="halation" />
          <feBlend in="graded" in2="halation" mode="screen" />
        </>
      )}
    </filter>
  );
}

/** 对数螺旋每转过四分之一圈，半径按黄金比例缩放。 */
function goldenSpiral(
  crop: CropRect,
  point: PhotoGuideEntry['goldenPoint'],
): string {
  const cx = crop.x + crop.width * point[0];
  const cy = crop.y + crop.height * point[1];
  const sx = point[0] < 0.5 ? 1 : -1;
  const sy = point[1] < 0.5 ? 1 : -1;
  const portrait = crop.height > crop.width;
  const major = Math.max(crop.width, crop.height);
  const minor = Math.min(crop.width, crop.height);
  const baseRadius = Math.min(major * 0.59, minor * 0.94);
  const points: string[] = [];

  for (let i = 0; i <= 360; i += 1) {
    const angle = -Math.PI / 2 + (i / 360) * Math.PI * 6.5;
    const radius = baseRadius * Math.pow(PHI, (-2 * angle) / Math.PI);
    const u = Math.cos(angle) * radius;
    const v = Math.sin(angle) * radius;
    const x = cx + sx * (portrait ? v : u);
    const y = cy + sy * (portrait ? u : v);
    points.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return points.join(' ');
}

function CompositionLines({
  crop,
  guide,
  lines,
  uid,
}: {
  crop: CropRect;
  guide: PhotoGuideEntry;
  lines: GuideLines;
  uid: string;
}) {
  const { x, y, width: w, height: h } = crop;
  const right = x + w;
  const bottom = y + h;
  const focusX = x + w * guide.goldenPoint[0];
  const focusY = y + h * guide.goldenPoint[1];

  const path = React.useMemo(() => {
    if (lines.name === '三分法') {
      return [
        `M${x + w / 3} ${y}V${bottom}`,
        `M${x + (w * 2) / 3} ${y}V${bottom}`,
        `M${x} ${y + h / 3}H${right}`,
        `M${x} ${y + (h * 2) / 3}H${right}`,
      ].join(' ');
    }
    if (lines.name === '对角线') {
      return `M${x} ${y}L${right} ${bottom}M${right} ${y}L${x} ${bottom}`;
    }
    if (lines.name === '黄金螺旋') {
      return goldenSpiral({ x, y, width: w, height: h }, guide.goldenPoint);
    }
    return '';
  }, [x, y, w, h, bottom, right, guide.goldenPoint, lines.name]);

  if (lines.name === '无') return null;

  const spiral = lines.name === '黄金螺旋';
  const inset = Math.min(w, h) * 0.033;
  const length = Math.min(w, h) * 0.056;
  const corners = [
    `M${x + inset + length} ${y + inset}h-${length}v${length}`,
    `M${right - inset - length} ${y + inset}h${length}v${length}`,
    `M${x + inset + length} ${bottom - inset}h-${length}v-${length}`,
    `M${right - inset - length} ${bottom - inset}h${length}v-${length}`,
  ].join(' ');

  return (
    <g clipPath={paint(uid, 'crop')} pointerEvents="none" fill="none">
      {spiral && (
        <path
          d={`M${x + w * 0.382} ${y}V${bottom}M${x + w * 0.618} ${y}V${bottom}M${x} ${y + h * 0.382}H${right}M${x} ${y + h * 0.618}H${right}`}
          stroke="#FFF4D1"
          strokeOpacity=".49"
          strokeWidth=".9"
          strokeDasharray="5 5"
          vectorEffect="non-scaling-stroke"
        />
      )}
      <path
        d={path}
        stroke="#102332"
        strokeOpacity=".4"
        strokeWidth={spiral ? 3.4 : 2.3}
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={path}
        stroke={spiral ? '#FFE1A2' : '#FFFFFF'}
        strokeOpacity={spiral ? 0.96 : 0.77}
        strokeWidth={spiral ? 1.65 : 0.95}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      {spiral && (
        <>
          <circle cx={focusX} cy={focusY} r="13" stroke="#FFEBB6" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
          <circle cx={focusX} cy={focusY} r="3.5" fill="#FFE3A0" />
        </>
      )}
      <path d={corners} stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity=".92" vectorEffect="non-scaling-stroke" />
    </g>
  );
}

function Viewfinder({
  guide,
  format,
  film,
  lines,
  uid,
}: SceneProps & {
  format: Format;
  film: Film;
  lines: GuideLines;
}) {
  const crop = React.useMemo(() => cropFor(guide, format), [guide, format]);
  const description = `${guide.titleZh}，${format.name}，${lines.name}，${film.name}`;

  return (
    <figure className="clo-screen" data-format={format.short}>
      <svg
        className="clo-scene"
        viewBox={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={description}
        focusable="false"
        xmlns="http://www.w3.org/2000/svg"
      >
        <title>{description}</title>
        <desc>{guide.standingSpot}</desc>
        <defs>
          <clipPath id={`${uid}-art-boundary`}>
            <rect width={WIDTH} height={HEIGHT} />
          </clipPath>
          <clipPath id={`${uid}-crop`}>
            <rect {...crop} />
          </clipPath>
          <mask
            id={`${uid}-matte`}
            x="0"
            y="0"
            width={WIDTH}
            height={HEIGHT}
            maskUnits="userSpaceOnUse"
            maskContentUnits="userSpaceOnUse"
          >
            <rect width={WIDTH} height={HEIGHT} fill="#FFFFFF" />
            <rect {...crop} fill="#000000" />
          </mask>
          <FilmFilter uid={uid} film={film} />
        </defs>
        <SceneArtwork guide={guide} uid={uid} />
        <rect
          width={WIDTH}
          height={HEIGHT}
          fill="#020609"
          opacity=".945"
          mask={paint(uid, 'matte')}
          pointerEvents="none"
        />
        <CompositionLines crop={crop} guide={guide} lines={lines} uid={uid} />
        <rect
          {...crop}
          fill="none"
          stroke="#D9E5E8"
          strokeOpacity=".32"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
          pointerEvents="none"
        />
      </svg>
      <figcaption className="clo-sr">{description}</figcaption>
    </figure>
  );
}

function Setting<T extends Choice>({
  label,
  icon,
  options,
  selected,
  onSelect,
}: {
  label: string;
  icon: keyof typeof ICON_PATHS;
  options: readonly T[];
  selected: T;
  onSelect: (choice: T) => void;
}) {
  return (
    <label className="clo-setting">
      <span className="clo-setting-label">
        <Icon name={icon} size={14} />
        {label}
      </span>
      <span className="clo-setting-value" aria-hidden="true">
        {selected.color && (
          <span className="clo-film-dot" style={{ backgroundColor: selected.color }} />
        )}
        <span className="clo-setting-full">{selected.name}</span>
        <span className="clo-setting-short">{selected.short ?? selected.name}</span>
        <Icon name="down" size={14} />
      </span>
      <select
        aria-label={label}
        value={selected.name}
        onChange={(event) => {
          const next = options[event.currentTarget.selectedIndex];
          if (next) onSelect(next);
        }}
      >
        {options.map((option) => (
          <option key={option.name} value={option.name}>{option.name}</option>
        ))}
      </select>
    </label>
  );
}

function ExposureStrip({ guide }: { guide: PhotoGuideEntry }) {
  const items = [
    ['等效焦段', guide.focalLengthMm],
    ['光圈', guide.cameraRecipe.aperture],
    ['快门', guide.cameraRecipe.shutter],
    ['ISO', guide.cameraRecipe.iso],
    ['白平衡', guide.cameraRecipe.whiteBalance],
  ] as const;

  return (
    <dl className="clo-exposure" aria-label="建议曝光参数">
      {items.map(([name, value]) => (
        <div className="clo-exposure-cell" key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function GuideNotes({ guide }: { guide: PhotoGuideEntry }) {
  const [gx, gy] = guide.goldenPoint;

  return (
    <section className="clo-notes" aria-label="机位拍摄手册">
      <div className="clo-note-grid">
        <article className="clo-note">
          <h3><Icon name="location" size={17} />站位与构图</h3>
          <p>{guide.standingSpot}</p>
          <div className="clo-coordinate">
            <span>黄金点</span>
            <span>X {(gx * 100).toFixed(1)}%</span>
            <span>Y {(gy * 100).toFixed(1)}%</span>
          </div>
        </article>
        <article className="clo-note">
          <h3><Icon name="sun" size={17} />光线与时刻</h3>
          <p>{guide.lightingWindow}</p>
        </article>
      </div>

      <div className="clo-palette">
        <h3><Icon name="palette" size={17} />分镜色票</h3>
        <div className="clo-swatches">
          {guide.paletteHex.map((hex, index) => (
            <div key={hex} className="clo-swatch">
              <span className="clo-swatch-color" style={{ backgroundColor: hex }} />
              <span className="clo-swatch-label">
                <span>{index === 0 ? '暗部' : index === 1 ? '主色' : '高光'}</span>
                <code>{hex}</code>
              </span>
            </div>
          ))}
        </div>
      </div>

      <article className="clo-etiquette">
        <h3><Icon name="alert" size={16} />现场礼仪</h3>
        <p>{guide.etiquette}</p>
      </article>

      <p className="clo-footnote">
        矢量分镜用于预演构图。焦段按全画幅等效计算，强光与积雪环境请结合现场测光调整曝光。
      </p>
    </section>
  );
}

const useBrowserLayoutEffect =
  typeof window === 'undefined' ? React.useEffect : React.useLayoutEffect;

let scrollLockCount = 0;
let previousBodyOverflow = '';

function acquireScrollLock(): () => void {
  if (scrollLockCount === 0) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  scrollLockCount += 1;
  let released = false;

  return () => {
    if (released) return;
    released = true;
    scrollLockCount = Math.max(0, scrollLockCount - 1);
    if (scrollLockCount === 0) {
      document.body.style.overflow = previousBodyOverflow;
    }
  };
}

function GuideDialog({
  initialPoiId,
  onClose,
  onJumpToSpot,
}: CameraLensOverlayProps) {
  const reactId = React.useId();
  const uid = `clo-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const browseRef = React.useRef<HTMLButtonElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const pointerOutside = React.useRef(false);

  const [selectedId, setSelectedId] = React.useState(initialPoiId ?? '');
  const [query, setQuery] = React.useState('');
  const [region, setRegion] = React.useState('');
  const [season, setSeason] = React.useState('');
  const [browse, setBrowse] = React.useState(false);
  const [format, setFormat] = React.useState<Format>(FORMATS[1]);
  const [lines, setLines] = React.useState<GuideLines>(GUIDES[0]);
  const [film, setFilm] = React.useState<Film>(FILMS[0]);

  const filtered = React.useMemo(() => {
    const terms = query.trim().split(/\s+/).map(normalizeSearch).filter(Boolean);
    return CATALOG.filter(({ guide, search }) =>
      (!region || guide.region === region) &&
      (!season || guide.season === season) &&
      terms.every((term) => search.includes(term)),
    );
  }, [query, region, season]);

  const foundIndex = filtered.findIndex(({ guide }) => guide.poiId === selectedId);
  const activeIndex = foundIndex >= 0 ? foundIndex : 0;
  const active = filtered[activeIndex];
  const guide = active?.guide;
  const currentId = guide?.poiId;
  const hasFilters = Boolean(query || region || season);

  const resetFilters = () => {
    setQuery('');
    setRegion('');
    setSeason('');
  };

  const chooseSpot = (poiId: string) => {
    setSelectedId(poiId);
    if (browse) {
      setBrowse(false);
      browseRef.current?.focus({ preventScroll: true });
    }
  };

  const step = (direction: number) => {
    if (filtered.length < 2) return;
    const next = filtered[(activeIndex + direction + filtered.length) % filtered.length];
    if (next) chooseSpot(next.guide.poiId);
  };

  const dismiss = () => {
    if (browse) {
      setBrowse(false);
      browseRef.current?.focus({ preventScroll: true });
      return;
    }
    onClose();
  };

  useBrowserLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previousFocus = document.activeElement;
    const releaseLock = acquireScrollLock();

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }
    closeRef.current?.focus({ preventScroll: true });

    return () => {
      const focusInside = dialog.contains(document.activeElement);
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
      releaseLock();
      if (
        previousFocus instanceof HTMLElement &&
        previousFocus.isConnected &&
        (focusInside || document.activeElement === document.body)
      ) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  useBrowserLayoutEffect(() => {
    if (contentRef.current) contentRef.current.scrollTop = 0;
  }, [currentId]);

  useBrowserLayoutEffect(() => {
    const list = listRef.current;
    const selected = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !selected || list.clientHeight === 0) return;

    const top = selected.offsetTop;
    const bottom = top + selected.offsetHeight;
    if (top < list.scrollTop) {
      list.scrollTop = top;
    } else if (bottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = bottom - list.clientHeight;
    }
  }, [currentId, browse, query, region, season]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    if (event.nativeEvent.isComposing) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      dismiss();
      return;
    }

    if (event.key === 'Tab') {
      const nodes = Array.from(
        event.currentTarget.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]',
        ),
      ).filter((node) => node.getClientRects().length > 0);

      const first = nodes[0];
      const last = nodes[nodes.length - 1];

      if (first && last) {
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
      return;
    }

    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.matches('input,select,textarea') || target.isContentEditable)
    ) {
      return;
    }

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="clo-dialog"
      aria-modal="true"
      aria-labelledby={`${uid}-title`}
      onKeyDown={handleKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onPointerDown={(event) => {
        pointerOutside.current = event.target === event.currentTarget;
      }}
      onPointerCancel={() => { pointerOutside.current = false; }}
      onClick={(event) => {
        event.stopPropagation();
        if (event.currentTarget === event.target && pointerOutside.current) dismiss();
        pointerOutside.current = false;
      }}
    >
      <style>{LENS_STYLES}</style>
      <div className="clo-layout" data-browse={browse ? 'true' : 'false'}>
        <header className="clo-header">
          <div className="clo-brand">
            <div className="clo-brand-symbol"><Icon name="aperture" size={25} /></div>
            <div className="clo-brand-text">
              <h1 id={`${uid}-title`}>电影取景手册</h1>
              <span>JAPAN / CINEMATIC ATLAS</span>
            </div>
          </div>

          <button
            ref={browseRef}
            type="button"
            className="clo-browse-button"
            aria-label={browse ? '返回取景器' : '搜索或筛选机位'}
            aria-expanded={browse}
            aria-controls={`${uid}-catalog`}
            onClick={() => setBrowse((value) => !value)}
          >
            <Icon name={browse ? 'left' : 'search'} size={16} />
            {browse ? '取景' : '选机位'}
          </button>

          <div className="clo-header-actions">
            <div className="clo-stepper">
              <button
                type="button"
                className="clo-icon-button"
                aria-label="上一个机位"
                title="上一个机位 · ←"
                disabled={filtered.length < 2}
                onClick={() => step(-1)}
              >
                <Icon name="left" size={17} />
              </button>
              <span className="clo-counter" aria-live="polite" aria-atomic="true">
                <strong>{active ? formatNumber(activeIndex + 1) : '00'}</strong>
                <span>/</span>
                {formatNumber(filtered.length)}
              </span>
              <button
                type="button"
                className="clo-icon-button"
                aria-label="下一个机位"
                title="下一个机位 · →"
                disabled={filtered.length < 2}
                onClick={() => step(1)}
              >
                <Icon name="right" size={17} />
              </button>
            </div>
            <span className="clo-header-rule" />
            <button
              ref={closeRef}
              type="button"
              className="clo-icon-button clo-close"
              aria-label="关闭电影取景手册"
              title="关闭 · Esc"
              onClick={onClose}
            >
              <Icon name="close" size={21} />
            </button>
          </div>
        </header>

        <div className="clo-body">
          <aside
            id={`${uid}-catalog`}
            className="clo-catalog"
            aria-label="摄影机位索引"
          >
            <div className="clo-tools">
              <div className="clo-search">
                <Icon name="search" size={17} />
                <div className="clo-search-field">
                  {!query && <span aria-hidden="true">搜索地点、作品或日文名</span>}
                  <input
                    ref={searchRef}
                    type="text"
                    inputMode="search"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-label="搜索地点、作品或日文名"
                    value={query}
                    onChange={(event) => setQuery(event.currentTarget.value)}
                    onKeyDown={(event) => {
                      if (event.nativeEvent.isComposing) return;
                      if (event.key === 'Enter' && active) {
                        event.preventDefault();
                        chooseSpot(active.guide.poiId);
                        searchRef.current?.blur();
                      }
                    }}
                  />
                </div>
                {query && (
                  <button
                    className="clo-clear"
                    type="button"
                    aria-label="清空搜索"
                    onClick={() => {
                      setQuery('');
                      searchRef.current?.focus();
                    }}
                  >
                    <Icon name="close" size={15} />
                  </button>
                )}
              </div>

              <div className="clo-filter-row">
                <label className="clo-filter">
                  <select
                    aria-label="按地区筛选机位"
                    value={region}
                    onChange={(event) => setRegion(event.currentTarget.value)}
                  >
                    <option value="">全部地区</option>
                    {REGION_ORDER.map((id) => (
                      <option key={id} value={id}>{REGION_META[id].nameZh}</option>
                    ))}
                  </select>
                  <Icon name="down" size={14} />
                </label>
                <label className="clo-filter">
                  <select
                    aria-label="按季节筛选机位"
                    value={season}
                    onChange={(event) => setSeason(event.currentTarget.value)}
                  >
                    <option value="">冬夏双季</option>
                    <option value="winter">冬季</option>
                    <option value="summer">夏季</option>
                  </select>
                  <Icon name="down" size={14} />
                </label>
              </div>
            </div>

            <div className="clo-index-heading">
              <span>机位索引 <b>{formatNumber(filtered.length)}</b></span>
              {hasFilters ? (
                <button type="button" onClick={resetFilters}>
                  <Icon name="reset" size={13} />重置
                </button>
              ) : (
                <small>7 地区</small>
              )}
            </div>

            <div className="clo-list" ref={listRef}>
              {filtered.map(({ guide: entry, number }) => {
                const selected = currentId === entry.poiId;
                const title = entry.titleZh.split(' · ')[0] ?? entry.titleZh;
                return (
                  <button
                    type="button"
                    key={entry.id}
                    className="clo-list-item"
                    aria-current={selected ? 'true' : undefined}
                    aria-label={`${entry.titleZh}，${REGION_META[entry.region].nameZh}，${entry.workLabel}`}
                    onClick={() => chooseSpot(entry.poiId)}
                  >
                    <span className="clo-list-number">{number}</span>
                    <span className="clo-list-text">
                      <strong>{title}</strong>
                      <span>{REGION_META[entry.region].nameZh} · {entry.workLabel}</span>
                    </span>
                    <span className="clo-list-side">
                      <span className="clo-season-marker" data-season={entry.season}>
                        {entry.season === 'winter' ? '冬' : '夏'}
                      </span>
                      <span className="clo-mini-palette" aria-hidden="true">
                        {entry.paletteHex.map((color) => (
                          <i key={color} style={{ backgroundColor: color }} />
                        ))}
                      </span>
                    </span>
                  </button>
                );
              })}
              {!filtered.length && (
                <div className="clo-list-empty">
                  <Icon name="search" size={25} />
                  <p>没有匹配的机位</p>
                  <button type="button" onClick={resetFilters}>查看全部机位</button>
                </div>
              )}
            </div>

            <div className="clo-catalog-bottom">
              <span><kbd>←</kbd><kbd>→</kbd> 切换机位</span>
              <span><kbd>Esc</kbd> 关闭</span>
            </div>
          </aside>

          <div ref={contentRef} className="clo-content" role="region" aria-label="取景模拟与拍摄参数">
            {guide && active ? (
              <div className="clo-page">
                <div className="clo-place">
                  <div className="clo-place-text" aria-live="polite" aria-atomic="true">
                    <div className="clo-place-meta">
                      <span className="clo-cut">CUT {active.number}</span>
                      <span className="clo-meta-rule" />
                      <span>{REGION_META[guide.region].nameZh}</span>
                      <span className="clo-season" data-season={guide.season}>
                        {guide.season === 'winter' ? '冬景' : '夏景'}
                      </span>
                      <span className="clo-work">{guide.workLabel}</span>
                    </div>
                    <h2>{guide.titleZh}</h2>
                    <p lang="ja">{guide.titleJa}</p>
                  </div>
                  {onJumpToSpot && (
                    <button
                      type="button"
                      className="clo-jump"
                      aria-label={`查看${guide.titleZh}的地点详情`}
                      onClick={() => {
                        const poiId = guide.poiId;
                        onClose();
                        onJumpToSpot(poiId);
                      }}
                    >
                      <span className="clo-jump-long">查看地点详情</span>
                      <span className="clo-jump-short">详情</span>
                      <Icon name="arrow" size={16} />
                    </button>
                  )}
                </div>

                <div className="clo-camera">
                  <div className="clo-camera-top">
                    <span className="clo-live"><i /> LIVE VIEW</span>
                    <span>{format.short} <i className="clo-dot" /> {guide.focalLengthMm} EQ.</span>
                    <span className="clo-camera-mode">M <i className="clo-dot" /> {guide.cameraRecipe.whiteBalance}</span>
                  </div>

                  <Viewfinder
                    guide={guide}
                    format={format}
                    film={film}
                    lines={lines}
                    uid={uid}
                  />

                  <div className="clo-controls" role="group" aria-label="调整取景器">
                    <Setting<Format>
                      label="画幅"
                      icon="frame"
                      options={FORMATS}
                      selected={format}
                      onSelect={setFormat}
                    />
                    <Setting<GuideLines>
                      label="构图辅助线"
                      icon="grid"
                      options={GUIDES}
                      selected={lines}
                      onSelect={setLines}
                    />
                    <Setting<Film>
                      label="胶片色调"
                      icon="film"
                      options={FILMS}
                      selected={film}
                      onSelect={setFilm}
                    />
                  </div>
                </div>

                <ExposureStrip guide={guide} />
                <GuideNotes guide={guide} />
              </div>
            ) : (
              <div className="clo-empty">
                <div className="clo-empty-icon"><Icon name="aperture" size={43} /></div>
                <h2>没有匹配的机位</h2>
                <p>换一个地名、作品名或地区，再看看其他分镜。</p>
                <button type="button" className="clo-jump" onClick={resetFilters}>
                  <Icon name="reset" size={16} />恢复全部 24 处机位
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}

export function CameraLensOverlay(props: CameraLensOverlayProps) {
  if (!props.open) return null;
  return <GuideDialog key={props.initialPoiId ?? 'all'} {...props} />;
}

const LENS_STYLES = `
dialog.clo-dialog {
  --clo-bg: #10171e;
  --clo-panel: #141d26;
  --clo-raised: #1b2732;
  --clo-text: #e8edf0;
  --clo-dim: #99acba;
  --clo-muted: #8296a6;
  --clo-accent: #e8c08a;
  --clo-rule: rgba(177, 201, 220, .135);
  --clo-mono: "SFMono-Regular", Consolas, "Liberation Mono", monospace;
  position: fixed;
  inset: 0;
  width: min(1350px, calc(100vw - 54px));
  max-width: none;
  height: min(1030px, calc(100vh - 54px));
  height: min(1030px, calc(100dvh - 54px));
  max-height: none;
  margin: auto;
  padding: 0;
  border: 1px solid rgba(172, 196, 213, .22);
  border-radius: 20px;
  overflow: hidden;
  background: var(--clo-bg);
  color: var(--clo-text);
  box-shadow: 0 32px 100px rgba(0, 0, 0, .56), 0 2px 8px rgba(0, 0, 0, .2);
  color-scheme: dark;
  isolation: isolate;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
  font-size: 14px;
  line-height: 1.55;
  text-align: left;
  overscroll-behavior: contain;
  box-sizing: border-box;
  -webkit-font-smoothing: antialiased;
}
dialog.clo-dialog:not([open]) {
  display: none;
}
dialog.clo-dialog[open] {
  display: block;
  animation: clo-enter .22s cubic-bezier(.2, .7, .2, 1);
}
dialog.clo-dialog::backdrop {
  background: rgba(4, 9, 15, .79);
  -webkit-backdrop-filter: blur(9px);
  backdrop-filter: blur(9px);
}
@keyframes clo-enter {
  from { opacity: 0; transform: translateY(9px) scale(.992); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
.clo-dialog *,
.clo-dialog *::before,
.clo-dialog *::after {
  box-sizing: border-box;
}
.clo-dialog h1,
.clo-dialog h2,
.clo-dialog h3,
.clo-dialog p,
.clo-dialog dl,
.clo-dialog dt,
.clo-dialog dd,
.clo-dialog figure {
  margin: 0;
  padding: 0;
}
.clo-dialog button,
.clo-dialog input,
.clo-dialog select {
  margin: 0;
  font: inherit;
  color: inherit;
  letter-spacing: inherit;
  border: 0;
  outline: none;
  background: transparent;
  border-radius: 0;
  min-width: 0;
}
.clo-dialog button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  cursor: pointer;
  touch-action: manipulation;
  text-transform: none;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
  transition: color .16s ease, background-color .16s ease, border-color .16s ease;
}
.clo-dialog button:disabled {
  opacity: .35;
  cursor: default;
}
.clo-dialog button:focus-visible,
.clo-dialog select:focus-visible,
.clo-dialog input:focus-visible {
  outline: 2px solid var(--clo-accent);
  outline-offset: 2px;
}
.clo-dialog button svg,
.clo-dialog h3 svg,
.clo-dialog .clo-search > svg,
.clo-dialog .clo-setting svg,
.clo-dialog .clo-filter svg,
.clo-dialog .clo-brand-symbol svg {
  display: block;
  flex: 0 0 auto;
}
.clo-dialog .clo-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.clo-dialog .clo-layout {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
  height: 100%;
  width: 100%;
}
.clo-dialog .clo-header {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
  padding: 13px 20px 13px 23px;
  border-bottom: 1px solid var(--clo-rule);
  background: #141d25;
}
.clo-dialog .clo-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.clo-dialog .clo-brand-symbol {
  display: grid;
  place-items: center;
  flex: 0 0 40px;
  width: 40px;
  height: 40px;
  border: 1px solid rgba(232, 192, 138, .32);
  border-radius: 12px;
  background: rgba(226, 182, 115, .065);
  color: var(--clo-accent);
}
.clo-dialog .clo-brand-text {
  display: grid;
  gap: 1px;
  min-width: 0;
}
.clo-dialog .clo-brand-text h1 {
  font-size: 17px;
  font-weight: 650;
  line-height: 1.45;
  letter-spacing: .08em;
  color: #F0F2EF;
  white-space: nowrap;
}
.clo-dialog .clo-brand-text > span {
  font: 9px/1.4 var(--clo-mono);
  color: var(--clo-muted);
  letter-spacing: .165em;
  white-space: nowrap;
}
.clo-dialog .clo-header-actions,
.clo-dialog .clo-stepper {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
}
.clo-dialog .clo-header-actions {
  gap: 15px;
  margin-left: auto;
}
.clo-dialog .clo-stepper {
  gap: 4px;
}
.clo-dialog .clo-icon-button {
  width: 35px;
  height: 35px;
  flex: 0 0 35px;
  border-radius: 9px;
  color: #A9BBC7;
}
.clo-dialog .clo-icon-button:hover:not(:disabled) {
  background: rgba(183, 209, 227, .1);
  color: #FFFFFF;
}
.clo-dialog .clo-close {
  border: 1px solid var(--clo-rule);
}
.clo-dialog .clo-close:hover {
  color: #F1B4AA;
  background: rgba(220, 107, 93, .12);
}
.clo-dialog .clo-counter {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8px;
  min-width: 73px;
  font: 13px/1 var(--clo-mono);
  font-variant-numeric: tabular-nums;
  color: var(--clo-muted);
  white-space: nowrap;
}
.clo-dialog .clo-counter strong {
  font-size: 16px;
  color: var(--clo-accent);
  font-weight: 500;
}
.clo-dialog .clo-counter > span {
  opacity: .59;
}
.clo-dialog .clo-header-rule {
  width: 1px;
  height: 23px;
  background: var(--clo-rule);
}
.clo-dialog .clo-browse-button {
  display: none;
}
.clo-dialog .clo-body {
  display: grid;
  grid-template-columns: clamp(242px, 22vw, 300px) minmax(0, 1fr);
  min-height: 0;
  min-width: 0;
  overflow: hidden;
}
.clo-dialog .clo-catalog {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border-right: 1px solid var(--clo-rule);
  background: #121B23;
}
.clo-dialog .clo-tools {
  flex: 0 0 auto;
  padding: 19px 15px 0;
}
.clo-dialog .clo-search,
.clo-dialog .clo-filter {
  display: flex;
  align-items: center;
  min-width: 0;
  border-radius: 9px;
  border: 1px solid var(--clo-rule);
  background: #0F171E;
  color: var(--clo-dim);
}
.clo-dialog .clo-search {
  gap: 8px;
  height: 40px;
  padding: 0 10px;
}
.clo-dialog .clo-search:focus-within,
.clo-dialog .clo-filter:focus-within,
.clo-dialog .clo-setting:focus-within {
  border-color: var(--clo-accent);
  box-shadow: 0 0 0 2px rgba(232, 192, 138, .12);
}
.clo-dialog .clo-search-field {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  height: 100%;
}
.clo-dialog .clo-search-field > span {
  position: absolute;
  inset-inline: 0;
  font-size: 12px;
  color: #8B9CA9;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  pointer-events: none;
}
.clo-dialog .clo-search-field input {
  position: relative;
  width: 100%;
  height: 100%;
  padding: 0;
  font-size: 13px;
  color: #F0F3F3;
  outline: none;
  caret-color: var(--clo-accent);
}
.clo-dialog .clo-clear {
  flex: 0 0 23px;
  width: 23px;
  height: 23px;
  border-radius: 50%;
  color: var(--clo-dim);
}
.clo-dialog .clo-clear:hover {
  color: #fff;
  background: var(--clo-raised);
}
.clo-dialog .clo-filter-row {
  display: grid;
  grid-template-columns: minmax(0, 1.18fr) minmax(0, .92fr);
  gap: 8px;
  margin-top: 9px;
}
.clo-dialog .clo-filter {
  position: relative;
  height: 36px;
}
.clo-dialog .clo-filter > select {
  width: 100%;
  height: 100%;
  padding: 0 24px 0 10px;
  font-size: 12px;
  appearance: none;
  outline: none;
  cursor: pointer;
}
.clo-dialog .clo-filter > svg {
  position: absolute;
  right: 8px;
  pointer-events: none;
  color: var(--clo-muted);
}
.clo-dialog option {
  background: #1C2833;
  color: #F0F4F5;
}
.clo-dialog .clo-index-heading,
.clo-dialog .clo-catalog-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: 0 0 auto;
  color: var(--clo-muted);
  font-size: 11px;
}
.clo-dialog .clo-index-heading {
  min-height: 47px;
  padding: 10px 18px 7px;
  letter-spacing: .07em;
}
.clo-dialog .clo-index-heading b {
  margin-left: 3px;
  font: 11px var(--clo-mono);
  color: var(--clo-accent);
}
.clo-dialog .clo-index-heading small {
  font-size: 11px;
  letter-spacing: 0;
}
.clo-dialog .clo-index-heading button {
  min-height: 26px;
  gap: 5px;
  color: var(--clo-accent);
}
.clo-dialog .clo-list,
.clo-dialog .clo-content {
  min-height: 0;
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #3C4E5D transparent;
  -webkit-overflow-scrolling: touch;
}
.clo-dialog .clo-list::-webkit-scrollbar,
.clo-dialog .clo-content::-webkit-scrollbar {
  width: 6px;
}
.clo-dialog .clo-list::-webkit-scrollbar-thumb,
.clo-dialog .clo-content::-webkit-scrollbar-thumb {
  background: #394C5B;
  border-radius: 8px;
}
.clo-dialog .clo-list {
  position: relative;
  flex: 1 1 auto;
  padding: 0 9px 12px;
}
.clo-dialog .clo-list-item {
  position: relative;
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr) 25px;
  gap: 8px;
  align-items: center;
  width: 100%;
  min-height: 63px;
  padding: 10px 9px;
  margin-bottom: 3px;
  border: 1px solid transparent;
  border-radius: 10px;
  text-align: left;
}
.clo-dialog .clo-list-item:hover {
  background: #1B2833;
}
.clo-dialog .clo-list-item[aria-current="true"] {
  border-color: rgba(228, 184, 123, .22);
  background: linear-gradient(102deg, rgba(226, 185, 125, .14), rgba(226, 185, 125, .045));
}
.clo-dialog .clo-list-item[aria-current="true"]::before {
  content: "";
  position: absolute;
  left: 0;
  top: 14px;
  bottom: 14px;
  width: 2px;
  border-radius: 2px;
  background: var(--clo-accent);
}
.clo-dialog .clo-list-number {
  color: #718896;
  font: 11px/1.2 var(--clo-mono);
  text-align: center;
}
.clo-dialog .clo-list-text {
  display: grid;
  min-width: 0;
  gap: 4px;
}
.clo-dialog .clo-list-text strong,
.clo-dialog .clo-list-text > span {
  display: block;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.clo-dialog .clo-list-text strong {
  font-size: 13px;
  line-height: 1.45;
  color: #DDE6EB;
  font-weight: 550;
}
.clo-dialog .clo-list-text > span {
  color: #8DA1AE;
  font-size: 10.5px;
  line-height: 1.45;
}
.clo-dialog .clo-list-item[aria-current="true"] .clo-list-number,
.clo-dialog .clo-list-item[aria-current="true"] .clo-list-text strong {
  color: var(--clo-accent);
}
.clo-dialog .clo-list-side {
  display: grid;
  place-items: center;
  gap: 7px;
}
.clo-dialog .clo-season-marker {
  font-size: 11px;
  line-height: 1.2;
}
.clo-dialog [data-season="winter"] {
  color: #A6CEE6;
}
.clo-dialog [data-season="summer"] {
  color: #8BD2B5;
}
.clo-dialog .clo-mini-palette {
  display: flex;
  border-radius: 2px;
  overflow: hidden;
}
.clo-dialog .clo-mini-palette i {
  display: block;
  width: 7px;
  height: 4px;
}
.clo-dialog .clo-catalog-bottom {
  padding: 14px 19px;
  border-top: 1px solid var(--clo-rule);
  font-size: 10.5px;
}
.clo-dialog .clo-catalog-bottom > span {
  display: flex;
  align-items: center;
  gap: 4px;
}
.clo-dialog kbd {
  font: 10px/1.3 var(--clo-mono);
  border: 1px solid #3A4C59;
  border-radius: 4px;
  padding: 2px 4px;
  color: #A4B6C2;
}
.clo-dialog .clo-content {
  background: var(--clo-bg);
}
.clo-dialog .clo-page {
  width: 100%;
  min-width: 0;
  max-width: 1100px;
  margin: 0 auto;
  padding: 22px 26px 25px;
}
.clo-dialog .clo-place {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  min-width: 0;
  margin-bottom: 17px;
}
.clo-dialog .clo-place-text {
  display: grid;
  gap: 5px;
  min-width: 0;
}
.clo-dialog .clo-place-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  min-width: 0;
  gap: 7px;
  color: #A2B5C1;
  font-size: 11px;
  line-height: 1.5;
}
.clo-dialog .clo-cut {
  font: 11px/1.4 var(--clo-mono);
  letter-spacing: .08em;
  color: var(--clo-accent);
  white-space: nowrap;
}
.clo-dialog .clo-meta-rule {
  width: 1px;
  height: 11px;
  background: #42515B;
  margin: 0 2px;
}
.clo-dialog .clo-season {
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 10px;
  white-space: nowrap;
}
.clo-dialog .clo-season[data-season="winter"] {
  background: rgba(132, 194, 231, .11);
}
.clo-dialog .clo-season[data-season="summer"] {
  background: rgba(95, 200, 155, .11);
}
.clo-dialog .clo-work {
  overflow-wrap: anywhere;
  color: #A7B6C2;
}
.clo-dialog .clo-place h2 {
  color: #F0F2ED;
  font-size: clamp(20px, 1.8vw, 27px);
  font-weight: 650;
  line-height: 1.4;
  letter-spacing: .028em;
  overflow-wrap: anywhere;
}
.clo-dialog .clo-place p {
  color: #94A8B6;
  font-family: "Hiragino Sans", "Yu Gothic", "Noto Sans JP", sans-serif;
  font-size: 12px;
  letter-spacing: .045em;
  overflow-wrap: anywhere;
}
.clo-dialog .clo-jump {
  display: inline-flex;
  gap: 7px;
  flex: 0 0 auto;
  align-items: center;
  padding: 10px 14px;
  min-height: 40px;
  border: 1px solid rgba(232, 192, 138, .42);
  border-radius: 9px;
  background: rgba(232, 192, 138, .08);
  font-size: 12px;
  font-weight: 550;
  line-height: 1.4;
  color: var(--clo-accent);
  white-space: nowrap;
}
.clo-dialog .clo-jump:hover {
  border-color: #E4BF8D;
  background: #E4BF8D;
  color: #19232A;
}
.clo-dialog .clo-jump-short {
  display: none;
}
.clo-dialog .clo-camera {
  width: 100%;
  min-width: 0;
  overflow: hidden;
  border: 1px solid rgba(162, 189, 206, .2);
  border-radius: 14px;
  background: #0A1016;
  box-shadow: 0 9px 29px rgba(0, 0, 0, .19), inset 0 1px rgba(255, 255, 255, .025);
}
.clo-dialog .clo-camera-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
  padding: 9px 13px;
  color: #92A7B5;
  font: 10px/1.4 var(--clo-mono);
  letter-spacing: .08em;
  font-variant-numeric: tabular-nums;
}
.clo-dialog .clo-camera-top > span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}
.clo-dialog .clo-live {
  color: #9CBEAE;
}
.clo-dialog .clo-live > i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #97D9AC;
  box-shadow: 0 0 7px rgba(151, 217, 172, .46);
}
.clo-dialog .clo-dot {
  width: 2.5px;
  height: 2.5px;
  border-radius: 50%;
  background: currentColor;
  opacity: .7;
}
.clo-dialog .clo-screen {
  position: relative;
  width: 100%;
  min-width: 0;
  aspect-ratio: 16 / 9;
  max-height: clamp(310px, 48vh, 550px);
  max-height: clamp(310px, 48dvh, 550px);
  overflow: hidden;
  background: #03070A;
  isolation: isolate;
}
.clo-dialog .clo-screen[data-format="4:5"] {
  aspect-ratio: 3 / 2;
  max-height: clamp(340px, 55vh, 650px);
  max-height: clamp(340px, 55dvh, 650px);
}
.clo-dialog .clo-scene {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  max-width: none;
  height: 100%;
  max-height: none;
  overflow: hidden;
  user-select: none;
}
.clo-dialog .clo-scene text {
  font-family: "Hiragino Sans", "Yu Gothic", "Microsoft YaHei", "Noto Sans JP", sans-serif;
}
.clo-dialog .clo-controls {
  display: grid;
  grid-template-columns: minmax(0, 1.24fr) minmax(0, .91fr) minmax(0, 1.08fr);
  gap: 8px;
  min-width: 0;
  padding: 11px;
  border-top: 1px solid rgba(201, 216, 225, .08);
}
.clo-dialog .clo-setting {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  min-height: 62px;
  padding: 9px 12px;
  border: 1px solid rgba(168, 193, 208, .14);
  border-radius: 8px;
  background: #15202A;
  cursor: pointer;
  transition: background-color .16s ease, border-color .16s ease;
}
.clo-dialog .clo-setting:hover {
  background: #1C2A36;
  border-color: rgba(203, 217, 229, .27);
}
.clo-dialog .clo-setting > select {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  appearance: none;
  cursor: pointer;
}
.clo-dialog .clo-setting-label {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: #93A9B9;
  line-height: 1.35;
  white-space: nowrap;
}
.clo-dialog .clo-setting-value {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 7px;
  font-size: 13px;
  line-height: 1.45;
  color: #E9EEEF;
  font-weight: 550;
  white-space: nowrap;
}
.clo-dialog .clo-setting-value > svg {
  margin-left: auto;
  color: #9EAFBA;
}
.clo-dialog .clo-setting-full,
.clo-dialog .clo-setting-short {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.clo-dialog .clo-setting-short {
  display: none;
}
.clo-dialog .clo-film-dot {
  flex: 0 0 8px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  box-shadow: 0 0 0 2px rgba(255, 255, 255, .07);
}
.clo-dialog .clo-exposure {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  min-width: 0;
  margin-top: 14px;
  padding: 14px 0;
  border: 1px solid var(--clo-rule);
  border-radius: 12px;
  background: #151F29;
}
.clo-dialog .clo-exposure-cell {
  display: grid;
  gap: 5px;
  min-width: 0;
  padding: 2px 8px;
  text-align: center;
  border-left: 1px solid var(--clo-rule);
}
.clo-dialog .clo-exposure-cell:first-child {
  border-left: 0;
}
.clo-dialog .clo-exposure-cell dt {
  color: #94A8B6;
  font-size: 11px;
  line-height: 1.4;
  letter-spacing: .05em;
}
.clo-dialog .clo-exposure-cell dd {
  font: 500 clamp(15px, 1.4vw, 20px)/1.35 var(--clo-mono);
  color: #EFF3F2;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.clo-dialog .clo-exposure-cell:first-child dd {
  color: var(--clo-accent);
}
.clo-dialog .clo-notes {
  display: grid;
  gap: 20px;
  min-width: 0;
  margin-top: 24px;
}
.clo-dialog .clo-note-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 25px;
}
.clo-dialog .clo-note {
  min-width: 0;
}
.clo-dialog .clo-notes h3 {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #E1E9ED;
  font-size: 14px;
  line-height: 1.5;
  font-weight: 600;
  letter-spacing: .035em;
}
.clo-dialog .clo-notes h3 > svg {
  color: var(--clo-accent);
}
.clo-dialog .clo-note p,
.clo-dialog .clo-etiquette p {
  font-size: 13px;
  line-height: 1.95;
  letter-spacing: .015em;
  overflow-wrap: anywhere;
}
.clo-dialog .clo-note p {
  margin: 8px 0 0;
  color: #B5C4CE;
}
.clo-dialog .clo-coordinate {
  display: flex;
  gap: 9px;
  flex-wrap: wrap;
  align-items: center;
  margin-top: 11px;
  color: #94A8B6;
  font: 11px/1.5 var(--clo-mono);
}
.clo-dialog .clo-coordinate > span:first-child {
  color: var(--clo-accent);
  font-family: inherit;
}
.clo-dialog .clo-coordinate > span:not(:first-child) {
  padding: 2px 6px;
  border-radius: 4px;
  background: #1A2732;
}
.clo-dialog .clo-palette {
  display: grid;
  grid-template-columns: minmax(94px, auto) minmax(0, 1fr);
  align-items: center;
  gap: 19px;
  padding-top: 17px;
  border-top: 1px solid var(--clo-rule);
}
.clo-dialog .clo-swatches {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
  min-width: 0;
}
.clo-dialog .clo-swatch {
  display: grid;
  gap: 6px;
  min-width: 0;
}
.clo-dialog .clo-swatch-color {
  display: block;
  width: 100%;
  height: 25px;
  border: 1px solid rgba(255, 255, 255, .1);
}
.clo-dialog .clo-swatch:first-child .clo-swatch-color {
  border-radius: 7px 0 0 7px;
}
.clo-dialog .clo-swatch:last-child .clo-swatch-color {
  border-radius: 0 7px 7px 0;
}
.clo-dialog .clo-swatch-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
  color: #91A4B2;
  font-size: 10px;
}
.clo-dialog .clo-swatch-label code {
  padding: 0;
  background: transparent;
  color: #B9C9D1;
  white-space: nowrap;
  font: 11px/1.3 var(--clo-mono);
  user-select: all;
}
.clo-dialog .clo-etiquette {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  align-items: start;
  gap: 15px;
  padding: 15px 17px;
  border-radius: 10px;
  border: 1px solid rgba(222, 112, 103, .25);
  border-left: 3px solid #DB796E;
  background: rgba(179, 74, 66, .095);
}
.clo-dialog .clo-etiquette h3 {
  margin-top: 2px;
  color: #F1A197;
  font-size: 13px;
  white-space: nowrap;
}
.clo-dialog .clo-etiquette h3 > svg {
  color: #ED9388;
}
.clo-dialog .clo-etiquette p {
  color: #D8BDB8;
}
.clo-dialog .clo-footnote {
  color: #8398A7;
  font-size: 11px;
  line-height: 1.8;
  text-align: center;
}
.clo-dialog .clo-list-empty,
.clo-dialog .clo-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 13px;
  min-width: 0;
  padding: 26px 16px;
  text-align: center;
  color: var(--clo-dim);
}
.clo-dialog .clo-list-empty {
  min-height: 185px;
  font-size: 13px;
}
.clo-dialog .clo-list-empty button {
  min-height: 36px;
  color: var(--clo-accent);
  font-size: 12px;
}
.clo-dialog .clo-empty {
  min-height: 100%;
}
.clo-dialog .clo-empty h2 {
  color: #E4ECEE;
  font-size: 22px;
}
.clo-dialog .clo-empty p {
  color: #A2B4BE;
  margin-bottom: 7px;
  font-size: 13px;
}
.clo-dialog .clo-empty-icon {
  display: grid;
  place-items: center;
  width: 82px;
  height: 82px;
  border: 1px solid var(--clo-rule);
  border-radius: 50%;
  color: var(--clo-accent);
  background: #19252F;
}
@media (max-width: 1100px) {
  dialog.clo-dialog {
    width: calc(100vw - 32px);
    height: calc(100vh - 32px);
    height: calc(100dvh - 32px);
    border-radius: 16px;
  }
  .clo-dialog .clo-body {
    grid-template-columns: 244px minmax(0, 1fr);
  }
  .clo-dialog .clo-page {
    padding: 18px 19px 24px;
  }
  .clo-dialog .clo-setting {
    padding-inline: 10px;
  }
  .clo-dialog .clo-setting-value {
    font-size: 12px;
  }
  .clo-dialog .clo-note-grid {
    gap: 19px;
  }
  .clo-dialog .clo-screen {
    max-height: 46vh;
    max-height: 46dvh;
  }
  .clo-dialog .clo-jump {
    padding-inline: 11px;
  }
}
@media (min-width: 761px) and (max-width: 939px) {
  .clo-dialog .clo-body {
    grid-template-columns: 218px minmax(0, 1fr);
  }
  .clo-dialog .clo-tools {
    padding-inline: 10px;
  }
  .clo-dialog .clo-list {
    padding-inline: 5px;
  }
  .clo-dialog .clo-list-item {
    grid-template-columns: 21px minmax(0, 1fr) 22px;
    gap: 5px;
    padding-inline: 7px;
  }
  .clo-dialog .clo-list-text strong {
    font-size: 12px;
  }
  .clo-dialog .clo-filter > select {
    padding-left: 7px;
    font-size: 11px;
  }
  .clo-dialog .clo-filter > svg {
    right: 5px;
  }
  .clo-dialog .clo-catalog-bottom {
    padding-inline: 11px;
  }
  .clo-dialog .clo-page {
    padding-inline: 15px;
  }
  .clo-dialog .clo-jump-long {
    display: none;
  }
  .clo-dialog .clo-jump-short {
    display: inline;
  }
  .clo-dialog .clo-controls {
    grid-template-columns: minmax(0, .87fr) minmax(0, .91fr) minmax(0, 1.22fr);
  }
  .clo-dialog .clo-setting-full {
    display: none;
  }
  .clo-dialog .clo-setting-short {
    display: inline;
  }
  .clo-dialog .clo-note-grid {
    grid-template-columns: 1fr;
  }
  .clo-dialog .clo-palette {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .clo-dialog .clo-etiquette {
    grid-template-columns: 1fr;
    gap: 6px;
  }
}
@media (max-width: 760px) {
  dialog.clo-dialog {
    width: 100%;
    max-width: 100%;
    height: 100vh;
    height: 100dvh;
    max-height: 100dvh;
    inset: 0;
    margin: 0;
    border: 0;
    border-radius: 0;
  }
  .clo-dialog .clo-layout {
    padding-top: env(safe-area-inset-top, 0px);
    padding-left: env(safe-area-inset-left, 0px);
    padding-right: env(safe-area-inset-right, 0px);
  }
  .clo-dialog .clo-header {
    gap: 12px;
    padding: 11px 15px;
  }
  .clo-dialog .clo-brand {
    gap: 9px;
  }
  .clo-dialog .clo-brand-symbol {
    flex-basis: 34px;
    width: 34px;
    height: 34px;
    border-radius: 9px;
  }
  .clo-dialog .clo-brand-symbol svg {
    width: 22px;
    height: 22px;
  }
  .clo-dialog .clo-brand-text h1 {
    font-size: 16px;
    letter-spacing: .035em;
  }
  .clo-dialog .clo-brand-text > span {
    display: none;
  }
  .clo-dialog .clo-browse-button {
    display: inline-flex;
    flex: 0 0 auto;
    gap: 5px;
    min-height: 35px;
    padding: 0 10px;
    border: 1px solid var(--clo-rule);
    border-radius: 8px;
    background: #1D2A34;
    color: #D8E2E7;
    font-size: 12px;
    white-space: nowrap;
  }
  .clo-dialog .clo-browse-button[aria-expanded="true"] {
    color: var(--clo-accent);
    border-color: rgba(232, 192, 138, .4);
  }
  .clo-dialog .clo-header-actions {
    gap: 8px;
  }
  .clo-dialog .clo-header-rule {
    display: none;
  }
  .clo-dialog .clo-body {
    display: flex;
    flex-direction: column;
    width: 100%;
    min-height: 0;
  }
  .clo-dialog .clo-catalog {
    display: none;
    flex: 1 1 auto;
    width: 100%;
    height: 100%;
    border-right: 0;
  }
  .clo-dialog .clo-layout[data-browse="true"] .clo-catalog {
    display: flex;
  }
  .clo-dialog .clo-layout[data-browse="true"] .clo-content {
    display: none;
  }
  .clo-dialog .clo-content {
    flex: 1 1 auto;
    width: 100%;
  }
  .clo-dialog .clo-tools {
    padding: 15px 16px 0;
  }
  .clo-dialog .clo-search {
    height: 45px;
  }
  .clo-dialog .clo-search-field input {
    font-size: 16px;
  }
  .clo-dialog .clo-search-field > span {
    font-size: 13px;
  }
  .clo-dialog .clo-filter {
    height: 42px;
  }
  .clo-dialog .clo-filter > select {
    padding-left: 12px;
    font-size: 14px;
  }
  .clo-dialog .clo-index-heading {
    padding: 11px 19px 7px;
  }
  .clo-dialog .clo-list {
    padding-inline: 12px;
    padding-bottom: calc(20px + env(safe-area-inset-bottom, 0px));
  }
  .clo-dialog .clo-list-item {
    min-height: 68px;
    grid-template-columns: 30px minmax(0, 1fr) 32px;
    gap: 12px;
    padding: 10px;
  }
  .clo-dialog .clo-list-number {
    font-size: 13px;
  }
  .clo-dialog .clo-list-text strong {
    font-size: 15px;
  }
  .clo-dialog .clo-list-text > span {
    font-size: 12px;
  }
  .clo-dialog .clo-season-marker {
    font-size: 13px;
  }
  .clo-dialog .clo-mini-palette i {
    width: 9px;
    height: 5px;
  }
  .clo-dialog .clo-catalog-bottom {
    display: none;
  }
  .clo-dialog .clo-page {
    padding: 18px 17px calc(26px + env(safe-area-inset-bottom, 0px));
  }
  .clo-dialog .clo-screen {
    max-height: 52vh;
    max-height: 52dvh;
  }
  .clo-dialog .clo-screen[data-format="4:5"] {
    aspect-ratio: 1 / 1.08;
    max-height: 58vh;
    max-height: 58dvh;
  }
  .clo-dialog .clo-screen[data-format="3:2"] {
    aspect-ratio: 3 / 2;
  }
  .clo-dialog .clo-note-grid {
    gap: 19px;
  }
  .clo-dialog .clo-notes {
    gap: 18px;
    margin-top: 21px;
  }
  .clo-dialog .clo-place {
    gap: 10px;
    margin-bottom: 14px;
  }
  .clo-dialog .clo-place h2 {
    font-size: 21px;
  }
  .clo-dialog .clo-place-meta {
    gap: 6px;
  }
  .clo-dialog .clo-exposure-cell dd {
    font-size: 17px;
  }
  .clo-dialog .clo-jump {
    min-height: 39px;
  }
}
@media (max-width: 560px) {
  .clo-dialog .clo-header {
    gap: 8px;
    padding: 10px 12px;
  }
  .clo-dialog .clo-brand {
    gap: 7px;
  }
  .clo-dialog .clo-brand-text h1 {
    font-size: 14px;
    letter-spacing: .02em;
  }
  .clo-dialog .clo-brand-symbol {
    width: 30px;
    height: 30px;
    flex-basis: 30px;
    border-radius: 8px;
  }
  .clo-dialog .clo-brand-symbol svg {
    width: 20px;
    height: 20px;
  }
  .clo-dialog .clo-browse-button {
    min-height: 34px;
    padding: 0 8px;
    gap: 4px;
    font-size: 11.5px;
  }
  .clo-dialog .clo-stepper {
    gap: 0;
  }
  .clo-dialog .clo-counter {
    gap: 4px;
    min-width: 48px;
    font-size: 10px;
  }
  .clo-dialog .clo-counter strong {
    font-size: 13px;
  }
  .clo-dialog .clo-icon-button {
    flex-basis: 32px;
    width: 32px;
    height: 35px;
    border-radius: 7px;
  }
  .clo-dialog .clo-close {
    width: 34px;
    flex-basis: 34px;
  }
  .clo-dialog .clo-header-actions {
    gap: 4px;
  }
  .clo-dialog .clo-page {
    padding: 15px 13px calc(24px + env(safe-area-inset-bottom, 0px));
  }
  .clo-dialog .clo-place {
    align-items: center;
    gap: 9px;
    margin-bottom: 13px;
  }
  .clo-dialog .clo-place-text {
    gap: 4px;
  }
  .clo-dialog .clo-place-meta {
    font-size: 10px;
    column-gap: 6px;
    row-gap: 4px;
  }
  .clo-dialog .clo-place-meta .clo-cut {
    font-size: 10px;
  }
  .clo-dialog .clo-work {
    flex-basis: 100%;
    font-size: 10.5px;
    line-height: 1.5;
  }
  .clo-dialog .clo-place h2 {
    font-size: 18px;
    line-height: 1.45;
    letter-spacing: .01em;
  }
  .clo-dialog .clo-place p {
    font-size: 11px;
    letter-spacing: .02em;
  }
  .clo-dialog .clo-jump {
    padding: 8px 10px;
    gap: 4px;
    border-radius: 8px;
  }
  .clo-dialog .clo-jump-long {
    display: none;
  }
  .clo-dialog .clo-jump-short {
    display: inline;
  }
  .clo-dialog .clo-camera {
    border-radius: 11px;
  }
  .clo-dialog .clo-camera-top {
    padding: 8px 10px;
    gap: 6px;
    font-size: 9px;
    letter-spacing: .04em;
  }
  .clo-dialog .clo-camera-top > span {
    gap: 5px;
  }
  .clo-dialog .clo-live > i {
    width: 5px;
    height: 5px;
  }
  .clo-dialog .clo-screen {
    aspect-ratio: 3 / 2;
    max-height: none;
  }
  .clo-dialog .clo-screen[data-format="2.39:1"] {
    aspect-ratio: 16 / 9;
  }
  .clo-dialog .clo-controls {
    grid-template-columns: minmax(0, .85fr) minmax(0, .92fr) minmax(0, 1.32fr);
    padding: 7px;
    gap: 5px;
  }
  .clo-dialog .clo-setting {
    min-height: 58px;
    padding: 8px 8px;
    gap: 6px;
    border-radius: 7px;
  }
  .clo-dialog .clo-setting-label {
    font-size: 10px;
    gap: 4px;
  }
  .clo-dialog .clo-setting-label > svg {
    width: 12px;
    height: 12px;
  }
  .clo-dialog .clo-setting-value {
    gap: 4px;
    font-size: 12px;
    line-height: 1.4;
  }
  .clo-dialog .clo-setting-value > svg {
    width: 12px;
    height: 12px;
  }
  .clo-dialog .clo-setting-full {
    display: none;
  }
  .clo-dialog .clo-setting-short {
    display: inline;
  }
  .clo-dialog .clo-film-dot {
    width: 6px;
    height: 6px;
    flex-basis: 6px;
  }
  .clo-dialog .clo-exposure {
    margin-top: 11px;
    padding: 12px 0;
    border-radius: 10px;
  }
  .clo-dialog .clo-exposure-cell {
    gap: 5px;
    padding: 1px 3px;
  }
  .clo-dialog .clo-exposure-cell dt {
    font-size: 10px;
    letter-spacing: 0;
  }
  .clo-dialog .clo-exposure-cell dd {
    font-size: clamp(11px, 3.4vw, 15px);
    line-height: 1.4;
    letter-spacing: -.025em;
  }
  .clo-dialog .clo-note-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
  }
  .clo-dialog .clo-notes {
    margin-top: 20px;
    gap: 17px;
  }
  .clo-dialog .clo-note p,
  .clo-dialog .clo-etiquette p {
    font-size: 13px;
    line-height: 1.9;
  }
  .clo-dialog .clo-coordinate {
    margin-top: 9px;
  }
  .clo-dialog .clo-palette {
    grid-template-columns: minmax(0, 1fr);
    gap: 11px;
    padding-top: 16px;
  }
  .clo-dialog .clo-swatch-color {
    height: 30px;
  }
  .clo-dialog .clo-swatch-label {
    gap: 3px;
    font-size: 10px;
  }
  .clo-dialog .clo-swatch-label code {
    font-size: 10px;
  }
  .clo-dialog .clo-etiquette {
    grid-template-columns: minmax(0, 1fr);
    padding: 12px 13px;
    gap: 5px;
  }
  .clo-dialog .clo-footnote {
    font-size: 10.5px;
    text-align: left;
  }
}
@media (max-width: 374px) {
  .clo-dialog .clo-header {
    gap: 6px;
    padding-inline: 9px;
  }
  .clo-dialog .clo-brand-symbol {
    display: none;
  }
  .clo-dialog .clo-brand-text h1 {
    font-size: 13px;
  }
  .clo-dialog .clo-browse-button {
    padding-inline: 7px;
  }
  .clo-dialog .clo-icon-button {
    width: 30px;
    flex-basis: 30px;
  }
  .clo-dialog .clo-header-actions {
    gap: 2px;
  }
  .clo-dialog .clo-page {
    padding-inline: 10px;
  }
  .clo-dialog .clo-place h2 {
    font-size: 17px;
  }
  .clo-dialog .clo-controls {
    padding: 6px;
    gap: 4px;
    grid-template-columns: minmax(0, .8fr) minmax(0, .91fr) minmax(0, 1.31fr);
  }
  .clo-dialog .clo-setting {
    padding-inline: 6px;
  }
  .clo-dialog .clo-setting-label {
    font-size: 9.5px;
  }
  .clo-dialog .clo-setting-label > svg,
  .clo-dialog .clo-film-dot {
    display: none;
  }
  .clo-dialog .clo-setting-value {
    font-size: 11px;
    gap: 3px;
  }
  .clo-dialog .clo-exposure-cell dd {
    font-size: 11px;
  }
  .clo-dialog .clo-exposure-cell dt {
    font-size: 9px;
  }
  .clo-dialog .clo-swatch-label > span {
    display: none;
  }
}
@media (max-width: 319px) {
  .clo-dialog .clo-brand-text {
    display: none;
  }
  .clo-dialog .clo-brand-symbol {
    display: grid;
    width: 27px;
    height: 27px;
    flex-basis: 27px;
  }
  .clo-dialog .clo-controls {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .clo-dialog .clo-setting:last-child {
    grid-column: 1 / -1;
  }
  .clo-dialog .clo-exposure {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    row-gap: 12px;
  }
  .clo-dialog .clo-exposure-cell:nth-child(4) {
    border-left: 0;
  }
  .clo-dialog .clo-camera-mode {
    display: none;
  }
}
@media (max-height: 510px) and (min-width: 561px) {
  .clo-dialog .clo-header {
    padding-block: 7px;
  }
  .clo-dialog .clo-brand-symbol {
    width: 32px;
    height: 32px;
    flex-basis: 32px;
  }
  .clo-dialog .clo-brand-text > span,
  .clo-dialog .clo-catalog-bottom {
    display: none;
  }
  .clo-dialog .clo-tools {
    padding-top: 10px;
  }
  .clo-dialog .clo-screen {
    max-height: 62vh;
    max-height: 62dvh;
  }
  .clo-dialog .clo-page {
    padding-top: 12px;
  }
}
@media (prefers-reduced-motion: reduce) {
  dialog.clo-dialog[open] {
    animation: none;
  }
  .clo-dialog *,
  .clo-dialog *::before,
  .clo-dialog *::after {
    transition: none;
    scroll-behavior: auto;
  }
}
@media (forced-colors: active) {
  .clo-dialog .clo-list-item[aria-current="true"],
  .clo-dialog .clo-setting,
  .clo-dialog .clo-etiquette,
  .clo-dialog .clo-jump,
  .clo-dialog .clo-filter,
  .clo-dialog .clo-search {
    border: 1px solid CanvasText;
  }
  .clo-dialog .clo-swatch-color,
  .clo-dialog .clo-scene {
    forced-color-adjust: none;
  }
}
`;
