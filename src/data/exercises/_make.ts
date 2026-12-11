import type { ExerciseGroup, MarksType, QuestionItem } from '../../types/math';

/**
 * Compact way to write exercise questions.
 *   [num, marks, difficulty, topic, question, formulaUsed, steps, finalAnswer]
 * num: '3' or '3-ii' (a split sub-part). difficulty: E = Easy, M = Medium, B = Board Important.
 * steps: [title, content][]
 */
export type Q = [
  num: string,
  marks: MarksType,
  diff: 'E' | 'M' | 'B',
  topic: string,
  question: string,
  formulaUsed: string,
  steps: [string, string][],
  finalAnswer: string,
];

const DIFF = { E: 'Easy', M: 'Medium', B: 'Board Important' } as const;

/** ch: '01'…'13'; ex: '1.1' for Exercise 1.1, or 'misc' for the Miscellaneous Exercise. */
export function group(ch: string, ex: string, description: string, qs: Q[]): ExerciseGroup {
  const isMisc = ex === 'misc';
  const exerciseName = isMisc ? 'Miscellaneous Exercise' : `Exercise ${ex}`;
  const questions: QuestionItem[] = qs.map(
    ([num, marks, diff, topic, question, formulaUsed, steps, finalAnswer]) => {
      const [n, part] = num.split('-');
      const labelNum = part ? `${n}(${part})` : n;
      return {
        id: `ch${ch}-${isMisc ? 'misc' : `ex${ex}`}-q${num}`,
        label: isMisc ? `Misc Q${labelNum}` : `Ex ${ex} Q${labelNum}`,
        kind: 'exercise',
        exerciseName,
        marks,
        topic,
        difficulty: DIFF[diff],
        question,
        formulaUsed,
        steps: steps.map(([title, content]) => ({ title, content })),
        finalAnswer,
      };
    }
  );
  return { exerciseName, description, questions };
}
