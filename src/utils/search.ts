import { ChapterData, MarksType, QuestionItem } from '../types/math';

export interface SearchHit {
  type: 'question';
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string;
  id: string;
  title: string;
  subtitle: string;
  snippet: string;
  marks: MarksType;
  kind: 'example' | 'exercise';
  score: number;
}

export interface SearchFilters {
  kind: 'all' | 'example' | 'exercise';
  marks: MarksType | 'all';
  chapterId: string | 'all';
}

function normalize(str: string): string {
  return str
    .toLowerCase()
    .replace(/\$+/g, '')
    .replace(/\\[a-z]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function searchPortal(
  chapters: ChapterData[],
  rawQuery: string,
  filters: SearchFilters
): SearchHit[] {
  const q = normalize(rawQuery);
  const tokens = q ? q.split(' ').filter(Boolean) : [];
  const hits: SearchHit[] = [];

  for (const ch of chapters) {
    if (filters.chapterId !== 'all' && ch.id !== filters.chapterId) continue;

    const allQuestions: QuestionItem[] = [
      ...ch.examples,
      ...ch.exercises.flatMap((ex) => ex.questions),
    ];

    for (const item of allQuestions) {
      if (filters.kind === 'example' && item.kind !== 'example') continue;
      if (filters.kind === 'exercise' && item.kind !== 'exercise') continue;
      if (filters.marks !== 'all' && item.marks !== filters.marks) continue;

      const haystack = normalize(
        `${item.label} ${item.topic} ${item.exerciseName ?? ''} ${item.question} ${item.formulaUsed} ${ch.title} ch ${ch.number} chapter ${ch.number} ${item.marks}m ${item.marks} mark`
      );

      let score = 0;
      if (tokens.length === 0) {
        score = item.difficulty === 'Board Important' ? 5 : 1;
      } else {
        const allMatch = tokens.every((t) => haystack.includes(t));
        if (!allMatch) continue;

        score = 10;
        const labelNorm = normalize(item.label);
        const topicNorm = normalize(item.topic);
        if (labelNorm === q || labelNorm.includes(q)) score += 30;
        if (topicNorm.includes(q)) score += 20;
        if (item.difficulty === 'Board Important') score += 4;
      }

      hits.push({
        type: 'question',
        chapterId: ch.id,
        chapterNumber: ch.number,
        chapterTitle: ch.title,
        id: item.id,
        title: `${item.label} — ${item.topic}`,
        subtitle: `Ch ${ch.number}: ${ch.title} • ${item.exerciseName ?? 'Worked Example'}`,
        snippet: item.question,
        marks: item.marks,
        kind: item.kind,
        score,
      });
    }
  }

  return hits.sort((a, b) => b.score - a.score).slice(0, 60);
}
