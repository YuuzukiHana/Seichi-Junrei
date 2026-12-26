import * as React from 'react';
import { motion, type Variants } from 'framer-motion';

function makePathVariants(fillEnd?: number): Variants {
  return {
    hidden: fillEnd === undefined ? { pathLength: 0 } : { pathLength: 0, fillOpacity: 0 },
    visible: fillEnd === undefined ? { pathLength: 1 } : { pathLength: 1, fillOpacity: fillEnd },
  } as unknown as Variants;
}

const DRAW_STROKE = makePathVariants();
const DRAW_LEAF = makePathVariants(0.16);
const DRAW_BELL = makePathVariants(0.96);
import type { Season } from '../../types/travel';
import { useTravelReducedMotion } from './AmbientParticleCanvas';

export interface TrainWindowPreloaderProps {
  open: boolean;
  season: Season;
  reducedMotion: boolean;
  onFinish: () => void;
}

const DURATION = 4.8;
const SERIF = '"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP","Songti SC",serif';

function DistantWheel() {
  return (
    <g transform="translate(809 388)" stroke="#536e80" strokeLinejoin="round">
      <path
        d="M-79 153L-5 -5L71 153M-62 153L0 20L55 153M-74 145H65"
        fill="none"
        strokeWidth="5"
      />
      <path d="M-96 154H91V166H-96Z" fill="#668090" strokeWidth="2" />
      <g fill="none">
        <animateTransform
          attributeName="transform"
          type="rotate"
          from="0 0 0"
          to="34 0 0"
          dur={`${DURATION}s`}
          fill="freeze"
        />
        <circle r="118" strokeWidth="3.6" />
        <circle r="109" strokeWidth="1.8" />
        <circle r="26" strokeWidth="2" />
        {Array.from({ length: 16 }, (_, index) => {
          const a = index * Math.PI / 8;
          const x = Math.sin(a) * 118;
          const y = -Math.cos(a) * 118;
          return (
            <g key={index}>
              <path d={`M0 0L${x} ${y}`} strokeWidth="1.45" />
              <g transform={`translate(${x} ${y})`}>
                <g>
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    from="0 0 0"
                    to="-34 0 0"
                    dur={`${DURATION}s`}
                    fill="freeze"
                  />
                  <path d="M0 0V6" strokeWidth="2" />
                  <rect
                    x="-6"
                    y="5"
                    width="12"
                    height="13"
                    rx="4"
                    fill={index === 6 ? '#b85561' : '#718c9b'}
                    strokeWidth="1"
                  />
                  <path d="M-4 8H4V12H-4Z" fill="#edf4e9" stroke="none" />
                </g>
              </g>
            </g>
          );
        })}
      </g>
      <circle r="11" fill="#e1c18b" strokeWidth="3" />
      <circle r="4" fill="#647e8d" stroke="none" />
    </g>
  );
}

function Landscape({ season, uid }: { season: Season; uid: string }) {
  const winter = season === 'winter';

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 820"
      preserveAspectRatio="xMidYMid slice"
      width="100%"
      height="100%"
      style={{ display: 'block' }}
    >
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={winter ? '#78a8c8' : '#5db7d8'} />
          <stop offset=".52" stopColor={winter ? '#d4e5ee' : '#c2ebee'} />
          <stop offset="1" stopColor={winter ? '#fff0dc' : '#fff2d4'} />
        </linearGradient>
        <linearGradient id={`${uid}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={winter ? '#d3e6ef' : '#77c0cd'} />
          <stop offset=".48" stopColor={winter ? '#edf6fa' : '#4098b0'} />
          <stop offset="1" stopColor={winter ? '#b8d2e4' : '#216c8a'} />
        </linearGradient>
        <radialGradient id={`${uid}-sun`}>
          <stop stopColor="#fff8dc" stopOpacity=".94" />
          <stop offset=".24" stopColor="#fff3c8" stopOpacity=".5" />
          <stop offset="1" stopColor="#fff9e9" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#ffffff" stopOpacity=".28" />
          <stop offset=".26" stopColor="#ffffff" stopOpacity=".02" />
          <stop offset=".74" stopColor="#f5fdff" stopOpacity=".1" />
          <stop offset="1" stopColor="#37637e" stopOpacity=".17" />
        </linearGradient>
      </defs>

      <path d="M0 0H1440V820H0Z" fill={`url(#${uid}-sky)`} />
      <circle cx="917" cy="225" r="238" fill={`url(#${uid}-sun)`} />
      <circle cx="917" cy="225" r="47" fill="#fff8dd" opacity=".9" />

      <motion.g
        initial={{ x: 0 }}
        animate={{ x: -42 }}
        transition={{ duration: DURATION, ease: 'linear' }}
        fill="#ffffff"
      >
        <path
          opacity=".58"
          d="M-90 135Q50 94 175 111Q226 76 299 108Q376 96 466 126Q275 141 180 136Z"
        />
        <path
          opacity=".46"
          d="M427 188Q522 161 569 170Q622 139 704 164Q795 156 842 184Q738 199 598 190Z"
        />
        <path
          opacity=".63"
          d="M963 119Q1048 99 1108 107Q1177 65 1265 101Q1383 81 1545 129L1420 141Q1200 131 963 119Z"
        />
        <path
          opacity=".42"
          d="M136 242Q243 222 336 230Q422 201 506 228Q602 221 650 243Q428 251 136 242Z"
        />
      </motion.g>

      <motion.g
        initial={{ x: 0 }}
        animate={{ x: -78 }}
        transition={{ duration: DURATION, ease: 'linear' }}
      >
        <path
          fill={winter ? '#9cb9cb' : '#83b4b8'}
          d="M-70 436L52 346L139 377L247 293L306 326L376 304L473 371L573 314L626 350L730 286L823 356L899 322L985 369L1090 301L1171 353L1263 283L1391 360L1512 300L1590 388V570H-70Z"
        />
        {winter && (
          <path
            fill="#f4f9fb"
            opacity=".91"
            d="M178 347L247 293L306 326L278 318L269 335L248 314L229 335L215 329ZM656 333L730 286L799 339L757 320L745 335L727 309L699 328L689 318ZM1208 325L1263 283L1351 337L1291 319L1274 329L1262 305L1242 317L1236 309Z"
          />
        )}
        <path
          opacity=".66"
          fill={winter ? '#769ab3' : '#528f87'}
          d="M-30 473Q105 370 223 411T460 400T675 409T908 389T1176 409T1540 386V558H-30Z"
        />
      </motion.g>

      <motion.g
        initial={{ x: 25 }}
        animate={{ x: -137 }}
        transition={{ duration: DURATION, ease: 'linear' }}
      >
        <DistantWheel />
        {Array.from({ length: 53 }, (_, i) => {
          const x = i * 33 - 64;
          const h = 18 + ((i * 29) % 58);
          return (
            <g key={i} transform={`translate(${x} ${525 - h})`}>
              <path
                d={`M0 9L15 0L31 9V${h}H0Z`}
                fill={i % 3 === 0 ? '#8098a4' : '#9bafb6'}
              />
              <path
                d="M-2 10L15 -1L33 10"
                stroke={winter ? '#edf7fa' : '#597c83'}
                strokeWidth="4"
                fill="none"
              />
              <path
                d="M5 15H10V21H5ZM19 15H24V21H19Z"
                fill="#f6ebc9"
                opacity=".88"
              />
            </g>
          );
        })}
      </motion.g>

      <path
        d="M0 521Q340 510 697 524T1440 516V820H0Z"
        fill={`url(#${uid}-water)`}
      />

      <motion.g
        initial={{ x: 0 }}
        animate={{ x: -225 }}
        transition={{ duration: DURATION, ease: 'linear' }}
        strokeLinecap="round"
        fill="none"
      >
        {Array.from({ length: 79 }, (_, i) => {
          const x = (i * 173) % 1740;
          const y = 542 + ((i * 37) % 231);
          const length = 12 + ((i * 47) % 102);
          return (
            <motion.path
              key={i}
              d={`M${x} ${y}q${length * 0.4} -3 ${length} 0`}
              stroke={i % 5 === 0 ? '#88b1c8' : '#fffdf1'}
              strokeWidth={1 + (i % 4) * 0.7}
              initial={{ opacity: 0.22 }}
              animate={{ opacity: [0.2, 0.76, 0.2] }}
              transition={{
                duration: 1.3 + (i % 7) * 0.21,
                delay: (i % 13) * 0.06,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          );
        })}
      </motion.g>

      {winter && (
        <motion.path
          initial={{ x: 0 }}
          animate={{ x: -380 }}
          transition={{ duration: DURATION, ease: 'linear' }}
          d="M-20 686Q116 650 252 676T530 674T821 690T1085 664T1330 683T1582 670T1890 682V840H-20Z"
          fill="#f5faff"
          opacity=".88"
        />
      )}

      <motion.g
        initial={{ x: 0 }}
        animate={{ x: -1680 }}
        transition={{ duration: DURATION, ease: 'linear' }}
        fill="#213e4c"
        stroke="#213e4c"
        strokeLinejoin="round"
        opacity=".86"
      >
        {Array.from({ length: 9 }, (_, index) => (
          <g key={index} transform={`translate(${index * 450 - 120} 0)`}>
            <path d="M-9 843L-6 24H6L10 843Z" />
            <path d="M-71 94H88V101H-71ZM-46 154H56V160H-46Z" />
            <path d="M-57 101L-5 153M67 101L5 153" fill="none" strokeWidth="4" />
            {[ -57, -25, 27, 71 ].map((x) => (
              <g key={x} transform={`translate(${x} 89)`}>
                <path d="M0 -12V6" strokeWidth="3" />
                <path d="M-5 -9H5M-5 -5H5M-5 -1H5" strokeWidth="2.5" />
              </g>
            ))}
            <path
              d="M-57 78Q168 129 393 78M27 78Q252 115 477 78M71 78Q296 143 521 78M-26 151Q199 191 424 151"
              strokeWidth="2.8"
              fill="none"
            />
            <path d="M-13 327H13V344H-13Z" fill="#d8c49a" stroke="none" />
            <path d="M-7 388L7 379M-7 402L7 393" stroke="#d7b164" strokeWidth="5" />
          </g>
        ))}
        <path d="M-300 753H3600M-300 779H3600" strokeWidth="10" />
        {Array.from({ length: 39 }, (_, i) => (
          <path key={i} d={`M${i * 96 - 100} 739v103`} strokeWidth="9" />
        ))}
      </motion.g>

      <path d="M0 0H1440V820H0Z" fill={`url(#${uid}-glass)`} />
      <path d="M168 0H291L0 580V340ZM1177 0H1224L809 820H763Z" fill="#ffffff" opacity=".075" />
    </svg>
  );
}

const BELLS = [
  [98, 55, -22],
  [84, 69, -15],
  [74, 85, -12],
  [65, 104, -6],
  [59, 124, 2],
  [57, 144, 12],
  [61, 163, 19],
] as const;

function OpeningTitle({ uid }: { uid: string }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.55, delay: 1.4 }}
      style={{
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        background:
          'radial-gradient(ellipse at 50% 51%,rgba(250,249,239,.96) 0%,rgba(248,248,237,.82) 35%,rgba(245,249,247,.19) 78%)',
      }}
    >
      <svg
        viewBox="0 0 720 252"
        role="img"
        aria-label="余白に咲くスズラン / Seichi-Junrei"
        style={{ width: 'min(96%, 850px)', overflow: 'visible' }}
      >
        <defs>
          <mask id={`${uid}-writing`} maskUnits="userSpaceOnUse" x="140" y="30" width="575" height="115">
            <motion.path
              d="M147 101H699"
              fill="none"
              stroke="#fff"
              strokeWidth="94"
              variants={DRAW_STROKE}
              initial="hidden"
              animate="visible"
              transition={{ duration: 1.18, delay: 2.03, ease: 'easeInOut' }}
            />
          </mask>
        </defs>

        <g fill="none" stroke="#315f55" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <motion.path
            d="M132 224C130 175 108 102 119 68C124 50 112 34 94 42C63 55 43 110 55 169"
            variants={DRAW_STROKE}
            initial="hidden"
            animate="visible"
            transition={{ duration: 1.14, delay: 1.5, ease: 'easeInOut' }}
          />
          <motion.path
            d="M130 219C107 196 83 167 89 115C111 137 122 169 130 219ZM131 219C126 158 143 116 165 89C166 142 156 184 131 219Z"
            variants={DRAW_LEAF}
            initial="hidden"
            animate="visible"
            fill="#548a69"
            transition={{ duration: 1.21, delay: 1.67 }}
          />
          <motion.path
            d="M132 218Q144 151 158 111M127 211Q98 153 95 132"
            strokeWidth="1.25"
            variants={DRAW_STROKE}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.72, delay: 2.03 }}
          />
          {BELLS.map(([x, y, rotation], index) => (
            <g key={index} transform={`translate(${x} ${y}) rotate(${rotation})`}>
              <motion.path
                d="M-5 -9Q5 -12 8 -2M8 -2C-1 -1 1 9 -3 13Q0 17 4 14Q8 20 12 14Q16 17 20 13C15 8 17 -1 8 -2Z"
                fill="#fffdf3"
                variants={DRAW_BELL}
                initial="hidden"
                animate="visible"
                transition={{ duration: 0.53, delay: 1.97 + index * 0.095 }}
              />
              <motion.path
                d="M6 2Q3 7 4 11M11 2Q14 7 13 11"
                strokeWidth="1.1"
                variants={DRAW_STROKE}
                initial="hidden"
                animate="visible"
                transition={{ duration: 0.3, delay: 2.32 + index * 0.09 }}
              />
            </g>
          ))}
          <motion.path
            d="M173 153C292 158 475 146 661 152"
            strokeWidth="1.3"
            variants={DRAW_STROKE}
            initial="hidden"
            animate="visible"
            transition={{ duration: 1.18, delay: 2.44, ease: 'easeInOut' }}
          />
        </g>

        <text
          x="423"
          y="122"
          textAnchor="middle"
          fontFamily={SERIF}
          fontWeight="500"
          fontSize="48"
          letterSpacing="4"
          fill="#203f45"
          mask={`url(#${uid}-writing)`}
        >
          余白に咲くスズラン
        </text>

        <motion.text
          x="422"
          y="192"
          textAnchor="middle"
          fontFamily="Georgia,serif"
          fontSize="25"
          fontStyle="italic"
          letterSpacing="5"
          fill="#365b5d"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.78, delay: 2.78 }}
        >
          Seichi-Junrei
        </motion.text>
      </svg>
    </motion.div>
  );
}

function Departure({
  season,
  reducedMotion,
  onFinish,
}: Omit<TrainWindowPreloaderProps, 'open'>) {
  const uid = `departure-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const dialog = React.useRef<HTMLDialogElement>(null);
  const callback = React.useRef(onFinish);
  const finished = React.useRef(false);
  const [ended, setEnded] = React.useState(false);
  const still = useTravelReducedMotion(reducedMotion);

  React.useEffect(() => {
    callback.current = onFinish;
  }, [onFinish]);

  const finish = React.useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    setEnded(true);
    callback.current();
  }, []);

  React.useEffect(() => {
    if (ended) return;
    if (still) {
      finish();
      return;
    }

    const element = dialog.current;
    if (element && !element.open) {
      if (typeof element.showModal === 'function') element.showModal();
      else element.setAttribute('open', '');
    }

    const timer = window.setTimeout(finish, DURATION * 1000 + 180);

    return () => {
      window.clearTimeout(timer);
      if (element?.open && typeof element.close === 'function') element.close();
    };
  }, [ended, still, finish]);

  if (still || ended) return null;

  return (
    <dialog
      ref={dialog}
      data-sj-opening=""
      aria-label="电车车窗开场"
      onCancel={(event) => {
        event.preventDefault();
        finish();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          finish();
        }
      }}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        maxWidth: 'none',
        maxHeight: 'none',
        margin: 0,
        padding: 0,
        border: 0,
        background: 'transparent',
        overflow: 'hidden',
        zIndex: 10000,
      }}
    >
      <style>{'dialog[data-sj-opening]::backdrop{background:transparent}'}</style>
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: [1, 1, 0] }}
        transition={{ duration: DURATION, times: [0, 0.875, 1], ease: 'easeInOut' }}
        onAnimationComplete={finish}
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(165deg,#d8d7cb 0%,#b2b9b8 45%,#929e9e 75%,#b5b6a9 100%)',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 'max(55px,7vh) 5vw max(55px,8vh)',
            borderRadius: 'clamp(32px,7vw,104px)',
            border: '9px solid #34474a',
            boxShadow:
              '0 0 0 5px #758486,0 0 0 9px #c6cfca,0 0 0 11px #7a8785,0 15px 28px #26393955,inset 0 0 28px #142f3e',
            overflow: 'hidden',
            background: '#d4e8ed',
          }}
        >
          <Landscape season={season} uid={uid} />
          <OpeningTitle uid={uid} />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 'inherit',
              pointerEvents: 'none',
              boxShadow: 'inset 0 12px 32px #162f3f55,inset 0 -7px 18px #19374735',
            }}
          />
        </div>

        <svg
          aria-hidden="true"
          viewBox="0 0 220 32"
          style={{
            position: 'absolute',
            width: 'min(38vw,220px)',
            left: '50%',
            bottom: '2.2vh',
            transform: 'translateX(-50%)',
          }}
        >
          <path d="M8 6Q110 -1 212 6L207 25Q110 32 13 25Z" fill="#617477" />
          <path d="M13 7Q110 1 207 7L204 15H16Z" fill="#a8b7b5" />
          <path d="M43 18H177" stroke="#354e53" strokeWidth="4" strokeLinecap="round" />
          <circle cx="24" cy="16" r="3" fill="#ecede1" />
          <circle cx="196" cy="16" r="3" fill="#ecede1" />
        </svg>

        <button
          type="button"
          autoFocus
          onClick={finish}
          style={{
            position: 'absolute',
            top: 'max(12px,env(safe-area-inset-top))',
            right: 'max(16px,env(safe-area-inset-right))',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 9,
            minHeight: 40,
            padding: '8px 15px',
            border: '1px solid #ffffff80',
            borderRadius: 999,
            color: '#fff',
            background: 'rgba(22,45,53,.86)',
            fontSize: 13,
            cursor: 'pointer',
            letterSpacing: '.04em',
          }}
        >
          跳过开场 / Skip
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16">
            <path d="M3 3L10 8L3 13ZM12 3V13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        </button>
      </motion.div>
    </dialog>
  );
}

export function TrainWindowPreloader({
  open,
  ...props
}: TrainWindowPreloaderProps) {
  return open ? <Departure {...props} /> : null;
}
