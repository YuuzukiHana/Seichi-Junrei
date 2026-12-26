'use client';

import * as React from 'react';
import type { Season } from '@/types/travel';
import { PILGRIMAGE_TRIVIA_BANK as BANK } from '@/data/pilgrimage-trivia';
import type { PilgrimageTriviaQuestion as Question } from '@/data/pilgrimage-trivia';
import { CANONICAL_WORK_LIST, CANONICAL_WORKS } from '@/data/work-ids';

export interface PilgrimageQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  season: Season;
  onSelectWork?: (workId: string) => void;
}

type Topic = Question['category'];
type PickIndex = Question['correctIndex'];
type Mode = 'quick' | 'wrong' | Topic;
type View = 'home' | 'topics' | 'archive' | 'play' | 'result';
type OpenWork = PilgrimageQuizModalProps['onSelectWork'];

interface Stats {
  highScore: number;
  bestStreak: number;
  masteredIds: string[];
  wrongIds: string[];
}

interface Run {
  mode: Mode;
  deck: Question[];
  index: number;
  answers: PickIndex[];
}

interface State {
  view: View;
  run: Run | null;
  stats: Stats;
  restored: boolean;
  writeStats: boolean;
}

type Action =
  | { type: 'restore'; run: Run | null }
  | { type: 'sync'; stats: Stats }
  | { type: 'navigate'; view: 'home' | 'topics' | 'archive' }
  | { type: 'resume' }
  | { type: 'start'; run: Run }
  | { type: 'answer'; id: string; choice: PickIndex }
  | { type: 'next'; id: string };

const STATS_KEY = 'seichi-quiz-stats-v1';
const RUN_KEY = 'seichi-quiz-run-v1';

const TOPICS: ReadonlyArray<{ key: Topic; name: string; hint: string }> = [
  { key: 'tier1-anime', name: '动画深度巡礼', hint: '飞鸟山电车、下北泽舞台与宇治的桥' },
  { key: 'classics-culture', name: '经典与书店文化', hint: '百万遍古本祭、东大赤门与飞驒祭典' },
  { key: 'rail-ferry', name: '铁道与渡轮', hint: '青函海峡、海边无人站与寝台特急' },
  { key: 'ocean-seasons', name: '四海与四季', hint: '积丹蓝、流冰、潮汐与三大夜景' },
  { key: 'suzuran-gourmet', name: '铃兰与地方风味', hint: '七号座舱、支笏湖冰柱与各地名物' },
];

const RANKS = [
  { min: 0, mark: 'Ⅰ', name: '新干线萌新' },
  { min: 10, mark: 'Ⅱ', name: '圣地见习生' },
  { min: 24, mark: 'Ⅲ', name: '铁道巡礼师' },
  { min: 42, mark: 'Ⅳ', name: '剧场级巡礼大师' },
  { min: 60, mark: 'Ⅴ', name: '铃兰全境传奇' },
] as const;

const DIFFICULTY = {
  easy: '入门',
  medium: '进阶',
  hard: '硬核',
} as const;

const CHOICES = [0, 1, 2, 3] as const;
const LETTERS = ['A', 'B', 'C', 'D'] as const;
const BY_ID = new Map<string, Question>(BANK.map(q => [q.id, q] as const));

const INITIAL: State = {
  view: 'home',
  run: null,
  restored: false,
  writeStats: false,
  stats: {
    highScore: 0,
    bestStreak: 0,
    masteredIds: [],
    wrongIds: [],
  },
};

function modeName(mode: Mode): string {
  if (mode === 'quick') return '新干线快速挑战';
  if (mode === 'wrong') return '错题本重刷';
  return TOPICS.find(t => t.key === mode)?.name ?? '主题专精';
}

function shuffle<T>(items: readonly T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const hold = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = hold;
  }
  return copy;
}

function buildRun(mode: Mode, stats: Stats): Run | null {
  const deck: Question[] = [];

  if (mode === 'quick') {
    const seen = new Set([...stats.masteredIds, ...stats.wrongIds]);

    for (const topic of TOPICS) {
      const pool = shuffle(BANK.filter(q => q.category === topic.key));
      const fresh = pool.filter(q => !seen.has(q.id));
      const known = pool.filter(q => seen.has(q.id));
      deck.push(...fresh.concat(known).slice(0, 2));
    }
  } else {
    deck.push(
      ...BANK.filter(q =>
        mode === 'wrong'
          ? stats.wrongIds.includes(q.id)
          : q.category === mode,
      ),
    );
  }

  return deck.length
    ? { mode, deck: shuffle(deck), index: 0, answers: [] }
    : null;
}

function tally(run: Run) {
  let hits = 0;
  let streak = 0;
  let best = 0;

  run.answers.forEach((answer, i) => {
    if (run.deck[i]?.correctIndex === answer) {
      hits += 1;
      streak += 1;
      best = Math.max(streak, best);
    } else {
      streak = 0;
    }
  });

  return {
    hits,
    streak,
    best,
    score: Math.round(100 * hits / run.deck.length),
  };
}

function assess(stats: Stats, run: Run): Stats {
  const q = run.deck[run.index];
  if (!q || run.answers.length !== run.index + 1) return stats;

  const masteredIds = stats.masteredIds.filter(id => id !== q.id);
  const wrongIds = stats.wrongIds.filter(id => id !== q.id);
  const correct = run.answers[run.index] === q.correctIndex;

  (correct ? masteredIds : wrongIds).push(q.id);

  const { score, best } = tally(run);
  const ranked = run.mode !== 'wrong' && run.answers.length === run.deck.length;

  return {
    highScore: ranked ? Math.max(score, stats.highScore) : stats.highScore,
    bestStreak: Math.max(best, stats.bestStreak),
    masteredIds,
    wrongIds,
  };
}

function reduceQuiz(state: State, action: Action): State {
  const run = state.run;

  switch (action.type) {
    case 'restore':
      return state.restored
        ? state
        : { ...state, restored: true, run: run ?? action.run };

    case 'sync':
      return { ...state, stats: action.stats, writeStats: false };

    case 'navigate':
      return {
        ...state,
        view: action.view,
        run: state.view === 'result' ? null : run,
      };

    case 'resume':
      return run ? { ...state, view: 'play' } : state;

    case 'start':
      return { ...state, view: 'play', run: action.run };

    case 'answer': {
      if (
        state.view !== 'play' ||
        !run ||
        run.deck[run.index]?.id !== action.id ||
        run.answers.length !== run.index
      ) {
        return state;
      }

      const next: Run = {
        ...run,
        answers: [...run.answers, action.choice],
      };

      return {
        ...state,
        run: next,
        stats: assess(state.stats, next),
        writeStats: true,
      };
    }

    case 'next':
      if (
        state.view !== 'play' ||
        !run ||
        run.deck[run.index]?.id !== action.id ||
        run.answers.length !== run.index + 1
      ) {
        return state;
      }

      if (run.index + 1 === run.deck.length) {
        return { ...state, view: 'result' };
      }

      return {
        ...state,
        run: { ...run, index: run.index + 1 },
      };
  }
}

function parseRecord(raw: string | null): Record<string, unknown> {
  if (!raw) return {};

  try {
    const value: unknown = JSON.parse(raw);

    return value && typeof value === 'object' && !Array.isArray(value)
      ? value as Record<string, unknown>
      : {};
  } catch {
    return {};
  }
}

function knownIds(items: unknown): string[] {
  if (!Array.isArray(items)) return [];

  return Array.from(
    new Set(
      items.filter(
        (id): id is string => typeof id === 'string' && BY_ID.has(id),
      ),
    ),
  );
}

function bounded(value: unknown, max: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(max, Math.floor(value)))
    : 0;
}

function readStats(raw: string | null): Stats {
  const data = parseRecord(raw);
  const wrongIds = knownIds(data['wrongIds']);

  return {
    highScore: bounded(data['highScore'], 100),
    bestStreak: bounded(data['bestStreak'], BANK.length),
    masteredIds: knownIds(data['masteredIds']).filter(id => !wrongIds.includes(id)),
    wrongIds,
  };
}

function isMode(value: unknown): value is Mode {
  return (
    value === 'quick' ||
    value === 'wrong' ||
    TOPICS.some(t => t.key === value)
  );
}

function isChoice(value: unknown): value is PickIndex {
  return CHOICES.some(i => i === value);
}

function readRun(raw: string | null): Run | null {
  const { mode, ids, index, answers } = parseRecord(raw);

  if (
    !isMode(mode) ||
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > BANK.length ||
    typeof index !== 'number' ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= ids.length ||
    !Array.isArray(answers) ||
    (answers.length !== index && answers.length !== index + 1) ||
    !answers.every(isChoice) ||
    knownIds(ids).length !== ids.length
  ) {
    return null;
  }

  const deck: Question[] = ids.map(id => BY_ID.get(id)!);

  if (mode === 'quick') {
    if (
      deck.length !== 10 ||
      TOPICS.some(t => deck.filter(q => q.category === t.key).length !== 2)
    ) {
      return null;
    }
  } else if (
    mode !== 'wrong' &&
    (deck.length !== 12 || deck.some(q => q.category !== mode))
  ) {
    return null;
  }

  return { mode, deck, index, answers };
}

function useQuizState(isOpen: boolean) {
  const [state, dispatch] = React.useReducer(reduceQuiz, INITIAL);
  const [statsError, setStatsError] = React.useState(false);
  const [runError, setRunError] = React.useState(false);
  const { stats, restored, writeStats } = state;
  const pending = state.view === 'result' ? null : state.run;

  React.useEffect(() => {
    if (!isOpen || statsError) return;

    function sync() {
      try {
        dispatch({
          type: 'sync',
          stats: readStats(window.localStorage.getItem(STATS_KEY)),
        });
      } catch {
        setStatsError(true);
      }
    }

    function handleStorage(event: StorageEvent) {
      if (event.key === STATS_KEY || event.key === null) sync();
    }

    sync();
    window.addEventListener('storage', handleStorage);

    return () => window.removeEventListener('storage', handleStorage);
  }, [isOpen, statsError]);

  React.useEffect(() => {
    if (!writeStats) return;

    try {
      window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
      setStatsError(false);
    } catch {
      setStatsError(true);
    }
  }, [stats, writeStats]);

  React.useEffect(() => {
    if (!isOpen || restored) return;

    let run: Run | null = null;

    try {
      run = readRun(window.sessionStorage.getItem(RUN_KEY));
    } catch {
      setRunError(true);
    }

    dispatch({ type: 'restore', run });
  }, [isOpen, restored]);

  React.useEffect(() => {
    if (!restored) return;

    try {
      if (pending) {
        const { mode, deck, answers, index } = pending;

        window.sessionStorage.setItem(
          RUN_KEY,
          JSON.stringify({
            mode,
            ids: deck.map(q => q.id),
            index,
            answers,
          }),
        );
      } else {
        window.sessionStorage.removeItem(RUN_KEY);
      }

      setRunError(false);
    } catch {
      setRunError(true);
    }
  }, [pending, restored]);

  return { state, dispatch, statsError, runError };
}

function WorkLinks({ ids, open }: { ids: string[]; open: OpenWork }) {
  if (!ids.length) return null;

  return (
    <div className="pq-tags">
      {ids.map(id => {
        const work = CANONICAL_WORKS[id];
        if (!work) return null;

        return open ? (
          <button
            key={id}
            type="button"
            className="pq-tag"
            title={work.titleJa}
            onClick={() => open?.(id)}
          >
            {work.titleZh} <span aria-hidden="true">↗</span>
          </button>
        ) : (
          <span key={id} className="pq-tag" title={work.titleJa}>
            {work.titleZh}
          </span>
        );
      })}
    </div>
  );
}

function Notes({ q, open }: { q: Question; open: OpenWork }) {
  return (
    <>
      <p className="pq-note">{q.explanation}</p>
      <div className="pq-meta">巡礼地 · {q.relatedCity}</div>
      <WorkLinks ids={q.relatedWorkIds} open={open} />
    </>
  );
}

interface RecordCardProps {
  q: Question;
  pick?: PickIndex | undefined;
  open: OpenWork;
}

function RecordCard({ q, pick, open }: RecordCardProps) {
  return (
    <details className="pq-card pq-record">
      <summary>
        <span className="pq-meta">
          {modeName(q.category)} · {DIFFICULTY[q.difficulty]} · {q.relatedCity}
        </span>
        <strong>{q.question}</strong>
      </summary>
      <ul className="pq-list">
        {CHOICES.map(i => (
          <li
            key={i}
            className={
              q.correctIndex === i
                ? 'pq-good'
                : pick === i
                  ? 'pq-bad'
                  : undefined
            }
          >
            {LETTERS[i]}　{q.options[i]}
            {q.correctIndex === i
              ? '　✓ 正解'
              : pick === i
                ? '　× 你的选择'
                : ''}
          </li>
        ))}
      </ul>
      <Notes q={q} open={open} />
    </details>
  );
}

function Archive({ stats, open }: { stats: Stats; open: OpenWork }) {
  const [query, setQuery] = React.useState('');
  const [topic, setTopic] = React.useState('all');
  const [status, setStatus] = React.useState('all');

  const needle = query.trim().toLowerCase();

  const works = CANONICAL_WORK_LIST.filter(w =>
    [w.titleZh, w.titleJa, w.id].some(v => v.toLowerCase().includes(needle)),
  );

  const workIds = new Set(works.map(w => w.id));

  const questions = BANK.filter(q => {
    if (topic !== 'all' && q.category !== topic) return false;

    const wrong = stats.wrongIds.includes(q.id);
    const mastered = stats.masteredIds.includes(q.id);

    if (status === 'wrong' && !wrong) return false;
    if (status === 'mastered' && !mastered) return false;
    if (status === 'fresh' && (wrong || mastered)) return false;

    return (
      !needle ||
      q.relatedWorkIds.some(id => workIds.has(id)) ||
      [q.question, q.relatedCity, q.explanation, ...q.options].some(s =>
        s.toLowerCase().includes(needle),
      )
    );
  });

  return (
    <div className="pq-stack">
      <label className="pq-field">
        <span>搜作品、城市或题目关键词</span>
        <input
          type="search"
          autoComplete="off"
          value={query}
          onChange={e => setQuery(e.currentTarget.value)}
        />
      </label>

      <div className="pq-pair">
        <select
          aria-label="筛选主题"
          value={topic}
          onChange={e => setTopic(e.currentTarget.value)}
        >
          <option value="all">全部主题</option>
          {TOPICS.map(t => (
            <option key={t.key} value={t.key}>
              {t.name}
            </option>
          ))}
        </select>

        <select
          aria-label="筛选掌握状态"
          value={status}
          onChange={e => setStatus(e.currentTarget.value)}
        >
          <option value="all">全部状态</option>
          <option value="fresh">还没答过</option>
          <option value="mastered">已掌握</option>
          <option value="wrong">错题本</option>
        </select>
      </div>

      <details className="pq-card">
        <summary>
          作品索引 · {works.length} / {CANONICAL_WORK_LIST.length} 部
        </summary>
        {works.length ? (
          <WorkLinks ids={works.map(w => w.id)} open={open} />
        ) : (
          <p>作品名没有匹配项。</p>
        )}
      </details>

      <div className="pq-row">
        <span className="pq-meta" role="status">
          {questions.length} / {BANK.length} 题 · 展开看解析，浏览不计分
        </span>
        <button
          type="button"
          className="pq-text"
          onClick={() => {
            setQuery('');
            setTopic('all');
            setStatus('all');
          }}
        >
          重置筛选
        </button>
      </div>

      {questions.length ? (
        questions.map(q => <RecordCard key={q.id} q={q} open={open} />)
      ) : (
        <p className="pq-card">
          没有符合条件的题目。可以换个关键词或重置筛选。
        </p>
      )}
    </div>
  );
}

function Passport({ stats }: { stats: Stats }) {
  const count = stats.masteredIds.length;
  const rank = RANKS.filter(r => count >= r.min).length - 1;
  const current = RANKS[rank] ?? RANKS[0];
  const next = RANKS[rank + 1];

  return (
    <section className="pq-pass" aria-label="巡礼护照">
      <div className="pq-row">
        <strong className="pq-badge" key={current.min}>
          <span aria-hidden="true">{current.mark}</span> {current.name}
        </strong>
        <span className="pq-meta">
          已掌握 {count} / {BANK.length} 题
        </span>
      </div>

      <progress
        aria-label="题库掌握进度"
        max={BANK.length}
        value={count}
      />

      <details>
        <summary className="pq-meta">
          {next
            ? '再掌握 ' + (next.min - count) + ' 题，解锁「' + next.name + '」'
            : '全境通关 · 60 题全部掌握'}
        </summary>
        <ol className="pq-levels">
          {RANKS.map(r => (
            <li key={r.min}>
              <span>
                {count >= r.min ? '★' : '☆'} {r.name}
              </span>
              <span>{r.min} 题</span>
            </li>
          ))}
        </ol>
      </details>

      <div className="pq-metrics">
        <span>
          历史最高分 <b>{stats.highScore}</b>
        </span>
        <span>
          最长连击 <b>{stats.bestStreak}</b>
        </span>
        <span>
          错题本 <b>{stats.wrongIds.length}</b>
        </span>
      </div>
    </section>
  );
}

interface RouteButtonProps {
  title: string;
  hint: string;
  action: () => void;
  primary?: boolean;
  disabled?: boolean;
}

function RouteButton({
  title,
  hint,
  action,
  primary,
  disabled,
}: RouteButtonProps) {
  return (
    <button
      type="button"
      className={primary ? 'pq-route pq-primary' : 'pq-route'}
      disabled={!!disabled}
      onClick={action}
    >
      <span>
        <strong>{title}</strong>
        <small>{hint}</small>
      </span>
      <span aria-hidden="true">{disabled ? '✓' : '→'}</span>
    </button>
  );
}

function useQuizDialog(
  isOpen: boolean,
  onClose: () => void,
  step: string,
  revealed: boolean,
) {
  const dialog = React.useRef<HTMLDialogElement>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const scroll = React.useRef<HTMLDivElement>(null);
  const feedback = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const node = dialog.current;
    if (!isOpen || !node) return;

    const previous = document.activeElement;
    const root = document.documentElement;
    const body = document.body;
    const rootOverflow = root.style.overflow;
    const bodyOverflow = body.style.overflow;

    if (!node.open) {
      if (typeof node.showModal === 'function') {
        node.showModal();
      } else {
        node.setAttribute('open', '');
      }
    }

    root.style.overflow = 'hidden';
    body.style.overflow = 'hidden';

    return () => {
      root.style.overflow = rootOverflow;
      body.style.overflow = bodyOverflow;

      if (node.open && typeof node.close === 'function') {
        node.close();
      } else {
        node.removeAttribute('open');
      }

      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [isOpen]);

  React.useEffect(() => {
    if (!isOpen) return;

    function keydown(event: KeyboardEvent) {
      const node = dialog.current;
      if (!node || event.defaultPrevented || event.isComposing) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key !== 'Tab') return;

      const controls = Array.from(
        node.querySelectorAll<HTMLElement>(
          'button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,[tabindex="0"]',
        ),
      ).filter(element => element.getClientRects().length > 0);

      const first = controls[0];
      const last = controls[controls.length - 1];

      if (!first || !last) return;

      const active = document.activeElement;

      if (
        !node.contains(active) ||
        (event.shiftKey
          ? active === first || active === heading.current
          : active === last)
      ) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }

    document.addEventListener('keydown', keydown);

    return () => document.removeEventListener('keydown', keydown);
  }, [isOpen, onClose]);

  React.useEffect(() => {
    if (!isOpen) return;

    if (scroll.current) scroll.current.scrollTop = 0;
    heading.current?.focus({ preventScroll: true });
  }, [isOpen, step]);

  React.useEffect(() => {
    const panel = scroll.current;
    const note = feedback.current;

    if (!isOpen || !revealed || !panel || !note) return;

    note.focus({ preventScroll: true });

    const viewport = panel.getBoundingClientRect();
    const bounds = note.getBoundingClientRect();

    if (bounds.bottom > viewport.bottom || bounds.top < viewport.top) {
      panel.scrollTop += Math.min(
        bounds.top - viewport.top - 12,
        bounds.bottom - viewport.bottom + 12,
      );
    }
  }, [isOpen, step, revealed]);

  return { dialog, heading, scroll, feedback };
}

export function PilgrimageQuizModal({
  isOpen,
  onClose,
  season,
  onSelectWork,
}: PilgrimageQuizModalProps) {
  const { state, dispatch, statsError, runError } = useQuizState(isOpen);
  const { view, run, stats } = state;
  const q = run?.deck[run.index];
  const pick = run?.answers[run.index];
  const revealed = view === 'play' && pick !== undefined;
  const step = view === 'play' ? view + q?.id : view;

  const { dialog, heading, scroll, feedback } = useQuizDialog(
    isOpen,
    onClose,
    step,
    revealed,
  );

  const titleId = React.useId();
  const startedInside = React.useRef(false);

  if (!isOpen) return null;

  const totals = run
    ? tally(run)
    : { hits: 0, streak: 0, best: 0, score: 0 };

  const wrong = stats.wrongIds.length;

  const open: OpenWork = onSelectWork
    ? (id: string) => {
        onClose();
        onSelectWork?.(id);
      }
    : undefined;

  const titles: Record<View, string> = {
    home: '巡礼冷知识',
    topics: '主题专精刷题',
    archive: '巡礼档案馆',
    play: run ? modeName(run.mode) : '巡礼挑战',
    result: '本轮成绩',
  };

  function start(mode: Mode) {
    const next = buildRun(mode, stats);

    if (next) dispatch({ type: 'start', run: next });
  }

  return (
    <dialog
      ref={dialog}
      className="pq-dialog"
      data-season={season}
      aria-modal="true"
      aria-labelledby={titleId}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={event => {
        startedInside.current = event.target !== event.currentTarget;
      }}
      onClick={event => {
        event.stopPropagation();

        if (
          event.target === event.currentTarget &&
          (!startedInside.current || event.detail === 0)
        ) {
          onClose();
        }

        startedInside.current = false;
      }}
    >
      <style>{QUIZ_CSS}</style>

      <div className="pq-panel">
        <header className="pq-header">
          {view === 'home' ? (
            <svg
              className="pq-train"
              viewBox="0 0 32 32"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="6" y="3" width="20" height="21" rx="5" />
              <path d="M6 15h20M16 4v11M10 24l-4 5m16-5 4 5m-17-2h14" />
              <circle cx="11" cy="19.5" r="1" />
              <circle cx="21" cy="19.5" r="1" />
            </svg>
          ) : (
            <button
              type="button"
              className="pq-text"
              onClick={() => dispatch({ type: 'navigate', view: 'home' })}
            >
              {view === 'play' ? '暂停' : '返回'}
            </button>
          )}

          <div>
            <div className="pq-meta">
              {season === 'winter' ? '雪国列车' : '海风列车'} · 车上问答
            </div>
            <h2 id={titleId} ref={heading} tabIndex={-1}>
              {titles[view]}
            </h2>
          </div>

          <button
            type="button"
            className="pq-close"
            aria-label="关闭巡礼问答"
            aria-keyshortcuts="Escape"
            onClick={() => onClose()}
          >
            ×
          </button>
        </header>

        <div className="pq-scroll" ref={scroll}>
          {statsError && (
            <p className="pq-warning" role="status">
              浏览器无法保存成绩，当前页面仍可答题。
            </p>
          )}

          {runError && (
            <p className="pq-warning" role="status">
              本轮进度暂时无法在刷新后恢复。
            </p>
          )}

          {view === 'home' && (
            <div className="pq-stack">
              <Passport stats={stats} />

              {run && (
                <RouteButton
                  primary
                  title={'继续 · ' + modeName(run.mode)}
                  hint={
                    '已答 ' +
                    run.answers.length +
                    ' / ' +
                    run.deck.length +
                    ' 题。新开挑战会替换本轮。'
                  }
                  action={() => dispatch({ type: 'resume' })}
                />
              )}

              <RouteButton
                primary={!run}
                title="10 题新干线快速挑战"
                hint="每个主题抽 2 题，优先遇见新题"
                action={() => start('quick')}
              />

              <RouteButton
                title="主题专精刷题"
                hint="5 条路线任选一条，完成 12 题"
                action={() => dispatch({ type: 'navigate', view: 'topics' })}
              />

              <RouteButton
                title="全 60 题档案馆浏览模式"
                hint="按作品、城市或掌握状态查找解析"
                action={() => dispatch({ type: 'navigate', view: 'archive' })}
              />

              <RouteButton
                title={'错题本重刷 · ' + wrong + ' 题'}
                disabled={!wrong}
                hint={
                  wrong
                    ? '答对即移出，复习不计入历史最高分'
                    : '没有待复习的题目'
                }
                action={() => start('wrong')}
              />

              <p className="pq-meta">
                完整挑战按答对比例折算为百分制。每题以最近一次作答判定掌握状态，称号随掌握数变化。
              </p>
            </div>
          )}

          {view === 'topics' && (
            <div className="pq-stack">
              <p className="pq-meta">
                每组入门、进阶、硬核各 4 题。选中主题即可出发。
              </p>

              {TOPICS.map(topic => {
                const count = BANK.filter(
                  item =>
                    item.category === topic.key &&
                    stats.masteredIds.includes(item.id),
                ).length;

                return (
                  <RouteButton
                    key={topic.key}
                    title={topic.name + ' · ' + count + '/12 已掌握'}
                    hint={topic.hint}
                    action={() => start(topic.key)}
                  />
                );
              })}
            </div>
          )}

          {view === 'archive' && <Archive stats={stats} open={open} />}

          {view === 'play' && run && q && (
            <div className="pq-stack" key={q.id}>
              <div className="pq-row pq-meta">
                <span>
                  第 {run.index + 1} / {run.deck.length} 题
                </span>
                <span>
                  答对 {totals.hits} · 连击 {totals.streak}
                </span>
              </div>

              <progress
                aria-label="本轮答题进度"
                value={run.answers.length}
                max={run.deck.length}
              />

              <div className="pq-meta">
                {modeName(q.category)} · {DIFFICULTY[q.difficulty]}
              </div>

              <h3 id={titleId + '-question'}>{q.question}</h3>

              <div
                role="group"
                aria-labelledby={titleId + '-question'}
                className="pq-choices"
              >
                {CHOICES.map(i => {
                  const hit = revealed && i === q.correctIndex;
                  const miss = revealed && i === pick && !hit;

                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={revealed}
                      aria-pressed={pick === i}
                      className={
                        'pq-answer' +
                        (hit ? ' pq-hit' : miss ? ' pq-miss' : '')
                      }
                      onClick={() =>
                        dispatch({ type: 'answer', id: q.id, choice: i })
                      }
                    >
                      <b>{LETTERS[i]}</b>
                      <span>{q.options[i]}</span>
                      {(hit || miss) && (
                        <small>{hit ? '✓ 正解' : '× 已选'}</small>
                      )}
                    </button>
                  );
                })}
              </div>

              {revealed && (
                <div
                  ref={feedback}
                  tabIndex={-1}
                  className="pq-card pq-feedback"
                >
                  <div className="pq-row" role="status">
                    <strong
                      className={
                        pick === q.correctIndex ? 'pq-good' : 'pq-bad'
                      }
                    >
                      {pick === q.correctIndex ? '答对了' : '已记入错题本'}
                      {' · 正解 '}
                      {LETTERS[q.correctIndex]}
                    </strong>

                    {totals.streak >= 2 && (
                      <span className="pq-combo">
                        ✦ {totals.streak} 连击
                      </span>
                    )}
                  </div>

                  <Notes q={q} open={open} />
                </div>
              )}
            </div>
          )}

          {view === 'result' && run && (
            <div className="pq-stack">
              <div className="pq-finish" role="status">
                <span>
                  {modeName(run.mode)} ·{' '}
                  {run.mode === 'wrong' ? '复习完成' : '挑战完成'}
                </span>
                <strong>{totals.score} 分</strong>
                <span>
                  答对 {totals.hits} / {run.deck.length} · 本轮最高{' '}
                  {totals.best} 连击
                </span>
              </div>

              <Passport stats={stats} />

              <button
                type="button"
                className="pq-button pq-primary"
                onClick={() => start(run.mode === 'wrong' ? 'quick' : run.mode)}
              >
                {run.mode === 'wrong' ? '开始 10 题快速挑战' : '再来一轮'}
              </button>

              {wrong > 0 && (
                <button
                  type="button"
                  className="pq-button"
                  onClick={() => start('wrong')}
                >
                  重刷错题本 · {wrong} 题
                </button>
              )}

              {totals.hits < run.deck.length && (
                <>
                  <h3>本轮错题回看</h3>
                  {run.deck.map((item, i) =>
                    run.answers[i] !== item.correctIndex ? (
                      <RecordCard
                        key={item.id}
                        q={item}
                        pick={run.answers[i]}
                        open={open}
                      />
                    ) : null,
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {revealed && run && q && (
          <footer className="pq-footer">
            <button
              type="button"
              className="pq-button pq-primary"
              onClick={() => dispatch({ type: 'next', id: q.id })}
            >
              {run.index + 1 === run.deck.length
                ? '查看本轮成绩'
                : '下一题 →'}
            </button>
          </footer>
        )}
      </div>
    </dialog>
  );
}

export default PilgrimageQuizModal;

const QUIZ_CSS = `
.pq-dialog {
  --pq-day: #edf4fc;
  --pq-night: #101e30;
  --pq-day-accent: #24659c;
  --pq-night-accent: #98d2ff;
  --pq-bg0: var(--pq-day);
  --pq-card0: #fff;
  --pq-ink0: #172f47;
  --pq-dim0: #50667b;
  --pq-line0: #cfdeeb;
  --pq-brand0: var(--pq-day-accent);
  --pq-bg: var(--color-bg, var(--bg-page, var(--bg-primary, var(--bg, var(--pq-bg0)))));
  --pq-card: var(--color-surface, var(--surface, var(--bg-card, var(--card-bg, var(--paper, var(--pq-card0))))));
  --pq-ink: var(--color-text, var(--text-primary, var(--ink, var(--text, var(--pq-ink0)))));
  --pq-dim: var(--color-text-muted, var(--text-secondary, var(--text-muted, var(--muted, var(--pq-dim0)))));
  --pq-line: var(--color-border, var(--border-color, var(--line, var(--border, var(--pq-line0)))));
  --pq-brand: var(--color-accent, var(--accent, var(--color-primary, var(--primary, var(--pq-brand0)))));
  --pq-tint: var(--pq-bg);
  --pq-action: var(--pq-ink);
  --pq-ok: #087450;
  --pq-no: #b23d35;
  --pq-pad: clamp(14px, 3vw, 24px);
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  height: 100dvh;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: max(10px, env(safe-area-inset-top))
    max(10px, env(safe-area-inset-right))
    max(10px, env(safe-area-inset-bottom))
    max(10px, env(safe-area-inset-left));
  border: 0;
  overflow: hidden;
  z-index: 2147483000;
  color-scheme: inherit;
  color: var(--pq-ink);
  background: rgb(9 20 38 / 58%);
  font: inherit;
  font-size: 15px;
  line-height: 1.55;
  letter-spacing: normal;
  text-align: left;
  overflow-wrap: anywhere;
  overscroll-behavior: contain;
}

.pq-dialog[data-season="summer"] {
  --pq-day: #edf8f3;
  --pq-night: #0e2526;
  --pq-day-accent: #0b7666;
  --pq-night-accent: #79debd;
}

:where(
  .dark,
  [data-theme*="dark" i],
  [data-theme*="night" i],
  [data-mode="dark"],
  [data-color-scheme="dark"]
) .pq-dialog {
  color-scheme: dark;
  --pq-bg0: var(--pq-night);
  --pq-card0: #1b2e3d;
  --pq-ink0: #f2f7fc;
  --pq-dim0: #c3d1df;
  --pq-line0: #425967;
  --pq-brand0: var(--pq-night-accent);
  --pq-ok: #89eac6;
  --pq-no: #ffafa6;
}

@supports (color: light-dark(white, black)) {
  .pq-dialog {
    --pq-bg0: light-dark(var(--pq-day), var(--pq-night));
    --pq-brand0: light-dark(var(--pq-day-accent), var(--pq-night-accent));
    --pq-card0: light-dark(#fff, #1b2e3d);
    --pq-ink0: light-dark(#172f47, #f2f7fc);
  }
}

@supports (color: color-mix(in srgb, black, white)) {
  .pq-dialog {
    --pq-tint: color-mix(in srgb, var(--pq-brand) 11%, var(--pq-card));
    --pq-action: color-mix(in srgb, var(--pq-brand) 38%, var(--pq-ink));
    --pq-dim0: color-mix(in srgb, var(--pq-ink) 74%, var(--pq-card));
    --pq-line0: color-mix(in srgb, var(--pq-ink) 18%, var(--pq-card));
    --pq-ok: color-mix(in srgb, #009868 60%, var(--pq-ink));
    --pq-no: color-mix(in srgb, #d73f35 60%, var(--pq-ink));
  }
}

.pq-dialog,
.pq-dialog * {
  box-sizing: border-box;
  min-width: 0;
}

.pq-dialog[open] {
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  place-items: center;
}

.pq-dialog:not([open]) {
  display: none;
}

.pq-dialog::backdrop {
  background: transparent;
}

.pq-dialog :where(h2, h3, p, ul, ol) {
  margin: 0;
}

.pq-dialog :where(button, select, input) {
  max-width: 100%;
  margin: 0;
  font: inherit;
  color: inherit;
  letter-spacing: inherit;
  border: 0;
  background: none;
  padding: 0;
  text-transform: none;
}

.pq-dialog :where(button, summary, select) {
  cursor: pointer;
}

.pq-dialog :where(button, summary) {
  white-space: normal;
  overflow-wrap: anywhere;
}

.pq-dialog :where(button, summary, input, select):focus-visible {
  outline: 3px solid var(--pq-brand);
  outline-offset: 2px;
}

.pq-dialog [tabindex="-1"]:focus {
  outline: none;
}

.pq-dialog button:disabled {
  cursor: default;
}

.pq-panel {
  width: min(100%, 700px);
  height: min(100%, 770px);
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--pq-bg);
  border-radius: 22px;
  border: 1px solid var(--pq-line);
  box-shadow: 0 24px 80px rgb(0 12 28 / 28%);
}

.pq-header,
.pq-footer {
  flex: none;
  background: var(--pq-card);
  padding: 12px var(--pq-pad);
}

.pq-header {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid var(--pq-line);
}

.pq-train {
  width: 38px;
  height: 38px;
  color: var(--pq-brand);
}

.pq-header h2 {
  font-size: 20px;
  line-height: 1.35;
  color: var(--pq-ink);
}

.pq-panel h3 {
  font-size: 18px;
  line-height: 1.55;
  color: var(--pq-ink);
}

.pq-close,
.pq-text {
  min-width: 44px;
  min-height: 44px;
  color: var(--pq-action);
  font-weight: 650;
}

.pq-close {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  font-size: 26px;
  line-height: 1;
  background: var(--pq-tint);
}

.pq-text {
  font-size: 14px;
}

.pq-footer {
  border-top: 1px solid var(--pq-line);
}

.pq-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  padding: var(--pq-pad);
}

.pq-stack,
.pq-choices,
.pq-field,
.pq-pass,
.pq-finish {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}

.pq-row,
.pq-levels li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  flex-wrap: wrap;
}

.pq-meta,
.pq-field {
  font-size: 13px;
  color: var(--pq-dim);
}

.pq-dialog progress {
  display: block;
  width: 100%;
  height: 8px;
  border: 0;
  border-radius: 8px;
  overflow: hidden;
  background: var(--pq-line);
  accent-color: var(--pq-brand);
}

.pq-dialog progress::-webkit-progress-bar {
  background: var(--pq-line);
}

.pq-dialog progress::-webkit-progress-value {
  background: var(--pq-brand);
}

.pq-dialog progress::-moz-progress-bar {
  background: var(--pq-brand);
}

.pq-card,
.pq-pass,
.pq-route,
.pq-button,
.pq-answer,
.pq-finish {
  width: 100%;
  border: 1px solid var(--pq-line);
  background: var(--pq-card);
  border-radius: 15px;
  padding: 14px 16px;
}

.pq-pass {
  gap: 10px;
  background: var(--pq-tint);
  border-top: 4px solid var(--pq-brand);
}

.pq-badge,
.pq-combo {
  display: inline-block;
  border-radius: 999px;
  font-weight: 750;
  padding: 5px 11px;
  background: var(--pq-action);
  color: var(--pq-card);
}

.pq-badge {
  animation: pq-stamp .32s ease-out;
}

.pq-badge > span {
  border-right: 1px solid currentColor;
  padding-right: 7px;
  margin-right: 3px;
}

.pq-combo {
  font-size: 14px;
  animation: pq-stamp .45s ease-out;
}

.pq-levels {
  list-style: none;
  padding: 8px 0 0;
  font-size: 14px;
}

.pq-levels li {
  padding-block: 3px;
}

.pq-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  text-align: center;
  border-top: 1px dashed var(--pq-line);
  padding-top: 9px;
  font-size: 13px;
  color: var(--pq-dim);
}

.pq-metrics b {
  display: block;
  font-size: 20px;
  color: var(--pq-ink);
  font-variant-numeric: tabular-nums;
}

.pq-route {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  text-align: left;
}

.pq-route strong {
  font-size: 16px;
}

.pq-route small {
  display: block;
  color: var(--pq-dim);
  margin-top: 2px;
  font-size: 13px;
}

.pq-route > span:last-child {
  font-size: 21px;
  line-height: 1;
}

.pq-route:disabled {
  background: var(--pq-tint);
  color: var(--pq-dim);
}

.pq-button {
  font-weight: 700;
  text-align: center;
  min-height: 46px;
  padding: 11px;
}

.pq-primary {
  color: var(--pq-card);
  border-color: var(--pq-action);
  background: var(--pq-action);
}

.pq-primary small {
  color: inherit;
}

.pq-choices {
  gap: 9px;
}

.pq-answer {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  padding: 11px 13px;
  text-align: left;
}

.pq-answer b {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  background: var(--pq-tint);
  border-radius: 9px;
}

.pq-answer small {
  font-size: 13px;
  font-weight: 700;
}

.pq-answer:disabled {
  opacity: 1;
}

.pq-good,
.pq-hit {
  color: var(--pq-ok);
  font-weight: 700;
}

.pq-bad,
.pq-miss,
.pq-warning {
  color: var(--pq-no);
  font-weight: 700;
}

.pq-hit,
.pq-miss {
  border-color: currentColor;
  box-shadow: inset 0 0 0 1px currentColor;
}

.pq-warning {
  font-size: 14px;
  margin-bottom: 12px;
}

.pq-feedback {
  animation: pq-reveal .2s ease-out;
}

.pq-note {
  font-size: 15px;
  line-height: 1.85;
  margin: 9px 0;
}

.pq-finish {
  text-align: center;
  gap: 3px;
}

.pq-finish strong {
  color: var(--pq-action);
  font-size: 36px;
  font-variant-numeric: tabular-nums;
}

.pq-field {
  gap: 5px;
}

.pq-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}

.pq-dialog :is(input, select) {
  width: 100%;
  min-height: 44px;
  padding: 8px;
  border-radius: 10px;
  border: 1px solid var(--pq-line);
  font-size: 16px;
  background: var(--pq-card);
  color: var(--pq-ink);
}

.pq-dialog select {
  font-size: 14px;
  text-overflow: ellipsis;
}

.pq-dialog summary::marker {
  color: var(--pq-brand);
}

.pq-record summary strong {
  display: block;
  margin-top: 5px;
}

.pq-list {
  list-style: none;
  display: grid;
  gap: 5px;
  padding: 12px 0;
  border-bottom: 1px dashed var(--pq-line);
}

.pq-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 9px;
}

.pq-tag {
  max-width: 100%;
  border: 1px solid var(--pq-line);
  border-radius: 10px;
  background: var(--pq-tint);
  color: var(--pq-action);
  padding: 6px 9px;
  font-size: 13px;
  text-align: left;
}

.pq-dialog button.pq-tag {
  min-height: 40px;
}

@media (hover: hover) {
  .pq-dialog :is(.pq-route, .pq-button, .pq-answer, .pq-tag):enabled:hover {
    border-color: var(--pq-brand);
    box-shadow: inset 0 0 0 1px var(--pq-brand);
  }

  .pq-dialog :is(.pq-text, summary):hover {
    text-decoration: underline;
  }
}

@media (max-width: 480px) {
  .pq-panel {
    height: 100%;
    border-radius: 17px;
  }

  .pq-header,
  .pq-footer {
    padding-block: 10px;
    gap: 8px;
  }

  .pq-header h2 {
    font-size: 18px;
  }

  .pq-stack {
    gap: 10px;
  }

  .pq-route,
  .pq-pass,
  .pq-card {
    padding: 12px;
  }

  .pq-panel h3 {
    font-size: 17px;
  }
}

@media (max-width: 340px) {
  .pq-pair {
    grid-template-columns: minmax(0, 1fr);
  }

  .pq-answer {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .pq-answer small {
    grid-column: 2;
  }
}

@keyframes pq-stamp {
  0% {
    opacity: .2;
    transform: scale(.78) rotate(-5deg);
  }

  65% {
    transform: scale(1.06) rotate(2deg);
  }

  100% {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes pq-reveal {
  from {
    opacity: .4;
    transform: translateY(5px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .pq-dialog *,
  .pq-dialog *::before,
  .pq-dialog *::after {
    animation: none;
    transition: none;
  }
}
`;
