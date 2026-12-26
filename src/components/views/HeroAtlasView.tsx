import * as React from 'react';
import {
  EditorialFrameCorner,
  SuzuranSprigSvg,
  WaveSeigaihaDivider,
} from '@/assets/svg/JapanArtDecor';
import { InteractiveJapanAtlas } from '@/components/atlas/InteractiveJapanAtlas';
import { InteractiveFerrisWheel } from '@/components/animations';
import { StationStampSvg } from '@/components/stamps';
import { ALL_POIS, RESOLVED_WORKS_CATALOG } from '@/data/pois/index';
import { useTravelStore } from '@/store/useTravelStore';
import { STAMP_DESIGN_LIST } from '@/types/stamps';
import { THEME_PALETTE_META, resolveThemeVariant } from '@/types/theme';
import type { ViewId } from '@/types/travel';

export interface HeroAtlasViewProps {
  onReplayPreloader?: () => void;
  onOpenOutFrameForRegion?: (regionId: import('@/types/travel').RegionId, workIds: string[]) => void;
}

type ChapterId = Exclude<ViewId, 'hero-atlas'>;

type Chapter = {
  id: ChapterId;
  name: string;
  japanese: string;
  caption: string;
  colors: [string, string, string];
};

const CHAPTERS: Chapter[] = [
  {
    id: 'itinerary-studio',
    name: '三十日行程',
    japanese: '旅の手帳',
    caption: '一日一页，沿线编排行程',
    colors: ['#81b8d2', '#f6dfb5', '#2a6172'],
  },
  {
    id: 'works-wall',
    name: '作品索引',
    japanese: '物語の舞台',
    caption: '从喜欢的故事找一座城',
    colors: ['#a6a4cf', '#f5d9c7', '#53507a'],
  },
  {
    id: 'suzuran-feature',
    name: '铃兰特辑',
    japanese: 'すずらん紀行',
    caption: '循着七朵白花去往北方',
    colors: ['#95c6ba', '#eef1d6', '#386f65'],
  },
  {
    id: 'collections',
    name: '主题收藏',
    japanese: '観覧車の夜',
    caption: '夜景、甜品、摩天轮与私汤',
    colors: ['#545d91', '#efad9b', '#343d68'],
  },
  {
    id: 'stamps-logistics',
    name: '朱印与旅备',
    japanese: '旅のしるし',
    caption: '收藏车站印记，核对出发清单',
    colors: ['#d7aa9c', '#f7e7c9', '#8c4d52'],
  },
];

const VERIFIED_SPOTS = ALL_POIS.filter(
  (spot) => !spot.isEasterEgg && Number.isFinite(spot.lat) && Number.isFinite(spot.lng),
).length;

const WORK_TIER_COUNT = new Set(RESOLVED_WORKS_CATALOG.map((work) => work.tier)).size;

function RailCar({
  body = '#f5f0dd',
  stripe = '#367e87',
  windows = '#44748a',
}: {
  body?: string;
  stripe?: string;
  windows?: string;
}) {
  return (
    <g stroke="#274858" strokeWidth="1.1" strokeLinejoin="round">
      <path d="M1 30V8Q3 1 11 1H132Q139 1 141 8V30Z" fill={body} />
      <path d="M2 22H140V26H2Z" fill={stripe} stroke="none" />
      <path d="M7 3H134" stroke="#fff" strokeOpacity=".76" />
      {[7, 36, 54, 72, 90, 119].map((x) => (
        <rect key={x} x={x} y="7" width="13" height="12" rx="1.8" fill={windows} strokeWidth=".7" />
      ))}
      {[23, 105].map((x) => (
        <g key={x}>
          <rect x={x} y="6" width="11" height="23" rx="1" fill={body} strokeWidth=".65" />
          <rect x={x + 2} y="8" width="7" height="10" fill={windows} strokeWidth=".5" />
          <path d={`M${x + 5.5} 19V29`} strokeWidth=".5" />
        </g>
      ))}
      <path d="M15 30H39V33H15ZM103 30H127V33H103Z" fill="#344853" />
      {[18, 34, 108, 123].map((x) => (
        <circle key={x} cx={x} cy="33" r="3.1" fill="#233c4e" />
      ))}
      <path d="M48 1V-3H64L72-11 82-3H95V1M64-3H82M65-11H80" fill="none" strokeWidth=".8" />
      <circle cx="4" cy="20" r="1.7" fill="#ffe8a0" stroke="none" />
    </g>
  );
}

function Shoreline({ winter, night }: { winter: boolean; night: boolean }) {
  const uid = `shore-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const distant = night ? (winter ? '#364c7d' : '#264d61') : (winter ? '#a0bed4' : '#8cbfb4');
  const nearby = night ? '#192f4d' : winter ? '#6c93ad' : '#4e8e88';
  const water = night ? '#102a46' : winter ? '#94bed7' : '#78babc';
  const gleam = night ? (winter ? '#e3d5fc' : '#ffdc99') : '#fffdf0';

  return (
    <svg
      className="jh-shore"
      viewBox="0 0 1400 660"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${uid}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={water} stopOpacity=".68" />
          <stop offset="1" stopColor={water} stopOpacity=".15" />
        </linearGradient>
        <radialGradient id={`${uid}-glow`}>
          <stop stopColor={gleam} stopOpacity=".65" />
          <stop offset="1" stopColor={gleam} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-ridge`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={distant} stopOpacity=".76" />
          <stop offset="1" stopColor={distant} stopOpacity=".12" />
        </linearGradient>
        <pattern id={`${uid}-rail`} width="34" height="34" patternUnits="userSpaceOnUse">
          <path d="M0 0L34 34M34 0L0 34" stroke={nearby} strokeWidth="2.6" fill="none" />
        </pattern>
      </defs>

      <circle cx="1196" cy="114" r="155" fill={`url(#${uid}-glow)`} opacity={night ? .46 : .7} />
      <circle cx="1196" cy="114" r={night ? 34 : 45} fill={gleam} opacity={night ? .91 : .72} />
      {night && <circle cx="1209" cy="104" r="31" fill={winter ? '#24365b' : '#17384a'} opacity=".96" />}

      <g className="jh-stars" fill={gleam}>
        {Array.from({ length: night ? 68 : winter ? 32 : 12 }, (_, index) => {
          const x = 475 + (index * 173 + 47) % 905;
          const y = 20 + (index * 113 + 35) % 380;
          return (
            <circle
              key={index}
              cx={x}
              cy={y}
              r={index % 5 === 0 ? 2.15 : .95}
              opacity={.25 + (index % 6) * .11}
              style={{ animationDelay: `${-(index % 9) * .46}s` }}
            />
          );
        })}
      </g>

      <g fill="none" stroke={gleam} strokeLinecap="round" opacity={night ? .17 : .7}>
        <path d="M666 136C702 117 743 133 765 125Q802 111 830 119H965M708 144H892M994 166H1256Q1279 166 1300 158T1384 159" />
        <path d="M1094 76H1132M1162 185H1359M705 295Q744 286 779 295T862 291M1312 98H1393" strokeWidth="2" />
        <path d="M500 253H595Q645 248 674 254H709" strokeWidth=".85" />
      </g>

      <g fill="none" stroke={nearby} strokeLinecap="round" opacity={night ? .55 : .72}>
        <path d="M804 119Q813 109 824 118Q834 105 849 108M864 100Q871 93 879 99Q889 90 898 92M737 182Q743 175 751 181Q758 172 769 174" strokeWidth="1.7" />
      </g>

      <path
        d="M0 442L103 410 196 421 260 387 344 405 434 356 507 385 566 351 628 372 694 320 734 337 788 287 833 311 889 238 928 269 951 256 1011 318 1057 302 1101 334 1170 316 1217 340 1282 301 1354 348 1400 320V535H0Z"
        fill={`url(#${uid}-ridge)`}
      />
      <path
        d="M735 338L788 287 833 311 889 238 929 270 951 256 1011 318 952 284 938 294 905 264 888 282 875 271 848 313 826 323 786 306Z"
        fill={gleam}
        opacity={winter ? .53 : .16}
      />
      <path d="M450 431Q487 390 540 402T640 399L716 365 765 373 804 351 875 384 904 375 951 404 1040 364 1096 381 1192 346 1271 394 1352 372 1400 399V528H450Z" fill={distant} opacity=".45" />

      <g fill={nearby} opacity={night ? .88 : .49}>
        {Array.from({ length: 33 }, (_, index) => {
          const x = 490 + index * 29;
          const h = 17 + (index * 43) % 83;
          return (
            <g key={index}>
              <path d={`M${x} 497V${497 - h}h${21 + index % 7}V497Z`} />
              {index % 4 === 0 && <path d={`M${x + 5} ${497 - h}v-9h9v9Z`} />}
              {Array.from({ length: Math.max(1, Math.floor(h / 15)) }, (_, row) => (
                <g key={row} fill={gleam} opacity={night ? .85 : .5}>
                  <rect x={x + 5} y={503 - h + row * 13} width="4" height="5" />
                  {(row + index) % 3 !== 0 && <rect x={x + 14} y={503 - h + row * 13} width="4" height="5" />}
                </g>
              ))}
            </g>
          );
        })}
      </g>

      <path d="M0 493Q170 488 300 498T620 497H1400V660H0Z" fill={`url(#${uid}-water)`} />
      <g stroke={gleam} strokeLinecap="round" opacity={night ? .38 : .56}>
        {Array.from({ length: 49 }, (_, index) => {
          const x = 476 + (index * 181) % 914;
          const y = 503 + (index * 13) % 154;
          return <path key={index} d={`M${x} ${y}h${7 + index % 8 * 5}`} strokeWidth={index % 4 === 0 ? 1.7 : .8} />;
        })}
      </g>

      <g opacity=".8" stroke={nearby} fill="none">
        {Array.from({ length: 11 }, (_, index) => {
          const x = 10 + index * 145;
          return (
            <g key={index}>
              <path d={`M${x} 574V469M${x - 13} 478H${x + 37}L${x} 492`} strokeWidth="1.7" />
              <path d={`M${x + 19} 478Q${x + 85} 497 ${x + 164} 478`} strokeWidth=".85" />
            </g>
          );
        })}
        <path d="M0 492H1400" strokeWidth=".85" />
      </g>

      <g transform="translate(0 508)">
        <g className="jh-train">
          {[0, 145, 290].map((x) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <RailCar
                body={night ? '#c5d2dc' : '#f6f3df'}
                stripe={winter ? '#426e9c' : '#367c70'}
                windows={night ? '#ffdc8b' : '#4e768d'}
              />
            </g>
          ))}
        </g>
      </g>

      <g>
        <path d="M0 545H1400M0 551H1400M0 579H1400" fill="none" stroke={nearby} strokeWidth="3" />
        <rect x="0" y="548" width="1400" height="30" fill={`url(#${uid}-rail)`} opacity=".78" />
        {Array.from({ length: 10 }, (_, index) => (
          <path key={index} d={`M${index * 157} 579h31l-7 9v70h-17v-70Z`} fill={nearby} opacity=".64" />
        ))}
      </g>
    </svg>
  );
}

function PosterArt({ chapter }: { chapter: Chapter }) {
  const uid = `poster-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [sky, horizon, ink] = chapter.colors;

  return (
    <svg
      className="jh-poster-art"
      viewBox="0 0 220 236"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={uid} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset=".78" stopColor={horizon} />
          <stop offset="1" stopColor={ink} stopOpacity=".5" />
        </linearGradient>
      </defs>
      <rect width="220" height="236" fill={`url(#${uid})`} />
      <circle cx="157" cy="60" r="28" fill="#fff5d3" opacity=".77" />
      <path d="M0 86H74L93 83H176M126 51H220M10 37H83" stroke="#fff" strokeWidth=".8" opacity=".63" fill="none" />
      <g fill={ink} opacity=".26">
        <path d="M0 150L32 129 55 137 84 109 103 128 126 115 172 142 201 122 220 132V236H0Z" />
        <path d="M0 164L48 153 99 169 139 147 176 161 220 144V236H0Z" />
      </g>
      {chapter.id === 'itinerary-studio' && (
        <g>
          <path d="M0 185H220V236H0Z" fill={ink} opacity=".42" />
          <path d="M0 201H65M83 213H171M130 197H209" stroke="#fff" strokeWidth=".8" opacity=".57" />
          <g stroke={ink} fill="none">
            <path d="M33 181V64M24 72H61L33 89M181 181V89M172 97H206L181 112" strokeWidth="2" />
            <path d="M0 62Q97 99 220 99M0 102H220" />
            <path d="M0 176H220M0 182H220M0 187H220" strokeWidth="2" />
          </g>
          <g transform="translate(49 141) scale(.95)"><RailCar stripe={ink} /></g>
          <path d="M0 187L24 210 48 187 72 210 96 187 120 210 144 187 168 210 192 187 216 210" stroke={ink} strokeWidth="2" fill="none" />
        </g>
      )}
      {chapter.id === 'works-wall' && (
        <g>
          <path d="M0 169H31V141H61V165H84V150H124V172H143V129H179V153H205V141H220V236H0Z" fill={ink} opacity=".76" />
          <g stroke={ink} fill="none">
            <path d="M29 163V52M13 66H46M12 77H46M193 172V92M180 105H208" strokeWidth="2" />
            <path d="M0 63Q102 112 220 104M0 77Q109 125 220 118" />
          </g>
          <g transform="translate(99 135) rotate(23)" stroke={ink} strokeLinejoin="round">
            <path d="M-6-56H6V-5Q17-13 23-4Q28 5 20 13Q16 19 28 30Q39 44 28 57Q11 73-9 60Q-30 47-22 29Q-13 14-16 6Q-21-9-6-5Z" fill={horizon} strokeWidth="2.2" />
            <path d="M-8-55L-10-75-2-83 8-77 7-55ZM-4-56H4V27H-4Z" fill={ink} />
            <ellipse cy="31" rx="8" ry="9" fill={ink} />
            <path d="M-8 46H9M-1-73V46M2-73V46" stroke="#f8e8ce" strokeWidth=".8" />
          </g>
          <g fill="#fff1d8">
            {Array.from({ length: 9 }, (_, index) => <rect key={index} x={9 + index * 25} y="221" width="13" height="7" rx="1" />)}
          </g>
        </g>
      )}
      {chapter.id === 'suzuran-feature' && (
        <g>
          <path d="M0 175Q51 145 106 173T220 157V236H0Z" fill={ink} opacity=".64" />
          <path d="M36 174L77 107 119 174H101L77 135 54 174Z" fill="#fbfcf2" stroke={ink} strokeWidth="1.3" />
          <path d="M18 175H139M0 192Q79 180 154 204T220 205" fill="none" stroke="#f6f4dd" />
          <g color={ink} transform="translate(75 7) rotate(8 70 105)">
            <SuzuranSprigSvg width={139} height={205} />
          </g>
          <path d="M21 66Q29 60 37 67Q44 58 54 60M43 48Q48 45 53 49Q59 43 65 44" stroke={ink} strokeWidth="1.4" fill="none" />
        </g>
      )}
      {chapter.id === 'collections' && (
        <g>
          <path d="M0 181H220V236H0Z" fill={ink} opacity=".77" />
          <g transform="translate(111 113)" fill="none" stroke="#fff0d2">
            <circle r="69" strokeWidth="1.6" />
            <circle r="61" strokeWidth=".7" />
            <circle r="15" />
            <path d="M-43 72L0-1 43 72M-34 72L0 8 34 72" strokeWidth="2" />
            {Array.from({ length: 16 }, (_, i) => {
              const angle = i * Math.PI / 8;
              const x = Math.cos(angle) * 69;
              const y = Math.sin(angle) * 69;
              return (
                <g key={i}>
                  <path d={`M0 0L${x} ${y}`} strokeWidth=".75" />
                  <rect x={x - 4} y={y + 1} width="8" height="8" rx="2.5" fill={i === 7 ? '#db565c' : '#ffe1ac'} stroke={ink} strokeWidth=".7" />
                  <path d={`M${x} ${y - 2}v3`} />
                </g>
              );
            })}
            <circle r="5" fill={horizon} />
          </g>
          {Array.from({ length: 14 }, (_, index) => (
            <path key={index} d={`M${12 + index * 14} ${189 + index % 6 * 6}h${4 + index % 5 * 3}`} stroke="#ffe7b5" opacity=".65" />
          ))}
          <g stroke="#fff5cc" strokeWidth="1">
            {Array.from({ length: 11 }, (_, i) => <path key={i} d="M0-8V-20" transform={`translate(45 47) rotate(${i * 360 / 11})`} />)}
          </g>
        </g>
      )}
      {chapter.id === 'stamps-logistics' && (
        <g>
          <g transform="translate(24 52) rotate(-8 82 63)">
            <rect width="170" height="125" rx="3" fill="#fff5df" stroke={ink} strokeWidth="1.2" />
            <path d="M8 11H162V114H8ZM85 25V104M18 57H68M18 70H68M18 83H68M98 60H150M98 73H150M98 86H150" fill="none" stroke={ink} strokeWidth=".75" opacity=".65" />
            <rect x="127" y="18" width="28" height="30" stroke={ink} strokeWidth="1.4" strokeDasharray="2 2" fill={horizon} />
            <path d="M130 43L140 27 146 36 151 30 154 43Z" fill={ink} opacity=".65" />
            <path d="M19 22H67V38H19Z" fill="none" stroke={ink} strokeWidth=".9" />
            <text x="43" y="33" fontSize="8" textAnchor="middle" fill={ink} fontFamily="serif">POST CARD</text>
          </g>
          <g transform="translate(113 157) rotate(12)" stroke={ink} fill="none">
            <circle r="55" strokeWidth="3" />
            <circle r="49" strokeWidth=".9" />
            <circle r="39" strokeWidth="1.4" strokeDasharray="2 2" />
            <path d="M-19 13V-16Q-19-24-10-24H10Q19-24 19-16V13ZM-14-14H14V1H-14ZM0-14V1M-19 7H19M-13 13L-20 25M13 13L20 25M-20 21H20M-10-24L0-34 10-24" strokeWidth="1.8" />
            <circle cx="-11" cy="8" r="2" fill={ink} />
            <circle cx="11" cy="8" r="2" fill={ink} />
            <path d="M-73-5Q-53-13-33-5T7-5T47-5T87-5M-73 2Q-53-6-33 2T7 2T47 2T87 2" strokeWidth="1.2" opacity=".6" />
          </g>
        </g>
      )}
      <path d="M8 8H212V228H8Z" fill="none" stroke="#fffbed" strokeWidth=".9" opacity=".75" />
      <path d="M8 21H21V8M199 8V21H212M8 215H21V228M199 228V215H212" fill="none" stroke="#fffbed" strokeWidth=".75" />
    </svg>
  );
}

function ResponsiveWheel() {
  const { timeOfDay, reducedMotion } = useTravelStore();
  const ref = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState(292);

  React.useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const measure = () => {
      const available = element.clientWidth;
      if (available > 0) setSize(Math.max(130, Math.min(440, Math.floor(available - 12))));
    };
    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  return (
    <div ref={ref} className="jh-wheel-wrap">
      <div className="jh-wheel-caption">
        <span>07</span>
        <span lang="ja">空に浮かぶ、七号のゴンドラ。</span>
      </div>
      <InteractiveFerrisWheel
        size={size}
        timeOfDay={timeOfDay}
        reducedMotion={reducedMotion}
        showControls
        className="jh-wheel"
      />
    </div>
  );
}

export function HeroAtlasView({
  onReplayPreloader,
  onOpenOutFrameForRegion,
}: HeroAtlasViewProps) {
  const {
    season,
    timeOfDay,
    setSeason,
    setTimeOfDay,
    setActiveView,
    itineraries,
    collectedStamps,
    reducedMotion,
  } = useTravelStore();

  const [replaying, setReplaying] = React.useState(false);
  const variant = resolveThemeVariant(season, timeOfDay);
  const theme = THEME_PALETTE_META[variant];
  const winter = season === 'winter';
  const night = timeOfDay === 'night';
  const stamps = Object.values(collectedStamps);
  const collectedDesigns = new Set(stamps.map((stamp) => stamp.stampDesignId)).size;
  const latestStamp = [...stamps].sort((a, b) => b.collectedAt.localeCompare(a.collectedAt))[0];
  const totalDays = itineraries.winter.length + itineraries.summer.length;

  React.useEffect(() => {
    if (!replaying) return;
    const id = window.setTimeout(() => setReplaying(false), reducedMotion ? 1600 : 4400);
    return () => window.clearTimeout(id);
  }, [replaying, reducedMotion]);

  const navigate = (id: ChapterId) => {
    setActiveView(id);
    window.requestAnimationFrame(() => {
      window.scrollTo({
        top: 0,
        behavior: reducedMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    });
  };

  const replay = () => {
    if (onReplayPreloader) onReplayPreloader();
    else setReplaying(true);
  };

  return (
    <div className="jh-view" data-theme={variant} data-still={reducedMotion}>
      <style>{HERO_CSS}</style>
      <header className="jh-theatre">
        <Shoreline winter={winter} night={night} />
        <div className="jh-sky-veil" aria-hidden="true" />
        <EditorialFrameCorner className="jh-frame jh-frame-start" size={68} />
        <EditorialFrameCorner className="jh-frame jh-frame-end" size={68} corner="br" />
        <div className="jh-layout">
          <div className="jh-editorial">
            <div className="vertical-jp jh-vertical" lang="ja">
              <span>あの景色に、会いに行く。</span>
              <i />
              <span>冬と夏の旅</span>
            </div>
            <div className="jh-copy">
              <div className="jh-kicker">SEICHI JUNREI　·　JAPAN</div>
              <h2 className="jh-title">
                <span>日本<small>双季</small></span>
                <span>圣地巡礼</span>
              </h2>
              <div className="jh-theme-line">
                <span className="jh-season-mark">{winter ? '雪' : '風'}</span>
                <span lang="ja">{theme.labelJa}</span>
              </div>
              <p className="jh-poem" key={variant} aria-live="polite">{theme.poemLine}</p>

              <div className="jh-switch-row">
                <div className="jh-switch" role="group" aria-label="旅行季节">
                  <button type="button" aria-pressed={winter} onClick={() => setSeason('winter')}>冬季</button>
                  <button type="button" aria-pressed={!winter} onClick={() => setSeason('summer')}>夏季</button>
                </div>
                <div className="jh-switch" role="group" aria-label="摩天轮昼夜">
                  <button type="button" aria-pressed={!night} onClick={() => setTimeOfDay('day')}>
                    <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="4" /><path d="M10 1V4M10 16V19M1 10H4M16 10H19M3.5 3.5L5.5 5.5M14.5 14.5L16.5 16.5M16.5 3.5L14.5 5.5M5.5 14.5L3.5 16.5" /></svg>
                    日间
                  </button>
                  <button type="button" aria-pressed={night} onClick={() => setTimeOfDay('night')}>
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M15.9 14.4A7.3 7.3 0 0 1 6 3.5 7.8 7.8 0 1 0 15.9 14.4Z" /><path d="M14 2V8M11 5H17" /></svg>
                    夜景
                  </button>
                </div>
              </div>

              <div className="jh-actions">
                <button className="jh-enter" type="button" onClick={() => navigate('itinerary-studio')}>
                  规划 30 天行程 <span aria-hidden="true">⟶</span>
                </button>
                <button className="jh-replay" type="button" onClick={replay}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 10A8 8 0 1 1 6 18M4 4V10H10" />
                    <path d="M10 8L16 12 10 16Z" />
                  </svg>
                  看车窗风景
                </button>
              </div>
            </div>
          </div>
          <ResponsiveWheel />
        </div>
        <div className="jh-stage-foot" aria-hidden="true">
          <span>01　　PROLOGUE</span>
          <span>{theme.labelZh}</span>
        </div>
        {replaying && (
          <div className="jh-reel" role="status" aria-live="polite">
            <Shoreline winter={winter} night={night} />
            <div className="jh-reel-title" lang="ja">
              <span>まもなく、発車します。</span>
              <strong>旅のはじまり</strong>
            </div>
            <button type="button" onClick={() => setReplaying(false)}>返回手账　→</button>
          </div>
        )}
      </header>

      <section className="jh-metrics" aria-label="旅行手账概览">
        <div className="jh-metric">
          <span className="jh-index">01 / DAYS</span>
          <strong>{totalDays}<small>天</small></strong>
          <span>冬季 {itineraries.winter.length} 日 · 夏季 {itineraries.summer.length} 日</span>
        </div>
        <div className="jh-metric">
          <span className="jh-index">02 / LOCATIONS</span>
          <strong>{VERIFIED_SPOTS}<small>处</small></strong>
          <span>全库实景核验圣地</span>
        </div>
        <button type="button" className="jh-metric" onClick={() => navigate('works-wall')}>
          <span className="jh-index">03 / STORIES</span>
          <strong>{RESOLVED_WORKS_CATALOG.length}<small>部</small></strong>
          <span>作品索引 · {WORK_TIER_COUNT} 档　↗</span>
        </button>
        <button type="button" className="jh-metric jh-stamp-metric" onClick={() => navigate('stamps-logistics')}>
          <span className="jh-index">04 / EKI STAMP</span>
          <strong>{collectedDesigns}<small> / {STAMP_DESIGN_LIST.length} 款</small></strong>
          <span>车站朱印 · {stamps.length} 处打卡</span>
          <span
            className="jh-progress"
            role="progressbar"
            aria-label="车站朱印收集进度"
            aria-valuenow={collectedDesigns}
            aria-valuemin={0}
            aria-valuemax={STAMP_DESIGN_LIST.length}
          >
            <i style={{ width: `${100 * collectedDesigns / Math.max(1, STAMP_DESIGN_LIST.length)}%` }} />
          </span>
          <span className="jh-stamp-image" aria-hidden="true">
            <StationStampSvg
              designId={latestStamp?.stampDesignId ?? 'suzuran-soya'}
              faded={!latestStamp}
              size={68}
              showTexture
            />
          </span>
        </button>
      </section>

      <InteractiveJapanAtlas onOpenOutFrameForRegion={onOpenOutFrameForRegion} />

      <WaveSeigaihaDivider className="jh-wave" height={27} />

      <nav className="jh-chapters" aria-labelledby="jh-chapter-title">
        <div className="jh-chapter-heading">
          <div>
            <div className="jh-kicker">CHAPTERS　/　03</div>
            <h2 id="jh-chapter-title">下一幕，去哪里？</h2>
          </div>
          <span lang="ja">旅のつづきを、めくる。</span>
        </div>
        <div className="jh-posters">
          {CHAPTERS.map((chapter, index) => (
            <button
              type="button"
              className="jh-poster"
              key={chapter.id}
              onClick={() => navigate(chapter.id)}
            >
              <span className="jh-poster-frame">
                <PosterArt chapter={chapter} />
                <span className="jh-poster-no">0{index + 1}</span>
                <span className="jh-poster-jp vertical-jp" lang="ja">{chapter.japanese}</span>
              </span>
              <span className="jh-poster-info">
                <strong>{chapter.name}<span aria-hidden="true">↗</span></strong>
                <span>{chapter.caption}</span>
              </span>
            </button>
          ))}
        </div>
      </nav>

      <footer className="jh-colophon">
        <span>冬の雪明かり</span>
        <SuzuranSprigSvg width={36} height={54} />
        <span>夏の風待ち</span>
      </footer>
    </div>
  );
}

const HERO_CSS = `
.jh-view{
 --jh-serif:var(--font-serif);
 width:100%;max-width:100%;min-width:0;position:relative;color:var(--ink-primary);
 overflow-x:clip;container-type:inline-size;overflow-wrap:anywhere
}
.jh-view *{box-sizing:border-box}
.jh-view button{font-family:inherit;cursor:pointer}
.jh-view button:focus-visible{outline:2px solid var(--accent-warm);outline-offset:4px}
.jh-theatre{
 position:relative;isolation:isolate;overflow:hidden;min-width:0;
 border:1px solid var(--border-hairline);background:var(--hero-gradient);
 border-radius:4px;box-shadow:var(--shadow-ticket)
}
.jh-theatre:after{content:"";position:absolute;inset:10px;border:1px solid var(--border-hairline);pointer-events:none;z-index:4}
.jh-shore{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0}
.jh-sky-veil{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,var(--bg-canvas) 0%,var(--bg-glass) 30%,transparent 73%);opacity:.91;z-index:1}
.jh-frame{position:absolute;color:var(--accent-primary);opacity:.73;pointer-events:none;z-index:5}
.jh-frame-start{top:6px;left:6px}
.jh-frame-end{bottom:6px;right:6px}
.jh-layout{
 display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,.92fr);
 align-items:center;gap:1%;position:relative;z-index:2;
 min-height:clamp(565px,53vw,725px);padding:clamp(35px,5vw,76px) clamp(29px,5vw,73px) clamp(87px,9vw,126px)
}
.jh-editorial{display:grid;grid-template-columns:auto minmax(0,1fr);gap:clamp(18px,2.7vw,42px);align-items:start;min-width:0}
.jh-copy{min-width:0}
.jh-view .vertical-jp{writing-mode:vertical-rl;text-orientation:mixed;font-family:var(--font-ja-serif)}
.jh-vertical{display:flex;align-items:center;gap:14px;letter-spacing:.24em;font-size:13px;color:var(--accent-primary);white-space:nowrap;padding-top:2px}
.jh-vertical i{height:48px;width:1px;background:var(--accent-primary);opacity:.6}
.jh-kicker,.jh-index,.jh-stage-foot{
 color:var(--accent-primary);font:500 10px/1.7 Georgia,serif;letter-spacing:.22em
}
.jh-copy .jh-title{
 font:500 clamp(42px,6.4vw,90px)/1.29 var(--jh-serif);letter-spacing:.15em;margin:15px 0 20px;
 color:var(--ink-primary);white-space:nowrap;text-shadow:0 2px 12px var(--bg-glass)
}
.jh-copy .jh-title>span{display:block}
.jh-copy .jh-title small{display:inline-block;font:500 13px/1.35 var(--jh-serif);writing-mode:vertical-rl;letter-spacing:.17em;color:var(--accent-warm);border:1px solid currentColor;padding:6px 3px 4px;margin-left:9px;vertical-align:middle;transform:rotate(5deg)}
.jh-theme-line{display:flex;align-items:center;gap:10px;font:500 13px var(--jh-serif);letter-spacing:.17em;color:var(--accent-primary)}
.jh-season-mark{display:grid;place-items:center;width:30px;height:30px;border:1px solid currentColor;border-radius:50%;font-size:15px;letter-spacing:0}
.jh-poem{font:400 clamp(15px,1.45vw,18px)/2.05 var(--jh-serif);letter-spacing:.085em;color:var(--ink-secondary);max-width:25em;margin:14px 0 22px;animation:jh-poem .6s ease-out}
@keyframes jh-poem{from{opacity:.25;transform:translateY(7px)}to{opacity:1;transform:none}}
.jh-switch-row,.jh-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.jh-switch{display:inline-flex;min-width:0;border:1px solid var(--border-dashed);background:var(--bg-glass);padding:3px;gap:2px;border-radius:4px}
.jh-switch button{
 display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:35px;
 padding:6px 13px;border:0;background:transparent;color:var(--ink-secondary);
 font-size:13px;border-radius:2px;transition:background .25s,color .25s
}
.jh-switch button[aria-pressed=true]{color:var(--bg-elevated);background:var(--accent-primary)}
.jh-switch svg,.jh-replay svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;flex:none}
.jh-actions{margin-top:20px;gap:12px 19px}
.jh-enter,.jh-replay{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:44px;border:0}
.jh-enter{background:var(--accent-primary);color:var(--bg-elevated);padding:13px 19px;border-radius:3px;font:500 15px var(--jh-serif)!important;letter-spacing:.07em;box-shadow:var(--shadow-ticket);transition:box-shadow .25s,transform .25s}
.jh-enter span{font:24px/1 Georgia,serif}
.jh-enter:hover{box-shadow:var(--shadow-glow);transform:translateY(-2px)}
.jh-replay{background:none;color:var(--accent-primary);font-size:12px;padding:4px 0;border-bottom:1px dashed var(--border-dashed)}
.jh-replay:hover{border-color:currentColor}
.jh-wheel-wrap{width:100%;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative}
.jh-wheel-wrap:before{content:"";position:absolute;inset:14% 3% 9%;background:radial-gradient(ellipse,var(--bg-glass),transparent 70%);pointer-events:none;z-index:-1}
.jh-wheel{max-width:100%;min-width:0}
.jh-wheel-wrap>div{max-width:100%}
.jh-wheel-caption{display:flex;justify-content:center;align-items:center;gap:10px;font:13px var(--jh-serif);color:var(--ink-secondary);letter-spacing:.12em;margin-bottom:8px;text-align:center}
.jh-wheel-caption>span:first-child{font:italic 24px Georgia,serif;color:var(--accent-warm)}
.jh-stage-foot{position:absolute;display:flex;justify-content:space-between;gap:12px;bottom:21px;left:27px;right:27px;z-index:3;pointer-events:none;font-size:9px;color:var(--ink-primary)}
.jh-train{transform:translateX(770px);animation:jh-rail 26s linear infinite}
@keyframes jh-rail{from{transform:translateX(1440px)}to{transform:translateX(-460px)}}
.jh-stars circle{animation:jh-star 4.7s ease-in-out infinite alternate}
@keyframes jh-star{from{opacity:.22}to{opacity:.91}}
.jh-reel{position:absolute;inset:0;z-index:10;display:grid;place-items:center;background:var(--hero-gradient);overflow:hidden;animation:jh-reel-in .35s ease-out}
.jh-reel .jh-train{animation:jh-rail 4.2s linear 1 both}
.jh-reel-title{position:relative;display:grid;gap:18px;text-align:center;font:16px var(--jh-serif);letter-spacing:.22em;padding:25px 30px;background:var(--bg-glass)}
.jh-reel-title strong{font:500 clamp(25px,4vw,48px) var(--jh-serif)}
.jh-reel>button{position:absolute;bottom:25px;right:25px;padding:12px 18px;background:var(--bg-elevated);border:1px solid var(--border-hairline);color:var(--accent-primary)}
@keyframes jh-reel-in{from{opacity:.15}to{opacity:1}}
.jh-metrics{
 position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));
 margin:clamp(18px,2.7vw,40px) 0 5px;background:var(--bg-surface);
 border-block:1px solid var(--border-hairline);padding:17px 0
}
.jh-metric{position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:7px;min-width:0;padding:5px clamp(12px,2.3vw,32px);border:0;border-left:1px dashed var(--border-dashed);background:transparent;text-align:left;color:var(--ink-primary)}
.jh-metric:first-child{border-left:0}
button.jh-metric:hover{background:var(--accent-soft)}
.jh-metric strong{font:400 clamp(30px,3.8vw,48px)/1.12 Georgia,serif;color:var(--accent-primary);font-variant-numeric:tabular-nums}
.jh-metric strong small{font:14px var(--jh-serif);margin-left:4px}
.jh-metric>span:not(.jh-index):not(.jh-stamp-image):not(.jh-progress){font-size:12px;line-height:1.7;color:var(--ink-secondary)}
.jh-index{font-size:9px;letter-spacing:.17em}
.jh-stamp-image{position:absolute;right:7%;top:17%;transform:rotate(-12deg);opacity:.52;pointer-events:none}
.jh-progress{display:block;width:min(100%,130px);height:3px;background:var(--border-hairline);border-radius:3px;overflow:hidden}
.jh-progress i{display:block;height:100%;background:var(--accent-warm);transition:width .4s}
.jh-wave{display:block;color:var(--accent-primary);opacity:.31;margin:4px 0 clamp(25px,4vw,51px)}
.jh-chapter-heading{display:flex;justify-content:space-between;align-items:end;gap:15px;margin-bottom:24px}
.jh-chapter-heading h2{font:500 clamp(24px,3.3vw,42px)/1.5 var(--jh-serif);letter-spacing:.13em;margin:7px 0 0}
.jh-chapter-heading>span{font:14px var(--jh-serif);letter-spacing:.13em;color:var(--ink-secondary)}
.jh-posters{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(10px,1.5vw,22px)}
.jh-poster{display:flex;flex-direction:column;min-width:0;padding:0;overflow:hidden;text-align:left;border:1px solid var(--border-hairline);border-radius:3px;background:var(--bg-surface);color:var(--ink-primary);box-shadow:var(--shadow-ticket);transition:transform .35s,box-shadow .35s}
.jh-poster:hover{transform:translateY(-6px);box-shadow:var(--shadow-glow)}
.jh-poster-frame{display:block;position:relative;overflow:hidden;width:100%;aspect-ratio:220/236}
.jh-poster-art{display:block;width:100%;height:100%;transition:transform .65s cubic-bezier(.2,.68,.3,1)}
.jh-poster:hover .jh-poster-art{transform:scale(1.045)}
.jh-poster-no{position:absolute;left:15px;top:13px;color:#fffdf2;font:italic 22px Georgia,serif;text-shadow:0 1px 5px #2a455d59}
.jh-poster-jp{position:absolute;top:13px;right:14px;font-size:12px;letter-spacing:.18em;color:#273c48;background:#fffdf0db;padding:7px 4px;line-height:1.2}
.jh-poster-info{display:flex;flex-direction:column;gap:7px;padding:15px 12px 19px;width:100%}
.jh-poster-info strong{display:flex;align-items:center;justify-content:space-between;gap:4px;font:500 clamp(15px,1.5vw,20px) var(--jh-serif);letter-spacing:.06em}
.jh-poster-info strong span{color:var(--accent-primary);font:15px Georgia,serif}
.jh-poster-info>span{font-size:12px;line-height:1.75;color:var(--ink-secondary)}
.jh-colophon{display:flex;align-items:center;justify-content:center;gap:24px;padding:42px 0;color:var(--accent-primary);font:12px var(--jh-serif);letter-spacing:.18em}
@container (max-width:1050px){
 .jh-stamp-image{display:none}
 .jh-copy .jh-title{font-size:clamp(41px,6.1cqw,65px)}
 .jh-layout{padding-inline:34px;min-height:550px}
 .jh-switch button{padding-inline:10px}
}
@container (max-width:820px){
 .jh-layout{grid-template-columns:minmax(0,1fr);padding:48px clamp(21px,6cqw,50px) 72px;gap:22px}
 .jh-editorial{gap:clamp(14px,4cqw,30px)}
 .jh-copy .jh-title{font-size:clamp(39px,10.7cqw,69px);margin:12px 0 17px}
 .jh-poem{max-width:30em;margin:12px 0 17px}
 .jh-sky-veil{background:linear-gradient(180deg,var(--bg-canvas) 0%,var(--bg-glass) 39%,transparent 78%)}
 .jh-theatre>.jh-shore{top:auto;height:55%;bottom:0}
 .jh-wheel-wrap{max-width:440px;margin-inline:auto}
 .jh-wheel-caption{font-size:12px}
 .jh-metrics{grid-template-columns:repeat(2,minmax(0,1fr));padding:0}
 .jh-metric{padding:17px 16px;gap:6px}
 .jh-metric:nth-child(odd){border-left:0}
 .jh-metric:nth-child(n+3){border-top:1px dashed var(--border-dashed)}
 .jh-metric strong{font-size:36px}
 .jh-posters{grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}
 .jh-poster:last-child{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center}
 .jh-poster:last-child .jh-poster-frame{aspect-ratio:1.35}
 .jh-poster:last-child .jh-poster-info{padding:18px}
 .jh-poster-info strong{font-size:18px}
 .jh-chapter-heading>span{display:none}
}
@container (max-width:465px){
 .jh-layout{padding:39px 19px 65px;gap:19px}
 .jh-editorial{gap:13px}
 .jh-vertical{font-size:11px;gap:11px;letter-spacing:.16em}
 .jh-vertical i{height:31px}
 .jh-copy .jh-title{font-size:clamp(32px,11.4cqw,52px);letter-spacing:.12em}
 .jh-copy .jh-title small{font-size:11px}
 .jh-kicker{font-size:9px;letter-spacing:.15em}
 .jh-poem{font-size:14px;line-height:1.9;letter-spacing:.055em}
 .jh-switch-row{gap:7px}
 .jh-switch{padding:2px}
 .jh-switch button{padding:6px 9px;font-size:12px;gap:4px;min-height:36px}
 .jh-switch svg{width:14px;height:14px}
 .jh-actions{gap:6px 15px;margin-top:15px}
 .jh-enter{font-size:14px!important;min-height:46px;padding:11px 15px}
 .jh-replay{min-height:39px}
 .jh-frame{width:44px;height:44px}
 .jh-stage-foot{left:19px;right:19px;bottom:18px;font-size:8px;letter-spacing:.1em}
 .jh-metric{padding:15px 11px}
 .jh-metric strong{font-size:31px}
 .jh-metric .jh-index{font-size:8px;letter-spacing:.1em}
 .jh-metric>span:not(.jh-index):not(.jh-stamp-image):not(.jh-progress){font-size:11px}
 .jh-posters{gap:12px}
 .jh-poster-info{padding:12px 10px 15px}
 .jh-poster-info strong{font-size:16px}
 .jh-poster-info>span{font-size:11px}
 .jh-poster-jp{font-size:10px;right:11px;top:11px}
 .jh-colophon{gap:14px;letter-spacing:.09em}
}
.jh-view[data-still="true"] *{animation:none!important;transition:none!important}
@media(prefers-reduced-motion:reduce){.jh-view *{animation:none!important;transition:none!important}}
`;
