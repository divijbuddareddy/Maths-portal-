import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Timer,
  Target,
  Eye,
  ThumbsUp,
  ThumbsDown,
  Play,
  RotateCcw,
  Trophy,
  Send,
  MessageCircleQuestion,
  CheckCircle2,
  XCircle,
  History,
} from 'lucide-react';
import { ChapterData, QuestionItem } from '../types/math';
import { MathText } from './MathText';
import { QuestionBadges, SolutionDrawer } from './QuestionCard';
import { ProgressBar } from './ProgressBar';
import { allQuestions, questionKey, TestRecord } from '../utils/progress';
import { makeId } from '../utils/storage';

type Mode = 'practice' | 'test';
type Source = 'all' | 'examples' | 'exercises';
type Phase = 'setup' | 'running' | 'review' | 'result';

interface PoolItem {
  q: QuestionItem;
  chapterId: string;
}

interface PracticeViewProps {
  chapters: ChapterData[];
  initialChapterId?: string;
  completed: Set<string>;
  history: TestRecord[];
  onFinish: (record: TestRecord, correctQuestionKeys: string[]) => void;
  onBack: () => void;
  onAskDoubt: (chapterId: string, q?: QuestionItem) => void;
}

// About 2 minutes per mark, close to the board exam pace.
const SECONDS_PER_MARK = 120;

const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const formatTime = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
};

export const PracticeView: React.FC<PracticeViewProps> = ({
  chapters,
  initialChapterId,
  completed,
  history,
  onFinish,
  onBack,
  onAskDoubt,
}) => {
  // ---------- setup ----------
  const [selected, setSelected] = useState<string[]>(
    initialChapterId ? [initialChapterId] : chapters.map((c) => c.id)
  );
  const [mode, setMode] = useState<Mode>('practice');
  const [source, setSource] = useState<Source>('all');
  const [count, setCount] = useState<number>(10);
  const [onlyPending, setOnlyPending] = useState(false);

  // ---------- session ----------
  const [phase, setPhase] = useState<Phase>('setup');
  const [items, setItems] = useState<PoolItem[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [grades, setGrades] = useState<Record<string, boolean>>({});
  const [visited, setVisited] = useState<Set<number>>(new Set());
  const [startedAt, setStartedAt] = useState(0);
  const [endedAt, setEndedAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [sessionMode, setSessionMode] = useState<Mode>('practice');

  const chapterById = useMemo(
    () => Object.fromEntries(chapters.map((c) => [c.id, c])) as Record<string, ChapterData>,
    [chapters]
  );

  const pool: PoolItem[] = useMemo(() => {
    return selected.flatMap((id) => {
      const ch = chapterById[id];
      if (!ch) return [];
      const qs =
        source === 'examples'
          ? ch.examples
          : source === 'exercises'
          ? ch.exercises.flatMap((g) => g.questions)
          : allQuestions(ch);
      return qs
        .filter((q) => !onlyPending || !completed.has(questionKey(q.id)))
        .map((q) => ({ q, chapterId: id }));
    });
  }, [selected, source, onlyPending, completed, chapterById]);

  const timeLimitSec = useMemo(
    () => items.reduce((acc, it) => acc + it.q.marks * SECONDS_PER_MARK, 0),
    [items]
  );
  const elapsedSec = ((endedAt || now) - startedAt) / 1000;
  const remainingSec = timeLimitSec - elapsedSec;

  // Countdown tick for timed tests
  useEffect(() => {
    if (phase !== 'running' || sessionMode !== 'test') return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [phase, sessionMode]);

  // Auto-submit when time runs out
  useEffect(() => {
    if (phase === 'running' && sessionMode === 'test' && remainingSec <= 0) {
      setEndedAt(Date.now());
      setPhase('review');
    }
  }, [phase, sessionMode, remainingSec]);

  // Scroll to top whenever the question or phase changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [index, phase]);

  const startSession = (list: PoolItem[], m: Mode) => {
    if (list.length === 0) return;
    setItems(list);
    setSessionMode(m);
    setIndex(0);
    setRevealed(false);
    setGrades({});
    setVisited(new Set([0]));
    const t = Date.now();
    setStartedAt(t);
    setNow(t);
    setEndedAt(0);
    setPhase('running');
  };

  const startFromSetup = () => startSession(shuffle(pool).slice(0, count), mode);

  const goTo = (i: number) => {
    setIndex(i);
    setRevealed(false);
    setVisited((v) => new Set(v).add(i));
  };

  const finish = (finalGrades: Record<string, boolean>) => {
    const end = endedAt || Date.now();
    setEndedAt(end);
    const correctItems = items.filter((it) => finalGrades[it.q.id]);
    const record: TestRecord = {
      id: makeId(),
      date: new Date().toISOString(),
      mode: sessionMode,
      chapterIds: Array.from(new Set(items.map((it) => it.chapterId))),
      questionCount: items.length,
      correct: correctItems.length,
      marksScored: correctItems.reduce((a, it) => a + it.q.marks, 0),
      marksTotal: items.reduce((a, it) => a + it.q.marks, 0),
      durationSec: Math.round((end - startedAt) / 1000),
    };
    onFinish(
      record,
      correctItems.map((it) => questionKey(it.q.id))
    );
    setPhase('result');
  };

  const gradePractice = (right: boolean) => {
    const next = { ...grades, [items[index].q.id]: right };
    setGrades(next);
    if (index + 1 < items.length) {
      goTo(index + 1);
    } else {
      finish(next);
    }
  };

  const submitTest = () => {
    const unvisited = items.length - visited.size;
    const msg =
      remainingSec > 0
        ? `Submit the test now?${unvisited > 0 ? ` You have not opened ${unvisited} question(s).` : ''}`
        : '';
    if (msg && !window.confirm(msg)) return;
    setEndedAt(Date.now());
    setPhase('review');
  };

  const handleBack = () => {
    if (phase === 'running' || phase === 'review') {
      if (!window.confirm('Leave this session? Your answers in this session will not be saved.')) {
        return;
      }
      setPhase('setup');
      return;
    }
    if (phase === 'result') {
      setPhase('setup');
      return;
    }
    onBack();
  };

  const toggleChapter = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const backLabel =
    phase === 'setup'
      ? initialChapterId
        ? 'Back to chapter'
        : 'Back to home'
      : phase === 'result'
      ? 'Back to practice setup'
      : 'Quit session';

  const current = items[index];
  const currentChapter = current ? chapterById[current.chapterId] : undefined;

  return (
    <div className="practice-view">
      <button type="button" className="btn-back no-print" onClick={handleBack}>
        <ArrowLeft size={16} />
        <span>{backLabel}</span>
      </button>

      {/* ================= SETUP ================= */}
      {phase === 'setup' && (
        <>
          <section className="practice-hero">
            <h1>Practice &amp; Tests</h1>
            <p>
              Pick chapters and a mode. Solve each question on paper, then compare with the
              step-by-step solution and mark yourself honestly. Questions you get right are
              counted as done in your syllabus progress.
            </p>
          </section>

          <div className="practice-setup-grid">
            <div className="setup-card">
              <h3>1. Choose a mode</h3>
              <div className="mode-options">
                <button
                  type="button"
                  className={`mode-option ${mode === 'practice' ? 'active' : ''}`}
                  onClick={() => setMode('practice')}
                >
                  <Target size={20} />
                  <div>
                    <div className="mode-title">Practice session</div>
                    <div className="mode-desc">
                      One question at a time, no timer. See the solution right after you try it.
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  className={`mode-option ${mode === 'test' ? 'active' : ''}`}
                  onClick={() => setMode('test')}
                >
                  <Timer size={20} />
                  <div>
                    <div className="mode-title">Timed test</div>
                    <div className="mode-desc">
                      Exam-style: 2 minutes per mark. Solutions are shown only after you submit.
                    </div>
                  </div>
                </button>
              </div>

              <h3>2. Questions</h3>
              <div className="setup-row">
                <span className="setup-label">From</span>
                <div className="filter-group">
                  {(
                    [
                      ['all', 'Examples + Exercises'],
                      ['examples', 'Examples only'],
                      ['exercises', 'Exercises only'],
                    ] as [Source, string][]
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className={`filter-chip ${source === val ? 'active' : ''}`}
                      onClick={() => setSource(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="setup-row">
                <span className="setup-label">How many</span>
                <div className="filter-group">
                  {[5, 10, 15, 20].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`filter-chip ${count === n ? 'active' : ''}`}
                      onClick={() => setCount(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <label className="setup-check">
                <input
                  type="checkbox"
                  checked={onlyPending}
                  onChange={(e) => setOnlyPending(e.target.checked)}
                />
                <span>Only questions I have not completed yet</span>
              </label>
            </div>

            <div className="setup-card">
              <div className="setup-card-head">
                <h3>3. Chapters</h3>
                <div className="filter-group">
                  <button
                    type="button"
                    className="filter-chip"
                    onClick={() => setSelected(chapters.map((c) => c.id))}
                  >
                    Select all
                  </button>
                  <button type="button" className="filter-chip" onClick={() => setSelected([])}>
                    Clear
                  </button>
                </div>
              </div>
              <div className="chapter-pick-list">
                {chapters.map((ch) => (
                  <label
                    key={ch.id}
                    className={`chapter-pick ${selected.includes(ch.id) ? 'active' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(ch.id)}
                      onChange={() => toggleChapter(ch.id)}
                    />
                    <span className="ch-num-badge">{ch.number}</span>
                    <span className="chapter-pick-title">{ch.title}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="setup-start-bar">
            <div className="setup-summary">
              {pool.length === 0 ? (
                <span className="text-warn">
                  No questions match. Select at least one chapter
                  {onlyPending ? ' or include completed questions' : ''}.
                </span>
              ) : (
                <span>
                  <strong>{Math.min(count, pool.length)}</strong> random questions from{' '}
                  {pool.length} available
                  {mode === 'test' && ' • timer starts when you begin'}
                </span>
              )}
            </div>
            <button
              type="button"
              className="btn-primary btn-start"
              onClick={startFromSetup}
              disabled={pool.length === 0}
            >
              <Play size={17} />
              <span>{mode === 'test' ? 'Start timed test' : 'Start practice'}</span>
            </button>
          </div>

          {history.length > 0 && (
            <div className="setup-card history-card">
              <h3>
                <History size={17} /> Recent sessions
              </h3>
              <div className="history-list">
                {history.slice(0, 8).map((r) => {
                  const pct = r.marksTotal ? Math.round((r.marksScored / r.marksTotal) * 100) : 0;
                  return (
                    <div key={r.id} className="history-row">
                      <span className={`history-mode ${r.mode}`}>
                        {r.mode === 'test' ? 'Test' : 'Practice'}
                      </span>
                      <span className="history-chapters">
                        {r.chapterIds.length === chapters.length
                          ? 'All chapters'
                          : r.chapterIds
                              .map((id) => `Ch ${chapterById[id]?.number ?? '?'}`)
                              .join(', ')}
                      </span>
                      <span className="history-score">
                        {r.marksScored}/{r.marksTotal} marks ({pct}%)
                      </span>
                      <span className="history-date">
                        {new Date(r.date).toLocaleDateString(undefined, {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* ================= RUNNING ================= */}
      {phase === 'running' && current && (
        <>
          <div className="session-bar">
            <div className="session-info">
              <span className="session-mode-pill">
                {sessionMode === 'test' ? 'Timed test' : 'Practice'}
              </span>
              <span>
                Question <strong>{index + 1}</strong> of {items.length}
              </span>
            </div>
            {sessionMode === 'test' && (
              <div className={`session-timer ${remainingSec < 60 ? 'urgent' : ''}`}>
                <Timer size={16} />
                <span>{formatTime(remainingSec)} left</span>
              </div>
            )}
          </div>
          <ProgressBar
            percent={Math.round(((sessionMode === 'test' ? visited.size : index) / items.length) * 100)}
            label="Session progress"
          />

          {sessionMode === 'test' && (
            <div className="question-palette">
              {items.map((it, i) => (
                <button
                  key={it.q.id}
                  type="button"
                  className={`palette-dot ${i === index ? 'current' : ''} ${
                    visited.has(i) ? 'visited' : ''
                  }`}
                  onClick={() => goTo(i)}
                  aria-label={`Go to question ${i + 1}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}

          <article className="question-card practice-card">
            <div className="practice-chapter-tag">
              Chapter {currentChapter?.number} • {currentChapter?.title}
            </div>
            <div className="question-header">
              <QuestionBadges item={current.q} />
            </div>
            <div className="question-body">
              <MathText text={current.q.question} block />
            </div>

            {sessionMode === 'practice' && (
              <>
                {!revealed ? (
                  <div className="practice-actions">
                    <p className="practice-hint">
                      Solve it in your notebook first, then check the solution.
                    </p>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => setRevealed(true)}
                    >
                      <Eye size={17} />
                      <span>Show solution</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <SolutionDrawer item={current.q} />
                    <div className="practice-actions">
                      <p className="practice-hint">Did your answer match?</p>
                      <div className="grade-buttons">
                        <button
                          type="button"
                          className="btn-grade right"
                          onClick={() => gradePractice(true)}
                        >
                          <ThumbsUp size={17} />
                          <span>I got it right</span>
                        </button>
                        <button
                          type="button"
                          className="btn-grade wrong"
                          onClick={() => gradePractice(false)}
                        >
                          <ThumbsDown size={17} />
                          <span>I got it wrong</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </>
            )}
          </article>

          {sessionMode === 'test' && (
            <div className="test-nav">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => goTo(index - 1)}
                disabled={index === 0}
              >
                <ArrowLeft size={15} />
                <span>Previous</span>
              </button>
              {index + 1 < items.length ? (
                <button type="button" className="btn-secondary" onClick={() => goTo(index + 1)}>
                  <span>Next</span>
                  <ArrowRight size={15} />
                </button>
              ) : (
                <span />
              )}
              <button type="button" className="btn-primary" onClick={submitTest}>
                <Send size={16} />
                <span>Submit test</span>
              </button>
            </div>
          )}
        </>
      )}

      {/* ================= REVIEW (timed test) ================= */}
      {phase === 'review' && (
        <>
          <section className="practice-hero">
            <h1>Check your answers</h1>
            <p>
              {remainingSec <= 0 ? "Time's up! " : 'Test submitted. '}
              Compare each answer in your notebook with the solution and mark it right or wrong.
              Ungraded questions count as wrong.
            </p>
          </section>
          <div className="questions-stack">
            {items.map((it, i) => {
              const g = grades[it.q.id];
              return (
                <article key={it.q.id} className="question-card">
                  <div className="practice-chapter-tag">
                    Q{i + 1} • Chapter {chapterById[it.chapterId]?.number}
                  </div>
                  <div className="question-header">
                    <QuestionBadges item={it.q} />
                  </div>
                  <div className="question-body">
                    <MathText text={it.q.question} block />
                  </div>
                  <SolutionDrawer item={it.q} />
                  <div className="grade-buttons">
                    <button
                      type="button"
                      className={`btn-grade right ${g === true ? 'chosen' : ''}`}
                      onClick={() => setGrades((s) => ({ ...s, [it.q.id]: true }))}
                    >
                      <ThumbsUp size={16} />
                      <span>Right</span>
                    </button>
                    <button
                      type="button"
                      className={`btn-grade wrong ${g === false ? 'chosen' : ''}`}
                      onClick={() => setGrades((s) => ({ ...s, [it.q.id]: false }))}
                    >
                      <ThumbsDown size={16} />
                      <span>Wrong</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="setup-start-bar">
            <div className="setup-summary">
              Graded {Object.keys(grades).length} of {items.length}
            </div>
            <button type="button" className="btn-primary" onClick={() => finish(grades)}>
              <Trophy size={17} />
              <span>See my score</span>
            </button>
          </div>
        </>
      )}

      {/* ================= RESULT ================= */}
      {phase === 'result' && (
        <ResultView
          items={items}
          grades={grades}
          durationSec={(endedAt - startedAt) / 1000}
          chapterById={chapterById}
          onRetryWrong={() =>
            startSession(
              items.filter((it) => !grades[it.q.id]),
              sessionMode
            )
          }
          onNew={() => setPhase('setup')}
          onAskDoubt={onAskDoubt}
        />
      )}
    </div>
  );
};

interface ResultViewProps {
  items: PoolItem[];
  grades: Record<string, boolean>;
  durationSec: number;
  chapterById: Record<string, ChapterData>;
  onRetryWrong: () => void;
  onNew: () => void;
  onAskDoubt: (chapterId: string, q?: QuestionItem) => void;
}

const ResultView: React.FC<ResultViewProps> = ({
  items,
  grades,
  durationSec,
  chapterById,
  onRetryWrong,
  onNew,
  onAskDoubt,
}) => {
  const correct = items.filter((it) => grades[it.q.id]);
  const marksTotal = items.reduce((a, it) => a + it.q.marks, 0);
  const marksScored = correct.reduce((a, it) => a + it.q.marks, 0);
  const pct = marksTotal ? Math.round((marksScored / marksTotal) * 100) : 0;
  const wrongCount = items.length - correct.length;
  const message =
    pct >= 85
      ? 'Excellent! You are exam-ready on these topics.'
      : pct >= 60
      ? 'Good work. Revise the ones you missed and try again.'
      : 'Keep going. Go through the solutions of the wrong ones, then retry them.';

  return (
    <>
      <section className="result-hero">
        <Trophy size={34} />
        <div className="result-score">
          {marksScored}/{marksTotal} <span>marks</span>
        </div>
        <div className="result-pct">{pct}%</div>
        <p>{message}</p>
        <div className="result-stats">
          <span>
            <CheckCircle2 size={15} /> {correct.length} right
          </span>
          <span>
            <XCircle size={15} /> {wrongCount} wrong
          </span>
          <span>
            <Timer size={15} /> {formatTime(durationSec)} taken
          </span>
        </div>
        <div className="hero-actions result-actions">
          {wrongCount > 0 && (
            <button type="button" className="btn-hero-primary" onClick={onRetryWrong}>
              <RotateCcw size={16} />
              <span>Retry the {wrongCount} wrong</span>
            </button>
          )}
          <button type="button" className="btn-hero-secondary" onClick={onNew}>
            <Play size={16} />
            <span>New session</span>
          </button>
        </div>
      </section>

      <div className="result-list">
        {items.map((it, i) => {
          const ok = !!grades[it.q.id];
          return (
            <div key={it.q.id} className={`result-row ${ok ? 'ok' : 'bad'}`}>
              {ok ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
              <div className="result-row-body">
                <div className="result-row-title">
                  Q{i + 1}. {it.q.label} • Ch {chapterById[it.chapterId]?.number} •{' '}
                  {it.q.marks}M
                </div>
                <div className="result-row-topic">{it.q.topic}</div>
              </div>
              {!ok && (
                <button
                  type="button"
                  className="btn-doubt-inline"
                  onClick={() => onAskDoubt(it.chapterId, it.q)}
                >
                  <MessageCircleQuestion size={15} />
                  <span>Ask doubt</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
};
