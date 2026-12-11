import React, { useState, useEffect } from 'react';
import {
  ChevronDown,
  ChevronUp,
  BookmarkCheck,
  Award,
  FunctionSquare,
  CheckCircle2,
  Circle,
  MessageCircleQuestion,
} from 'lucide-react';
import { QuestionItem } from '../types/math';
import { MathText } from './MathText';

interface QuestionCardProps {
  item: QuestionItem;
  forceExpanded?: boolean;
  isHighlighted?: boolean;
  isDone?: boolean;
  onToggleDone?: () => void;
  onAskDoubt?: () => void;
}

export const QuestionBadges: React.FC<{ item: QuestionItem }> = ({ item }) => {
  const diffClass =
    item.difficulty === 'Board Important'
      ? 'badge-important'
      : item.difficulty === 'Medium'
      ? 'badge-medium'
      : 'badge-easy';

  return (
    <div className="question-badges">
      <span className={`q-label-badge ${item.kind === 'example' ? 'q-example' : 'q-exercise'}`}>
        {item.label}
      </span>
      <span className="q-marks-badge">
        <Award size={13} /> {item.marks} {item.marks === 1 ? 'Mark' : 'Marks'}
      </span>
      <span className={`q-diff-badge ${diffClass}`}>{item.difficulty}</span>
      <span className="q-topic-pill">{item.topic}</span>
    </div>
  );
};

export const SolutionDrawer: React.FC<{ item: QuestionItem }> = ({ item }) => (
  <div className="solution-drawer">
    <div className="formula-used-banner">
      <FunctionSquare size={16} />
      <div>
        <span className="formula-used-label">Formula / Concept Used: </span>
        <MathText text={item.formulaUsed} />
      </div>
    </div>

    <div className="steps-timeline">
      {item.steps.map((step, idx) => (
        <div key={idx} className="step-item">
          <div className="step-marker">{idx + 1}</div>
          <div className="step-content">
            <div className="step-title">{step.title}</div>
            <div className="step-text">
              <MathText text={step.content} block />
            </div>
          </div>
        </div>
      ))}
    </div>

    <div className="final-answer-box">
      <BookmarkCheck size={18} />
      <div>
        <span className="final-answer-label">Final Answer: </span>
        <MathText text={item.finalAnswer} />
      </div>
    </div>
  </div>
);

export const QuestionCard: React.FC<QuestionCardProps> = ({
  item,
  forceExpanded = false,
  isHighlighted = false,
  isDone = false,
  onToggleDone,
  onAskDoubt,
}) => {
  const [expanded, setExpanded] = useState<boolean>(forceExpanded || isHighlighted);

  useEffect(() => {
    if (forceExpanded || isHighlighted) {
      setExpanded(true);
    }
  }, [forceExpanded, isHighlighted]);

  return (
    <article
      id={item.id}
      className={`question-card ${isHighlighted ? 'question-highlighted' : ''} ${
        isDone ? 'question-done' : ''
      }`}
    >
      <div className="question-header">
        <QuestionBadges item={item} />
        <button
          type="button"
          className="btn-toggle-solution"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
        >
          {expanded ? (
            <>
              <span>Hide Solution</span>
              <ChevronUp size={16} />
            </>
          ) : (
            <>
              <span>Show Step-by-Step Solution</span>
              <ChevronDown size={16} />
            </>
          )}
        </button>
      </div>

      <div className="question-body">
        <MathText text={item.question} block />
      </div>

      {expanded && <SolutionDrawer item={item} />}

      {(onToggleDone || onAskDoubt) && (
        <div className="question-actions no-print">
          {onToggleDone && (
            <button
              type="button"
              className={`btn-done ${isDone ? 'is-done' : ''}`}
              onClick={onToggleDone}
              aria-pressed={isDone}
            >
              {isDone ? <CheckCircle2 size={16} /> : <Circle size={16} />}
              <span>{isDone ? 'Completed' : 'Mark as done'}</span>
            </button>
          )}
          {onAskDoubt && (
            <button type="button" className="btn-doubt-inline" onClick={onAskDoubt}>
              <MessageCircleQuestion size={16} />
              <span>Ask a doubt</span>
            </button>
          )}
        </div>
      )}
    </article>
  );
};
