import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  BookOpen,
  GitBranch,
  FileCheck2,
  ListChecks,
  Menu,
  X,
  Home,
  ChevronRight,
  ChevronsUpDown,
  GraduationCap,
  ArrowLeft,
  Target,
  CheckCircle2,
  Circle,
  MessageCircleQuestion,
  RotateCcw,
} from 'lucide-react';
import { useSession } from './utils/auth';
import { AccountMenu } from './components/AccountMenu';
import { CHAPTERS } from './data/chapters';
import { ChapterData, QuestionItem } from './types/math';
import { FormulaSheetView } from './components/FormulaSheetView';
import { FlowchartView } from './components/FlowchartView';
import { QuestionCard } from './components/QuestionCard';
import { SearchModal } from './components/SearchModal';
import { PracticeView } from './components/PracticeView';
import { DoubtBox } from './components/DoubtBox';
import { ProgressBar, ProgressRing } from './components/ProgressBar';
import { SearchHit } from './utils/search';
import { useLocalStorage } from './utils/storage';
import { themeOf, chapterVars } from './utils/theme';
import {
  chapterStats,
  chapterUnits,
  statsFor,
  formulaKey,
  flowchartKey,
  questionKey,
  allQuestions,
  TestRecord,
  Doubt,
  DoubtDraft,
} from './utils/progress';

type ChapterTab = 'formulas' | 'flowchart' | 'examples' | 'exercises';
const TABS: ChapterTab[] = ['formulas', 'flowchart', 'examples', 'exercises'];

type Route =
  | { view: 'home' }
  | { view: 'chapter'; chapterId: string; tab: ChapterTab }
  | { view: 'practice'; chapterId?: string };

// Hash routes: #/  •  #/chapter/ch01/examples  •  #/practice  •  #/practice/ch01
const parseHash = (hash: string): Route => {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'chapter' && CHAPTERS.some((c) => c.id === parts[1])) {
    const tab = TABS.includes(parts[2] as ChapterTab) ? (parts[2] as ChapterTab) : 'formulas';
    return { view: 'chapter', chapterId: parts[1], tab };
  }
  if (parts[0] === 'practice') {
    return {
      view: 'practice',
      chapterId: CHAPTERS.some((c) => c.id === parts[1]) ? parts[1] : undefined,
    };
  }
  return { view: 'home' };
};

export const App: React.FC = () => {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  const [searchOpen, setSearchOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const session = useSession();
  const [expandAll, setExpandAll] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const [completedList, setCompletedList] = useLocalStorage<string[]>('mp.completed', []);
  const [history, setHistory] = useLocalStorage<TestRecord[]>('mp.tests', []);
  const [doubts, setDoubts] = useLocalStorage<Doubt[]>('mp.doubts', []);
  const [doubtOpen, setDoubtOpen] = useState(false);
  const [doubtDraft, setDoubtDraft] = useState<DoubtDraft | null>(null);

  const [lastVisit, setLastVisit] = useLocalStorage<{ chapterId: string; tab: ChapterTab } | null>(
    'mp.last',
    null
  );
  useEffect(() => {
    if (route.view === 'chapter') setLastVisit({ chapterId: route.chapterId, tab: route.tab });
  }, [route, setLastVisit]);

  const completed = useMemo(() => new Set(completedList), [completedList]);

  const toggleUnit = useCallback(
    (key: string) =>
      setCompletedList((list) =>
        list.includes(key) ? list.filter((k) => k !== key) : [...list, key]
      ),
    [setCompletedList]
  );

  // ---------- routing ----------
  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    window.addEventListener('popstate', onHash);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('popstate', onHash);
    };
  }, []);

  const navigate = useCallback((path: string, replace = false) => {
    const hash = `#${path}`;
    if (replace) {
      window.history.replaceState(null, '', hash);
    } else if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash);
    }
    setRoute(parseHash(hash));
    setSidebarOpen(false);
  }, []);

  const routeKey =
    route.view === 'chapter' ? `c:${route.chapterId}` : route.view === 'practice' ? 'p' : 'h';
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [routeKey]);

  const goHome = () => navigate('/');

  const activeChapter: ChapterData | undefined =
    route.view === 'chapter' ? CHAPTERS.find((c) => c.id === route.chapterId) : undefined;
  const activeTab: ChapterTab = route.view === 'chapter' ? route.tab : 'formulas';
  const setActiveTab = (tab: ChapterTab) => {
    if (activeChapter) navigate(`/chapter/${activeChapter.id}/${tab}`, true);
  };

  // Global Ctrl+K / Cmd+K / '/' shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (
        e.key === '/' &&
        !searchOpen &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen]);

  const totalQuestions = useMemo(
    () => CHAPTERS.reduce((acc, ch) => acc + allQuestions(ch).length, 0),
    []
  );

  const totalFormulas = useMemo(
    () =>
      CHAPTERS.reduce(
        (acc, ch) =>
          acc + ch.formulaSheet.reduce((sAcc, sec) => sAcc + sec.items.length, 0),
        0
      ),
    []
  );

  const openChapter = (id: string, tab: ChapterTab = 'formulas') => {
    setHighlightedId(null);
    setExpandAll(false);
    navigate(`/chapter/${id}/${tab}`);
  };

  const scrollToQuestion = (id: string) => {
    setHighlightedId(id);
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
  };

  const handleSelectSearchHit = (hit: SearchHit) => {
    navigate(`/chapter/${hit.chapterId}/${hit.kind === 'example' ? 'examples' : 'exercises'}`);
    scrollToQuestion(hit.id);
  };

  const askDoubt = (chapterId: string, q?: QuestionItem) => {
    setDoubtDraft({ chapterId, questionId: q?.id, questionLabel: q?.label });
    setDoubtOpen(true);
  };

  const goToDoubtSource = (chapterId: string, questionId?: string) => {
    setDoubtOpen(false);
    const ch = CHAPTERS.find((c) => c.id === chapterId);
    if (!ch) return;
    if (!questionId) {
      openChapter(chapterId);
      return;
    }
    const isExample = ch.examples.some((q) => q.id === questionId);
    navigate(`/chapter/${chapterId}/${isExample ? 'examples' : 'exercises'}`);
    scrollToQuestion(questionId);
  };

  const resetProgress = () => {
    if (
      window.confirm(
        'Reset all syllabus progress and test history? Your saved doubts will be kept.'
      )
    ) {
      setCompletedList([]);
      setHistory([]);
    }
  };

  // ---------- progress numbers ----------
  const overall = useMemo(
    () => statsFor(CHAPTERS.flatMap(chapterUnits), completed),
    [completed]
  );
  const perChapter = useMemo(
    () => Object.fromEntries(CHAPTERS.map((c) => [c.id, chapterStats(c, completed)])),
    [completed]
  );
  const chaptersFinished = CHAPTERS.filter((c) => perChapter[c.id].percent === 100).length;
  const chaptersStarted = CHAPTERS.filter(
    (c) => perChapter[c.id].done > 0 && perChapter[c.id].percent < 100
  ).length;
  const questionsDone = CHAPTERS.flatMap(allQuestions).filter((q) =>
    completed.has(questionKey(q.id))
  ).length;

  const part1 = CHAPTERS.filter((c) => c.part === 'Part I');
  const part2 = CHAPTERS.filter((c) => c.part === 'Part II');
  const part1Stats = statsFor(part1.flatMap(chapterUnits), completed);
  const part2Stats = statsFor(part2.flatMap(chapterUnits), completed);

  const renderSidebarChapter = (ch: ChapterData) => (
    <button
      key={ch.id}
      type="button"
      className={`chapter-nav-item ${activeChapter?.id === ch.id ? 'active' : ''}`}
      style={chapterVars(ch.id)}
      onClick={() => openChapter(ch.id, 'formulas')}
    >
      <span className={`ch-num-badge ch-accent ${perChapter[ch.id].percent === 100 ? 'complete' : ''}`}>
        {perChapter[ch.id].percent === 100 ? <CheckCircle2 size={14} /> : ch.number}
      </span>
      <div className="ch-nav-info">
        <div className="ch-nav-title">{ch.title}</div>
        <div className="ch-nav-meta">
          {ch.pucWeightage} • {perChapter[ch.id].percent}% done
        </div>
        <ProgressBar percent={perChapter[ch.id].percent} size="sm" />
      </div>
    </button>
  );

  const renderChapterCard = (ch: ChapterData) => {
    const s = perChapter[ch.id];
    return (
      <button
        key={ch.id}
        type="button"
        className="chapter-grid-card"
        style={chapterVars(ch.id)}
        onClick={() => openChapter(ch.id, 'formulas')}
      >
        <div className="ch-card-head">
          <div className="ch-glyph">{themeOf(ch.id).glyph}</div>
          <div className="ch-card-head-text">
            <span className="ch-card-num">Chapter {ch.number}</span>
            <span className="ch-card-weight">{ch.pucWeightage}</span>
          </div>
        </div>
        <div className="ch-card-title">{ch.title}</div>
        <div className="ch-card-sub">{ch.subtitle}</div>
        <div className="ch-card-progress">
          <ProgressBar percent={s.percent} size="sm" />
          <span>
            {s.percent === 100 ? 'Completed' : s.done === 0 ? 'Not started' : `${s.percent}% done`}
          </span>
        </div>
        <div className="ch-card-footer">
          <span>{s.left === 0 ? 'All items done' : `${s.left} items left`}</span>
          <span className="ch-card-cta">{allQuestions(ch).length} solved Qs →</span>
        </div>
      </button>
    );
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="menu-btn"
            onClick={() => setSidebarOpen((s) => !s)}
            aria-label="Toggle chapter menu"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div className="brand" onClick={goHome}>
            <div className="brand-logo">∑</div>
            <div>
              <div className="brand-title">Maths Portal</div>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="topbar-search-btn"
          onClick={() => setSearchOpen(true)}
        >
          <span className="topbar-search-left">
            <Search size={16} />
            <span>Search question</span>
          </span>
        </button>

        <div className="topbar-right">
          <button
            type="button"
            className="topbar-link"
            onClick={() => navigate('/practice')}
          >
            <Target size={16} />
            <span>Practice &amp; Tests</span>
          </button>
          {session?.authRequired && session.loggedIn && <AccountMenu session={session} />}
        </div>
      </header>

      <div className="workspace-layout">
        {sidebarOpen && (
          <div
            className="sidebar-backdrop"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}
        <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
          <button
            type="button"
            className={`sidebar-home-btn ${route.view === 'home' ? 'active' : ''}`}
            onClick={goHome}
          >
            <Home size={16} />
            <span>All 13 Chapters Overview</span>
          </button>
          <button
            type="button"
            className={`sidebar-home-btn ${route.view === 'practice' ? 'active' : ''}`}
            onClick={() => navigate('/practice')}
          >
            <Target size={16} />
            <span>Practice &amp; Tests</span>
          </button>
          <button
            type="button"
            className="sidebar-home-btn"
            onClick={() => {
              setSidebarOpen(false);
              setDoubtDraft(null);
              setDoubtOpen(true);
            }}
          >
            <MessageCircleQuestion size={16} />
            <span>Doubt Box</span>
          </button>

          <div className="sidebar-progress">
            <div className="sidebar-progress-top">
              <span>Syllabus completed</span>
              <strong>{overall.percent}%</strong>
            </div>
            <ProgressBar percent={overall.percent} label="Overall syllabus progress" />
          </div>

          <div className="sidebar-group-label">Part I — Algebra &amp; Calculus</div>
          {part1.map(renderSidebarChapter)}

          <div className="sidebar-group-label">Part II — Integrals, Vectors &amp; Prob.</div>
          {part2.map(renderSidebarChapter)}
        </aside>

        <main className="main-content">
          {route.view === 'practice' ? (
            <PracticeView
              key={route.chapterId ?? 'all'}
              chapters={CHAPTERS}
              initialChapterId={route.chapterId}
              completed={completed}
              history={history}
              onFinish={(record, correctKeys) => {
                setHistory((h) => [record, ...h].slice(0, 50));
                if (correctKeys.length) {
                  setCompletedList((list) => Array.from(new Set([...list, ...correctKeys])));
                }
              }}
              onBack={() =>
                route.chapterId ? openChapter(route.chapterId, 'formulas') : goHome()
              }
              onAskDoubt={askDoubt}
            />
          ) : !activeChapter ? (
            <div>
              <section className="hero-banner">
                <div className="hero-symbols" aria-hidden="true">
                  <span>∫</span>
                  <span>Σ</span>
                  <span>π</span>
                  <span>√x</span>
                  <span>dy/dx</span>
                  <span>∞</span>
                  <span>|A|</span>
                </div>
                <span className="hero-tag">
                  <GraduationCap size={15} /> Karnataka State Board • 2nd PUC Mathematics
                </span>
                <h1>Every Chapter, Formula Sheet, Revision Flowchart &amp; Step-by-Step Solution</h1>
                <p>
                  Built for fast, stress-free Class 12 board exam preparation. Start every chapter
                  with its complete Formula Sheet and last-minute Revision Flowchart, then practice
                  worked examples and exercise solutions with clear step-by-step derivations.
                </p>
                <div className="hero-actions">
                  <button
                    type="button"
                    className="btn-hero-primary"
                    onClick={() => setSearchOpen(true)}
                  >
                    <Search size={17} />
                    <span>Search Any Question</span>
                  </button>
                  <button
                    type="button"
                    className="btn-hero-secondary"
                    onClick={() => navigate('/practice')}
                  >
                    <Target size={17} />
                    <span>Practice &amp; Tests</span>
                  </button>
                  <button
                    type="button"
                    className="btn-hero-secondary"
                    onClick={() => openChapter('ch01', 'formulas')}
                  >
                    <span>Start Chapter 1</span>
                    <ChevronRight size={17} />
                  </button>
                </div>
              </section>

              {(() => {
                const cont = lastVisit && CHAPTERS.find((c) => c.id === lastVisit.chapterId);
                const target = cont || CHAPTERS[0];
                const st = perChapter[target.id];
                return (
                  <button
                    type="button"
                    className="continue-card"
                    style={chapterVars(target.id)}
                    onClick={() => openChapter(target.id, cont ? lastVisit!.tab : 'formulas')}
                  >
                    <div className="ch-glyph ch-glyph-lg">{themeOf(target.id).glyph}</div>
                    <div className="continue-body">
                      <div className="continue-kicker">
                        {cont ? 'Continue where you left off' : 'Start your preparation'}
                      </div>
                      <div className="continue-title">
                        Chapter {target.number}: {target.title}
                      </div>
                      <div className="continue-progress">
                        <ProgressBar percent={st.percent} />
                        <span>{st.percent}%</span>
                      </div>
                    </div>
                    <span className="continue-go">
                      {cont ? 'Continue' : 'Start'} <ChevronRight size={18} />
                    </span>
                  </button>
                );
              })()}

              <section className="progress-panel">
                <ProgressRing percent={overall.percent} />
                <div className="progress-panel-body">
                  <h2>Your syllabus progress</h2>
                  <p className="progress-panel-sub">
                    <strong>{overall.done}</strong> of {overall.total} items completed •{' '}
                    <strong>{overall.left}</strong> still left
                  </p>
                  <div className="progress-split">
                    <div>
                      <div className="progress-split-label">
                        <span>Part I</span>
                        <span>{part1Stats.percent}%</span>
                      </div>
                      <ProgressBar percent={part1Stats.percent} />
                    </div>
                    <div>
                      <div className="progress-split-label">
                        <span>Part II</span>
                        <span>{part2Stats.percent}%</span>
                      </div>
                      <ProgressBar percent={part2Stats.percent} />
                    </div>
                  </div>
                  <div className="progress-chips">
                    <span className="pchip pchip-done">{chaptersFinished} chapters completed</span>
                    <span className="pchip pchip-partial">{chaptersStarted} in progress</span>
                    <span className="pchip pchip-empty">
                      {CHAPTERS.length - chaptersFinished - chaptersStarted} not started
                    </span>
                    <span className="pchip">
                      {questionsDone}/{totalQuestions} questions done
                    </span>
                    {history.length > 0 && (
                      <span className="pchip">{history.length} practice sessions</span>
                    )}
                  </div>
                  <p className="progress-panel-hint">
                    An item is a chapter's formula sheet, its flowchart, or one question. Mark
                    them done as you study, or get questions right in Practice &amp; Tests.
                  </p>
                </div>
                {overall.done > 0 && (
                  <button
                    type="button"
                    className="btn-reset no-print"
                    onClick={resetProgress}
                    title="Reset progress"
                  >
                    <RotateCcw size={14} />
                    <span>Reset</span>
                  </button>
                )}
              </section>

              <section className="stats-strip">
                {[
                  { icon: <GraduationCap size={20} />, value: '13 Chapters', label: 'Full Part I & Part II syllabus' },
                  { icon: <BookOpen size={20} />, value: `${totalFormulas}+ Formulas`, label: 'Chapter formula sheets' },
                  { icon: <GitBranch size={20} />, value: '13 Flowcharts', label: 'Last-minute decision trees' },
                  { icon: <FileCheck2 size={20} />, value: `${totalQuestions} Solutions`, label: 'Step-by-step, exam style' },
                ].map((st) => (
                  <div key={st.value} className="stat-card">
                    <div className="stat-icon">{st.icon}</div>
                    <div>
                      <div className="stat-value">{st.value}</div>
                      <div className="stat-label">{st.label}</div>
                    </div>
                  </div>
                ))}
              </section>

              <h2 className="section-heading">Part I — Chapters 1 to 6</h2>
              <div className="chapters-grid">{part1.map(renderChapterCard)}</div>

              <h2 className="section-heading">Part II — Chapters 7 to 13</h2>
              <div className="chapters-grid">{part2.map(renderChapterCard)}</div>
            </div>
          ) : (
            <ChapterPage
              chapter={activeChapter}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              completed={completed}
              toggleUnit={toggleUnit}
              stats={perChapter[activeChapter.id]}
              expandAll={expandAll}
              setExpandAll={setExpandAll}
              highlightedId={highlightedId}
              onBack={goHome}
              onPractice={() => navigate(`/practice/${activeChapter.id}`)}
              onAskDoubt={askDoubt}
            />
          )}
        </main>
      </div>

      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        chapters={CHAPTERS}
        onSelectHit={handleSelectSearchHit}
      />

      <DoubtBox
        isOpen={doubtOpen}
        onOpen={() => {
          setDoubtDraft(activeChapter ? { chapterId: activeChapter.id } : null);
          setDoubtOpen(true);
        }}
        onClose={() => setDoubtOpen(false)}
        chapters={CHAPTERS}
        doubts={doubts}
        setDoubts={setDoubts}
        draft={doubtDraft}
        onGoToQuestion={goToDoubtSource}
      />
    </div>
  );
};

interface ChapterPageProps {
  chapter: ChapterData;
  activeTab: ChapterTab;
  setActiveTab: (t: ChapterTab) => void;
  completed: Set<string>;
  toggleUnit: (key: string) => void;
  stats: ReturnType<typeof chapterStats>;
  expandAll: boolean;
  setExpandAll: React.Dispatch<React.SetStateAction<boolean>>;
  highlightedId: string | null;
  onBack: () => void;
  onPractice: () => void;
  onAskDoubt: (chapterId: string, q?: QuestionItem) => void;
}

const ChapterPage: React.FC<ChapterPageProps> = ({
  chapter,
  activeTab,
  setActiveTab,
  completed,
  toggleUnit,
  stats,
  expandAll,
  setExpandAll,
  highlightedId,
  onBack,
  onPractice,
  onAskDoubt,
}) => {
  const examplesDone = chapter.examples.filter((q) => completed.has(questionKey(q.id))).length;
  const exerciseQs = chapter.exercises.flatMap((g) => g.questions);
  const exercisesDone = exerciseQs.filter((q) => completed.has(questionKey(q.id))).length;
  const formulasDone = completed.has(formulaKey(chapter.id));
  const flowDone = completed.has(flowchartKey(chapter.id));

  const renderQuestion = (q: QuestionItem) => (
    <QuestionCard
      key={q.id}
      item={q}
      forceExpanded={expandAll}
      isHighlighted={highlightedId === q.id}
      isDone={completed.has(questionKey(q.id))}
      onToggleDone={() => toggleUnit(questionKey(q.id))}
      onAskDoubt={() => onAskDoubt(chapter.id, q)}
    />
  );

  const revisedToggle = (unit: string, done: boolean, label: string) => (
    <div className="revised-bar no-print">
      <button
        type="button"
        className={`btn-done ${done ? 'is-done' : ''}`}
        onClick={() => toggleUnit(unit)}
        aria-pressed={done}
      >
        {done ? <CheckCircle2 size={16} /> : <Circle size={16} />}
        <span>{done ? `${label} revised` : `Mark ${label.toLowerCase()} as revised`}</span>
      </button>
    </div>
  );

  return (
    <div>
      <div className="chapter-topnav no-print">
        <button type="button" className="btn-back" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>Back to all chapters</span>
        </button>
        <button type="button" className="btn-secondary" onClick={onPractice}>
          <Target size={15} />
          <span>Practice this chapter</span>
        </button>
      </div>

      <section className="chapter-hero" style={chapterVars(chapter.id)}>
        <div className="chapter-hero-glyph" aria-hidden="true">
          {themeOf(chapter.id).glyph}
        </div>
        <div className="chapter-hero-top">
          <span className="chapter-part-badge">
            {chapter.part} • Chapter {chapter.number}
          </span>
          <span className="chapter-weight-badge">PUC Exam Weightage: {chapter.pucWeightage}</span>
        </div>
        <h1>{chapter.title}</h1>
        <p>{chapter.subtitle}</p>
        <div className="blueprint-pills">
          {chapter.examBlueprint.map((bp, i) => (
            <span key={i} className="blueprint-pill">
              {bp}
            </span>
          ))}
        </div>

        <div className="chapter-progress">
          <div className="chapter-progress-top">
            <span>
              Chapter progress: <strong>{stats.percent}%</strong> ({stats.done}/{stats.total}{' '}
              items)
            </span>
            <span className="chapter-progress-left">
              {stats.left === 0 ? 'Chapter complete!' : `${stats.left} left`}
            </span>
          </div>
          <ProgressBar percent={stats.percent} label="Chapter progress" />
          <div className="chapter-progress-items">
            <span className={formulasDone ? 'ok' : ''}>
              {formulasDone ? <CheckCircle2 size={13} /> : <Circle size={13} />} Formula sheet
            </span>
            <span className={flowDone ? 'ok' : ''}>
              {flowDone ? <CheckCircle2 size={13} /> : <Circle size={13} />} Flowchart
            </span>
            <span className={examplesDone === chapter.examples.length ? 'ok' : ''}>
              Examples {examplesDone}/{chapter.examples.length}
            </span>
            <span className={exercisesDone === exerciseQs.length ? 'ok' : ''}>
              Exercises {exercisesDone}/{exerciseQs.length}
            </span>
          </div>
        </div>
      </section>

      <div className="chapter-tabs no-print">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'formulas' ? 'active' : ''}`}
          onClick={() => setActiveTab('formulas')}
        >
          <BookOpen size={16} />
          <span>Formula Sheet</span>
          <span className="tab-count">
            {chapter.formulaSheet.reduce((a, s) => a + s.items.length, 0)}
          </span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'flowchart' ? 'active' : ''}`}
          onClick={() => setActiveTab('flowchart')}
        >
          <GitBranch size={16} />
          <span>Revision Flowchart</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'examples' ? 'active' : ''}`}
          onClick={() => setActiveTab('examples')}
        >
          <FileCheck2 size={16} />
          <span>Worked Examples</span>
          <span className="tab-count">
            {examplesDone}/{chapter.examples.length}
          </span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'exercises' ? 'active' : ''}`}
          onClick={() => setActiveTab('exercises')}
        >
          <ListChecks size={16} />
          <span>Exercise Questions</span>
          <span className="tab-count">
            {exercisesDone}/{exerciseQs.length}
          </span>
        </button>
      </div>

      {activeTab === 'formulas' && (
        <>
          {revisedToggle(formulaKey(chapter.id), formulasDone, 'Formula sheet')}
          <FormulaSheetView
            chapterNumber={chapter.number}
            chapterTitle={chapter.title}
            sections={chapter.formulaSheet}
            lastMinutePoints={chapter.lastMinutePoints}
          />
        </>
      )}

      {activeTab === 'flowchart' && (
        <>
          {revisedToggle(flowchartKey(chapter.id), flowDone, 'Flowchart')}
          <FlowchartView flowchart={chapter.flowchart} />
        </>
      )}

      {activeTab === 'examples' && (
        <div>
          <div className="questions-toolbar">
            <h2 style={{ margin: 0, fontSize: '18px' }}>Worked Examples — Step-by-Step Solutions</h2>
            <button type="button" className="btn-secondary" onClick={() => setExpandAll((e) => !e)}>
              <ChevronsUpDown size={15} />
              <span>{expandAll ? 'Collapse All' : 'Expand All Solutions'}</span>
            </button>
          </div>
          <div className="questions-stack">{chapter.examples.map(renderQuestion)}</div>
        </div>
      )}

      {activeTab === 'exercises' && (
        <div>
          <div className="questions-toolbar">
            <h2 style={{ margin: 0, fontSize: '18px' }}>
              Exercise Questions — Step-by-Step Solutions
            </h2>
            <button type="button" className="btn-secondary" onClick={() => setExpandAll((e) => !e)}>
              <ChevronsUpDown size={15} />
              <span>{expandAll ? 'Collapse All' : 'Expand All Solutions'}</span>
            </button>
          </div>

          {chapter.exercises.map((group, gIdx) => {
            const groupDone = group.questions.filter((q) =>
              completed.has(questionKey(q.id))
            ).length;
            return (
              <div key={gIdx} className="exercise-group-block">
                <div className="exercise-group-header">
                  <div className="exercise-group-title-row">
                    <h3>{group.exerciseName}</h3>
                    <span className="exercise-group-count">
                      {groupDone}/{group.questions.length} done
                    </span>
                  </div>
                  <p>{group.description}</p>
                </div>
                <div className="questions-stack">{group.questions.map(renderQuestion)}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default App;
