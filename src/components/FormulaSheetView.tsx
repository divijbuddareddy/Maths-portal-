import React from 'react';
import { BookOpen, Lightbulb, Printer } from 'lucide-react';
import { FormulaSection } from '../types/math';
import { MathText, PureFormula } from './MathText';

interface FormulaSheetViewProps {
  chapterNumber: number;
  chapterTitle: string;
  sections: FormulaSection[];
  lastMinutePoints: string[];
}

export const FormulaSheetView: React.FC<FormulaSheetViewProps> = ({
  chapterNumber,
  chapterTitle,
  sections,
  lastMinutePoints,
}) => {
  return (
    <div className="formula-sheet-container">
      <div className="formula-sheet-banner">
        <div>
          <span className="pill-badge pill-indigo">
            <BookOpen size={14} /> Chapter {chapterNumber} Formula Sheet
          </span>
          <h2>Complete Formula &amp; Concept Sheet — {chapterTitle}</h2>
          <p>
            Covers every definition, theorem, property, and standard identity required for the Karnataka 2nd PUC Board Examination.
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary no-print"
          onClick={() => window.print()}
          title="Print or save this formula sheet as PDF"
        >
          <Printer size={16} />
          <span>Print / Save PDF</span>
        </button>
      </div>

      {lastMinutePoints.length > 0 && (
        <div className="last-minute-box">
          <h4>Key Points to Remember (Must-Know for 2nd PUC)</h4>
          <div className="last-minute-grid">
            {lastMinutePoints.map((pt, idx) => (
              <div key={idx} className="last-minute-item">
                <span className="point-num">{idx + 1}</span>
                <MathText text={pt} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="formula-sections-grid">
        {sections.map((section, sIdx) => (
          <div key={sIdx} className="formula-section-card">
            <div className="formula-section-header">
              <span className="section-index">{String(sIdx + 1).padStart(2, '0')}</span>
              <h3>{section.heading}</h3>
            </div>
            <div className="formula-items-list">
              {section.items.map((item, iIdx) => (
                <div key={iIdx} className="formula-item-row">
                  <div className="formula-item-title">{item.title}</div>
                  <div className="formula-math-box">
                    <PureFormula formula={item.formula} display={true} />
                  </div>
                  {item.explanation && (
                    <div className="formula-explanation">
                      <MathText text={item.explanation} />
                    </div>
                  )}
                  {item.examTip && (
                    <div className="formula-tip">
                      <Lightbulb size={14} />
                      <span>
                        <strong>PUC Tip:</strong> <MathText text={item.examTip} />
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
