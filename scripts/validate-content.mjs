// Validates exercise content files: structure, unique ids, and that every
// piece of math renders with KaTeX (same parsing rules as MathText.tsx).
//
//   node scripts/validate-content.mjs                 -> all files in src/data/exercises
//   node scripts/validate-content.mjs ch07a ch07b     -> only those files
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import katex from 'katex';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'src', 'data', 'exercises');
const only = process.argv.slice(2);
const files = readdirSync(dir)
  .filter((f) => f.endsWith('.ts') && !f.startsWith('_'))
  .filter((f) => only.length === 0 || only.includes(f.replace(/\.ts$/, '')));

function parseMath(input) {
  const segs = [];
  let i = 0;
  while (i < input.length) {
    if (input[i] === '\\' && input[i + 1] === '$') { i += 2; continue; }
    if (input[i] === '$') {
      if (input[i + 1] === '$') {
        const end = input.indexOf('$$', i + 2);
        if (end !== -1) { segs.push({ display: true, tex: input.slice(i + 2, end) }); i = end + 2; continue; }
        return { segs, error: 'unclosed $$' };
      }
      const end = input.indexOf('$', i + 1);
      if (end !== -1 && !input.slice(i + 1, end).includes('\n')) {
        segs.push({ display: false, tex: input.slice(i + 1, end) }); i = end + 1; continue;
      }
      return { segs, error: 'unclosed $ (or a $ math span crosses a newline)' };
    }
    i++;
  }
  return { segs };
}

const MARKS = [1, 2, 3, 4, 5, 6];
const DIFF = ['Easy', 'Medium', 'Board Important'];
const ids = new Map();
let problems = 0;
let total = 0;
const report = (where, msg) => { problems++; console.log(`  ✗ ${where}: ${msg}`); };

const checkText = (where, text) => {
  if (typeof text !== 'string' || !text.trim()) return report(where, 'missing/empty text');
  const { segs, error } = parseMath(text);
  if (error) report(where, error);
  for (const s of segs) {
    try {
      katex.renderToString(s.tex, { displayMode: s.display, throwOnError: true, strict: 'ignore' });
    } catch (e) {
      report(where, `KaTeX: ${String(e.message).split('\n')[0]} in "${s.tex.slice(0, 80)}"`);
    }
  }
};

for (const f of files) {
  const mod = await import(pathToFileURL(join(dir, f)).href);
  const groups = Object.values(mod).filter(Array.isArray).flat();
  let count = 0;
  console.log(`\n${f}`);
  if (groups.length === 0) report(f, 'no exported ExerciseGroup[] found');
  for (const g of groups) {
    if (!g.exerciseName || !Array.isArray(g.questions)) { report(f, 'group missing exerciseName/questions'); continue; }
    checkText(`${g.exerciseName} description`, g.description);
    for (const q of g.questions) {
      count++;
      const w = q.id || `${g.exerciseName}#${count}`;
      if (!/^ch\d\d-/.test(q.id || '')) report(w, 'id must start with chNN-');
      if (ids.has(q.id)) report(w, `duplicate id (also in ${ids.get(q.id)})`);
      ids.set(q.id, f);
      if (q.kind !== 'exercise') report(w, "kind must be 'exercise'");
      if (!MARKS.includes(q.marks)) report(w, `marks must be 1-6, got ${q.marks}`);
      if (!DIFF.includes(q.difficulty)) report(w, `bad difficulty ${q.difficulty}`);
      for (const k of ['label', 'exerciseName', 'topic']) if (!q[k]) report(w, `missing ${k}`);
      checkText(`${w} question`, q.question);
      checkText(`${w} formulaUsed`, q.formulaUsed);
      checkText(`${w} finalAnswer`, q.finalAnswer);
      if (!Array.isArray(q.steps) || q.steps.length === 0) report(w, 'needs at least one step');
      (q.steps || []).forEach((s, i) => {
        if (!s.title) report(`${w} step ${i + 1}`, 'missing title');
        checkText(`${w} step ${i + 1}`, s.content);
      });
    }
    console.log(`  ${g.exerciseName}: ${g.questions.length} questions`);
  }
  total += count;
}

console.log(`\n${files.length} file(s), ${total} questions, ${problems} problem(s).`);
process.exit(problems ? 1 : 0);
