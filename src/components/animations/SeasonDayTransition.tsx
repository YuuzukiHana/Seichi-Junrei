import * as React from 'react';
import { motion } from 'framer-motion';
import type { TransitionKind } from '../../types/theme';
import { useTravelReducedMotion } from './AmbientParticleCanvas';

export interface SeasonDayTransitionProps {
  transitioning: TransitionKind | null;
  reducedMotion: boolean;
  onComplete: () => void;
}

interface Wash {
  origin: [number, number];
  light: string;
  middle: string;
  deep: string;
  edge: string;
}

const WASHES: Record<TransitionKind, Wash> = {
  'winter-to-summer': {
    origin: [165, 760],
    light: '#e3f3d6',
    middle: '#95d8c8',
    deep: '#52b7b0',
    edge: '#d7f3c2',
  },
  'summer-to-winter': {
    origin: [1015, 115],
    light: '#f8fbff',
    middle: '#c1daed',
    deep: '#89add3',
    edge: '#ffffff',
  },
  'day-to-night': {
    origin: [860, 80],
    light: '#474377',
    middle: '#203c66',
    deep: '#0c1934',
    edge: '#87b9ed',
  },
  'night-to-day': {
    origin: [390, 795],
    light: '#fff1c7',
    middle: '#f1d7ce',
    deep: '#a6d6e5',
    edge: '#fff9e4',
  },
};

function blot(cx: number, cy: number, radius: number, phase: number): string {
  const count = 64;
  const points = Array.from({ length: count }, (_, i) => {
    const a = i * Math.PI * 2 / count;
    const r = radius * (
      1 +
      0.058 * Math.sin(5 * a + phase) +
      0.045 * Math.cos(9 * a - phase) +
      0.018 * Math.sin(23 * a + phase)
    );

    return {
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r,
    };
  });

  function midpoint(i: number) {
    const a = points[i % count]!;
    const b = points[(i + 1) % count]!;
    return `${((a.x + b.x) / 2).toFixed(2)} ${((a.y + b.y) / 2).toFixed(2)}`;
  }

  let d = `M${midpoint(count - 1)}`;
  for (let i = 0; i < count; i += 1) {
    const p = points[i]!;
    d += `Q${p.x.toFixed(2)} ${p.y.toFixed(2)} ${midpoint(i)}`;
  }
  return `${d}Z`;
}

function SnowCrystal({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill="none" stroke="#ffffff" strokeWidth="2.3" strokeLinecap="round">
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} transform={`rotate(${i * 60})`} d="M0 0V-23M-6 -19L0 -13L6 -19M-4 -10L0 -6L4 -10" />
      ))}
      <circle r="4" />
    </g>
  );
}

function TransitionScene({
  kind,
  reducedMotion,
  onComplete,
}: {
  kind: TransitionKind;
  reducedMotion: boolean;
  onComplete: () => void;
}) {
  const still = useTravelReducedMotion(reducedMotion);
  const uid = `wash-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const callback = React.useRef(onComplete);
  const completed = React.useRef(false);
  const [ended, setEnded] = React.useState(false);
  const wash = WASHES[kind];
  const [x, y] = wash.origin;

  const paths = React.useMemo(() => [
    blot(x, y, 0.1, 0),
    blot(600, 450, 1060, 1),
    blot(600, 450, 1060, 2),
    blot(1200 - x, 900 - y, 0.1, 3),
  ], [x, y]);

  const finish = React.useCallback(() => {
    if (completed.current) return;
    completed.current = true;
    setEnded(true);
    callback.current();
  }, []);

  React.useEffect(() => {
    callback.current = onComplete;
  }, [onComplete]);

  React.useEffect(() => {
    if (still) {
      finish();
      return;
    }

    const timer = window.setTimeout(finish, 760);
    return () => window.clearTimeout(timer);
  }, [still, finish]);

  if (still || ended) return null;

  const snow = kind === 'summer-to-winter';
  const leaves = kind === 'winter-to-summer';
  const stars = kind === 'day-to-night';

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 900"
      preserveAspectRatio="xMidYMid slice"
      style={{
        position: 'fixed',
        width: '100%',
        height: '100%',
        inset: 0,
        display: 'block',
        pointerEvents: 'none',
        zIndex: 9990,
      }}
    >
      <defs>
        <radialGradient id={`${uid}-paint`} cx={x / 1200} cy={y / 900} r="1.14">
          <stop stopColor={wash.light} />
          <stop offset=".48" stopColor={wash.middle} />
          <stop offset="1" stopColor={wash.deep} />
        </radialGradient>

        <pattern id={`${uid}-paper`} width="106" height="88" patternUnits="userSpaceOnUse">
          {Array.from({ length: 27 }, (_, i) => (
            <path
              key={i}
              d={`M${(i * 37) % 106} ${(i * 31) % 88}q${2 + i % 7} ${i % 3 - 1} ${4 + i % 13} ${i % 5 - 2}`}
              stroke={i % 3 === 0 ? wash.deep : wash.edge}
              strokeWidth={i % 2 === 0 ? 0.6 : 1}
              opacity=".32"
              fill="none"
            />
          ))}
        </pattern>

        <clipPath id={`${uid}-clip`} clipPathUnits="userSpaceOnUse">
          <motion.path
            initial={{ d: paths[0] }}
            animate={{ d: paths }}
            transition={{
              duration: 0.72,
              times: [0, 0.46, 0.54, 1],
              ease: 'easeInOut',
            }}
            onAnimationComplete={finish}
          />
        </clipPath>
      </defs>

      <motion.path
        initial={{ d: paths[0] }}
        animate={{ d: paths, opacity: [0, 0.42, 0.38, 0] }}
        transition={{ duration: 0.72, times: [0, 0.46, 0.54, 1], ease: 'easeInOut' }}
        stroke={wash.edge}
        strokeWidth="34"
        fill="none"
      />

      <g clipPath={`url(#${uid}-clip)`}>
        <path d="M0 0H1200V900H0Z" fill={`url(#${uid}-paint)`} />

        {Array.from({ length: 15 }, (_, i) => (
          <ellipse
            key={i}
            cx={(i * 257) % 1200}
            cy={(i * 173) % 900}
            rx={93 + (i * 53) % 200}
            ry={50 + (i * 29) % 143}
            transform={`rotate(${i * 23} ${(i * 257) % 1200} ${(i * 173) % 900})`}
            fill={i % 2 === 0 ? wash.light : wash.deep}
            opacity={0.055 + (i % 5) * 0.014}
          />
        ))}

        <path d="M0 0H1200V900H0Z" fill={`url(#${uid}-paper)`} opacity=".54" />

        {snow && (
          <motion.g initial={{ y: -52, x: 0 }} animate={{ y: 75, x: -25 }} transition={{ duration: 0.72, ease: 'linear' }}>
            {Array.from({ length: 61 }, (_, i) => (
              <g key={i} opacity={0.26 + (i % 7) * 0.1}>
                <SnowCrystal x={(i * 193) % 1210} y={(i * 137) % 940 - 20} scale={0.23 + (i % 6) * 0.16} />
              </g>
            ))}
          </motion.g>
        )}

        {leaves && (
          <motion.g initial={{ x: -60, y: 48 }} animate={{ x: 65, y: -54 }} transition={{ duration: 0.72, ease: 'easeInOut' }}>
            {Array.from({ length: 37 }, (_, i) => (
              <g
                key={i}
                transform={`translate(${(i * 271) % 1250} ${(i * 173) % 980}) rotate(${i * 47}) scale(${0.48 + (i % 5) * 0.24})`}
                opacity={0.24 + (i % 4) * 0.1}
              >
                <path d="M0 0Q-9 -24 21 -40Q31 -13 0 0Z" fill={i % 3 === 0 ? '#fff6be' : '#e1f5cb'} />
                <path d="M-4 6Q8 -12 18 -33M6 -12L3 -24M10 -19L20 -21" stroke="#589a72" strokeWidth="1.3" fill="none" />
              </g>
            ))}
          </motion.g>
        )}

        {stars && (
          <g>
            {Array.from({ length: 89 }, (_, i) => (
              <g key={i} transform={`translate(${(i * 239) % 1200} ${(i * 127) % 900}) scale(${0.18 + (i % 7) * 0.13})`}>
                <path d="M0 -12L2 -2L10 0L2 2L0 12L-2 2L-10 0L-2 -2Z" fill={i % 4 === 0 ? '#ffdda5' : '#e0f4ff'} opacity=".86" />
              </g>
            ))}
            <motion.g initial={{ x: 130, y: -55 }} animate={{ x: -270, y: 135 }} transition={{ duration: 0.72, ease: 'linear' }}>
              <path d="M750 280L1010 151L760 287Z" fill="#b5d9ff" opacity=".42" />
              <circle cx="750" cy="284" r="5.5" fill="#f1fbff" />
            </motion.g>
            <path d="M318 244L426 187L509 260L582 201L678 265" fill="none" stroke="#e5f5ff" strokeWidth="1.5" opacity=".46" />
          </g>
        )}

        {!snow && !leaves && !stars && (
          <motion.g initial={{ y: 77 }} animate={{ y: -37 }} transition={{ duration: 0.72, ease: 'easeInOut' }}>
            <circle cx="605" cy="487" r="138" fill="#fff3ca" opacity=".26" />
            <circle cx="605" cy="487" r="100" fill="#fff8df" opacity=".56" />
            <circle cx="605" cy="487" r="76" fill="#fffdf2" />
            {Array.from({ length: 24 }, (_, i) => (
              <path key={i} d="M605 320V217" transform={`rotate(${i * 15} 605 487)`} stroke="#fff4cf" strokeWidth={i % 3 === 0 ? 4 : 2} opacity=".36" />
            ))}
            <path d="M0 634Q220 568 427 637T821 624T1200 610V900H0Z" fill="#96c4cf" opacity=".37" />
            <path d="M0 695Q360 623 683 686T1200 654V900H0Z" fill="#f7e7cf" opacity=".62" />
          </motion.g>
        )}
      </g>
    </svg>
  );
}

export function SeasonDayTransition({
  transitioning,
  reducedMotion,
  onComplete,
}: SeasonDayTransitionProps) {
  if (!transitioning) return null;

  return (
    <TransitionScene
      key={transitioning}
      kind={transitioning}
      reducedMotion={reducedMotion}
      onComplete={onComplete}
    />
  );
}
