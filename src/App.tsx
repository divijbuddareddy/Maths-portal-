import React, { useState, useEffect, useMemo } from 'react';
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
} from 'lucide-react';
import { CHAPTERS } from './data/chapters';
import { ChapterData } from './types/math';
import { FormulaSheetView } from './components/FormulaSheetView';
import { FlowchartView } from './components/FlowchartView';
import { QuestionCard } from './components/QuestionCard';
import { SearchModal } from './components/SearchModal';
import { SearchHit } from './utils/search';

type ChapterTab = 'formulas' | 'flowchart' | 'examples' | 'exercises';

export const App: React.FC = () => {
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ChapterTab>('formulas');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandAll, setExpandAll] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const activeChapter: ChapterData | undefined = useMemo(
    () => CHAPTERS.find((c) => c.id === selectedChapterId),
    [selectedChapterId]
  );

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
    () =>
      CHAPTERS.reduce(
        (acc, ch) =>
          acc +
          ch.examples.length +
          ch.exercises.reduce((eAcc, ex) => eAcc + ex.questions.length, 0),
        0
      ),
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
    setSelectedChapterId(id);
    setActiveTab(tab);
    setHighlightedId(null);
    setExpandAll(false);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSearchHit = (hit: SearchHit) => {
    setSelectedChapterId(hit.chapterId);
    setActiveTab(hit.kind === 'example' ? 'examples' : 'exercises');
    setHighlightedId(hit.id);
    setTimeout(() => {
      const el = document.getElementById(hit.id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 120);
  };

  const part1 = CHAPTERS.filter((c) => c.part === 'Part I');
  const part2 = CHAPTERS.filter((c) => c.part === 'Part II');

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

          <div
            className="brand"
            onClick={() => {
              setSelectedChapterId(null);
              setSidebarOpen(false);
            }}
          >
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

        <div className="topbar-right" />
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
            className={`sidebar-home-btn ${selectedChapterId === null ? 'active' : ''}`}
            onClick={() => {
              setSelectedChapterId(null);
              setSidebarOpen(false);
            }}
          >
            <Home size={16} />
            <span>All 13 Chapters Overview</span>
          </button>

          <div className="sidebar-group-label">Part I — Algebra &amp; Calculus</div>
          {part1.map((ch) => (
            <button
              key={ch.id}
              type="button"
              className={`chapter-nav-item ${selectedChapterId === ch.id ? 'active' : ''}`}
              onClick={() => openChapter(ch.id, 'formulas')}
            >
              <span className="ch-num-badge">{ch.number}</span>
              <div className="ch-nav-info">
                <div className="ch-nav-title">{ch.title}</div>
                <div className="ch-nav-meta">{ch.pucWeightage}</div>
              </div>
            </button>
          ))}

          <div className="sidebar-group-label">Part II — Integrals, Vectors &amp; Prob.</div>
          {part2.map((ch) => (
            <button
              key={ch.id}
              type="button"
              className={`chapter-nav-item ${selectedChapterId === ch.id ? 'active' : ''}`}
              onClick={() => openChapter(ch.id, 'formulas')}
            >
              <span className="ch-num-badge">{ch.number}</span>
              <div className="ch-nav-info">
                <div className="ch-nav-title">{ch.title}</div>
                <div className="ch-nav-meta">{ch.pucWeightage}</div>
              </div>
            </button>
          ))}
        </aside>

        <main className="main-content">
          {!activeChapter ? (
            <div>
              <section className="hero-banner">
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
                    onClick={() => openChapter('ch01', 'formulas')}
                  >
                    <span>Start Chapter 1</span>
                    <ChevronRight size={17} />
                  </button>
                </div>
              </section>

              <section className="stats-strip">
                <div className="stat-card">
                  <div className="stat-value">13 Chapters</div>
                  <div className="stat-label">Full Part I &amp; Part II Syllabus</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{totalFormulas}+ Formulas</div>
                  <div className="stat-label">Dedicated Chapter Formula Sheets</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">13 Flowcharts</div>
                  <div className="stat-label">Last-Minute Decision Trees</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{totalQuestions} Solutions</div>
                  <div className="stat-label">Worked Examples &amp; Exercises</div>
                </div>
              </section>

              <h2 className="section-heading">Part I — Chapters 1 to 6</h2>
              <div className="chapters-grid">
                {part1.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    className="chapter-grid-card"
                    onClick={() => openChapter(ch.id, 'formulas')}
                  >
                    <div className="ch-card-top">
                      <span className="ch-card-num">Chapter {ch.number}</span>
                      <span className="ch-card-weight">{ch.pucWeightage}</span>
                    </div>
                    <div className="ch-card-title">{ch.title}</div>
                    <div className="ch-card-sub">{ch.subtitle}</div>
                    <div className="ch-card-footer">
                      <span>Formula Sheet + Flowchart</span>
                      <span>
                        {ch.examples.length +
                          ch.exercises.reduce((a, b) => a + b.questions.length, 0)}{' '}
                        Solved Qs →
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              <h2 className="section-heading">Part II — Chapters 7 to 13</h2>
              <div className="chapters-grid">
                {part2.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    className="chapter-grid-card"
                    onClick={() => openChapter(ch.id, 'formulas')}
                  >
                    <div className="ch-card-top">
                      <span className="ch-card-num">Chapter {ch.number}</span>
                      <span className="ch-card-weight">{ch.pucWeightage}</span>
                    </div>
                    <div className="ch-card-title">{ch.title}</div>
                    <div className="ch-card-sub">{ch.subtitle}</div>
                    <div className="ch-card-footer">
                      <span>Formula Sheet + Flowchart</span>
                      <span>
                        {ch.examples.length +
                          ch.exercises.reduce((a, b) => a + b.questions.length, 0)}{' '}
                        Solved Qs →
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <section className="chapter-hero">
                <div className="chapter-hero-top">
                  <span className="chapter-part-badge">
                    {activeChapter.part} • Chapter {activeChapter.number}
                  </span>
                  <span className="chapter-weight-badge">
                    PUC Exam Weightage: {activeChapter.pucWeightage}
                  </span>
                </div>
                <h1>{activeChapter.title}</h1>
                <p>{activeChapter.subtitle}</p>
                <div className="blueprint-pills">
                  {activeChapter.examBlueprint.map((bp, i) => (
                    <span key={i} className="blueprint-pill">
                      {bp}
                    </span>
                  ))}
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
                    {activeChapter.formulaSheet.reduce((a, s) => a + s.items.length, 0)}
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
                  <span className="tab-count">{activeChapter.examples.length}</span>
                </button>
                <button
                  type="button"
                  className={`tab-btn ${activeTab === 'exercises' ? 'active' : ''}`}
                  onClick={() => setActiveTab('exercises')}
                >
                  <ListChecks size={16} />
                  <span>Exercise Questions</span>
                  <span className="tab-count">
                    {activeChapter.exercises.reduce((a, ex) => a + ex.questions.length, 0)}
                  </span>
                </button>
              </div>

              {activeTab === 'formulas' && (
                <FormulaSheetView
                  chapterNumber={activeChapter.number}
                  chapterTitle={activeChapter.title}
                  sections={activeChapter.formulaSheet}
                  lastMinutePoints={activeChapter.lastMinutePoints}
                />
              )}

              {activeTab === 'flowchart' && (
                <FlowchartView flowchart={activeChapter.flowchart} />
              )}

              {activeTab === 'examples' && (
                <div>
                  <div className="questions-toolbar">
                    <h2 style={{ margin: 0, fontSize: '18px' }}>
                      Worked Examples — Step-by-Step Solutions
                    </h2>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setExpandAll((e) => !e)}
                    >
                      <ChevronsUpDown size={15} />
                      <span>{expandAll ? 'Collapse All' : 'Expand All Solutions'}</span>
                    </button>
                  </div>
                  <div className="questions-stack">
                    {activeChapter.examples.map((eg) => (
                      <QuestionCard
                        key={eg.id}
                        item={eg}
                        forceExpanded={expandAll}
                        isHighlighted={highlightedId === eg.id}
                      />
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'exercises' && (
                <div>
                  <div className="questions-toolbar">
                    <h2 style={{ margin: 0, fontSize: '18px' }}>
                      Exercise Questions — Step-by-Step Solutions
                    </h2>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setExpandAll((e) => !e)}
                    >
                      <ChevronsUpDown size={15} />
                      <span>{expandAll ? 'Collapse All' : 'Expand All Solutions'}</span>
                    </button>
                  </div>

                  {activeChapter.exercises.map((group, gIdx) => (
                    <div key={gIdx} className="exercise-group-block">
                      <div className="exercise-group-header">
                        <h3>{group.exerciseName}</h3>
                        <p>{group.description}</p>
                      </div>
                      <div className="questions-stack">
                        {group.questions.map((q) => (
                          <QuestionCard
                            key={q.id}
                            item={q}
                            forceExpanded={expandAll}
                            isHighlighted={highlightedId === q.id}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        chapters={CHAPTERS}
        onSelectHit={handleSelectSearchHit}
      />
    </div>
  );
};

export default App;
