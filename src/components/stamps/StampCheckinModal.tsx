import * as React from 'react';
import { motion } from 'framer-motion';
import type { Season, Spot } from '../../types/travel';
import type { CollectedStamp } from '../../types/stamps';
import { STAMP_DESIGN_CATALOG } from '../../types/stamps';
import { useTravelReducedMotion } from '../animations/AmbientParticleCanvas';
import { StationStampSvg } from './StationStampSvg';

export interface StampCheckinModalProps {
  spot: Spot | null;
  season: Season;
  existingStamp?: CollectedStamp;
  reducedMotion?: boolean;
  onCollect: (entry: CollectedStamp) => void;
  onClose: () => void;
}

const WEATHER: Record<Season, string[]> = {
  winter: ['晴', '多云', '阴', '小雪', '大雪', '雨', '雾'],
  summer: ['晴', '多云', '阴', '小雨', '阵雨', '海风', '晚霞'],
};

const SERIF = 'var(--font-serif)';

function StampPress({
  active,
  existing,
  color,
  designId,
}: {
  active: boolean;
  existing: boolean;
  color: string;
  designId: CollectedStamp['stampDesignId'];
}) {
  const uid = `press-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <motion.div
      initial={false}
      animate={active ? {
        x: [0, 0, -2.8, 2.1, -1.2, 0],
        y: [0, 0, 2, -1.5, 0.7, 0],
      } : { x: 0, y: 0 }}
      transition={{
        duration: 0.62,
        times: [0, 0.4, 0.45, 0.5, 0.55, 1],
      }}
      style={{
        position: 'relative',
        width: 208,
        height: 208,
        maxWidth: '100%',
        margin: '0 auto',
        display: 'grid',
        placeItems: 'center',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 7,
          border: `1px dashed ${color}55`,
          borderRadius: '50%',
        }}
      />

      <div style={{ transform: 'rotate(-7deg)' }}>
        <StationStampSvg
          designId={designId}
          size={175}
          faded={!existing}
          showTexture={existing}
        />
      </div>

      {active && (
        <>
          <svg
            viewBox="0 0 240 240"
            width="232"
            height="232"
            aria-hidden="true"
            style={{ position: 'absolute', overflow: 'visible', pointerEvents: 'none' }}
          >
            {[0, 1, 2].map((i) => (
              <motion.circle
                key={i}
                cx="120"
                cy="120"
                fill="none"
                stroke={color}
                strokeWidth={2.6 - i * 0.55}
                initial={{ r: 73, opacity: 0 }}
                animate={{ r: [73, 96, 120], opacity: [0, 0.48, 0] }}
                transition={{
                  duration: 0.39,
                  delay: 0.25 + i * 0.045,
                  ease: 'easeOut',
                }}
              />
            ))}
            {Array.from({ length: 18 }, (_, i) => {
              const angle = i * Math.PI * 2 / 18;
              const radius = 103 + (i * 7) % 23;
              return (
                <motion.circle
                  key={i}
                  cx="120"
                  cy="120"
                  r={1 + (i % 4) * 0.45}
                  fill={color}
                  initial={{ opacity: 0, x: Math.cos(angle) * 72, y: Math.sin(angle) * 72 }}
                  animate={{
                    x: Math.cos(angle) * radius,
                    y: Math.sin(angle) * radius,
                    opacity: [0, 0.68, 0],
                  }}
                  transition={{ duration: 0.37, delay: 0.25 + (i % 5) * 0.017 }}
                />
              );
            })}
          </svg>

          <motion.div
            initial={{ opacity: 0, scaleX: 0.95, scaleY: 1.04, rotate: -7 }}
            animate={{
              opacity: [0, 0, 1, 1, 1],
              scaleX: [0.95, 0.95, 1.1, 0.985, 1],
              scaleY: [1.04, 1.04, 0.88, 1.035, 1],
              rotate: [-7, -7, -7, -7, -7],
            }}
            transition={{ duration: 0.62, times: [0, 0.37, 0.45, 0.68, 1] }}
            style={{ position: 'absolute' }}
          >
            <StationStampSvg designId={designId} size={175} />
          </motion.div>

          <motion.svg
            aria-hidden="true"
            viewBox="0 0 180 170"
            width="163"
            height="154"
            initial={{ opacity: 0, y: -115, scaleX: 0.92, scaleY: 1.13 }}
            animate={{
              opacity: [0, 1, 1, 1, 0],
              y: [-115, -55, 13, 1, -96],
              scaleX: [0.92, 0.97, 1.17, 0.97, 1],
              scaleY: [1.13, 1.15, 0.76, 1.08, 1],
              rotate: [-8, -6, -7, -6, -4],
            }}
            transition={{
              duration: 0.63,
              times: [0, 0.2, 0.42, 0.61, 1],
              ease: 'easeInOut',
            }}
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              transformOrigin: '50% 90%',
              filter: 'drop-shadow(0 8px 7px rgba(66,29,19,.2))',
            }}
          >
            <defs>
              <linearGradient id={`${uid}-lacquer`}>
                <stop stopColor="#68271e" />
                <stop offset=".33" stopColor="#b84e36" />
                <stop offset=".48" stopColor="#d97b4d" />
                <stop offset=".7" stopColor="#9e392b" />
                <stop offset="1" stopColor="#5e251d" />
              </linearGradient>
              <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#edc18d" />
                <stop offset="1" stopColor="#a76b3e" />
              </linearGradient>
            </defs>
            <ellipse cx="90" cy="149" rx="74" ry="14" fill="#592c24" opacity=".22" />
            <path d="M48 116Q78 104 74 84Q73 70 58 59Q44 47 51 28Q58 9 90 8Q122 9 129 28Q136 47 122 59Q107 70 106 84Q102 104 132 116Z" fill={`url(#${uid}-lacquer)`} stroke="#6c3224" strokeWidth="2.6" />
            <path d="M68 24Q83 14 104 21M59 35Q55 45 68 56M83 75Q87 95 76 105" fill="none" stroke="#f3b47f" strokeWidth="3.3" strokeLinecap="round" opacity=".72" />
            <ellipse cx="90" cy="107" rx="32" ry="8" fill="#763427" stroke="#a15436" strokeWidth="2" />
            <path d="M21 117Q90 100 159 117V138Q90 155 21 138Z" fill={`url(#${uid}-wood)`} stroke="#774128" strokeWidth="2.5" />
            <path d="M25 123Q90 138 155 123M26 130Q90 145 154 130" fill="none" stroke="#8d512c" strokeWidth="1.5" opacity=".7" />
            <path d="M21 138Q90 155 159 138V146Q90 163 21 146Z" fill={color} stroke="#542b28" strokeWidth="2" />
          </motion.svg>
        </>
      )}
    </motion.div>
  );
}

function CheckinSheet({
  spot,
  season,
  existingStamp,
  reducedMotion = false,
  onCollect,
  onClose,
}: Omit<StampCheckinModalProps, 'spot'> & { spot: Spot }) {
  const previous = existingStamp?.poiId === spot.id ? existingStamp : undefined;
  const meta = STAMP_DESIGN_CATALOG[spot.stampDesignId];
  const titleId = `checkin-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const dialog = React.useRef<HTMLDialogElement>(null);
  const pending = React.useRef<CollectedStamp | null>(null);
  const callbacks = React.useRef({ onCollect, onClose });
  const submitted = React.useRef(false);
  const [note, setNote] = React.useState(previous?.diaryNote ?? '');
  const [weather, setWeather] = React.useState(previous?.weatherTag ?? '');
  const [pressing, setPressing] = React.useState(false);
  const still = useTravelReducedMotion(reducedMotion);

  const weatherOptions = Array.from(new Set([
    ...WEATHER[previous?.season ?? season],
    ...(previous?.weatherTag ? [previous.weatherTag] : []),
  ]));

  React.useEffect(() => {
    callbacks.current = { onCollect, onClose };
  }, [onCollect, onClose]);

  React.useEffect(() => {
    const element = dialog.current;
    if (!element) return;

    const before = document.activeElement;
    if (!element.open) {
      if (typeof element.showModal === 'function') element.showModal();
      else element.setAttribute('open', '');
    }

    return () => {
      if (element.open && typeof element.close === 'function') element.close();
      if (before instanceof HTMLElement && before.isConnected) {
        before.focus({ preventScroll: true });
      }
    };
  }, []);

  const commit = React.useCallback(() => {
    const entry = pending.current;
    if (!entry) return;
    pending.current = null;
    callbacks.current.onCollect(entry);
    callbacks.current.onClose();
  }, []);

  const close = React.useCallback(() => {
    if (pending.current) {
      commit();
      return;
    }
    callbacks.current.onClose();
  }, [commit]);

  React.useEffect(() => {
    if (!pressing) return;

    if (still) {
      commit();
      return;
    }

    const impact = window.setTimeout(() => {
      if ('vibrate' in navigator && typeof navigator.vibrate === 'function') {
        navigator.vibrate(16);
      }
    }, 260);

    const timer = window.setTimeout(commit, 730);

    return () => {
      window.clearTimeout(impact);
      window.clearTimeout(timer);
    };
  }, [pressing, still, commit]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitted.current) return;
    submitted.current = true;

    pending.current = {
      poiId: spot.id,
      stampDesignId: spot.stampDesignId,
      collectedAt: previous?.collectedAt ?? new Date().toISOString(),
      season: previous?.season ?? season,
      diaryNote: note.trim(),
      ...(weather ? { weatherTag: weather } : {}),
    };

    if (still) commit();
    else setPressing(true);
  }

  return (
    <dialog
      ref={dialog}
      data-sj-checkin=""
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        ) close();
      }}
      style={{
        margin: 'auto',
        padding: 0,
        width: 'min(92vw,460px)',
        maxWidth: '92vw',
        maxHeight: '90vh',
        overflowY: 'auto',
        overscrollBehavior: 'contain',
        border: '1px solid var(--border-hairline)',
        borderRadius: 23,
        boxShadow: '0 25px 100px rgba(7,20,36,.3)',
        color: 'var(--ink-primary)',
        background: 'var(--bg-elevated)',
      }}
    >
      <style>{'dialog[data-sj-checkin]::backdrop{background:rgba(9,23,37,.54);backdrop-filter:blur(5px)}'}</style>
      <motion.form
        onSubmit={submit}
        initial={still ? false : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: still ? 0 : 0.25, ease: [0.23, 1, 0.32, 1] }}
        style={{ padding: '22px clamp(17px,5vw,29px) 25px' }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div lang="ja" style={{ fontSize: 11, color: 'var(--ink-secondary)', letterSpacing: '.2em' }}>
              駅スタンプ · {previous ? '旅の記録' : '巡礼記念'}
            </div>
            <h2 id={titleId} style={{ fontFamily: SERIF, fontSize: 23, margin: '7px 0 3px', lineHeight: 1.4 }}>
              {spot.nameZh}
            </h2>
            <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
              <span lang="ja">{spot.nameJa}</span> · {spot.prefecture}
            </div>
          </div>
          <button
            type="button"
            aria-label="关闭打卡窗口"
            onClick={close}
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: '1px solid var(--border-hairline)',
              background: 'var(--bg-tint)',
              color: 'var(--ink-primary)',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <svg aria-hidden="true" width="17" height="17" viewBox="0 0 18 18">
              <path d="M4 4L14 14M14 4L4 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div
          style={{
            marginTop: 17,
            padding: '6px 10px 12px',
            border: '1px solid #d9cfbb',
            borderRadius: 14,
            background:
              'repeating-linear-gradient(103deg,transparent 0 6px,#8b6b3a06 6px 7px),radial-gradient(ellipse at center,#fffdf3,#f3ecdb)',
            color: '#564f42',
            overflow: 'hidden',
          }}
        >
          <StampPress
            active={pressing && !still}
            existing={Boolean(previous)}
            designId={spot.stampDesignId}
            color={meta.inkColor}
          />
          <p lang="ja" style={{ textAlign: 'center', margin: '0 0 4px', fontFamily: SERIF, fontSize: 14, fontWeight: 700, color: meta.inkColor }}>
            {meta.nameJa}
          </p>
          <p style={{ textAlign: 'center', fontSize: 12, margin: 0 }}>{meta.tagline}</p>
        </div>

        <fieldset disabled={pressing} style={{ border: 0, padding: 0, margin: '18px 0 14px', minWidth: 0 }}>
          <legend style={{ fontSize: 13, fontWeight: 600, padding: 0, marginBottom: 8 }}>
            当日天气
          </legend>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            {weatherOptions.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={weather === item}
                onClick={() => setWeather((current) => current === item ? '' : item)}
                style={{
                  fontSize: 13,
                  minHeight: 34,
                  padding: '6px 12px',
                  borderRadius: 20,
                  border: `1px solid ${weather === item ? 'var(--accent-primary)' : 'var(--border-hairline)'}`,
                  color: weather === item ? 'var(--accent-primary)' : 'var(--ink-secondary)',
                  fontWeight: weather === item ? 700 : 400,
                  background: weather === item ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  cursor: pressing ? 'default' : 'pointer',
                }}
              >
                {item}
              </button>
            ))}
          </div>
        </fieldset>

        <label style={{ display: 'block', fontSize: 13, fontWeight: 600 }}>
          <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
            <span>巡礼微日记</span>
            <span style={{ fontWeight: 400, fontSize: 11, color: 'var(--ink-secondary)' }}>
              {Array.from(note).length} 字
            </span>
          </span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            disabled={pressing}
            rows={3}
            maxLength={Math.max(240, previous?.diaryNote.length ?? 0)}
            aria-label="巡礼微日记"
            style={{
              width: '100%',
              resize: 'vertical',
              minHeight: 87,
              maxHeight: 230,
              display: 'block',
              borderRadius: 10,
              border: '1px solid var(--border-dashed)',
              padding: '10px 12px',
              background: 'var(--bg-tint)',
              color: 'var(--ink-primary)',
              fontSize: 14,
              lineHeight: 1.8,
              fontWeight: 400,
              fontFamily: 'inherit',
            }}
          />
        </label>

        <button
          type="submit"
          disabled={pressing}
          style={{
            width: '100%',
            marginTop: 17,
            padding: '13px 16px',
            border: 0,
            borderRadius: 12,
            background: meta.inkColor,
            color: '#fff',
            fontSize: 15,
            letterSpacing: '.08em',
            fontWeight: 600,
            cursor: pressing ? 'wait' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
          }}
        >
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
            <path d="M5 15H19V19H5ZM3 21H21M8 15Q12 11 9 7Q6 2 12 2Q18 2 15 7Q12 11 16 15Z" />
            <path d="M8 12H16" />
          </svg>
          {pressing ? '落印中' : previous ? '保存微日记' : '落下朱印打卡'}
        </button>
      </motion.form>
    </dialog>
  );
}

export function StampCheckinModal(props: StampCheckinModalProps) {
  if (!props.spot) return null;
  return <CheckinSheet key={props.spot.id} {...props} spot={props.spot} />;
}
