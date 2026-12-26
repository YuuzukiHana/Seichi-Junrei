import * as React from 'react';
import type { TimeOfDay } from '../../types/theme';
import { useTravelReducedMotion } from './AmbientParticleCanvas';

export interface InteractiveFerrisWheelProps {
  size?: number;
  compact?: boolean;
  timeOfDay?: TimeOfDay;
  reducedMotion?: boolean;
  className?: string;
  showControls?: boolean;
}

type PaletteId = 'rainbow' | 'sakura' | 'ice' | 'gold';

const PALETTES: Record<PaletteId, { label: string; colors: readonly string[] }> = {
  rainbow: {
    label: '虹彩',
    colors: ['#ff7893', '#ffac69', '#ffdb75', '#84e6a1', '#52dfd3', '#69baff', '#a798ff', '#ed8de5'],
  },
  sakura: {
    label: '夜樱',
    colors: ['#ffa5bb', '#ffcad7', '#f887aa', '#e5b7ff', '#fff0e9', '#ff94ae', '#ffccbe', '#df91c8'],
  },
  ice: {
    label: '冰晶',
    colors: ['#ddf9ff', '#9ae8ff', '#80baff', '#bcdbff', '#e3fcff', '#99d8fc', '#a9a8ff', '#72e2ef'],
  },
  gold: {
    label: '琥珀',
    colors: ['#fff0b3', '#ffd27d', '#ffab61', '#f9dc9d', '#fff3d5', '#ffc677', '#f0b25a', '#ffe2a0'],
  },
};

const PALETTE_ORDER: PaletteId[] = ['rainbow', 'sakura', 'ice', 'gold'];
const CENTER_X = 240;
const CENTER_Y = 216;
const RADIUS = 176;
const CABIN_COUNT = 16;

function point(index: number, count: number, radius: number) {
  const a = index * Math.PI * 2 / count;
  return {
    x: CENTER_X + radius * Math.sin(a),
    y: CENTER_Y - radius * Math.cos(a),
  };
}

function Cabin({
  number,
  color,
  night,
  windowId,
}: {
  number: number;
  color: string;
  night: boolean;
  windowId: string;
}) {
  const special = number === 7;
  const enamel = special ? '#c94e60' : night ? '#304961' : '#557b8b';
  const edge = special ? '#9f3146' : '#304c5b';

  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M0 0V7M-6 10L0 5L6 10" fill="none" stroke={edge} strokeWidth="2.1" />
      <circle r="2.9" fill="#f5d596" stroke={edge} strokeWidth="1.3" />
      {special && (
        <circle cy="22" r="23" fill="#ff536c" opacity={night ? 0.21 : 0.09} />
      )}
      <path
        d="M-14 13Q-12 8 -6 8H6Q12 8 14 13L15 24Q15 32 8 34H-8Q-15 32 -15 24Z"
        fill={enamel}
        stroke={edge}
        strokeWidth="1.5"
      />
      <path
        d="M-11 14Q-10 11 -6 11H6Q10 11 11 14L12 24H-12Z"
        fill={`url(#${windowId})`}
        stroke={night ? '#e1f3ff' : '#d6e5e6'}
        strokeWidth=".8"
      />
      <path d="M0 11V24M-6 12L-8 24M6 12L8 24" stroke={edge} fill="none" strokeWidth=".95" />
      <path d="M-13 13Q0 7 13 13" stroke={special ? '#ff9a9c' : color} strokeWidth="2.8" fill="none" />
      <path d="M-12 26Q0 29 12 26" stroke={special ? '#ffbbc1' : color} strokeWidth="1.5" fill="none" />
      <path d="M-8 34L-5 36H5L8 34" fill="#243e4c" />
      <text
        x="0"
        y="32"
        textAnchor="middle"
        fontFamily="Georgia,serif"
        fontWeight="700"
        fontSize="5.5"
        fill="#fff8e8"
      >
        {String(number).padStart(2, '0')}
      </text>
      {special && (
        <path d="M-16 8L-14 4L-12 8L-8 10L-12 12L-14 16L-16 12L-20 10Z" fill="#ffe1bb" />
      )}
    </g>
  );
}

export function InteractiveFerrisWheel({
  size,
  compact = false,
  timeOfDay = 'day',
  reducedMotion = false,
  className,
  showControls,
}: InteractiveFerrisWheelProps) {
  const uid = `noria-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const still = useTravelReducedMotion(reducedMotion);
  const [palette, setPalette] = React.useState<PaletteId>('rainbow');
  const [paused, setPaused] = React.useState(false);

  const rotor = React.useRef<SVGGElement>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const cabins = React.useRef<Array<SVGGElement | null>>([]);
  const angle = React.useRef(0);
  const angularVelocity = React.useRef(0);

  const night = timeOfDay === 'night';
  const controls = showControls ?? !compact;
  const colors = PALETTES[palette].colors;
  const steel = night ? '#839ec4' : '#547383';
  const brightSteel = night ? '#ccdef4' : '#b3cbd0';
  const colorAt = (index: number) => colors[index % colors.length] ?? '#ffd27d';

  const impulse = React.useCallback((amount: number) => {
    angularVelocity.current = Math.min(78, angularVelocity.current + amount);
  }, []);

  React.useEffect(() => {
    if (still || paused) {
      angularVelocity.current = 0;
      return;
    }

    let frame = 0;
    let previous = 0;
    let lastScroll = window.scrollY;
    let visible = true;

    const damping = 1.32;
    const motor = compact ? 2.6 : 3.2;

    function update(now: number) {
      frame = 0;
      if (!visible || document.hidden) return;

      const dt = previous ? Math.min(0.05, (now - previous) / 1000) : 0;
      previous = now;

      const attenuation = Math.exp(-damping * dt);
      const travel =
        motor * dt +
        angularVelocity.current * (1 - attenuation) / damping;

      angle.current = (angle.current + travel) % 360;
      angularVelocity.current *= attenuation;

      rotor.current?.setAttribute(
        'transform',
        `rotate(${angle.current} ${CENTER_X} ${CENTER_Y})`,
      );

      for (const cabin of cabins.current) {
        cabin?.setAttribute('transform', `rotate(${-angle.current})`);
      }

      frame = window.requestAnimationFrame(update);
    }

    function synchronize() {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      lastScroll = window.scrollY;

      if (visible && !document.hidden) {
        frame = window.requestAnimationFrame(update);
      }
    }

    function scroll() {
      const distance = Math.abs(window.scrollY - lastScroll);
      lastScroll = window.scrollY;

      if (visible && !document.hidden && distance > 0) {
        impulse(Math.min(4, distance * 0.026));
      }
    }

    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          synchronize();
        }, { rootMargin: '80px' })
      : null;

    if (root.current) observer?.observe(root.current);

    window.addEventListener('scroll', scroll, { passive: true });
    document.addEventListener('visibilitychange', synchronize);
    synchronize();

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('scroll', scroll);
      document.removeEventListener('visibilitychange', synchronize);
    };
  }, [still, paused, compact, impulse]);

  return (
    <div
      ref={root}
      className={className}
      style={{
        width: size ?? (compact ? 224 : 440),
        maxWidth: '100%',
        marginInline: 'auto',
        userSelect: 'none',
      }}
    >
      <button
        aria-label={still ? '薄野摩天轮，七号座舱为红色' : '轻推摩天轮，加速转动'}
        type="button"
        disabled={still}
        onPointerEnter={(event) => {
          if (
            !still &&
            !paused &&
            event.pointerType === 'mouse' &&
            window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
          ) {
            impulse(12);
          }
        }}
        onClick={() => {
          if (still) return;
          if (paused) setPaused(false);
          impulse(46);
        }}
        style={{
          appearance: 'none',
          display: 'block',
          width: '100%',
          border: 0,
          borderRadius: '50%',
          padding: 0,
          background: 'transparent',
          cursor: still ? 'default' : 'pointer',
          touchAction: 'manipulation',
        }}
      >
        <svg
          viewBox="0 0 480 474"
          width="100%"
          aria-hidden="true"
          style={{ display: 'block', overflow: 'visible' }}
        >
          <defs>
            <radialGradient id={`${uid}-sky`}>
              <stop stopColor={night ? '#365483' : '#c9e4ed'} stopOpacity=".62" />
              <stop offset=".72" stopColor={night ? '#24436a' : '#e3f2f0'} stopOpacity=".28" />
              <stop offset="1" stopColor={night ? '#19304b' : '#f2faf6'} stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${uid}-window`} x1="0" y1="0" x2=".3" y2="1">
              <stop stopColor={night ? '#fff7cb' : '#f3fbff'} />
              <stop offset="1" stopColor={night ? '#e4ac65' : '#8ab7c5'} />
            </linearGradient>
            <linearGradient id={`${uid}-support`} x1="0" y1="0" x2="1" y2="0">
              <stop stopColor={steel} />
              <stop offset=".52" stopColor={brightSteel} />
              <stop offset="1" stopColor={steel} />
            </linearGradient>
            <filter id={`${uid}-glow`} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <ellipse cx="240" cy="225" rx="238" ry="225" fill={`url(#${uid}-sky)`} />

          {night && (
            <g>
              {Array.from({ length: 23 }, (_, i) => (
                <circle
                  key={i}
                  cx={17 + (i * 139) % 451}
                  cy={24 + (i * 89) % 397}
                  r={2 + ((i * 7) % 13)}
                  fill={colorAt(i)}
                  opacity={0.035 + (i % 5) * 0.017}
                />
              ))}
              <circle
                cx="240"
                cy="216"
                r="172"
                fill="none"
                stroke={colorAt(4)}
                strokeWidth="5"
                opacity=".35"
                filter={`url(#${uid}-glow)`}
              />
            </g>
          )}

          <ellipse cx="240" cy="449" rx="165" ry="12" fill={steel} opacity=".13" />

          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M123 439L240 207L357 439M152 439L240 229L328 439" stroke={steel} strokeWidth="10" />
            <path d="M123 439L240 207L357 439" stroke={`url(#${uid}-support)`} strokeWidth="5" />
            <path d="M149 386L305 386M170 345H309M189 305H290M157 384L192 346L168 332M322 384L288 346L308 332" stroke={steel} strokeWidth="3.5" />
            <path d="M127 423H350M128 415H350" stroke={brightSteel} strokeWidth="2" />
          </g>

          <g ref={rotor}>
            <g fill="none" stroke={steel} strokeLinejoin="round">
              <circle cx="240" cy="216" r="176" strokeWidth="4.5" />
              <circle cx="240" cy="216" r="158" strokeWidth="3.5" />
              <circle cx="240" cy="216" r="145" strokeWidth="1" opacity=".65" />
              <circle cx="240" cy="216" r="36" strokeWidth="3" />
              <circle cx="240" cy="216" r="47" strokeWidth="1.3" />

              {Array.from({ length: 32 }, (_, i) => {
                const a = point(i, 32, 176);
                const b = point(i + 0.5, 32, 158);
                const c = point(i + 1, 32, 176);
                return (
                  <path
                    key={i}
                    d={`M${a.x} ${a.y}L${b.x} ${b.y}L${c.x} ${c.y}`}
                    strokeWidth="1.65"
                  />
                );
              })}

              {Array.from({ length: CABIN_COUNT }, (_, i) => {
                const a = point(i, 16, 176);
                const b = point(i - 0.5, 16, 36);
                const c = point(i + 0.5, 16, 36);
                const d = point(i, 16, 47);
                return (
                  <g key={i}>
                    <path
                      d={`M${b.x} ${b.y}L${a.x} ${a.y}L${c.x} ${c.y}`}
                      strokeWidth="1.05"
                      opacity=".65"
                    />
                    <path
                      d={`M240 216L${a.x} ${a.y}`}
                      strokeWidth="2.5"
                    />
                    <path
                      d={`M${d.x} ${d.y}L${a.x} ${a.y}`}
                      stroke={colorAt(i)}
                      strokeWidth={night ? 1.9 : 1.25}
                      opacity={night ? 0.94 : 0.66}
                    />
                  </g>
                );
              })}
            </g>

            <g filter={night ? `url(#${uid}-glow)` : undefined}>
              {Array.from({ length: 64 }, (_, i) => {
                const p = point(i, 64, 169);
                return (
                  <circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r={i % 4 === 0 ? 3 : 1.95}
                    fill={colorAt(Math.floor(i / 4))}
                  />
                );
              })}
            </g>

            {Array.from({ length: CABIN_COUNT }, (_, i) => {
              const p = point(i, CABIN_COUNT, RADIUS);
              return (
                <g
                  key={i}
                  data-cabin={i + 1}
                  transform={`translate(${p.x} ${p.y})`}
                >
                  <g ref={(node) => { cabins.current[i] = node; }}>
                    <Cabin
                      number={i + 1}
                      color={colorAt(i)}
                      night={night}
                      windowId={`${uid}-window`}
                    />
                  </g>
                </g>
              );
            })}
          </g>

          <g transform="translate(240 216)">
            <circle r="24" fill={steel} stroke={brightSteel} strokeWidth="3" />
            <circle r="17" fill={night ? '#253c5c' : '#edf2e8'} stroke={colorAt(3)} strokeWidth="2.5" />
            <path
              d="M0 -13L3 -4L12 -5L5 1L8 10L0 5L-8 10L-5 1L-12 -5L-3 -4Z"
              fill={colorAt(1)}
            />
            <circle r="3.5" fill="#fff3cc" />
          </g>

          <g stroke={steel} strokeLinejoin="round">
            <path d="M103 432H377L392 446H88Z" fill={brightSteel} strokeWidth="2" />
            <path d="M88 446H392V453H88Z" fill={steel} />
            <path d="M172 430V410L188 399H292L308 410V430Z" fill={night ? '#304b69' : '#e3eeeb'} strokeWidth="2" />
            <path d="M167 411L187 397H293L313 411Z" fill={steel} />
            {Array.from({ length: 9 }, (_, i) => (
              <path
                key={i}
                d={`M${180 + i * 14} 414h9v12h-9Z`}
                fill={night ? '#f2d39a' : '#94bdc8'}
                strokeWidth=".8"
              />
            ))}
          </g>
        </svg>
      </button>

      {controls && (
        <div
          role="group"
          aria-label="摩天轮灯光与转动"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 6,
            marginTop: 5,
          }}
        >
          {PALETTE_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={palette === id}
              aria-label={`${PALETTES[id].label}灯光`}
              title={id}
              onClick={() => setPalette(id)}
              style={{
                display: 'inline-flex',
                gap: 5,
                alignItems: 'center',
                padding: '7px 9px',
                minHeight: 34,
                fontSize: 12,
                borderRadius: 18,
                cursor: 'pointer',
                color: 'var(--ink-primary)',
                background: palette === id ? 'var(--accent-soft)' : 'var(--bg-glass)',
                border: `1px solid ${palette === id ? 'var(--accent-primary)' : 'var(--border-hairline)'}`,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 13,
                  height: 13,
                  borderRadius: '50%',
                  background: `conic-gradient(${PALETTES[id].colors.join(',')})`,
                  boxShadow: 'inset 0 0 0 1px #ffffff70',
                }}
              />
              {PALETTES[id].label}
            </button>
          ))}
          {!still && (
            <button
              type="button"
              aria-label={paused ? '继续转动' : '暂停转动'}
              onClick={() => setPaused((value) => !value)}
              style={{
                display: 'grid',
                placeItems: 'center',
                width: 34,
                height: 34,
                borderRadius: '50%',
                border: '1px solid var(--border-hairline)',
                background: 'var(--bg-glass)',
                color: 'var(--ink-primary)',
                cursor: 'pointer',
              }}
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="currentColor">
                <path d={paused ? 'M4 2L14 8L4 14Z' : 'M3 2H6V14H3ZM10 2H13V14H10Z'} />
              </svg>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
