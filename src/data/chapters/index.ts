import { ChapterData, ExerciseGroup } from '../../types/math';
import { ch01 } from './ch01';
import { ch02 } from './ch02';
import { ch03 } from './ch03';
import { ch04 } from './ch04';
import { ch05 } from './ch05';
import { ch06 } from './ch06';
import { ch07 } from './ch07';
import { ch08 } from './ch08';
import { ch09 } from './ch09';
import { ch10 } from './ch10';
import { ch11 } from './ch11';
import { ch12 } from './ch12';
import { ch13 } from './ch13';

// Full NCERT exercise sets live in src/data/exercises/chNN*.ts. When a chapter
// has them, they replace the chapter's older sample exercises.
const modules = import.meta.glob<Record<string, unknown>>('../exercises/ch*.ts', { eager: true });

const exerciseOrder = (name: string) => {
  const m = name.match(/Exercise (\d+)\.(\d+)/);
  return m ? Number(m[2]) : 999; // Miscellaneous Exercise last
};

const fullExercises = new Map<string, ExerciseGroup[]>();
for (const mod of Object.values(modules)) {
  for (const value of Object.values(mod)) {
    if (!Array.isArray(value)) continue;
    for (const g of value as ExerciseGroup[]) {
      const chapterId = g.questions[0]?.id.slice(0, 4);
      if (!chapterId) continue;
      const list = fullExercises.get(chapterId) ?? [];
      const same = list.find((x) => x.exerciseName === g.exerciseName);
      if (same) same.questions.push(...g.questions);
      else list.push({ ...g, questions: [...g.questions] });
      fullExercises.set(chapterId, list);
    }
  }
}

const qNum = (id: string) => {
  const m = id.match(/-q(\d+)(?:-(.+))?$/);
  return m ? Number(m[1]) * 100 + (m[2] ? m[2].length : 0) : 0;
};

const withFullExercises = (ch: ChapterData): ChapterData => {
  const groups = fullExercises.get(ch.id);
  if (!groups) return ch;
  return {
    ...ch,
    exercises: groups
      .sort((a, b) => exerciseOrder(a.exerciseName) - exerciseOrder(b.exerciseName))
      .map((g) => ({ ...g, questions: [...g.questions].sort((a, b) => qNum(a.id) - qNum(b.id)) })),
  };
};

export const CHAPTERS: ChapterData[] = [
  ch01,
  ch02,
  ch03,
  ch04,
  ch05,
  ch06,
  ch07,
  ch08,
  ch09,
  ch10,
  ch11,
  ch12,
  ch13,
].map(withFullExercises);
