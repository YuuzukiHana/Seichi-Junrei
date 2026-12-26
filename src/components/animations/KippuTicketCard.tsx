import * as React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTravelReducedMotion } from './AmbientParticleCanvas';

export interface KippuTicketCardProps {
  ticketCode: string;
  headerLeft: React.ReactNode;
  headerRight?: React.ReactNode;
  summary: React.ReactNode;
  expandedContent?: React.ReactNode;
  defaultExpanded?: boolean;
  isPunched?: boolean;
  accentColor?: string;
  className?: string;
}

const TICKET_MASK =
  'radial-gradient(circle at left center,transparent 8px,#000 8.8px) left / 50.2% 100% no-repeat,' +
  'radial-gradient(circle at right center,transparent 8px,#000 8.8px) right / 50.2% 100% no-repeat';

const PUNCH_MASK =
  'radial-gradient(circle at calc(100% - 6px) 23px,transparent 7px,#000 7.7px)';

function TicketPunch({ still, color }: { still: boolean; color: string }) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        top: 2,
        right: -7,
        width: 53,
        height: 53,
        pointerEvents: 'none',
        overflow: 'visible',
      }}
    >
      <svg width="53" height="53" viewBox="0 0 53 53" style={{ overflow: 'visible' }}>
        <path d="M34 11A12 12 0 0 0 34 33" fill="none" stroke={color} strokeWidth="1.2" strokeDasharray="2 2" opacity=".65" />
        {!still && (
          <motion.g
            initial={{ opacity: 0, x: 15, rotate: -14 }}
            animate={{
              opacity: [0, 1, 1, 0],
              x: [15, 0, 0, 16],
              rotate: [-14, -5, 3, -12],
            }}
            transition={{ duration: 0.46, times: [0, 0.28, 0.64, 1] }}
          >
            <path d="M30 17L47 4Q53 2 54 8L44 21L30 24Z" fill="#74828a" stroke="#394c58" strokeWidth="1" />
            <path d="M30 28L47 40Q53 42 54 36L44 23L30 20Z" fill="#9ba9ac" stroke="#394c58" strokeWidth="1" />
            <path d="M37 19L48 9M37 25L48 35" stroke="#e8e7d8" strokeWidth="1.9" />
            <circle cx="39" cy="22" r="3" fill="#e7b967" stroke="#785939" />
          </motion.g>
        )}
        {!still && (
          <motion.circle
            cx="40"
            cy="21"
            r="5.5"
            fill={color}
            initial={{ opacity: 0 }}
            animate={{ x: [0, 3, -8], y: [0, 5, 32], opacity: [0, 0.9, 0] }}
            transition={{ duration: 0.38, delay: 0.2 }}
          />
        )}
      </svg>
    </div>
  );
}

export function KippuTicketCard({
  ticketCode,
  headerLeft,
  headerRight,
  summary,
  expandedContent,
  defaultExpanded = false,
  isPunched = false,
  accentColor = 'var(--accent-primary)',
  className,
}: KippuTicketCardProps) {
  const [expanded, setExpanded] = React.useState(defaultExpanded);
  const still = useTravelReducedMotion();
  const contentId = `kippu-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const expandable = expandedContent !== undefined && expandedContent !== null;

  return (
    <div
      className={className}
      style={{ position: 'relative', filter: 'drop-shadow(0 7px 12px rgba(21,41,47,.09))' }}
    >
      <motion.div
        initial={false}
        animate={isPunched && !still ? { x: [0, -2, 1.5, -0.6, 0] } : { x: 0 }}
        transition={{ duration: still ? 0 : 0.24 }}
        style={{
          maskImage: isPunched ? PUNCH_MASK : undefined,
          WebkitMaskImage: isPunched ? PUNCH_MASK : undefined,
        }}
      >
        <section
          className="kippu-card"
          style={{
            mask: TICKET_MASK,
            WebkitMask: TICKET_MASK,
            overflow: 'hidden',
            color: 'var(--ink-primary)',
            backgroundImage:
              'repeating-linear-gradient(112deg,transparent 0 5px,rgba(94,117,114,.022) 5px 6px)',
          }}
        >
          <div style={{ height: 4, background: accentColor }} />
          <div style={{ padding: '16px 23px 14px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: '1 1 112px', minWidth: 0 }}>{headerLeft}</div>
              {headerRight !== undefined && (
                <div style={{ flex: '0 1 auto', minWidth: 0 }}>{headerRight}</div>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                gap: 11,
                alignItems: 'center',
                marginTop: 13,
                color: accentColor,
              }}
            >
              <svg aria-hidden="true" width="30" height="16" viewBox="0 0 30 16" fill="none" stroke="currentColor" strokeWidth="1.35">
                <path d="M1 8H29M5 4V12M10 4V12M15 4V12M20 4V12M25 4V12" />
                <circle cx="2" cy="8" r="1.5" fill="currentColor" />
                <circle cx="28" cy="8" r="1.5" fill="currentColor" />
              </svg>
              <span
                className="tabular-nums"
                style={{
                  fontFamily: 'ui-monospace,"Cascadia Mono",monospace',
                  fontSize: 11,
                  letterSpacing: '.13em',
                  overflowWrap: 'anywhere',
                }}
              >
                {ticketCode}
              </span>
              {isPunched && (
                <span
                  style={{
                    marginLeft: 'auto',
                    border: `1px solid ${accentColor}`,
                    padding: '2px 6px',
                    borderRadius: 3,
                    transform: 'rotate(-5deg)',
                    fontSize: 10,
                    letterSpacing: '.1em',
                  }}
                >
                  改札済
                </span>
              )}
            </div>
          </div>

          <div className="kippu-divider" style={{ marginInline: 13 }} />

          <div style={{ padding: '14px 23px 17px' }}>
            {summary}
          </div>

          {expandable && (
            <>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={contentId}
                onClick={() => setExpanded((value) => !value)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  width: '100%',
                  padding: '11px 23px',
                  border: 0,
                  borderTop: '1px dashed var(--border-dashed)',
                  background: 'var(--accent-soft)',
                  color: accentColor,
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                <span>{expanded ? '收起票面' : '展开票面'}</span>
                <motion.svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  animate={{ rotate: expanded ? 180 : 0 }}
                  transition={{ duration: still ? 0 : 0.18 }}
                >
                  <path d="M5 9L12 16L19 9" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </motion.svg>
              </button>

              <div id={contentId} style={{ perspective: 950 }}>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      key="fold"
                      initial={still ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{
                        duration: still ? 0 : 0.26,
                        ease: [0.23, 1, 0.32, 1],
                      }}
                      style={{ overflow: 'hidden' }}
                    >
                      <motion.div
                        initial={still ? false : { rotateX: -75 }}
                        animate={{ rotateX: 0 }}
                        exit={{ rotateX: -75 }}
                        transition={{
                          duration: still ? 0 : 0.26,
                          ease: [0.23, 1, 0.32, 1],
                        }}
                        style={{
                          transformOrigin: '50% 0%',
                          padding: '18px 23px 21px',
                          background:
                            'linear-gradient(180deg,var(--accent-soft),transparent 22px),var(--bg-surface)',
                          borderTop: '1px solid var(--border-hairline)',
                        }}
                      >
                        {expandedContent}
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          )}
        </section>
      </motion.div>

      {isPunched && <TicketPunch still={still} color={accentColor} />}
    </div>
  );
}
