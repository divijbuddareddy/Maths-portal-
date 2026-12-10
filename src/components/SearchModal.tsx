import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Search, X, BookOpen, FileQuestion, ArrowRight } from 'lucide-react';
import { ChapterData, MarksType } from '../types/math';
import { searchPortal, SearchHit, SearchFilters } from '../utils/search';
import { MathText } from './MathText';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  chapters: ChapterData[];
  onSelectHit: (hit: SearchHit) => void;
  initialQuery?: string;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  chapters,
  onSelectHit,
  initialQuery = '',
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<SearchFilters>({
    kind: 'all',
    marks: 'all',
    chapterId: 'all',
  });
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const results = useMemo(
    () => searchPortal(chapters, query, filters),
    [chapters, query, filters]
  );

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="search-modal" onClick={(e) => e.stopPropagation()}>
        <div className="search-modal-top">
          <Search size={20} className="search-icon" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions by number (e.g. 'Ex 7.2', 'Example 1'), topic ('Bayes', 'Matrix Method'), or marks..."
            className="search-modal-input"
          />
          {query && (
            <button
              type="button"
              className="btn-icon"
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
          <button type="button" className="btn-close-modal" onClick={onClose}>
            ESC
          </button>
        </div>

        <div className="search-filters-bar">
          <div className="filter-group">
            {(['all', 'example', 'exercise'] as const).map((k) => (
              <button
                key={k}
                type="button"
                className={`filter-chip ${filters.kind === k ? 'active' : ''}`}
                onClick={() => setFilters((f) => ({ ...f, kind: k }))}
              >
                {k === 'all'
                  ? 'All Questions'
                  : k === 'example'
                  ? 'Examples'
                  : 'Exercises'}
              </button>
            ))}
          </div>

          <div className="filter-group">
            <select
              className="filter-select"
              value={filters.marks}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  marks: e.target.value === 'all' ? 'all' : (Number(e.target.value) as MarksType),
                }))
              }
            >
              <option value="all">Any Marks</option>
              <option value="1">1 Mark</option>
              <option value="2">2 Marks</option>
              <option value="3">3 Marks</option>
              <option value="5">5 Marks</option>
              <option value="6">6 Marks</option>
            </select>

            <select
              className="filter-select"
              value={filters.chapterId}
              onChange={(e) => setFilters((f) => ({ ...f, chapterId: e.target.value }))}
            >
              <option value="all">All 13 Chapters</option>
              {chapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  Ch {ch.number}: {ch.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="search-results-list">
          {results.length === 0 ? (
            <div className="search-empty">
              No matching questions found. Try searching for an exercise like{' '}
              <code>Ex 5.1</code>, an example like <code>Example 1</code>, or a topic like{' '}
              <code>Bayes</code> or <code>determinant</code>.
            </div>
          ) : (
            results.map((hit) => (
              <button
                key={hit.id}
                type="button"
                className="search-result-row"
                onClick={() => {
                  onSelectHit(hit);
                  onClose();
                }}
              >
                <div className="search-hit-icon">
                  {hit.kind === 'example' ? (
                    <BookOpen size={18} />
                  ) : (
                    <FileQuestion size={18} />
                  )}
                </div>
                <div className="search-hit-body">
                  <div className="search-hit-title">
                    <span>{hit.title}</span>
                    {hit.marks && (
                      <span className="hit-marks-tag">{hit.marks}M</span>
                    )}
                  </div>
                  <div className="search-hit-sub">{hit.subtitle}</div>
                  <div className="search-hit-snippet">
                    <MathText text={hit.snippet} />
                  </div>
                </div>
                <ArrowRight size={16} className="search-hit-arrow" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
