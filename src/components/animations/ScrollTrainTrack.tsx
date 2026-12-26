import * as React from 'react';
import { REGION_META, REGION_ORDER } from '../../types/travel';
import type { RegionId, Season, TrainLiveryId } from '../../types/travel';
import type { TimeOfDay } from '../../types/theme';
import { useTravelReducedMotion } from './AmbientParticleCanvas';

export interface ScrollTrainTrackProps {
  activeRegion: RegionId;
  trainLivery: TrainLiveryId;
  progress?: number;
  season: Season;
  timeOfDay: TimeOfDay;
  reducedMotion?: boolean;
  onSelectRegion?: (region: RegionId) => void;
}

interface Livery {
  name: string;
  body: string;
  belt: string;
  accent: string;
  roof: string;
  hood: string;
}

const LIVERIES: Record<TrainLiveryId, Livery> = {
  enoden: {
    name: '江之电',
    body: '#efe2ad',
    belt: '#267052',
    accent: '#e7bd57',
    roof: '#647c70',
    hood: '#18543f',
  },
  shinkansen: {
    name: '新干线',
    body: '#f6f9fb',
    belt: '#245ca9',
    accent: '#6ca8df',
    roof: '#c9d5e0',
    hood: '#284b73',
  },
  tarumi: {
    name: '樽见铁道',
    body: '#e9e5d7',
    belt: '#4c8cae',
    accent: '#d25c50',
    roof: '#758891',
    hood: '#395d78',
  },
  'tsugaru-stove': {
    name: '津轻暖炉列车',
    body: '#e8bc79',
    belt: '#9f4c2e',
    accent: '#f8d998',
    roof: '#614e45',
    hood: '#703622',
  },
  'nagasaki-tram': {
    name: '长崎路面电车',
    body: '#f3e3b7',
    belt: '#287e70',
    accent: '#c38445',
    roof: '#536d67',
    hood: '#215b52',
  },
  'sunrise-sleeper': {
    name: 'Sunrise 寝台列车',
    body: '#edd8ac',
    belt: '#96364a',
    accent: '#d5a35b',
    roof: '#a35a59',
    hood: '#702739',
  },
  'hokuto-hokkaido': {
    name: '北海道北斗号',
    body: '#d3dde2',
    belt: '#397bc1',
    accent: '#81bf77',
    roof: '#8196aa',
    hood: '#28588d',
  },
  'keihan-uji': {
    name: '京阪宇治线',
    body: '#f3f5e9',
    belt: '#348a60',
    accent: '#80b961',
    roof: '#6b847d',
    hood: '#235c48',
  },
};

function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

function Bogie({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M-12 78H12L9 85H-9Z" fill="#354650" />
      {[-7, 7].map((offset) => (
        <g key={offset}>
          <circle cx={offset} cy="84" r="5.4" fill="#22353e" stroke="#a2b4ba" strokeWidth="1.2" />
          <circle cx={offset} cy="84" r="2.1" fill="#94a7ae" />
        </g>
      ))}
      <path d="M-8 84H8" stroke="#7d939b" strokeWidth="1.4" />
    </g>
  );
}

function Pantograph({ x, color }: { x: number; color: string }) {
  return (
    <g transform={`translate(${x} 0)`} stroke={color} fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d="M-15 34H15M-8 33L10 22L-4 12L-13 22L8 33M-14 12H9" strokeWidth="2.3" />
      <path d="M-19 10H15" strokeWidth="1.1" />
    </g>
  );
}

function Coach({
  x,
  livery,
  id,
  glass,
  snow,
}: {
  x: number;
  livery: Livery;
  id: TrainLiveryId;
  glass: string;
  snow: boolean;
}) {
  const sleeper = id === 'sunrise-sleeper';
  const modern = id === 'shinkansen' || id === 'hokuto-hokkaido';

  return (
    <g transform={`translate(${x} 0)`}>
      <Bogie x={18} />
      <Bogie x={68} />
      <path d="M2 45Q2 36 10 36H78Q86 36 86 45V78H2Z" fill={livery.body} stroke={livery.hood} strokeWidth="1.3" />
      <path d="M2 43Q3 34 12 34H76Q85 34 86 43Z" fill={livery.roof} />
      <path d="M5 41H83" stroke="#ffffff" strokeWidth="1" opacity=".6" />
      <path d="M3 65H85V77H3Z" fill={livery.belt} />
      <path d="M3 62H85V65H3Z" fill={livery.accent} />
      <path d="M5 77H83V80H5Z" fill="#354650" />

      {sleeper ? (
        <g>
          <path d="M3 46H85V55H3ZM3 59H85V70H3Z" fill={livery.belt} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <rect x={8 + i * 12.4} y="47" width="8.8" height="6" rx="1.5" fill={glass} />
              <rect x={8 + i * 12.4} y="61" width="8.8" height="7" rx="1.5" fill={glass} />
            </g>
          ))}
        </g>
      ) : (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <rect x={7 + i * 13} y="46" width="10.5" height="13" rx={modern ? 4 : 1.8} fill={glass} stroke={livery.hood} strokeWidth=".9" />
              {!modern && <path d={`M${7 + i * 13} 51h10.5`} stroke={livery.hood} strokeWidth=".7" />}
              <path d={`M${9 + i * 13} 48h5`} stroke="#fff" opacity=".52" strokeWidth="1" />
            </g>
          ))}
          <rect x="72" y="45" width="10" height="30" rx="1.5" fill={livery.body} stroke={livery.hood} strokeWidth="1" />
          <rect x="74" y="48" width="6" height="11" rx="1.5" fill={glass} />
          <path d="M77 62V72" stroke={livery.hood} strokeWidth=".8" />
        </g>
      )}

      <path d="M21 34V30H38V34M45 34V30H63V34" fill={livery.roof} stroke={livery.roof} strokeWidth="1.5" />
      <path d="M24 31H34M48 31H59" stroke="#dde5e4" strokeWidth="1.1" />
      {snow && <path d="M9 34Q18 31 27 34T49 33T70 34H79" fill="none" stroke="#f8fcff" strokeWidth="2.5" strokeLinecap="round" />}
    </g>
  );
}

function DrivingCab({
  id,
  livery,
  glass,
  night,
}: {
  id: TrainLiveryId;
  livery: Livery;
  glass: string;
  night: boolean;
}) {
  const lamp = night ? '#fff4b9' : '#f7efc8';

  return (
    <g transform="translate(181 0)" strokeLinejoin="round">
      <Bogie x={18} />
      <Bogie x={id === 'shinkansen' ? 73 : 90} />

      {id === 'shinkansen' && (
        <g>
          <path d="M1 39Q4 34 15 34H47Q66 34 78 47L94 58Q109 63 116 71Q118 76 109 78H1Z" fill={livery.body} stroke={livery.hood} strokeWidth="1.4" />
          <path d="M1 65H72Q96 65 114 72L115 75H1Z" fill={livery.belt} />
          <path d="M1 61H65Q88 61 105 67" stroke={livery.accent} strokeWidth="2.5" fill="none" />
          <path d="M52 38Q66 39 79 51L87 58H71L60 49Z" fill={livery.hood} />
          <path d="M61 41Q73 45 81 55L70 51Z" fill={glass} />
          {[8, 23, 38].map((x) => (
            <rect key={x} x={x} y="45" width="11" height="12" rx="4" fill={glass} />
          ))}
          <path d="M92 63L103 67L99 69L90 66Z" fill={lamp} />
          <path d="M10 78H101" stroke="#465e72" strokeWidth="3" />
        </g>
      )}

      {id === 'enoden' && (
        <g>
          <path d="M1 44Q1 35 12 35H83Q100 35 105 44L110 70Q111 78 102 78H1Z" fill={livery.body} stroke={livery.hood} strokeWidth="1.5" />
          <path d="M1 44Q2 33 14 33H83Q98 33 105 44Z" fill={livery.roof} />
          <path d="M1 62H108L110 73Q108 78 101 78H1Z" fill={livery.belt} />
          <path d="M1 60H107" stroke={livery.accent} strokeWidth="2.7" />
          {[7, 23, 39, 55].map((x) => (
            <rect key={x} x={x} y="46" width="12" height="12" rx="2" fill={glass} stroke={livery.hood} />
          ))}
          <path d="M72 43H100L105 59H72Z" fill={livery.hood} />
          <path d="M75 46H85V56H75ZM88 46H98L101 56H88Z" fill={glass} />
          <rect x="79" y="35" width="15" height="6" rx="2" fill="#e9e5c1" />
          <circle cx="93" cy="68" r="5.4" fill={lamp} stroke="#ad8c45" strokeWidth="1.5" />
          <circle cx="71" cy="69" r="2.3" fill={lamp} />
          <path d="M71 78H108L105 82H76Z" fill="#35484b" />
        </g>
      )}

      {id === 'tarumi' && (
        <g>
          <path d="M1 43Q1 35 9 35H97L107 42V77H1Z" fill={livery.body} stroke={livery.hood} strokeWidth="1.5" />
          <path d="M1 42H107L97 33H10Z" fill={livery.roof} />
          <path d="M1 62H69L87 70H107V77H1Z" fill={livery.belt} />
          <path d="M1 57H57L78 66H107" fill="none" stroke={livery.accent} strokeWidth="3.2" />
          {[7, 22, 37, 52].map((x) => (
            <rect key={x} x={x} y="45" width="11" height="10" rx="1.5" fill={glass} />
          ))}
          <rect x="66" y="43" width="13" height="32" rx="1" fill={livery.body} stroke={livery.hood} />
          <rect x="68" y="46" width="9" height="12" fill={glass} />
          <path d="M82 43H104V61H82Z" fill={livery.hood} />
          <path d="M85 46H101V57H85Z" fill={glass} />
          <path d="M87 69L93 63L99 69L93 75Z" fill={livery.accent} />
          <circle cx="102" cy="65" r="2.5" fill={lamp} />
          <circle cx="85" cy="65" r="2.5" fill={lamp} />
        </g>
      )}

      {id === 'tsugaru-stove' && (
        <g>
          <path d="M1 44Q2 34 13 34H93Q105 34 107 45V78H1Z" fill={livery.body} stroke={livery.hood} strokeWidth="1.6" />
          <path d="M-1 43Q2 31 14 31H93Q106 31 110 43Z" fill={livery.roof} />
          <path d="M1 62H107V78H1Z" fill={livery.belt} />
          <path d="M1 58H107M1 73H107" stroke={livery.accent} strokeWidth="1.8" />
          {[7, 22, 37, 52, 67].map((x) => (
            <g key={x}>
              <rect x={x} y="45" width="11" height="12" rx="1" fill={glass} stroke={livery.hood} />
              <path d={`M${x} 50h11M${x + 5.5} 45v12`} stroke={livery.hood} strokeWidth=".7" />
            </g>
          ))}
          <rect x="83" y="44" width="20" height="28" rx="2" fill={livery.hood} />
          <rect x="86" y="46" width="14" height="12" fill={glass} />
          <circle cx="93" cy="65" r="4" fill={lamp} stroke={livery.accent} />
          <path d="M27 31V20H34V31M24 20H37V17H24Z" fill={livery.hood} stroke={livery.roof} />
          <path d="M81 78H109L105 82H83Z" fill="#3b3531" />
        </g>
      )}

      {id === 'nagasaki-tram' && (
        <g>
          <path d="M1 45Q4 34 16 34H84Q102 34 107 47V72Q104 78 97 78H1Z" fill={livery.body} stroke={livery.hood} strokeWidth="1.6" />
          <path d="M-1 44Q2 31 16 31H87Q104 31 110 44Z" fill={livery.roof} />
          <path d="M1 62H107V72Q104 78 96 78H1Z" fill={livery.belt} />
          <path d="M1 59H107M1 73H104" stroke={livery.accent} strokeWidth="2.3" />
          {[7, 20, 33, 46, 59].map((x) => (
            <path key={x} d={`M${x} 57V48Q${x + 5} 41 ${x + 10} 48V57Z`} fill={glass} stroke={livery.hood} />
          ))}
          <path d="M74 57V48Q80 42 86 48V57ZM89 57V47Q95 42 102 48V57Z" fill={glass} stroke={livery.hood} />
          <rect x="77" y="35" width="20" height="7" rx="1.4" fill="#ede1be" />
          <path d="M81 38H93" stroke={livery.hood} strokeWidth="1.5" />
          <circle cx="88" cy="66" r="5" fill={lamp} stroke="#b38e50" strokeWidth="1.5" />
          <path d="M77 79H106M81 82H102" stroke={livery.hood} strokeWidth="2" />
          <Pantograph x={50} color={livery.roof} />
        </g>
      )}

      {id === 'sunrise-sleeper' && (
        <g>
          <path d="M1 41Q1 33 12 33H70Q92 33 101 50Q111 65 110 74L106 78H1Z" fill={livery.body} stroke={livery.hood} strokeWidth="1.5" />
          <path d="M1 45H75Q92 45 99 55L109 70V78H1V60H71L85 56H1Z" fill={livery.belt} />
          <path d="M1 57H74Q95 56 108 68" stroke={livery.accent} strokeWidth="2.6" fill="none" />
          {[7, 20, 33, 46, 59].map((x) => (
            <g key={x}>
              <rect x={x} y="46" width="9" height="7" rx="1.7" fill={glass} />
              <rect x={x} y="63" width="9" height="7" rx="1.7" fill={glass} />
            </g>
          ))}
          <path d="M76 39Q90 42 98 55L87 58L74 50Z" fill={livery.hood} />
          <path d="M80 43L89 47L95 54L87 55L80 50Z" fill={glass} />
          <path d="M90 68Q97 62 103 68" fill="none" stroke={lamp} strokeWidth="3" />
          <path d="M1 75H107" stroke="#eac98c" strokeWidth="1.3" />
        </g>
      )}

      {id === 'hokuto-hokkaido' && (
        <g>
          <path d="M1 42Q3 35 12 35H64L71 27H91L105 41L112 67L109 78H1Z" fill={livery.body} stroke={livery.hood} strokeWidth="1.5" />
          <path d="M61 43L70 27H91L105 41L112 67L109 78H73Z" fill={livery.belt} />
          <path d="M72 32H90L102 44L104 52H76Z" fill={livery.hood} />
          <path d="M76 35H89L99 44L101 48H79Z" fill={glass} />
          <path d="M1 60H67L83 74H109" fill="none" stroke={livery.belt} strokeWidth="5.5" />
          <path d="M1 56H66L81 69H109" fill="none" stroke={livery.accent} strokeWidth="2.5" />
          {[7, 22, 37, 52].map((x) => (
            <rect key={x} x={x} y="43" width="11" height="11" rx="2.5" fill={glass} />
          ))}
          <path d="M87 58H105L108 64H90Z" fill="#dce9f2" />
          <path d="M91 60H104" stroke={lamp} strokeWidth="2.8" />
          <path d="M81 78H111L106 83H87Z" fill="#334b5a" />
        </g>
      )}

      {id === 'keihan-uji' && (
        <g>
          <path d="M1 43Q1 35 11 35H94Q107 35 107 47V78H1Z" fill={livery.body} stroke={livery.hood} strokeWidth="1.4" />
          <path d="M1 44V40Q3 33 12 33H94Q106 33 108 44Z" fill={livery.roof} />
          <path d="M1 60H107V78H1Z" fill={livery.belt} />
          <path d="M1 57H107M1 73H107" stroke={livery.accent} strokeWidth="3" />
          {[7, 21, 35, 49].map((x) => (
            <rect key={x} x={x} y="45" width="11" height="11" rx="2" fill={glass} />
          ))}
          <rect x="63" y="43" width="14" height="32" rx="1.6" fill={livery.body} stroke={livery.hood} />
          <path d="M70 44V74" stroke={livery.hood} />
          <rect x="65" y="46" width="10" height="11" rx="1" fill={glass} />
          <path d="M80 43H105V61H80Z" fill={livery.hood} />
          <path d="M82 46H91V57H82ZM94 46H102V57H94Z" fill={glass} />
          <rect x="86" y="35" width="14" height="6" rx="1" fill="#dce8da" />
          <path d="M82 66H88M98 66H104" stroke={lamp} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M82 78H108V81H82Z" fill="#344d47" />
        </g>
      )}
    </g>
  );
}

const TrainIllustration = React.memo(function TrainIllustration({
  id,
  season,
  timeOfDay,
  still,
}: {
  id: TrainLiveryId;
  season: Season;
  timeOfDay: TimeOfDay;
  still: boolean;
}) {
  const paint = LIVERIES[id];
  const night = timeOfDay === 'night';
  const snow = season === 'winter';
  const glass = night ? '#ffe1a0' : '#406879';
  const electric = id === 'enoden' || id === 'keihan-uji' || id === 'shinkansen';

  return (
    <svg
      role="img"
      aria-label={paint.name}
      data-livery={id}
      viewBox="0 0 300 92"
      width="100%"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <title>{paint.name}</title>
      {night && (
        <path d="M284 64L335 49V83L284 71Z" fill="#ffda85" opacity=".16" />
      )}
      <path d="M8 80H278" stroke="#324750" strokeWidth="3" />
      {[87, 177].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <path d="M-1 44H6V75H-1Z" fill="#4e6067" />
          <path d="M1 46V73M4 46V73" stroke="#b6c2c4" strokeWidth="1" />
        </g>
      ))}
      <Coach x={0} livery={paint} id={id} glass={glass} snow={snow} />
      <Coach x={90} livery={paint} id={id} glass={glass} snow={snow} />
      <DrivingCab id={id} livery={paint} glass={glass} night={night} />

      {electric && <Pantograph x={135} color={paint.roof} />}

      {snow && (
        <path d="M190 35Q203 31 216 34T242 34" fill="none" stroke="#f7fcff" strokeWidth="2.7" strokeLinecap="round" />
      )}

      {id === 'tsugaru-stove' && (
        <g fill="#f7f8f4" stroke="#d0dce0" strokeWidth=".7">
          {still ? (
            <path d="M212 17Q210 11 204 11Q194 13 192 6Q197 2 203 6Q213 6 212 17Z" opacity=".75" />
          ) : (
            [0, 1, 2, 3].map((i) => (
              <g key={i} opacity="0">
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="212 16;202 9;185 3;163 -3"
                  dur="2.4s"
                  begin={`${i * 0.6}s`}
                  repeatCount="indefinite"
                />
                <animate attributeName="opacity" values="0;.9;.6;0" dur="2.4s" begin={`${i * 0.6}s`} repeatCount="indefinite" />
                <path d="M-7 0Q-10 -4 -5 -6Q-3 -11 2 -8Q8 -9 8 -4Q12 0 6 3Q0 6 -7 0Z">
                  <animateTransform
                    attributeName="transform"
                    type="scale"
                    values=".5;.9;1.5;2.2"
                    dur="2.4s"
                    begin={`${i * 0.6}s`}
                    repeatCount="indefinite"
                  />
                </path>
              </g>
            ))
          )}
        </g>
      )}
    </svg>
  );
});

export function ScrollTrainTrack({
  activeRegion,
  trainLivery,
  progress,
  season,
  timeOfDay,
  reducedMotion = false,
  onSelectRegion,
}: ScrollTrainTrackProps) {
  const still = useTravelReducedMotion(reducedMotion);
  const rail = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(0);
  const [scrollRatio, setScrollRatio] = React.useState(0);
  const controlled = progress !== undefined && Number.isFinite(progress);
  const count = REGION_ORDER.length;
  const activeIndex = Math.max(0, REGION_ORDER.indexOf(activeRegion));
  const fallback = activeIndex / Math.max(1, count - 1);

  React.useEffect(() => {
    const element = rail.current;
    if (!element) return;

    let frame = 0;

    function read() {
      frame = 0;
      if (element) setWidth(element.getBoundingClientRect().width);

      if (!controlled) {
        const page = document.scrollingElement ?? document.documentElement;
        const distance = page.scrollHeight - window.innerHeight;
        setScrollRatio(distance > 0 ? clamp(window.scrollY / distance) : fallback);
      }
    }

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(read);
    }

    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(schedule)
      : null;

    observer?.observe(element);
    if (!controlled && document.body) observer?.observe(document.body);

    read();
    window.addEventListener('resize', schedule, { passive: true });
    if (!controlled) window.addEventListener('scroll', schedule, { passive: true });

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule);
    };
  }, [controlled, fallback]);

  const position = controlled ? clamp(progress ?? 0) : scrollRatio;
  const effectiveWidth = width || 640;
  const trainWidth = Math.min(effectiveWidth, Math.max(110, Math.min(195, effectiveWidth * 0.24)));
  const inset = Math.max(trainWidth / 2, effectiveWidth / (2 * count));
  const travel = Math.max(0, effectiveWidth - 2 * inset);
  const trainX = inset - trainWidth / 2 + position * travel;

  const activeMeta = REGION_META[activeRegion];
  const accent = season === 'winter' ? activeMeta.winterColor : activeMeta.summerColor;
  const night = timeOfDay === 'night';

  return (
    <nav
      aria-label="日本七大区域铁道进度"
      style={{
        position: 'relative',
        width: '100%',
        color: 'var(--ink-primary)',
        padding: '6px 0 4px',
        overflow: 'hidden',
      }}
    >
      <div ref={rail} style={{ position: 'relative', height: 73 }}>
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            bottom: 1,
            left: 0,
            right: 0,
            height: 10,
            background: `repeating-linear-gradient(90deg,transparent 0 5px,${night ? '#647d94' : '#9d8c78'} 5px 8px,transparent 8px 13px)`,
            opacity: 0.55,
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            bottom: 2,
            left: 0,
            right: 0,
            height: 8,
            borderTop: '2px solid var(--ink-secondary)',
            borderBottom: '1px solid var(--ink-muted)',
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            bottom: 4,
            left: `${50 / count}%`,
            width: `${100 - 100 / count}%`,
            height: 3,
            transformOrigin: 'left center',
            transform: `scaleX(${position})`,
            background: accent,
            boxShadow: night ? `0 0 7px ${accent}` : undefined,
            transition: still ? 'none' : 'transform 140ms linear',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 0,
            bottom: 8,
            width: trainWidth,
            transform: `translate3d(${trainX}px,0,0)`,
            transition: still ? 'none' : 'transform 140ms linear',
            opacity: width ? 1 : 0,
            pointerEvents: 'none',
            willChange: still ? 'auto' : 'transform',
          }}
        >
          <TrainIllustration id={trainLivery} season={season} timeOfDay={timeOfDay} still={still} />
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${count},minmax(0,1fr))`,
          position: 'relative',
          marginTop: -16,
        }}
      >
        {REGION_ORDER.map((region, i) => {
          const meta = REGION_META[region];
          const selected = region === activeRegion;
          const near = Math.max(0, 1 - Math.abs(position * (count - 1) - i) / 0.75);
          const color = season === 'winter' ? meta.winterColor : meta.summerColor;
          const lighting = Math.max(selected ? 0.68 : 0, near);
          const names = meta.nameZh.split(' · ');

          return (
            <button
              key={region}
              type="button"
              disabled={!onSelectRegion}
              aria-current={selected ? 'location' : undefined}
              aria-label={`前往${meta.nameZh}`}
              title={`${meta.nameJa} · ${meta.shortDesc}`}
              onClick={() => onSelectRegion?.(region)}
              style={{
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
                background: 'transparent',
                color: selected ? 'var(--accent-primary)' : 'var(--ink-secondary)',
                border: 0,
                padding: '0 1px 5px',
                borderRadius: 8,
                cursor: onSelectRegion ? 'pointer' : 'default',
                fontSize: 'clamp(10px,1.35vw,13px)',
                fontWeight: selected ? 700 : 500,
                lineHeight: 1.3,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  width: 21,
                  height: 21,
                  borderRadius: '50%',
                  background: 'var(--bg-elevated)',
                  border: `2px solid ${lighting > 0.1 ? color : 'var(--ink-muted)'}`,
                  boxShadow: `0 0 ${lighting * 14}px ${lighting * 2}px ${color}${night ? 'aa' : '55'}`,
                  transform: `scale(${1 + lighting * 0.12})`,
                  transition: still ? 'none' : 'transform 160ms ease,box-shadow 160ms ease,border-color 160ms ease',
                }}
              >
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    background: color,
                    opacity: 0.16 + lighting * 0.84,
                  }}
                />
              </span>
              <span>
                {names.map((part, index) => (
                  <React.Fragment key={part}>
                    {index > 0 && <br />}
                    {part}
                  </React.Fragment>
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
