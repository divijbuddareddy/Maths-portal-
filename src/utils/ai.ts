import { ChapterData, QuestionItem } from '../types/math';
import { Doubt } from './progress';

// Same-origin by default (the Node server in index.js serves the site and the API).
// For a frontend hosted elsewhere (e.g. GitHub Pages), build with
// VITE_AI_API_URL=https://your-render-app.onrender.com
const API_BASE = (import.meta.env.VITE_AI_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

const MAX_QUESTIONS = 6;
const HISTORY_TURNS = 6;

const solutionText = (q: QuestionItem) =>
  [
    `Formula / concept used: ${q.formulaUsed}`,
    ...q.steps.map((s, i) => `Step ${i + 1} (${s.title}): ${s.content}`),
    `Final answer: ${q.finalAnswer}`,
  ].join('\n');

export const findQuestion = (chapters: ChapterData[], chapterId: string, questionId?: string) => {
  const ch = chapters.find((c) => c.id === chapterId);
  if (!ch || !questionId) return { chapter: ch, question: undefined };
  const question = [...ch.examples, ...ch.exercises.flatMap((g) => g.questions)].find(
    (q) => q.id === questionId
  );
  return { chapter: ch, question };
};

/** Questions numbered n in a group: "q3" and its parts "q3-i", "q3-ii". */
const byNumber = (qs: QuestionItem[], n: number) =>
  qs.filter((q) => q.id.endsWith(`-q${n}`) || q.id.includes(`-q${n}-`));

interface Found {
  chapter: ChapterData;
  question: QuestionItem;
}

/**
 * Find the textbook questions a message refers to, e.g. "Ex 5.2 Q3", "exercise 7.4 question 12",
 * "5.2 q3", "misc Q4 of chapter 7", "chapter 9 miscellaneous 5", "example 32 of ch 5".
 */
export function findMentioned(
  text: string,
  chapters: ChapterData[],
  fallbackChapterId = ''
): { found: Found[]; notFound: string[]; chapterIds: string[] } {
  const t = text.toLowerCase();
  const found: Found[] = [];
  const notFound: string[] = [];
  const byNum = (n: number) => chapters.find((c) => c.number === n);

  const chMentions = [...t.matchAll(/\b(?:chapter|chap|ch)\s*\.?\s*(\d{1,2})\b/g)].map((m) => ({
    idx: m.index ?? 0,
    n: Number(m[1]),
  }));
  const nearestChapter = (idx: number) => {
    let best: { idx: number; n: number } | undefined;
    for (const c of chMentions) {
      if (Math.abs(c.idx - idx) <= 60 && (!best || Math.abs(c.idx - idx) < Math.abs(best.idx - idx))) best = c;
    }
    return best ? byNum(best.n) : chapters.find((c) => c.id === fallbackChapterId);
  };

  type Anchor = { idx: number; kind: 'ex' | 'misc' | 'example'; ex?: string; n?: number };
  const anchors: Anchor[] = [];
  const direct: { idx: number; ex: string; n: number }[] = [];

  // "5.2", "ex 5.2", "exercise 5.2", optionally with the question attached: "5.2.3", "5.2-3", "5.2(3)"
  for (const m of t.matchAll(/\b(?:ex(?:ercise)?\s*\.?\s*)?(\d{1,2})\.(\d{1,2})(?:\s*[-/(.]\s*(\d{1,2})\)?)?(?!\d)/g)) {
    const ex = `${Number(m[1])}.${Number(m[2])}`;
    if (m[3]) direct.push({ idx: m.index ?? 0, ex, n: Number(m[3]) });
    else anchors.push({ idx: m.index ?? 0, kind: 'ex', ex });
  }
  for (const m of t.matchAll(/\bmisc(?:ellaneous)?\b/g)) anchors.push({ idx: m.index ?? 0, kind: 'misc' });
  for (const m of t.matchAll(/\bexample\s*\.?\s*(?:no\.?\s*)?(\d{1,2})\b/g)) {
    anchors.push({ idx: m.index ?? 0, kind: 'example', n: Number(m[1]) });
  }

  // "q3", "question 12 and 13", "q3, 4", "q3 to 5", "3rd question"
  const LIST = String.raw`\d{1,2}(?:\s*(?:,|&|and|to|-)\s*\d{1,2}(?!\.\d))*`;
  const expand = (list: string) => {
    const out: number[] = [];
    for (const m of list.matchAll(/(\d{1,2})(?:\s*(?:to|-)\s*(\d{1,2}))?/g)) {
      const a = Number(m[1]);
      const b = m[2] ? Number(m[2]) : a;
      for (let n = a; n <= Math.min(b, a + 9); n++) out.push(n);
    }
    return out;
  };
  const qRe = new RegExp(
    String.raw`\b(?:q|qn|qs|ques|questions?|sums?|problems?|prob|no)\s*\.?\s*#?\s*(${LIST})\b|(?<![.\d])\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:q|qn|question|sum|problem)\b`,
    'g'
  );
  const qMentions = [...t.matchAll(qRe)].flatMap((m) =>
    (m[1] ? expand(m[1]) : [Number(m[2])]).map((n) => ({ idx: m.index ?? 0, n }))
  );

  const addExercise = (ex: string, n: number) => {
    const ch = byNum(Number(ex.split('.')[0]));
    const group = ch?.exercises.find((g) => g.exerciseName === `Exercise ${ex}`);
    const qs = group ? byNumber(group.questions, n) : [];
    if (ch && qs.length) qs.forEach((question) => found.push({ chapter: ch, question }));
    else if (ch) notFound.push(`Exercise ${ex} Question ${n}`); // "0.5" etc. is just a number
  };

  direct.forEach((d) => addExercise(d.ex, d.n));

  for (const a of anchors.filter((x) => x.kind === 'example')) {
    const ch = nearestChapter(a.idx);
    const q = ch?.examples.find((e) => e.label === `Example ${a.n}`);
    if (ch && q) found.push({ chapter: ch, question: q });
    else notFound.push(ch ? `Example ${a.n} of Chapter ${ch.number}` : `Example ${a.n} (chapter not mentioned)`);
  }

  // Pair each "Q3" with the nearest exercise / misc mention.
  const pairable = anchors.filter((a) => a.kind !== 'example');
  for (const q of qMentions) {
    let best: Anchor | undefined;
    for (const a of pairable) {
      const d = Math.abs(a.idx - q.idx);
      if (d <= 60 && (!best || d < Math.abs(best.idx - q.idx))) best = a;
    }
    if (!best) continue;
    if (best.kind === 'ex' && best.ex) addExercise(best.ex, q.n);
    else {
      const ch = nearestChapter(best.idx);
      const group = ch?.exercises.find((g) => g.exerciseName === 'Miscellaneous Exercise');
      const qs = group ? byNumber(group.questions, q.n) : [];
      if (ch && qs.length) qs.forEach((question) => found.push({ chapter: ch, question }));
      else notFound.push(ch ? `Miscellaneous Question ${q.n} of Chapter ${ch.number}` : `Miscellaneous Question ${q.n} (chapter not mentioned)`);
    }
  }

  const chapterIds = chMentions.map((c) => byNum(c.n)?.id).filter((id): id is string => !!id);
  return { found, notFound: [...new Set(notFound)], chapterIds: [...new Set(chapterIds)] };
}

const chapterNotes = (ch: ChapterData) =>
  [
    `Chapter ${ch.number}: ${ch.title} (${ch.subtitle})`,
    `Exercises: ${ch.exercises.map((g) => `${g.exerciseName} (${g.questions.length} questions)`).join(', ')}`,
    'Formula sheet:',
    ...ch.formulaSheet.flatMap((s) => s.items.map((i) => `- ${i.title}: $${i.formula}$`)),
  ].join('\n');

const syllabusSummary = (chapters: ChapterData[]) =>
  chapters
    .map(
      (c) =>
        `Ch ${c.number} ${c.title}: ${c.exercises
          .map((g) => `${g.exerciseName.replace('Exercise ', 'Ex ').replace('Miscellaneous Exercise', 'Misc')} (${g.questions.length})`)
          .join(', ')}`
    )
    .join('\n');

/**
 * Ask the AI tutor. `earlier` is the conversation so far, newest first (as stored),
 * and may include `doubt` itself; only messages older than it are used.
 */
export async function askAi(doubt: Doubt, chapters: ChapterData[], earlier: Doubt[] = []): Promise<string> {
  const pos = earlier.findIndex((d) => d.id === doubt.id);
  const older = (pos >= 0 ? earlier.slice(pos + 1) : earlier).slice(0, HISTORY_TURNS);
  const history = older
    .filter((d) => d.aiAnswer)
    .reverse()
    .map((d) => ({ q: d.questionLabel ? `[About ${d.questionLabel}] ${d.text}` : d.text, a: d.aiAnswer }));

  // Questions to explain: the one the chat was opened from, plus any she names in her message.
  const items: Found[] = [];
  const { chapter: ctxChapter, question: ctxQuestion } = findQuestion(chapters, doubt.chapterId, doubt.questionId);
  if (ctxChapter && ctxQuestion) items.push({ chapter: ctxChapter, question: ctxQuestion });

  const mention = findMentioned(doubt.text, chapters, doubt.chapterId);
  // A follow-up like "why step 2?" keeps the questions from the last two messages.
  if (!mention.found.length && !mention.notFound.length && !mention.chapterIds.length && !items.length) {
    for (const prev of older.slice(0, 2)) {
      const p = findQuestion(chapters, prev.chapterId, prev.questionId);
      if (p.chapter && p.question) items.push({ chapter: p.chapter, question: p.question });
      const m = findMentioned(prev.text, chapters, prev.chapterId);
      items.push(...m.found);
      if (items.length) break;
    }
  }
  items.push(...mention.found);

  const seen = new Set<string>();
  const questions = items
    .filter((f) => !seen.has(f.question.id) && seen.add(f.question.id))
    .slice(0, MAX_QUESTIONS)
    .map((f) => ({
      label: `${f.question.label} (Chapter ${f.chapter.number}: ${f.chapter.title})`,
      question: f.question.question,
      solution: solutionText(f.question),
    }));

  // Chapter named without a specific question: send that chapter's formula sheet.
  const noteIds = mention.chapterIds.length ? mention.chapterIds : !questions.length && doubt.chapterId ? [doubt.chapterId] : [];
  const notes = noteIds
    .slice(0, 2)
    .map((id) => chapters.find((c) => c.id === id))
    .filter((c): c is ChapterData => !!c)
    .map(chapterNotes)
    .join('\n\n');

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/ask-doubt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        doubt: doubt.text,
        questions,
        notFound: mention.notFound,
        chapterNotes: notes || undefined,
        syllabus: syllabusSummary(chapters),
        history,
      }),
    });
  } catch {
    throw new Error('Could not reach the AI helper. Check your internet connection.');
  }

  const data = (await res.json().catch(() => null)) as { answer?: string; error?: string } | null;
  if (!res.ok || !data?.answer) {
    if (res.status === 404 || res.status === 405 || !data) {
      throw new Error('The AI helper is not available on this version of the site.');
    }
    throw new Error(data.error || 'The AI helper could not answer right now.');
  }
  // We ask for plain text, but strip stray Markdown bold/headings just in case.
  return data.answer.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#{1,6}\s*/gm, '');
}
