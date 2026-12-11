import { ChapterData, QuestionItem } from '../types/math';

/*
 * Syllabus progress is tracked as a set of "unit" keys:
 *   f:<chapterId>   formula sheet revised
 *   c:<chapterId>   revision flowchart revised
 *   q:<questionId>  example / exercise question done
 */
export const formulaKey = (chapterId: string) => `f:${chapterId}`;
export const flowchartKey = (chapterId: string) => `c:${chapterId}`;
export const questionKey = (questionId: string) => `q:${questionId}`;

export const allQuestions = (ch: ChapterData): QuestionItem[] => [
  ...ch.examples,
  ...ch.exercises.flatMap((g) => g.questions),
];

export const chapterUnits = (ch: ChapterData): string[] => [
  formulaKey(ch.id),
  flowchartKey(ch.id),
  ...allQuestions(ch).map((q) => questionKey(q.id)),
];

export interface ProgressStats {
  done: number;
  total: number;
  left: number;
  percent: number;
}

export const statsFor = (units: string[], completed: Set<string>): ProgressStats => {
  const total = units.length;
  const done = units.filter((u) => completed.has(u)).length;
  return {
    done,
    total,
    left: total - done,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
  };
};

export const chapterStats = (ch: ChapterData, completed: Set<string>) =>
  statsFor(chapterUnits(ch), completed);

export interface TestRecord {
  id: string;
  date: string;
  mode: 'practice' | 'test';
  chapterIds: string[];
  questionCount: number;
  correct: number;
  marksScored: number;
  marksTotal: number;
  durationSec: number;
}

export interface Doubt {
  id: string;
  createdAt: string;
  chapterId: string; // '' = general doubt
  questionId?: string;
  questionLabel?: string;
  text: string;
  resolved: boolean;
  aiAnswer?: string;
  aiError?: string;
}

export interface DoubtDraft {
  chapterId: string;
  questionId?: string;
  questionLabel?: string;
}
